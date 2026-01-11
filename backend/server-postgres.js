require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const helmet = require('helmet');
const { pool, query } = require('./config/database-pg');
const { initDatabase } = require('./scripts/init-postgres');
const notificationGenerator = require('./jobs/notificationGenerator');
const backupService = require('./jobs/backupService');
const { rateLimiters, securityHeaders, sanitizeMiddleware, validators } = require('./middleware/security');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const { logger } = require('./utils/logger');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-here';

// ==================== Security Middleware ====================
// Helmet للحماية الأساسية
app.use(helmet({
  contentSecurityPolicy: false, // تعطيل CSP للسماح بالـ inline scripts
  crossOriginEmbedderPolicy: false
}));

// Security Headers المخصصة
app.use(securityHeaders);

// Rate Limiting العام
app.use(rateLimiters.general);

// CORS
const corsOptions = {
  origin: process.env.CORS_ORIGIN 
    ? process.env.CORS_ORIGIN.split(',').map(o => o.trim())
    : '*',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};
app.use(cors(corsOptions));

// Body Parser
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// تنظيف المدخلات
app.use(sanitizeMiddleware);

// Request Logger
app.use(logger.requestLogger());

// Auth Middleware
const auth = (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: 'غير مصرح' });
    }
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ message: 'جلسة غير صالحة' });
  }
};

// ==================== Auth Routes ====================
app.post('/api/auth/login', rateLimiters.auth, async (req, res) => {
  try {
    const { username, password, totpCode } = req.body;
    const result = await query('SELECT * FROM users WHERE username = $1', [username]);

    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'اسم المستخدم أو كلمة المرور غير صحيحة' });
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: 'اسم المستخدم أو كلمة المرور غير صحيحة' });
    }

    // التحقق من المصادقة الثنائية
    if (user.totp_enabled && user.totp_secret) {
      if (!totpCode) {
        return res.json({
          requireTOTP: true,
          userId: user.id,
          message: 'يرجى إدخال رمز المصادقة الثنائية'
        });
      }

      const verified = speakeasy.totp.verify({
        secret: user.totp_secret,
        encoding: 'base32',
        token: totpCode,
        window: 2
      });

      if (!verified) {
        return res.status(401).json({ message: 'رمز المصادقة غير صحيح' });
      }
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        name: user.name,
        email: user.email,
        totp_enabled: user.totp_enabled || false
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھط³ط¬ظٹظ„ ط§ظ„ط¯ط®ظˆظ„', error: error.message });
  }
});

// ط§ظ„طھط­ظ‚ظ‚ ظ…ظ† ط±ظ…ط² TOTP ط¹ظ†ط¯ طھط³ط¬ظٹظ„ ط§ظ„ط¯ط®ظˆظ„
app.post('/api/auth/verify-totp', async (req, res) => {
  try {
    const { userId, totpCode } = req.body;
    const result = await query('SELECT * FROM users WHERE id = $1', [userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'ط§ظ„ظ…ط³طھط®ط¯ظ… ط؛ظٹط± ظ…ظˆط¬ظˆط¯' });
    }

    const user = result.rows[0];

    const verified = speakeasy.totp.verify({
      secret: user.totp_secret,
      encoding: 'base32',
      token: totpCode,
      window: 2
    });

    if (!verified) {
      return res.status(401).json({ message: 'ط±ظ…ط² ط§ظ„ظ…طµط§ط¯ظ‚ط© ط؛ظٹط± طµط­ظٹط­' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        name: user.name,
        email: user.email,
        totp_enabled: true
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط§ظ„طھط­ظ‚ظ‚', error: error.message });
  }
});

// ط¥ظ†ط´ط§ط، ط³ط± TOTP ط¬ط¯ظٹط¯
app.post('/api/auth/totp/setup', auth, async (req, res) => {
  try {
    const secret = speakeasy.generateSecret({
      name: `ط°ظˆظ‚ ط§ظ„ط®ظٹط§ظ„ (${req.user.username})`,
      issuer: 'ط°ظˆظ‚ ط§ظ„ط®ظٹط§ظ„'
    });

    // ط­ظپط¸ ط§ظ„ط³ط± ط§ظ„ظ…ط¤ظ‚طھ
    await query('UPDATE users SET totp_temp_secret = $1 WHERE id = $2', [secret.base32, req.user.id]);

    // ط¥ظ†ط´ط§ط، QR Code
    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);

    res.json({
      secret: secret.base32,
      qrCode: qrCodeUrl,
      manualEntry: secret.base32
    });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¥ط¹ط¯ط§ط¯ ط§ظ„ظ…طµط§ط¯ظ‚ط© ط§ظ„ط«ظ†ط§ط¦ظٹط©', error: error.message });
  }
});

// طھظپط¹ظٹظ„ TOTP ط¨ط¹ط¯ ط§ظ„طھط­ظ‚ظ‚
app.post('/api/auth/totp/verify-setup', auth, async (req, res) => {
  try {
    const { totpCode } = req.body;
    const result = await query('SELECT totp_temp_secret FROM users WHERE id = $1', [req.user.id]);

    if (result.rows.length === 0 || !result.rows[0].totp_temp_secret) {
      return res.status(400).json({ message: 'ظ„ظ… ظٹطھظ… ط¥ط¹ط¯ط§ط¯ ط§ظ„ظ…طµط§ط¯ظ‚ط© ط§ظ„ط«ظ†ط§ط¦ظٹط©' });
    }

    const tempSecret = result.rows[0].totp_temp_secret;

    const verified = speakeasy.totp.verify({
      secret: tempSecret,
      encoding: 'base32',
      token: totpCode,
      window: 2
    });

    if (!verified) {
      return res.status(401).json({ message: 'ط±ظ…ط² ط§ظ„ظ…طµط§ط¯ظ‚ط© ط؛ظٹط± طµط­ظٹط­' });
    }

    // طھظپط¹ظٹظ„ TOTP
    await query(`
      UPDATE users SET 
        totp_secret = totp_temp_secret, 
        totp_enabled = true, 
        totp_temp_secret = NULL 
      WHERE id = $1
    `, [req.user.id]);

    // ط¥ظ†ط´ط§ط، ط±ظ…ظˆط² ط§ظ„ط§ط³طھط±ط¯ط§ط¯
    const backupCodes = [];
    for (let i = 0; i < 8; i++) {
      backupCodes.push(Math.random().toString(36).substring(2, 10).toUpperCase());
    }
    await query('UPDATE users SET totp_backup_codes = $1 WHERE id = $2', [JSON.stringify(backupCodes), req.user.id]);

    res.json({
      message: 'طھظ… طھظپط¹ظٹظ„ ط§ظ„ظ…طµط§ط¯ظ‚ط© ط§ظ„ط«ظ†ط§ط¦ظٹط© ط¨ظ†ط¬ط§ط­',
      backupCodes
    });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھظپط¹ظٹظ„ ط§ظ„ظ…طµط§ط¯ظ‚ط© ط§ظ„ط«ظ†ط§ط¦ظٹط©', error: error.message });
  }
});

// ط¥ظ„ط؛ط§ط، طھظپط¹ظٹظ„ TOTP
app.post('/api/auth/totp/disable', auth, async (req, res) => {
  try {
    const { password, totpCode } = req.body;
    const result = await query('SELECT * FROM users WHERE id = $1', [req.user.id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'ط§ظ„ظ…ط³طھط®ط¯ظ… ط؛ظٹط± ظ…ظˆط¬ظˆط¯' });
    }

    const user = result.rows[0];

    // ط§ظ„طھط­ظ‚ظ‚ ظ…ظ† ظƒظ„ظ…ط© ط§ظ„ظ…ط±ظˆط±
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'ظƒظ„ظ…ط© ط§ظ„ظ…ط±ظˆط± ط؛ظٹط± طµط­ظٹط­ط©' });
    }

    // ط§ظ„طھط­ظ‚ظ‚ ظ…ظ† ط±ظ…ط² TOTP
    const verified = speakeasy.totp.verify({
      secret: user.totp_secret,
      encoding: 'base32',
      token: totpCode,
      window: 2
    });

    if (!verified) {
      return res.status(401).json({ message: 'ط±ظ…ط² ط§ظ„ظ…طµط§ط¯ظ‚ط© ط؛ظٹط± طµط­ظٹط­' });
    }

    await query(`
      UPDATE users SET 
        totp_secret = NULL, 
        totp_enabled = false, 
        totp_temp_secret = NULL,
        totp_backup_codes = NULL
      WHERE id = $1
    `, [req.user.id]);

    res.json({ message: 'طھظ… ط¥ظ„ط؛ط§ط، ط§ظ„ظ…طµط§ط¯ظ‚ط© ط§ظ„ط«ظ†ط§ط¦ظٹط© ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¥ظ„ط؛ط§ط، ط§ظ„ظ…طµط§ط¯ظ‚ط© ط§ظ„ط«ظ†ط§ط¦ظٹط©', error: error.message });
  }
});

// ط§ط³طھط®ط¯ط§ظ… ط±ظ…ط² ط§ظ„ط§ط³طھط±ط¯ط§ط¯
app.post('/api/auth/totp/use-backup', async (req, res) => {
  try {
    const { userId, backupCode } = req.body;
    const result = await query('SELECT * FROM users WHERE id = $1', [userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'ط§ظ„ظ…ط³طھط®ط¯ظ… ط؛ظٹط± ظ…ظˆط¬ظˆط¯' });
    }

    const user = result.rows[0];
    let backupCodes = [];
    try {
      backupCodes = JSON.parse(user.totp_backup_codes || '[]');
    } catch (e) {
      backupCodes = [];
    }

    const codeIndex = backupCodes.findIndex(code => code === backupCode.toUpperCase());
    if (codeIndex === -1) {
      return res.status(401).json({ message: 'ط±ظ…ط² ط§ظ„ط§ط³طھط±ط¯ط§ط¯ ط؛ظٹط± طµط­ظٹط­' });
    }

    // ط­ط°ظپ ط§ظ„ط±ظ…ط² ط§ظ„ظ…ط³طھط®ط¯ظ…
    backupCodes.splice(codeIndex, 1);
    await query('UPDATE users SET totp_backup_codes = $1 WHERE id = $2', [JSON.stringify(backupCodes), userId]);

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        name: user.name,
        email: user.email,
        totp_enabled: true
      },
      remainingBackupCodes: backupCodes.length
    });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط§ط³طھط®ط¯ط§ظ… ط±ظ…ط² ط§ظ„ط§ط³طھط±ط¯ط§ط¯', error: error.message });
  }
});

// ط§ظ„ط­طµظˆظ„ ط¹ظ„ظ‰ ط­ط§ظ„ط© TOTP
app.get('/api/auth/totp/status', auth, async (req, res) => {
  try {
    const result = await query('SELECT totp_enabled, totp_backup_codes FROM users WHERE id = $1', [req.user.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'ط§ظ„ظ…ط³طھط®ط¯ظ… ط؛ظٹط± ظ…ظˆط¬ظˆط¯' });
    }

    let backupCodesCount = 0;
    try {
      const codes = JSON.parse(result.rows[0].totp_backup_codes || '[]');
      backupCodesCount = codes.length;
    } catch (e) { }

    res.json({
      enabled: result.rows[0].totp_enabled || false,
      backupCodesRemaining: backupCodesCount
    });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط­ط§ظ„ط© ط§ظ„ظ…طµط§ط¯ظ‚ط©', error: error.message });
  }
});

// ط§ظ„طھط­ظ‚ظ‚ ظ…ظ† ظ‚ظˆط© ظƒظ„ظ…ط© ط§ظ„ظ…ط±ظˆط±
const validatePassword = (password) => {
  const errors = [];
  if (!password || password.length < 8) {
    errors.push('ظƒظ„ظ…ط© ط§ظ„ظ…ط±ظˆط± ظٹط¬ط¨ ط£ظ† طھظƒظˆظ† 8 ط£ط­ط±ظپ ط¹ظ„ظ‰ ط§ظ„ط£ظ‚ظ„');
  }
  if (!/[a-zA-Z]/.test(password)) {
    errors.push('ظƒظ„ظ…ط© ط§ظ„ظ…ط±ظˆط± ظٹط¬ط¨ ط£ظ† طھط­طھظˆظٹ ط¹ظ„ظ‰ ط­ط±ظˆظپ');
  }
  if (!/[0-9]/.test(password)) {
    errors.push('ظƒظ„ظ…ط© ط§ظ„ظ…ط±ظˆط± ظٹط¬ط¨ ط£ظ† طھط­طھظˆظٹ ط¹ظ„ظ‰ ط£ط±ظ‚ط§ظ…');
  }
  return errors;
};

app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, password, email, role, name } = req.body;

    // ط§ظ„طھط­ظ‚ظ‚ ظ…ظ† ظ‚ظˆط© ظƒظ„ظ…ط© ط§ظ„ظ…ط±ظˆط±
    const passwordErrors = validatePassword(password);
    if (passwordErrors.length > 0) {
      return res.status(400).json({
        message: 'ظƒظ„ظ…ط© ط§ظ„ظ…ط±ظˆط± ط¶ط¹ظٹظپط©',
        errors: passwordErrors
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await query(
      'INSERT INTO users (username, password, email, role, name) VALUES ($1, $2, $3, $4, $5) RETURNING id',
      [username, hashedPassword, email, role || 'user', name]
    );

    res.status(201).json({ message: 'طھظ… ط¥ظ†ط´ط§ط، ط§ظ„ظ…ط³طھط®ط¯ظ… ط¨ظ†ط¬ط§ط­', id: result.rows[0].id });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ message: 'ط§ط³ظ… ط§ظ„ظ…ط³طھط®ط¯ظ… ظ…ظˆط¬ظˆط¯ ظ…ط³ط¨ظ‚ط§ظ‹' });
    }
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¥ظ†ط´ط§ط، ط§ظ„ظ…ط³طھط®ط¯ظ…', error: error.message });
  }
});

app.get('/api/auth/me', auth, async (req, res) => {
  try {
    const result = await query('SELECT id, username, email, role, name, avatar FROM users WHERE id = $1', [req.user.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'ط§ظ„ظ…ط³طھط®ط¯ظ… ط؛ظٹط± ظ…ظˆط¬ظˆط¯' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط¨ظٹط§ظ†ط§طھ ط§ظ„ظ…ط³طھط®ط¯ظ…', error: error.message });
  }
});

// طھط¬ط¯ظٹط¯ Token
app.post('/api/auth/refresh', auth, async (req, res) => {
  try {
    const result = await query('SELECT id, username, role, name, email FROM users WHERE id = $1', [req.user.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'ط§ظ„ظ…ط³طھط®ط¯ظ… ط؛ظٹط± ظ…ظˆط¬ظˆط¯' });
    }

    const user = result.rows[0];
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({ token, user });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھط¬ط¯ظٹط¯ Token', error: error.message });
  }
});

// ==================== Drivers Routes ====================
app.get('/api/drivers', auth, async (req, res) => {
  try {
    const result = await query(`
      SELECT d.*, v.plate_number as assigned_vehicle_plate, v.brand as assigned_vehicle_brand, v.model as assigned_vehicle_model
      FROM drivers d
      LEFT JOIN vehicles v ON d.vehicle_id = v.id
      ORDER BY d.created_at DESC
    `);

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„ط³ط§ط¦ظ‚ظٹظ†', error: error.message });
  }
});

app.get('/api/drivers/:id', auth, async (req, res) => {
  try {
    const result = await query(`
      SELECT d.*, v.plate_number as assigned_vehicle_plate, v.brand as assigned_vehicle_brand, v.model as assigned_vehicle_model
      FROM drivers d
      LEFT JOIN vehicles v ON d.vehicle_id = v.id
      WHERE d.id = $1
    `, [req.params.id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'ط§ظ„ط³ط§ط¦ظ‚ ط؛ظٹط± ظ…ظˆط¬ظˆط¯' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„ط³ط§ط¦ظ‚', error: error.message });
  }
});

app.post('/api/drivers', auth, async (req, res) => {
  try {
    const {
      name, phone, email, license_number, license_expiry, national_id, national_id_expiry,
      birth_date, address, city, nationality, blood_type, status, join_date, avatar, notes,
      emergency_contact_name, emergency_contact_phone, emergency_contact_relation
    } = req.body;

    const result = await query(`
      INSERT INTO drivers (
        name, phone, email, license_number, license_expiry, national_id, national_id_expiry,
        birth_date, address, city, nationality, blood_type, status, join_date, avatar, notes,
        emergency_contact_name, emergency_contact_phone, emergency_contact_relation
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
      RETURNING id
    `, [
      name, phone, email, license_number, license_expiry || null, national_id, national_id_expiry || null,
      birth_date || null, address, city, nationality || 'ط³ط¹ظˆط¯ظٹ', blood_type, status || 'active',
      join_date || null, avatar, notes, emergency_contact_name, emergency_contact_phone, emergency_contact_relation
    ]);

    res.status(201).json({ message: 'طھظ… ط¥ط¶ط§ظپط© ط§ظ„ط³ط§ط¦ظ‚ ط¨ظ†ط¬ط§ط­', id: result.rows[0].id });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¥ط¶ط§ظپط© ط§ظ„ط³ط§ط¦ظ‚', error: error.message });
  }
});

app.put('/api/drivers/:id', auth, async (req, res) => {
  try {
    const {
      name, phone, email, license_number, license_expiry, national_id, national_id_expiry,
      birth_date, address, city, nationality, blood_type, status, join_date, avatar, notes,
      emergency_contact_name, emergency_contact_phone, emergency_contact_relation
    } = req.body;

    await query(`
      UPDATE drivers SET 
        name=$1, phone=$2, email=$3, license_number=$4, license_expiry=$5, national_id=$6, national_id_expiry=$7,
        birth_date=$8, address=$9, city=$10, nationality=$11, blood_type=$12, status=$13, join_date=$14, avatar=$15, notes=$16,
        emergency_contact_name=$17, emergency_contact_phone=$18, emergency_contact_relation=$19,
        updated_at=CURRENT_TIMESTAMP
      WHERE id=$20
    `, [
      name, phone, email, license_number, license_expiry || null, national_id, national_id_expiry || null,
      birth_date || null, address, city, nationality, blood_type, status, join_date || null, avatar, notes,
      emergency_contact_name, emergency_contact_phone, emergency_contact_relation, req.params.id
    ]);

    res.json({ message: 'طھظ… طھط­ط¯ظٹط« ط§ظ„ط³ط§ط¦ظ‚ ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھط­ط¯ظٹط« ط§ظ„ط³ط§ط¦ظ‚', error: error.message });
  }
});

app.delete('/api/drivers/:id', auth, async (req, res) => {
  try {
    await query('DELETE FROM drivers WHERE id = $1', [req.params.id]);
    res.json({ message: 'طھظ… ط­ط°ظپ ط§ظ„ط³ط§ط¦ظ‚ ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„ط³ط§ط¦ظ‚', error: error.message });
  }
});


// ==================== Vehicles Routes ====================
app.get('/api/vehicles', auth, async (req, res) => {
  try {
    const result = await query(`
      SELECT v.*, d.name as assigned_driver_name, d.phone as assigned_driver_phone
      FROM vehicles v
      LEFT JOIN drivers d ON v.assigned_driver = d.id
      ORDER BY v.created_at DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„ظ…ط±ظƒط¨ط§طھ', error: error.message });
  }
});

app.get('/api/vehicles/:id', auth, async (req, res) => {
  try {
    const result = await query(`
      SELECT v.*, d.name as assigned_driver_name, d.phone as assigned_driver_phone
      FROM vehicles v
      LEFT JOIN drivers d ON v.assigned_driver = d.id
      WHERE v.id = $1
    `, [req.params.id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'ط§ظ„ظ…ط±ظƒط¨ط© ط؛ظٹط± ظ…ظˆط¬ظˆط¯ط©' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„ظ…ط±ظƒط¨ط©', error: error.message });
  }
});

app.post('/api/vehicles', auth, async (req, res) => {
  try {
    const {
      plate_number, brand, model, year, color, type, status, mileage,
      vin, fuel_type, engine_size, transmission, seats, purchase_date, purchase_price, image, notes
    } = req.body;

    const result = await query(`
      INSERT INTO vehicles (
        plate_number, brand, model, year, color, type, status, mileage,
        vin, fuel_type, engine_size, transmission, seats, purchase_date, purchase_price, image, notes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
      RETURNING id
    `, [
      plate_number, brand, model, year, color, type, status || 'active', mileage || 0,
      vin, fuel_type || 'petrol', engine_size, transmission || 'automatic', seats || 5,
      purchase_date || null, purchase_price, image, notes
    ]);

    res.status(201).json({ message: 'طھظ… ط¥ط¶ط§ظپط© ط§ظ„ظ…ط±ظƒط¨ط© ط¨ظ†ط¬ط§ط­', id: result.rows[0].id });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ message: 'ط±ظ‚ظ… ط§ظ„ظ„ظˆط­ط© ظ…ظˆط¬ظˆط¯ ظ…ط³ط¨ظ‚ط§ظ‹' });
    }
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¥ط¶ط§ظپط© ط§ظ„ظ…ط±ظƒط¨ط©', error: error.message });
  }
});

app.put('/api/vehicles/:id', auth, async (req, res) => {
  try {
    const {
      plate_number, brand, model, year, color, type, status, mileage,
      vin, fuel_type, engine_size, transmission, seats, purchase_date, purchase_price, image, notes
    } = req.body;

    await query(`
      UPDATE vehicles SET 
        plate_number=$1, brand=$2, model=$3, year=$4, color=$5, type=$6, status=$7, mileage=$8,
        vin=$9, fuel_type=$10, engine_size=$11, transmission=$12, seats=$13, purchase_date=$14, purchase_price=$15, image=$16, notes=$17,
        updated_at=CURRENT_TIMESTAMP
      WHERE id=$18
    `, [
      plate_number, brand, model, year, color, type, status, mileage,
      vin, fuel_type, engine_size, transmission, seats, purchase_date || null, purchase_price, image, notes, req.params.id
    ]);

    res.json({ message: 'طھظ… طھط­ط¯ظٹط« ط§ظ„ظ…ط±ظƒط¨ط© ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھط­ط¯ظٹط« ط§ظ„ظ…ط±ظƒط¨ط©', error: error.message });
  }
});

app.delete('/api/vehicles/:id', auth, async (req, res) => {
  try {
    await query('DELETE FROM vehicles WHERE id = $1', [req.params.id]);
    res.json({ message: 'طھظ… ط­ط°ظپ ط§ظ„ظ…ط±ظƒط¨ط© ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„ظ…ط±ظƒط¨ط©', error: error.message });
  }
});

// طھط®طµظٹطµ ظ…ط±ظƒط¨ط© ظ„ط³ط§ط¦ظ‚
app.post('/api/vehicles/:id/assign', auth, async (req, res) => {
  try {
    const { driver_id } = req.body;

    // ط¥ظ„ط؛ط§ط، طھط®طµظٹطµ ط§ظ„ظ…ط±ظƒط¨ط© ظ…ظ† ط§ظ„ط³ط§ط¦ظ‚ ط§ظ„ط³ط§ط¨ظ‚
    await query('UPDATE drivers SET vehicle_id = NULL WHERE vehicle_id = $1', [req.params.id]);

    // طھط®طµظٹطµ ط§ظ„ظ…ط±ظƒط¨ط© ظ„ظ„ط³ط§ط¦ظ‚ ط§ظ„ط¬ط¯ظٹط¯
    await query('UPDATE vehicles SET assigned_driver = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [driver_id, req.params.id]);
    await query('UPDATE drivers SET vehicle_id = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [req.params.id, driver_id]);

    res.json({ message: 'طھظ… طھط®طµظٹطµ ط§ظ„ظ…ط±ظƒط¨ط© ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھط®طµظٹطµ ط§ظ„ظ…ط±ظƒط¨ط©', error: error.message });
  }
});

// ط¥ظ„ط؛ط§ط، طھط®طµظٹطµ ظ…ط±ظƒط¨ط©
app.post('/api/vehicles/:id/unassign', auth, async (req, res) => {
  try {
    const vehicle = await query('SELECT assigned_driver FROM vehicles WHERE id = $1', [req.params.id]);
    if (vehicle.rows.length > 0 && vehicle.rows[0].assigned_driver) {
      await query('UPDATE drivers SET vehicle_id = NULL WHERE id = $1', [vehicle.rows[0].assigned_driver]);
    }
    await query('UPDATE vehicles SET assigned_driver = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = $1', [req.params.id]);

    res.json({ message: 'طھظ… ط¥ظ„ط؛ط§ط، طھط®طµظٹطµ ط§ظ„ظ…ط±ظƒط¨ط© ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¥ظ„ط؛ط§ط، طھط®طµظٹطµ ط§ظ„ظ…ط±ظƒط¨ط©', error: error.message });
  }
});

// ==================== Insurance Routes ====================
app.get('/api/insurance', auth, async (req, res) => {
  try {
    const result = await query(`
      SELECT i.id, i.vehicle_id, i.policy_number, i.start_date,
             i.end_date as expiry_date,
             i.company as insurance_company,
             i.amount as premium_amount,
             i.insurance_type,
             i.coverage_details,
             i.notes,
             i.status,
             i.created_at, i.updated_at,
             v.plate_number, v.brand as make, v.model,
             CASE 
               WHEN i.end_date < CURRENT_DATE THEN 'expired'
               WHEN i.end_date <= CURRENT_DATE + INTERVAL '7 days' THEN 'urgent'
               WHEN i.end_date <= CURRENT_DATE + INTERVAL '30 days' THEN 'warning'
               ELSE 'active'
             END as computed_status,
             (i.end_date - CURRENT_DATE)::INTEGER as days_until_expiry
      FROM insurance i 
      LEFT JOIN vehicles v ON i.vehicle_id = v.id 
      ORDER BY i.end_date ASC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„طھط£ظ…ظٹظ†', error: error.message });
  }
});

app.post('/api/insurance', auth, async (req, res) => {
  try {
    const { vehicle_id, insurance_company, policy_number, start_date, expiry_date, premium_amount, insurance_type, coverage_details, notes, status } = req.body;

    const result = await query(`
      INSERT INTO insurance (vehicle_id, company, policy_number, start_date, end_date, amount, insurance_type, coverage_details, notes, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING id
    `, [vehicle_id, insurance_company, policy_number, start_date, expiry_date, premium_amount, insurance_type || 'comprehensive', coverage_details || '', notes || '', status || 'active']);

    res.status(201).json({ message: 'طھظ… ط¥ط¶ط§ظپط© ط§ظ„طھط£ظ…ظٹظ† ط¨ظ†ط¬ط§ط­', id: result.rows[0].id });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¥ط¶ط§ظپط© ط§ظ„طھط£ظ…ظٹظ†', error: error.message });
  }
});

app.put('/api/insurance/:id', auth, async (req, res) => {
  try {
    const { vehicle_id, insurance_company, policy_number, start_date, expiry_date, premium_amount, insurance_type, coverage_details, notes, status } = req.body;

    await query(`
      UPDATE insurance SET vehicle_id=$1, company=$2, policy_number=$3, start_date=$4, end_date=$5, amount=$6, insurance_type=$7, coverage_details=$8, notes=$9, status=$10, updated_at=CURRENT_TIMESTAMP
      WHERE id=$11
    `, [vehicle_id, insurance_company, policy_number, start_date, expiry_date, premium_amount, insurance_type || 'comprehensive', coverage_details || '', notes || '', status || 'active', req.params.id]);

    res.json({ message: 'طھظ… طھط­ط¯ظٹط« ط§ظ„طھط£ظ…ظٹظ† ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھط­ط¯ظٹط« ط§ظ„طھط£ظ…ظٹظ†', error: error.message });
  }
});

app.delete('/api/insurance/:id', auth, async (req, res) => {
  try {
    await query('DELETE FROM insurance WHERE id = $1', [req.params.id]);
    res.json({ message: 'طھظ… ط­ط°ظپ ط§ظ„طھط£ظ…ظٹظ† ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„طھط£ظ…ظٹظ†', error: error.message });
  }
});

// ط¥ط­طµط§ط¦ظٹط§طھ ط§ظ„طھط£ظ…ظٹظ†
app.get('/api/insurance/stats/summary', auth, async (req, res) => {
  try {
    const stats = await query(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN end_date >= CURRENT_DATE THEN 1 END) as active,
        COUNT(CASE WHEN end_date >= CURRENT_DATE AND end_date <= CURRENT_DATE + INTERVAL '30 days' THEN 1 END) as warning,
        COUNT(CASE WHEN end_date >= CURRENT_DATE AND end_date <= CURRENT_DATE + INTERVAL '7 days' THEN 1 END) as urgent,
        COUNT(CASE WHEN end_date < CURRENT_DATE THEN 1 END) as expired,
        COALESCE(SUM(amount), 0) as total_cost
      FROM insurance
    `);
    res.json(stats.rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط¥ط­طµط§ط¦ظٹط§طھ ط§ظ„طھط£ظ…ظٹظ†', error: error.message });
  }
});


// ==================== Licenses Routes ====================
app.get('/api/licenses', auth, async (req, res) => {
  try {
    // ط±ط®طµ ط§ظ„ظ…ط±ظƒط¨ط§طھ
    const vehicleLicenses = await query(`
      SELECT l.*, v.plate_number, v.brand, v.model, 'vehicle' as category,
             CASE 
               WHEN l.expiry_date < CURRENT_DATE THEN 'expired'
               WHEN l.expiry_date <= CURRENT_DATE + INTERVAL '7 days' THEN 'urgent'
               WHEN l.expiry_date <= CURRENT_DATE + INTERVAL '30 days' THEN 'warning'
               ELSE 'active'
             END as computed_status,
             (l.expiry_date - CURRENT_DATE)::INTEGER as days_until_expiry
      FROM licenses l 
      LEFT JOIN vehicles v ON l.vehicle_id = v.id 
      ORDER BY l.expiry_date ASC
    `);

    // ط±ط®طµ ط§ظ„ط³ط§ط¦ظ‚ظٹظ†
    const driverLicenses = await query(`
      SELECT 
        d.id,
        d.id as driver_id,
        d.name as driver_name,
        d.phone as driver_phone,
        d.license_number,
        d.license_expiry as expiry_date,
        'driver' as category,
        'ظ‚ظٹط§ط¯ط©' as license_type,
        CASE 
          WHEN d.license_expiry < CURRENT_DATE THEN 'expired'
          WHEN d.license_expiry <= CURRENT_DATE + INTERVAL '7 days' THEN 'urgent'
          WHEN d.license_expiry <= CURRENT_DATE + INTERVAL '30 days' THEN 'warning'
          ELSE 'active'
        END as computed_status,
        (d.license_expiry - CURRENT_DATE)::INTEGER as days_until_expiry
      FROM drivers d 
      WHERE d.license_number IS NOT NULL AND d.license_number != ''
      ORDER BY d.license_expiry ASC
    `);

    res.json({ driverLicenses: driverLicenses.rows, vehicleLicenses: vehicleLicenses.rows });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„ط±ط®طµ', error: error.message });
  }
});

app.post('/api/licenses', auth, async (req, res) => {
  try {
    const { vehicle_id, license_type, license_number, issue_date, expiry_date, status } = req.body;

    const result = await query(`
      INSERT INTO licenses (vehicle_id, license_type, license_number, issue_date, expiry_date, status)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id
    `, [vehicle_id, license_type, license_number, issue_date, expiry_date, status || 'active']);

    res.status(201).json({ message: 'طھظ… ط¥ط¶ط§ظپط© ط§ظ„ط±ط®طµط© ط¨ظ†ط¬ط§ط­', id: result.rows[0].id });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¥ط¶ط§ظپط© ط§ظ„ط±ط®طµط©', error: error.message });
  }
});

app.put('/api/licenses/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { category, driver_id, vehicle_id, license_type, license_number, issue_date, expiry_date, issuing_authority, notes, status } = req.body;

    // ط§ظ„طھط­ظ‚ظ‚ ظ…ظ† طµط­ط© ID
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({ message: 'ظ…ط¹ط±ظپ ط§ظ„ط±ط®طµط© ط؛ظٹط± طµط§ظ„ط­' });
    }

    // ط§ظ„طھط­ظ‚ظ‚ ظ…ظ† ط§ظ„ط¨ظٹط§ظ†ط§طھ ط§ظ„ظ…ط·ظ„ظˆط¨ط©
    if (!license_number || !expiry_date) {
      return res.status(400).json({ message: 'ط±ظ‚ظ… ط§ظ„ط±ط®طµط© ظˆطھط§ط±ظٹط® ط§ظ„ط§ظ†طھظ‡ط§ط، ظ…ط·ظ„ظˆط¨ط§ظ†' });
    }

    // طھط­ط¯ظٹط¯ ظ†ظˆط¹ ط§ظ„ط±ط®طµط© (ط³ط§ط¦ظ‚ ط£ظˆ ظ…ط±ظƒط¨ط©)
    if (category === 'driver' || driver_id) {
      // طھط­ط¯ظٹط« ط±ط®طµط© ط§ظ„ط³ط§ط¦ظ‚ ظپظٹ ط¬ط¯ظˆظ„ ط§ظ„ط³ط§ط¦ظ‚ظٹظ†
      if (!driver_id) {
        return res.status(400).json({ message: 'ظ…ط¹ط±ظپ ط§ظ„ط³ط§ط¦ظ‚ ظ…ط·ظ„ظˆط¨' });
      }

      await query(`
        UPDATE drivers 
        SET license_number = $1, license_expiry = $2, updated_at = CURRENT_TIMESTAMP
        WHERE id = $3
      `, [license_number, expiry_date, driver_id]);

      res.json({ message: 'طھظ… طھط­ط¯ظٹط« ط±ط®طµط© ط§ظ„ط³ط§ط¦ظ‚ ط¨ظ†ط¬ط§ط­' });
    } else {
      // طھط­ط¯ظٹط« ط±ط®طµط© ط§ظ„ظ…ط±ظƒط¨ط©
      await query(`
        UPDATE licenses 
        SET vehicle_id = $1, license_type = $2, license_number = $3, issue_date = $4, expiry_date = $5, status = $6, updated_at = CURRENT_TIMESTAMP
        WHERE id = $7
      `, [vehicle_id, license_type, license_number, issue_date, expiry_date, status || 'active', parseInt(id)]);

      res.json({ message: 'طھظ… طھط­ط¯ظٹط« ط±ط®طµط© ط§ظ„ظ…ط±ظƒط¨ط© ط¨ظ†ط¬ط§ط­' });
    }
  } catch (error) {
    console.error('ط®ط·ط£ ظپظٹ طھط­ط¯ظٹط« ط§ظ„ط±ط®طµط©:', error);
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھط­ط¯ظٹط« ط§ظ„ط±ط®طµط©', error: error.message });
  }
});

app.delete('/api/licenses/:id', auth, async (req, res) => {
  try {
    await query('DELETE FROM licenses WHERE id = $1', [req.params.id]);
    res.json({ message: 'طھظ… ط­ط°ظپ ط§ظ„ط±ط®طµط© ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„ط±ط®طµط©', error: error.message });
  }
});

// ط¥ط­طµط§ط¦ظٹط§طھ ط§ظ„ط±ط®طµ
app.get('/api/licenses/stats/summary', auth, async (req, res) => {
  try {
    // ط¥ط­طµط§ط¦ظٹط§طھ ط±ط®طµ ط§ظ„ظ…ط±ظƒط¨ط§طھ
    const vehicleStats = await query(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN expiry_date >= CURRENT_DATE THEN 1 END) as active,
        COUNT(CASE WHEN expiry_date >= CURRENT_DATE AND expiry_date <= CURRENT_DATE + INTERVAL '30 days' THEN 1 END) as warning,
        COUNT(CASE WHEN expiry_date >= CURRENT_DATE AND expiry_date <= CURRENT_DATE + INTERVAL '7 days' THEN 1 END) as urgent,
        COUNT(CASE WHEN expiry_date < CURRENT_DATE THEN 1 END) as expired
      FROM licenses
    `);

    // ط¥ط­طµط§ط¦ظٹط§طھ ط±ط®طµ ط§ظ„ط³ط§ط¦ظ‚ظٹظ†
    const driverStats = await query(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN license_expiry >= CURRENT_DATE THEN 1 END) as active,
        COUNT(CASE WHEN license_expiry >= CURRENT_DATE AND license_expiry <= CURRENT_DATE + INTERVAL '30 days' THEN 1 END) as warning,
        COUNT(CASE WHEN license_expiry >= CURRENT_DATE AND license_expiry <= CURRENT_DATE + INTERVAL '7 days' THEN 1 END) as urgent,
        COUNT(CASE WHEN license_expiry < CURRENT_DATE THEN 1 END) as expired
      FROM drivers WHERE license_expiry IS NOT NULL
    `);

    res.json({
      vehicle: vehicleStats.rows[0],
      driver: driverStats.rows[0]
    });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط¥ط­طµط§ط¦ظٹط§طھ ط§ظ„ط±ط®طµ', error: error.message });
  }
});

// ==================== Maintenance Routes ====================
app.get('/api/maintenance', auth, async (req, res) => {
  try {
    const result = await query(`
      SELECT m.*, v.plate_number, v.brand, v.model
      FROM maintenance m
      LEFT JOIN vehicles v ON m.vehicle_id = v.id
      ORDER BY m.date DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„طµظٹط§ظ†ط©', error: error.message });
  }
});

app.post('/api/maintenance', auth, async (req, res) => {
  try {
    const { vehicle_id, type, description, cost, date, next_maintenance_date, mileage, service_provider, status, notes } = req.body;

    const result = await query(`
      INSERT INTO maintenance (vehicle_id, type, description, cost, date, next_maintenance_date, mileage, service_provider, status, notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING id
    `, [vehicle_id, type, description, cost, date, next_maintenance_date || null, mileage, service_provider, status || 'completed', notes]);

    res.status(201).json({ message: 'طھظ… ط¥ط¶ط§ظپط© ط§ظ„طµظٹط§ظ†ط© ط¨ظ†ط¬ط§ط­', id: result.rows[0].id });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¥ط¶ط§ظپط© ط§ظ„طµظٹط§ظ†ط©', error: error.message });
  }
});

app.put('/api/maintenance/:id', auth, async (req, res) => {
  try {
    const { vehicle_id, type, description, cost, date, next_maintenance_date, mileage, service_provider, status, notes } = req.body;

    await query(`
      UPDATE maintenance SET vehicle_id=$1, type=$2, description=$3, cost=$4, date=$5, next_maintenance_date=$6, mileage=$7, service_provider=$8, status=$9, notes=$10, updated_at=CURRENT_TIMESTAMP
      WHERE id=$11
    `, [vehicle_id, type, description, cost, date, next_maintenance_date || null, mileage, service_provider, status, notes, req.params.id]);

    res.json({ message: 'طھظ… طھط­ط¯ظٹط« ط§ظ„طµظٹط§ظ†ط© ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھط­ط¯ظٹط« ط§ظ„طµظٹط§ظ†ط©', error: error.message });
  }
});

app.delete('/api/maintenance/:id', auth, async (req, res) => {
  try {
    await query('DELETE FROM maintenance WHERE id = $1', [req.params.id]);
    res.json({ message: 'طھظ… ط­ط°ظپ ط§ظ„طµظٹط§ظ†ط© ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„طµظٹط§ظ†ط©', error: error.message });
  }
});

// ط¥ط­طµط§ط¦ظٹط§طھ ط§ظ„طµظٹط§ظ†ط©
app.get('/api/maintenance/stats/summary', auth, async (req, res) => {
  try {
    const stats = await query(`
      SELECT 
        COALESCE(SUM(cost), 0) as total_cost,
        COUNT(*) as total_count,
        COUNT(CASE WHEN next_maintenance_date IS NOT NULL AND next_maintenance_date >= CURRENT_DATE AND next_maintenance_date <= CURRENT_DATE + INTERVAL '30 days' THEN 1 END) as upcoming_count,
        COUNT(CASE WHEN next_maintenance_date IS NOT NULL AND next_maintenance_date < CURRENT_DATE THEN 1 END) as overdue_count
      FROM maintenance
    `);

    const byType = await query(`
      SELECT type as maintenance_type, COUNT(*) as count, COALESCE(SUM(cost), 0) as total_cost
      FROM maintenance 
      GROUP BY type 
      ORDER BY count DESC
    `);

    res.json({
      ...stats.rows[0],
      byType: byType.rows
    });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط¥ط­طµط§ط¦ظٹط§طھ ط§ظ„طµظٹط§ظ†ط©', error: error.message });
  }
});

// طھظ†ط¨ظٹظ‡ط§طھ ط§ظ„طµظٹط§ظ†ط© ط§ظ„ظ‚ط§ط¯ظ…ط©
app.get('/api/maintenance/alerts/upcoming', auth, async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const result = await query(`
      SELECT m.*, v.plate_number, v.brand, v.model
      FROM maintenance m
      LEFT JOIN vehicles v ON m.vehicle_id = v.id
      WHERE m.next_maintenance_date IS NOT NULL 
        AND m.next_maintenance_date >= CURRENT_DATE 
        AND m.next_maintenance_date <= CURRENT_DATE + INTERVAL '${days} days'
      ORDER BY m.next_maintenance_date ASC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ طھظ†ط¨ظٹظ‡ط§طھ ط§ظ„طµظٹط§ظ†ط©', error: error.message });
  }
});

// طھظ†ط¨ظٹظ‡ط§طھ ط§ظ„طµظٹط§ظ†ط© ط§ظ„ظ…طھط£ط®ط±ط©
app.get('/api/maintenance/alerts/overdue', auth, async (req, res) => {
  try {
    const result = await query(`
      SELECT m.*, v.plate_number, v.brand, v.model
      FROM maintenance m
      LEFT JOIN vehicles v ON m.vehicle_id = v.id
      WHERE m.next_maintenance_date IS NOT NULL 
        AND m.next_maintenance_date < CURRENT_DATE
      ORDER BY m.next_maintenance_date ASC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„طµظٹط§ظ†ط© ط§ظ„ظ…طھط£ط®ط±ط©', error: error.message });
  }
});


// ==================== Expenses Routes ====================
app.get('/api/expenses', auth, async (req, res) => {
  try {
    const result = await query(`
      SELECT e.*, v.plate_number, v.brand, v.model, d.name as driver_name
      FROM expenses e
      LEFT JOIN vehicles v ON e.vehicle_id = v.id
      LEFT JOIN drivers d ON e.driver_id = d.id
      ORDER BY e.expense_date DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„ظ…طµط±ظˆظپط§طھ', error: error.message });
  }
});

app.post('/api/expenses', auth, async (req, res) => {
  try {
    const { vehicle_id, driver_id, category, description, amount, expense_date, receipt_number, notes } = req.body;

    const result = await query(`
      INSERT INTO expenses (vehicle_id, driver_id, category, description, amount, expense_date, receipt_number, notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id
    `, [vehicle_id || null, driver_id || null, category, description, amount, expense_date, receipt_number, notes]);

    res.status(201).json({ message: 'طھظ… ط¥ط¶ط§ظپط© ط§ظ„ظ…طµط±ظˆظپ ط¨ظ†ط¬ط§ط­', id: result.rows[0].id });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¥ط¶ط§ظپط© ط§ظ„ظ…طµط±ظˆظپ', error: error.message });
  }
});

app.put('/api/expenses/:id', auth, async (req, res) => {
  try {
    const { vehicle_id, driver_id, category, description, amount, expense_date, receipt_number, notes } = req.body;

    await query(`
      UPDATE expenses SET vehicle_id=$1, driver_id=$2, category=$3, description=$4, amount=$5, expense_date=$6, receipt_number=$7, notes=$8, updated_at=CURRENT_TIMESTAMP
      WHERE id=$9
    `, [vehicle_id || null, driver_id || null, category, description, amount, expense_date, receipt_number, notes, req.params.id]);

    res.json({ message: 'طھظ… طھط­ط¯ظٹط« ط§ظ„ظ…طµط±ظˆظپ ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھط­ط¯ظٹط« ط§ظ„ظ…طµط±ظˆظپ', error: error.message });
  }
});

app.delete('/api/expenses/:id', auth, async (req, res) => {
  try {
    await query('DELETE FROM expenses WHERE id = $1', [req.params.id]);
    res.json({ message: 'طھظ… ط­ط°ظپ ط§ظ„ظ…طµط±ظˆظپ ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„ظ…طµط±ظˆظپ', error: error.message });
  }
});

// ط¥ط­طµط§ط¦ظٹط§طھ ط§ظ„ظ…طµط±ظˆظپط§طھ
app.get('/api/expenses/stats/summary', auth, async (req, res) => {
  try {
    const stats = await query(`
      SELECT 
        COALESCE(SUM(amount), 0) as total,
        COUNT(*) as count,
        COALESCE(AVG(amount), 0) as average
      FROM expenses
    `);

    const byCategory = await query(`
      SELECT category, COALESCE(SUM(amount), 0) as total, COUNT(*) as count
      FROM expenses
      GROUP BY category
      ORDER BY total DESC
    `);

    const thisMonth = await query(`
      SELECT COALESCE(SUM(amount), 0) as total
      FROM expenses
      WHERE expense_date >= DATE_TRUNC('month', CURRENT_DATE)
    `);

    res.json({
      total: parseFloat(stats.rows[0].total) || 0,
      count: parseInt(stats.rows[0].count) || 0,
      average: parseFloat(stats.rows[0].average) || 0,
      thisMonth: parseFloat(thisMonth.rows[0].total) || 0,
      byCategory: byCategory.rows
    });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط¥ط­طµط§ط¦ظٹط§طھ ط§ظ„ظ…طµط±ظˆظپط§طھ', error: error.message });
  }
});

// ==================== Payments Routes ====================
app.get('/api/payments', auth, async (req, res) => {
  try {
    const result = await query(`
      SELECT p.*, d.name as driver_name, v.plate_number
      FROM payments p
      LEFT JOIN drivers d ON p.driver_id = d.id
      LEFT JOIN vehicles v ON p.vehicle_id = v.id
      ORDER BY p.payment_date DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„ظ…ط¯ظپظˆط¹ط§طھ', error: error.message });
  }
});

app.post('/api/payments', auth, async (req, res) => {
  try {
    const { driver_id, vehicle_id, debt_id, ownership_id, amount, payment_date, payment_type, status, source_type, notes } = req.body;

    const result = await query(`
      INSERT INTO payments (driver_id, vehicle_id, debt_id, ownership_id, amount, payment_date, payment_type, status, source_type, notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING id
    `, [driver_id || null, vehicle_id || null, debt_id || null, ownership_id || null, amount, payment_date, payment_type, status || 'paid', source_type, notes]);

    res.status(201).json({ message: 'طھظ… ط¥ط¶ط§ظپط© ط§ظ„ط¯ظپط¹ط© ط¨ظ†ط¬ط§ط­', id: result.rows[0].id });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¥ط¶ط§ظپط© ط§ظ„ط¯ظپط¹ط©', error: error.message });
  }
});

app.delete('/api/payments/:id', auth, async (req, res) => {
  try {
    await query('DELETE FROM payments WHERE id = $1', [req.params.id]);
    res.json({ message: 'طھظ… ط­ط°ظپ ط§ظ„ط¯ظپط¹ط© ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„ط¯ظپط¹ط©', error: error.message });
  }
});

// ==================== Debts Routes ====================
app.get('/api/debts', auth, async (req, res) => {
  try {
    const result = await query(`
      SELECT d.*, dr.name as driver_name, v.plate_number
      FROM debts d
      LEFT JOIN drivers dr ON d.driver_id = dr.id
      LEFT JOIN vehicles v ON d.vehicle_id = v.id
      ORDER BY d.created_at DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„ط¯ظٹظˆظ†', error: error.message });
  }
});

app.post('/api/debts', auth, async (req, res) => {
  try {
    const { driver_id, vehicle_id, debt_type, description, total_amount, due_date, notes } = req.body;

    const result = await query(`
      INSERT INTO debts (driver_id, vehicle_id, debt_type, description, total_amount, remaining_amount, due_date, notes)
      VALUES ($1, $2, $3, $4, $5, $5, $6, $7)
      RETURNING id
    `, [driver_id, vehicle_id || null, debt_type, description, total_amount, due_date || null, notes]);

    res.status(201).json({ message: 'طھظ… ط¥ط¶ط§ظپط© ط§ظ„ط¯ظٹظ† ط¨ظ†ط¬ط§ط­', id: result.rows[0].id });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¥ط¶ط§ظپط© ط§ظ„ط¯ظٹظ†', error: error.message });
  }
});

app.put('/api/debts/:id', auth, async (req, res) => {
  try {
    const { driver_id, vehicle_id, debt_type, description, total_amount, paid_amount, due_date, status, notes } = req.body;
    const remaining = total_amount - (paid_amount || 0);

    await query(`
      UPDATE debts SET driver_id=$1, vehicle_id=$2, debt_type=$3, description=$4, total_amount=$5, paid_amount=$6, remaining_amount=$7, due_date=$8, status=$9, notes=$10, updated_at=CURRENT_TIMESTAMP
      WHERE id=$11
    `, [driver_id, vehicle_id || null, debt_type, description, total_amount, paid_amount || 0, remaining, due_date || null, status, notes, req.params.id]);

    res.json({ message: 'طھظ… طھط­ط¯ظٹط« ط§ظ„ط¯ظٹظ† ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھط­ط¯ظٹط« ط§ظ„ط¯ظٹظ†', error: error.message });
  }
});

app.delete('/api/debts/:id', auth, async (req, res) => {
  try {
    await query('DELETE FROM debts WHERE id = $1', [req.params.id]);
    res.json({ message: 'طھظ… ط­ط°ظپ ط§ظ„ط¯ظٹظ† ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„ط¯ظٹظ†', error: error.message });
  }
});

// ط¯ظپط¹ ط¹ظ„ظ‰ ط¯ظٹظ†
app.post('/api/debts/:id/pay', auth, async (req, res) => {
  try {
    const { amount, payment_method, notes } = req.body;
    const debtResult = await query('SELECT * FROM debts WHERE id = $1', [req.params.id]);

    if (debtResult.rows.length === 0) {
      return res.status(404).json({ message: 'ط§ظ„ط¯ظٹظ† ط؛ظٹط± ظ…ظˆط¬ظˆط¯' });
    }

    const debt = debtResult.rows[0];
    const newPaidAmount = parseFloat(debt.paid_amount || 0) + parseFloat(amount);
    const newRemaining = parseFloat(debt.total_amount) - newPaidAmount;
    const newStatus = newRemaining <= 0 ? 'paid' : 'partial';

    await query(`
      UPDATE debts SET paid_amount=$1, remaining_amount=$2, status=$3, updated_at=CURRENT_TIMESTAMP WHERE id=$4
    `, [newPaidAmount, Math.max(0, newRemaining), newStatus, req.params.id]);

    await query(`
      INSERT INTO payments (driver_id, amount, payment_date, payment_type, status, source_type, notes)
      VALUES ($1, $2, CURRENT_DATE, $3, 'paid', 'debt', $4)
    `, [debt.driver_id, amount, payment_method || 'cash', notes || 'ط¯ظپط¹ط© ط¹ظ„ظ‰ ط¯ظٹظ†']);

    res.json({ message: 'طھظ… طھط³ط¬ظٹظ„ ط§ظ„ط¯ظپط¹ط© ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھط³ط¬ظٹظ„ ط§ظ„ط¯ظپط¹ط©', error: error.message });
  }
});

// طھظ†ط¨ظٹظ‡ط§طھ ط§ظ„ط¯ظٹظˆظ†
app.get('/api/debts/alerts', auth, async (req, res) => {
  try {
    const result = await query(`
      SELECT d.*, dr.name as driver_name, v.plate_number
      FROM debts d
      LEFT JOIN drivers dr ON d.driver_id = dr.id
      LEFT JOIN vehicles v ON d.vehicle_id = v.id
      WHERE d.status != 'paid' 
        AND (d.due_date IS NULL OR d.due_date <= CURRENT_DATE + INTERVAL '30 days')
      ORDER BY d.due_date ASC NULLS LAST
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ طھظ†ط¨ظٹظ‡ط§طھ ط§ظ„ط¯ظٹظˆظ†', error: error.message });
  }
});

// ==================== Notifications Routes ====================
app.get('/api/notifications', auth, async (req, res) => {
  try {
    const result = await query(`
      SELECT * FROM notifications 
      ORDER BY created_at DESC 
      LIMIT 100
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„ط¥ط´ط¹ط§ط±ط§طھ', error: error.message });
  }
});

// طھظˆظ„ظٹط¯ ط¥ط´ط¹ط§ط±ط§طھ طھظ„ظ‚ط§ط¦ظٹط©
app.post('/api/notifications/generate', auth, async (req, res) => {
  try {
    const notifications = [];
    const today = new Date().toISOString().split('T')[0];

    // 1. ط§ظ„طھط£ظ…ظٹظ†ط§طھ ط§ظ„ظ…ظ†طھظ‡ظٹط© ط£ظˆ ظ‚ط±ظٹط¨ط© ط§ظ„ط§ظ†طھظ‡ط§ط،
    const insuranceResult = await query(`
      SELECT i.*, v.plate_number, v.brand, v.model
      FROM insurance i
      LEFT JOIN vehicles v ON i.vehicle_id = v.id
      WHERE i.end_date <= CURRENT_DATE + INTERVAL '30 days'
    `);

    for (const ins of insuranceResult.rows) {
      const daysLeft = Math.ceil((new Date(ins.end_date) - new Date()) / (1000 * 60 * 60 * 24));
      let type = 'warning';
      let title = '';

      if (daysLeft < 0) {
        type = 'error';
        title = 'âڑ ï¸ڈ طھط£ظ…ظٹظ† ظ…ظ†طھظ‡ظٹ';
      } else if (daysLeft <= 7) {
        type = 'error';
        title = 'ًں”´ طھط£ظ…ظٹظ† ظٹظ†طھظ‡ظٹ ط®ظ„ط§ظ„ ط£ظٹط§ظ…';
      } else {
        title = 'ًںں  طھط£ظ…ظٹظ† ظٹظ†طھظ‡ظٹ ظ‚ط±ظٹط¨ط§ظ‹';
      }

      notifications.push({
        title,
        message: `طھط£ظ…ظٹظ† ط§ظ„ظ…ط±ظƒط¨ط© ${ins.plate_number || ''} (${ins.brand || ''} ${ins.model || ''}) ${daysLeft < 0 ? 'ظ…ظ†طھظ‡ظٹ ظ…ظ†ط° ' + Math.abs(daysLeft) + ' ظٹظˆظ…' : 'ظٹظ†طھظ‡ظٹ ط®ظ„ط§ظ„ ' + daysLeft + ' ظٹظˆظ…'}`,
        type,
        link: '/insurance'
      });
    }

    // 2. ط§ظ„ط±ط®طµ ط§ظ„ظ…ظ†طھظ‡ظٹط© ط£ظˆ ظ‚ط±ظٹط¨ط© ط§ظ„ط§ظ†طھظ‡ط§ط،
    const licensesResult = await query(`
      SELECT l.*, v.plate_number
      FROM licenses l
      LEFT JOIN vehicles v ON l.vehicle_id = v.id
      WHERE l.expiry_date <= CURRENT_DATE + INTERVAL '30 days'
    `);

    for (const lic of licensesResult.rows) {
      const daysLeft = Math.ceil((new Date(lic.expiry_date) - new Date()) / (1000 * 60 * 60 * 24));
      let type = 'warning';
      let title = '';

      if (daysLeft < 0) {
        type = 'error';
        title = 'âڑ ï¸ڈ ط±ط®طµط© ظ…ظ†طھظ‡ظٹط©';
      } else if (daysLeft <= 7) {
        type = 'error';
        title = 'ًں”´ ط±ط®طµط© طھظ†طھظ‡ظٹ ط®ظ„ط§ظ„ ط£ظٹط§ظ…';
      } else {
        title = 'ًںں  ط±ط®طµط© طھظ†طھظ‡ظٹ ظ‚ط±ظٹط¨ط§ظ‹';
      }

      notifications.push({
        title,
        message: `ط±ط®طµط© ${lic.license_type || 'ط§ظ„ظ…ط±ظƒط¨ط©'} ${lic.plate_number || ''} ${daysLeft < 0 ? 'ظ…ظ†طھظ‡ظٹط© ظ…ظ†ط° ' + Math.abs(daysLeft) + ' ظٹظˆظ…' : 'طھظ†طھظ‡ظٹ ط®ظ„ط§ظ„ ' + daysLeft + ' ظٹظˆظ…'}`,
        type,
        link: '/licenses'
      });
    }

    // 3. ط±ط®طµ ط§ظ„ط³ط§ط¦ظ‚ظٹظ† ط§ظ„ظ…ظ†طھظ‡ظٹط©
    const driverLicensesResult = await query(`
      SELECT name, license_expiry, phone
      FROM drivers
      WHERE license_expiry IS NOT NULL 
      AND license_expiry <= CURRENT_DATE + INTERVAL '30 days'
    `);

    for (const driver of driverLicensesResult.rows) {
      const daysLeft = Math.ceil((new Date(driver.license_expiry) - new Date()) / (1000 * 60 * 60 * 24));
      let type = 'warning';
      let title = '';

      if (daysLeft < 0) {
        type = 'error';
        title = 'âڑ ï¸ڈ ط±ط®طµط© ط³ط§ط¦ظ‚ ظ…ظ†طھظ‡ظٹط©';
      } else if (daysLeft <= 7) {
        type = 'error';
        title = 'ًں”´ ط±ط®طµط© ط³ط§ط¦ظ‚ طھظ†طھظ‡ظٹ ظ‚ط±ظٹط¨ط§ظ‹';
      } else {
        title = 'ًںں  ط±ط®طµط© ط³ط§ط¦ظ‚ طھظ†طھظ‡ظٹ ظ‚ط±ظٹط¨ط§ظ‹';
      }

      notifications.push({
        title,
        message: `ط±ط®طµط© ط§ظ„ط³ط§ط¦ظ‚ ${driver.name} ${daysLeft < 0 ? 'ظ…ظ†طھظ‡ظٹط© ظ…ظ†ط° ' + Math.abs(daysLeft) + ' ظٹظˆظ…' : 'طھظ†طھظ‡ظٹ ط®ظ„ط§ظ„ ' + daysLeft + ' ظٹظˆظ…'}`,
        type,
        link: '/drivers'
      });
    }

    // 4. ط§ظ„طµظٹط§ظ†ط© ط§ظ„ظ…ط¬ط¯ظˆظ„ط©
    const maintenanceResult = await query(`
      SELECT m.*, v.plate_number, v.brand, v.model
      FROM maintenance m
      LEFT JOIN vehicles v ON m.vehicle_id = v.id
      WHERE m.next_maintenance_date IS NOT NULL 
      AND m.next_maintenance_date <= CURRENT_DATE + INTERVAL '7 days'
    `);

    for (const maint of maintenanceResult.rows) {
      const daysLeft = Math.ceil((new Date(maint.next_maintenance_date) - new Date()) / (1000 * 60 * 60 * 24));

      notifications.push({
        title: daysLeft < 0 ? 'ًں”´ طµظٹط§ظ†ط© ظ…طھط£ط®ط±ط©' : 'ًں”§ طµظٹط§ظ†ط© ظ…ط¬ط¯ظˆظ„ط©',
        message: `طµظٹط§ظ†ط© ${maint.type || ''} ظ„ظ„ظ…ط±ظƒط¨ط© ${maint.plate_number || ''} ${daysLeft < 0 ? 'ظ…طھط£ط®ط±ط© ظ…ظ†ط° ' + Math.abs(daysLeft) + ' ظٹظˆظ…' : 'ط®ظ„ط§ظ„ ' + daysLeft + ' ظٹظˆظ…'}`,
        type: daysLeft < 0 ? 'error' : 'info',
        link: '/maintenance'
      });
    }

    // 5. ط§ظ„ط¯ظٹظˆظ† ط§ظ„ظ…طھط£ط®ط±ط©
    const debtsResult = await query(`
      SELECT d.*, dr.name as driver_name
      FROM debts d
      LEFT JOIN drivers dr ON d.driver_id = dr.id
      WHERE d.status != 'paid' 
      AND d.due_date IS NOT NULL 
      AND d.due_date <= CURRENT_DATE
    `);

    for (const debt of debtsResult.rows) {
      const daysOverdue = Math.ceil((new Date() - new Date(debt.due_date)) / (1000 * 60 * 60 * 24));

      notifications.push({
        title: 'ًں’° ط¯ظٹظ† ظ…طھط£ط®ط±',
        message: `ط¯ظٹظ† ${debt.driver_name || ''} ط¨ظ‚ظٹظ…ط© ${debt.remaining_amount || debt.total_amount} ط±.ط³ ظ…طھط£ط®ط± ظ…ظ†ط° ${daysOverdue} ظٹظˆظ…`,
        type: 'error',
        link: '/debts'
      });
    }

    // 6. ط£ظ‚ط³ط§ط· ط§ظ„طھظ…ظ„ظٹظƒ ط§ظ„ظ…طھط£ط®ط±ط©
    const ownershipResult = await query(`
      SELECT o.*, d.name as driver_name, v.plate_number
      FROM ownership_vehicles o
      LEFT JOIN drivers d ON o.driver_id = d.id
      LEFT JOIN vehicles v ON o.vehicle_id = v.id
      WHERE o.status = 'active' AND o.remaining_amount > 0
    `);

    for (const own of ownershipResult.rows) {
      if (own.remaining_amount > 0) {
        notifications.push({
          title: 'ًں“‹ ظ‚ط³ط· طھظ…ظ„ظٹظƒ ظ…ط³طھط­ظ‚',
          message: `ظ‚ط³ط· طھظ…ظ„ظٹظƒ ${own.driver_name || ''} ظ„ظ„ظ…ط±ظƒط¨ط© ${own.plate_number || ''} - ط§ظ„ظ…طھط¨ظ‚ظٹ: ${own.remaining_amount} ط±.ط³`,
          type: 'warning',
          link: '/ownership-vehicles'
        });
      }
    }

    // ط­ط°ظپ ط§ظ„ط¥ط´ط¹ط§ط±ط§طھ ط§ظ„ظ‚ط¯ظٹظ…ط© ط§ظ„ظ…ط´ط§ط¨ظ‡ط© ظˆط¥ط¶ط§ظپط© ط§ظ„ط¬ط¯ظٹط¯ط©
    if (notifications.length > 0) {
      // ط­ط°ظپ ط¥ط´ط¹ط§ط±ط§طھ ط§ظ„ظٹظˆظ… ط§ظ„ط³ط§ط¨ظ‚ط© ظ…ظ† ظ†ظپط³ ط§ظ„ظ†ظˆط¹
      await query(`DELETE FROM notifications WHERE created_at >= CURRENT_DATE`);

      // ط¥ط¶ط§ظپط© ط§ظ„ط¥ط´ط¹ط§ط±ط§طھ ط§ظ„ط¬ط¯ظٹط¯ط©
      for (const notif of notifications) {
        await query(`
          INSERT INTO notifications (title, message, type, is_read, created_at)
          VALUES ($1, $2, $3, false, CURRENT_TIMESTAMP)
        `, [notif.title, notif.message, notif.type]);
      }
    }

    res.json({
      message: `طھظ… طھظˆظ„ظٹط¯ ${notifications.length} ط¥ط´ط¹ط§ط±`,
      count: notifications.length,
      notifications
    });
  } catch (error) {
    console.error('ط®ط·ط£ ظپظٹ طھظˆظ„ظٹط¯ ط§ظ„ط¥ط´ط¹ط§ط±ط§طھ:', error);
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھظˆظ„ظٹط¯ ط§ظ„ط¥ط´ط¹ط§ط±ط§طھ', error: error.message });
  }
});

app.put('/api/notifications/:id/read', auth, async (req, res) => {
  try {
    await query('UPDATE notifications SET is_read = true WHERE id = $1', [req.params.id]);
    res.json({ message: 'طھظ… طھط­ط¯ظٹط« ط§ظ„ط¥ط´ط¹ط§ط±' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھط­ط¯ظٹط« ط§ظ„ط¥ط´ط¹ط§ط±', error: error.message });
  }
});

app.put('/api/notifications/mark-all-read', auth, async (req, res) => {
  try {
    await query('UPDATE notifications SET is_read = true WHERE is_read = false');
    res.json({ message: 'طھظ… طھط­ط¯ظٹط« ط¬ظ…ظٹط¹ ط§ظ„ط¥ط´ط¹ط§ط±ط§طھ' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھط­ط¯ظٹط« ط§ظ„ط¥ط´ط¹ط§ط±ط§طھ', error: error.message });
  }
});

app.delete('/api/notifications/clear/read', auth, async (req, res) => {
  try {
    await query('DELETE FROM notifications WHERE is_read = true');
    res.json({ message: 'طھظ… ط­ط°ظپ ط§ظ„ط¥ط´ط¹ط§ط±ط§طھ ط§ظ„ظ…ظ‚ط±ظˆط،ط©' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„ط¥ط´ط¹ط§ط±ط§طھ', error: error.message });
  }
});

app.delete('/api/notifications/:id', auth, async (req, res) => {
  try {
    await query('DELETE FROM notifications WHERE id = $1', [req.params.id]);
    res.json({ message: 'طھظ… ط­ط°ظپ ط§ظ„ط¥ط´ط¹ط§ط±' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„ط¥ط´ط¹ط§ط±', error: error.message });
  }
});


// ==================== Accidents Routes ====================
app.get('/api/accidents', auth, async (req, res) => {
  try {
    const result = await query(`
      SELECT a.*, v.plate_number, v.brand, v.model, d.name as driver_name
      FROM accidents a
      LEFT JOIN vehicles v ON a.vehicle_id = v.id
      LEFT JOIN drivers d ON a.driver_id = d.id
      ORDER BY a.accident_date DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„ط­ظˆط§ط¯ط«', error: error.message });
  }
});

app.post('/api/accidents', auth, async (req, res) => {
  try {
    const {
      vehicle_id, driver_id, accident_date, accident_time, location, description,
      damage_description, estimated_cost, insurance_claim_number, police_report_number,
      fault_party, injuries, witnesses, status, notes
    } = req.body;

    const result = await query(`
      INSERT INTO accidents (
        vehicle_id, driver_id, accident_date, accident_time, location, description,
        damage_description, estimated_cost, insurance_claim_number, police_report_number,
        fault_party, injuries, witnesses, status, notes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
      RETURNING id
    `, [
      vehicle_id || null, driver_id || null, accident_date, accident_time || null, location, description,
      damage_description, estimated_cost, insurance_claim_number, police_report_number,
      fault_party, injuries, witnesses, status || 'reported', notes
    ]);

    res.status(201).json({ message: 'طھظ… ط¥ط¶ط§ظپط© ط§ظ„ط­ط§ط¯ط« ط¨ظ†ط¬ط§ط­', id: result.rows[0].id });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¥ط¶ط§ظپط© ط§ظ„ط­ط§ط¯ط«', error: error.message });
  }
});

app.put('/api/accidents/:id', auth, async (req, res) => {
  try {
    const {
      vehicle_id, driver_id, accident_date, accident_time, location, description,
      damage_description, estimated_cost, actual_cost, insurance_claim_number, insurance_status,
      police_report_number, fault_party, injuries, witnesses, status, notes
    } = req.body;

    await query(`
      UPDATE accidents SET 
        vehicle_id=$1, driver_id=$2, accident_date=$3, accident_time=$4, location=$5, description=$6,
        damage_description=$7, estimated_cost=$8, actual_cost=$9, insurance_claim_number=$10, insurance_status=$11,
        police_report_number=$12, fault_party=$13, injuries=$14, witnesses=$15, status=$16, notes=$17, updated_at=CURRENT_TIMESTAMP
      WHERE id=$18
    `, [
      vehicle_id || null, driver_id || null, accident_date, accident_time || null, location, description,
      damage_description, estimated_cost, actual_cost, insurance_claim_number, insurance_status,
      police_report_number, fault_party, injuries, witnesses, status, notes, req.params.id
    ]);

    res.json({ message: 'طھظ… طھط­ط¯ظٹط« ط§ظ„ط­ط§ط¯ط« ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھط­ط¯ظٹط« ط§ظ„ط­ط§ط¯ط«', error: error.message });
  }
});

app.delete('/api/accidents/:id', auth, async (req, res) => {
  try {
    await query('DELETE FROM accidents WHERE id = $1', [req.params.id]);
    res.json({ message: 'طھظ… ط­ط°ظپ ط§ظ„ط­ط§ط¯ط« ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„ط­ط§ط¯ط«', error: error.message });
  }
});

// ط¥ط­طµط§ط¦ظٹط§طھ ط§ظ„ط­ظˆط§ط¯ط«
app.get('/api/accidents-stats', auth, async (req, res) => {
  try {
    const stats = await query(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'reported' THEN 1 END) as reported,
        COUNT(CASE WHEN status = 'investigating' THEN 1 END) as investigating,
        COUNT(CASE WHEN status = 'resolved' THEN 1 END) as resolved,
        COUNT(CASE WHEN status = 'closed' THEN 1 END) as closed,
        COALESCE(SUM(estimated_cost), 0) as total_estimated_cost,
        COALESCE(SUM(actual_cost), 0) as total_actual_cost
      FROM accidents
    `);

    const thisMonth = await query(`
      SELECT COUNT(*) as count
      FROM accidents
      WHERE accident_date >= DATE_TRUNC('month', CURRENT_DATE)
    `);

    res.json({
      ...stats.rows[0],
      thisMonth: parseInt(thisMonth.rows[0].count) || 0
    });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط¥ط­طµط§ط¦ظٹط§طھ ط§ظ„ط­ظˆط§ط¯ط«', error: error.message });
  }
});

// ==================== Violations Routes ====================
app.get('/api/violations', auth, async (req, res) => {
  try {
    const result = await query(`
      SELECT vl.*, v.plate_number, v.brand, v.model, d.name as driver_name
      FROM violations vl
      LEFT JOIN vehicles v ON vl.vehicle_id = v.id
      LEFT JOIN drivers d ON vl.driver_id = d.id
      ORDER BY vl.violation_date DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„ظ…ط®ط§ظ„ظپط§طھ', error: error.message });
  }
});

app.post('/api/violations', auth, async (req, res) => {
  try {
    const { vehicle_id, driver_id, violation_type, violation_date, location, fine_amount, due_date, reference_number, notes } = req.body;

    const result = await query(`
      INSERT INTO violations (vehicle_id, driver_id, violation_type, violation_date, location, fine_amount, due_date, reference_number, notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id
    `, [vehicle_id || null, driver_id || null, violation_type, violation_date, location, fine_amount, due_date || null, reference_number, notes]);

    res.status(201).json({ message: 'طھظ… ط¥ط¶ط§ظپط© ط§ظ„ظ…ط®ط§ظ„ظپط© ط¨ظ†ط¬ط§ط­', id: result.rows[0].id });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¥ط¶ط§ظپط© ط§ظ„ظ…ط®ط§ظ„ظپط©', error: error.message });
  }
});

app.delete('/api/violations/:id', auth, async (req, res) => {
  try {
    await query('DELETE FROM violations WHERE id = $1', [req.params.id]);
    res.json({ message: 'طھظ… ط­ط°ظپ ط§ظ„ظ…ط®ط§ظ„ظپط© ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„ظ…ط®ط§ظ„ظپط©', error: error.message });
  }
});

// ==================== Ownership Routes ====================
app.get('/api/ownership', auth, async (req, res) => {
  try {
    const result = await query(`
      SELECT o.*, d.name as driver_name, v.plate_number, v.brand, v.model
      FROM ownership_vehicles o
      LEFT JOIN drivers d ON o.driver_id = d.id
      LEFT JOIN vehicles v ON o.vehicle_id = v.id
      ORDER BY o.created_at DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„طھظ…ظ„ظٹظƒ', error: error.message });
  }
});

app.post('/api/ownership', auth, async (req, res) => {
  try {
    const {
      driver_id, vehicle_id, total_price, down_payment, monthly_payment,
      start_date, end_date, contract_number, installment_period, notes
    } = req.body;

    const remaining = total_price - (down_payment || 0);

    const result = await query(`
      INSERT INTO ownership_vehicles (
        driver_id, vehicle_id, total_price, down_payment, monthly_payment, paid_amount, remaining_amount,
        start_date, end_date, contract_number, installment_period, notes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING id
    `, [
      driver_id, vehicle_id || null, total_price, down_payment || 0, monthly_payment, down_payment || 0, remaining,
      start_date, end_date || null, contract_number, installment_period || 12, notes
    ]);

    res.status(201).json({ message: 'طھظ… ط¥ط¶ط§ظپط© ط§ظ„طھظ…ظ„ظٹظƒ ط¨ظ†ط¬ط§ط­', id: result.rows[0].id });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¥ط¶ط§ظپط© ط§ظ„طھظ…ظ„ظٹظƒ', error: error.message });
  }
});

app.delete('/api/ownership/:id', auth, async (req, res) => {
  try {
    await query('DELETE FROM ownership_vehicles WHERE id = $1', [req.params.id]);
    res.json({ message: 'طھظ… ط­ط°ظپ ط§ظ„طھظ…ظ„ظٹظƒ ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„طھظ…ظ„ظٹظƒ', error: error.message });
  }
});

// ==================== Contracts Routes ====================
app.get('/api/contracts', auth, async (req, res) => {
  try {
    const result = await query(`
      SELECT c.*, d.name as driver_name, v.plate_number, v.brand, v.model
      FROM contracts c
      LEFT JOIN drivers d ON c.driver_id = d.id
      LEFT JOIN vehicles v ON c.vehicle_id = v.id
      ORDER BY c.created_at DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„ط¹ظ‚ظˆط¯', error: error.message });
  }
});

app.post('/api/contracts', auth, async (req, res) => {
  try {
    const { driver_id, vehicle_id, contract_type, contract_number, start_date, end_date, monthly_rent, deposit, terms, notes } = req.body;

    const result = await query(`
      INSERT INTO contracts (driver_id, vehicle_id, contract_type, contract_number, start_date, end_date, monthly_rent, deposit, terms, notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING id
    `, [driver_id, vehicle_id || null, contract_type, contract_number, start_date, end_date || null, monthly_rent, deposit, terms, notes]);

    res.status(201).json({ message: 'طھظ… ط¥ط¶ط§ظپط© ط§ظ„ط¹ظ‚ط¯ ط¨ظ†ط¬ط§ط­', id: result.rows[0].id });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¥ط¶ط§ظپط© ط§ظ„ط¹ظ‚ط¯', error: error.message });
  }
});

app.delete('/api/contracts/:id', auth, async (req, res) => {
  try {
    await query('DELETE FROM contracts WHERE id = $1', [req.params.id]);
    res.json({ message: 'طھظ… ط­ط°ظپ ط§ظ„ط¹ظ‚ط¯ ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„ط¹ظ‚ط¯', error: error.message });
  }
});

// ==================== Branding Settings ====================
app.get('/api/settings/branding', async (req, res) => {
  try {
    const result = await query('SELECT * FROM branding_settings LIMIT 1');
    if (result.rows.length === 0) {
      // ط¥ط±ط¬ط§ط¹ ط¥ط¹ط¯ط§ط¯ط§طھ ط§ظپطھط±ط§ط¶ظٹط©
      return res.json({
        company_name: 'ظ†ط¸ط§ظ… ط¥ط¯ط§ط±ط© ط§ظ„ط³ط§ط¦ظ‚ظٹظ†',
        company_name_en: 'Driver Management System',
        company_slogan: 'ط¥ط¯ط§ط±ط© ط§ط­طھط±ط§ظپظٹط© ظ„ط£ط³ط·ظˆظ„ظƒ',
        primary_color: '#2563eb',
        secondary_color: '#7c3aed',
        accent_color: '#10b981'
      });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching branding:', error);
    res.json({
      company_name: 'ظ†ط¸ط§ظ… ط¥ط¯ط§ط±ط© ط§ظ„ط³ط§ط¦ظ‚ظٹظ†',
      company_name_en: 'Driver Management System',
      company_slogan: 'ط¥ط¯ط§ط±ط© ط§ط­طھط±ط§ظپظٹط© ظ„ط£ط³ط·ظˆظ„ظƒ',
      primary_color: '#2563eb',
      secondary_color: '#7c3aed',
      accent_color: '#10b981'
    });
  }
});

app.put('/api/settings/branding', auth, async (req, res) => {
  try {
    const {
      company_name, company_name_en, company_slogan,
      logo, logo_dark, favicon, stamp, watermark,
      primary_color, secondary_color, accent_color,
      print_header, print_footer, show_watermark, show_stamp, watermark_opacity
    } = req.body;

    const existing = await query('SELECT id FROM branding_settings LIMIT 1');

    if (existing.rows.length === 0) {
      await query(`
        INSERT INTO branding_settings (
          company_name, company_name_en, company_slogan,
          logo, logo_dark, favicon, stamp, watermark,
          primary_color, secondary_color, accent_color,
          print_header, print_footer, show_watermark, show_stamp, watermark_opacity
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
      `, [company_name, company_name_en, company_slogan, logo, logo_dark, favicon, stamp, watermark,
        primary_color, secondary_color, accent_color, print_header, print_footer, show_watermark, show_stamp, watermark_opacity]);
    } else {
      await query(`
        UPDATE branding_settings SET
          company_name = COALESCE($1, company_name),
          company_name_en = COALESCE($2, company_name_en),
          company_slogan = COALESCE($3, company_slogan),
          logo = COALESCE($4, logo),
          logo_dark = COALESCE($5, logo_dark),
          favicon = COALESCE($6, favicon),
          stamp = COALESCE($7, stamp),
          watermark = COALESCE($8, watermark),
          primary_color = COALESCE($9, primary_color),
          secondary_color = COALESCE($10, secondary_color),
          accent_color = COALESCE($11, accent_color),
          print_header = COALESCE($12, print_header),
          print_footer = COALESCE($13, print_footer),
          show_watermark = COALESCE($14, show_watermark),
          show_stamp = COALESCE($15, show_stamp),
          watermark_opacity = COALESCE($16, watermark_opacity),
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $17
      `, [company_name, company_name_en, company_slogan, logo, logo_dark, favicon, stamp, watermark,
        primary_color, secondary_color, accent_color, print_header, print_footer, show_watermark, show_stamp, watermark_opacity, existing.rows[0].id]);
    }

    res.json({ message: 'طھظ… ط­ظپط¸ ط¥ط¹ط¯ط§ط¯ط§طھ ط§ظ„ظ‡ظˆظٹط© ط§ظ„ط¨طµط±ظٹط© ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    console.error('Error updating branding:', error);
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ظپط¸ ط§ظ„ط¥ط¹ط¯ط§ط¯ط§طھ', error: error.message });
  }
});

// ==================== Theme Settings ====================
app.get('/api/settings/theme', auth, async (req, res) => {
  try {
    const result = await query('SELECT * FROM branding_settings LIMIT 1');
    if (result.rows.length === 0) {
      return res.json({ theme: null, customThemes: [] });
    }
    res.json({
      theme: {
        primaryColor: result.rows[0].primary_color,
        secondaryColor: result.rows[0].secondary_color,
        accentColor: result.rows[0].accent_color
      },
      customThemes: []
    });
  } catch (error) {
    res.json({ theme: null, customThemes: [] });
  }
});

app.put('/api/settings/theme', auth, async (req, res) => {
  try {
    const { theme } = req.body;
    if (theme) {
      await query(`
        UPDATE branding_settings SET
          primary_color = COALESCE($1, primary_color),
          secondary_color = COALESCE($2, secondary_color),
          accent_color = COALESCE($3, accent_color),
          updated_at = CURRENT_TIMESTAMP
      `, [theme.primaryColor, theme.secondaryColor, theme.accentColor]);
    }
    res.json({ message: 'طھظ… ط­ظپط¸ ط§ظ„ط«ظٹظ… ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ظپط¸ ط§ظ„ط«ظٹظ…' });
  }
});

// ==================== System Settings ====================
app.get('/api/settings/system', auth, async (req, res) => {
  try {
    const result = await query(`SELECT * FROM settings WHERE category = 'system'`);
    const settings = {};
    result.rows.forEach(row => {
      try {
        settings[row.key] = JSON.parse(row.value);
      } catch {
        settings[row.key] = row.value;
      }
    });
    res.json(settings);
  } catch (error) {
    res.json({
      language: 'ar',
      timezone: 'Asia/Riyadh',
      currency: 'SAR',
      date_format: 'ar-SA'
    });
  }
});

// ==================== Settings Routes ====================
app.get('/api/settings', auth, async (req, res) => {
  try {
    const result = await query('SELECT * FROM settings');
    const settings = {};
    result.rows.forEach(row => {
      settings[row.key] = row.value;
    });
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„ط¥ط¹ط¯ط§ط¯ط§طھ', error: error.message });
  }
});

app.put('/api/settings', auth, async (req, res) => {
  try {
    const settings = req.body;

    for (const [key, value] of Object.entries(settings)) {
      await query(`
        INSERT INTO settings (key, value) VALUES ($1, $2)
        ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = CURRENT_TIMESTAMP
      `, [key, typeof value === 'object' ? JSON.stringify(value) : value]);
    }

    res.json({ message: 'طھظ… ط­ظپط¸ ط§ظ„ط¥ط¹ط¯ط§ط¯ط§طھ ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ظپط¸ ط§ظ„ط¥ط¹ط¯ط§ط¯ط§طھ', error: error.message });
  }
});

// ==================== Alert Settings ====================
app.get('/api/settings/alerts', auth, async (req, res) => {
  try {
    const result = await query(`SELECT * FROM settings WHERE key LIKE 'alert_%'`);
    const alerts = {
      insurance_days: 30,
      license_days: 30,
      contract_days: 30,
      maintenance_days: 30,
      payment_days: 7,
      email_enabled: false,
      sms_enabled: false,
      push_enabled: true,
      email_recipients: [],
      sms_recipients: []
    };
    result.rows.forEach(row => {
      const key = row.key.replace('alert_', '');
      try {
        alerts[key] = JSON.parse(row.value);
      } catch {
        alerts[key] = row.value;
      }
    });
    res.json(alerts);
  } catch (error) {
    res.status(500).json({ message: 'خطأ في جلب إعدادات التنبيهات', error: error.message });
  }
});

app.put('/api/settings/alerts', auth, async (req, res) => {
  try {
    const alertData = req.body;

    for (const [key, value] of Object.entries(alertData)) {
      const settingKey = `alert_${key}`;
      const settingValue = typeof value === 'object' ? JSON.stringify(value) : String(value);

      await query(`
        INSERT INTO settings (key, value, category) VALUES ($1, $2, 'alerts')
        ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = CURRENT_TIMESTAMP
      `, [settingKey, settingValue]);
    }

    res.json({ message: 'تم حفظ إعدادات التنبيهات بنجاح' });
  } catch (error) {
    res.status(500).json({ message: 'خطأ في حفظ إعدادات التنبيهات', error: error.message });
  }
});

// ==================== Payment Settings ====================
app.get('/api/settings/payments', auth, async (req, res) => {
  try {
    const result = await query(`SELECT * FROM settings WHERE key LIKE 'payment_%'`);
    const payments = {
      currency: 'SAR',
      payment_methods: ['cash', 'bank_transfer'],
      bank_name: '',
      bank_account: '',
      iban: '',
      default_payment_day: 1,
      late_fee_percentage: 0,
      grace_period_days: 3,
      auto_generate_payments: false,
      payment_reminder_days: [7, 3, 1]
    };
    result.rows.forEach(row => {
      const key = row.key.replace('payment_', '');
      try {
        payments[key] = JSON.parse(row.value);
      } catch {
        payments[key] = row.value;
      }
    });
    res.json(payments);
  } catch (error) {
    res.status(500).json({ message: 'خطأ في جلب إعدادات المدفوعات', error: error.message });
  }
});

app.put('/api/settings/payments', auth, async (req, res) => {
  try {
    const paymentData = req.body;

    for (const [key, value] of Object.entries(paymentData)) {
      const settingKey = `payment_${key}`;
      const settingValue = typeof value === 'object' ? JSON.stringify(value) : String(value);

      await query(`
        INSERT INTO settings (key, value, category) VALUES ($1, $2, 'payments')
        ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = CURRENT_TIMESTAMP
      `, [settingKey, settingValue]);
    }

    res.json({ message: 'تم حفظ إعدادات المدفوعات بنجاح' });
  } catch (error) {
    res.status(500).json({ message: 'خطأ في حفظ إعدادات المدفوعات', error: error.message });
  }
});

// ==================== Company Settings ====================
app.get('/api/settings/company', auth, async (req, res) => {
  try {
    const result = await query(`SELECT * FROM settings WHERE key LIKE 'company_%'`);
    const company = {};
    result.rows.forEach(row => {
      const key = row.key.replace('company_', '');
      try {
        company[key] = JSON.parse(row.value);
      } catch {
        company[key] = row.value;
      }
    });
    res.json(company);
  } catch (error) {
    res.status(500).json({ message: 'خطأ في جلب إعدادات الشركة', error: error.message });
  }
});

app.put('/api/settings/company', auth, async (req, res) => {
  try {
    const companyData = req.body;

    for (const [key, value] of Object.entries(companyData)) {
      const settingKey = `company_${key}`;
      const settingValue = typeof value === 'object' ? JSON.stringify(value) : value;

      await query(`
        INSERT INTO settings (key, value, category) VALUES ($1, $2, 'company')
        ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = CURRENT_TIMESTAMP
      `, [settingKey, settingValue]);
    }

    res.json({ message: 'تم حفظ إعدادات الشركة بنجاح' });
  } catch (error) {
    res.status(500).json({ message: 'خطأ في حفظ إعدادات الشركة', error: error.message });
  }
});

// ==================== Branches ====================
app.get('/api/settings/branches', auth, async (req, res) => {
  try {
    const result = await query(`SELECT value FROM settings WHERE key = 'branches'`);
    const branches = result.rows.length > 0 ? JSON.parse(result.rows[0].value || '[]') : [];
    res.json(branches);
  } catch (error) {
    res.status(500).json({ message: 'خطأ في جلب الفروع', error: error.message });
  }
});

app.put('/api/settings/branches', auth, async (req, res) => {
  try {
    const branches = req.body;

    await query(`
      INSERT INTO settings (key, value, category) VALUES ('branches', $1, 'company')
      ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = CURRENT_TIMESTAMP
    `, [JSON.stringify(branches)]);

    res.json({ message: 'طھظ… ط­ظپط¸ ط§ظ„ظپط±ظˆط¹ ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ظپط¸ ط§ظ„ظپط±ظˆط¹', error: error.message });
  }
});

// ==================== Working Hours ====================
app.get('/api/settings/working-hours', auth, async (req, res) => {
  try {
    const result = await query(`SELECT value FROM settings WHERE key = 'working_hours'`);
    const defaultHours = {
      sunday: { open: '08:00', close: '17:00', isOpen: true },
      monday: { open: '08:00', close: '17:00', isOpen: true },
      tuesday: { open: '08:00', close: '17:00', isOpen: true },
      wednesday: { open: '08:00', close: '17:00', isOpen: true },
      thursday: { open: '08:00', close: '17:00', isOpen: true },
      friday: { open: '08:00', close: '17:00', isOpen: false },
      saturday: { open: '08:00', close: '17:00', isOpen: false }
    };
    const hours = result.rows.length > 0 ? JSON.parse(result.rows[0].value) : defaultHours;
    res.json(hours);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط³ط§ط¹ط§طھ ط§ظ„ط¹ظ…ظ„', error: error.message });
  }
});

app.put('/api/settings/working-hours', auth, async (req, res) => {
  try {
    const hours = req.body;

    await query(`
      INSERT INTO settings (key, value, category) VALUES ('working_hours', $1, 'company')
      ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = CURRENT_TIMESTAMP
    `, [JSON.stringify(hours)]);

    res.json({ message: 'تم حفظ ساعات العمل بنجاح' });
  } catch (error) {
    res.status(500).json({ message: 'خطأ في حفظ ساعات العمل', error: error.message });
  }
});

// ==================== User Account Stats ====================
app.get('/api/settings/account-stats', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    
    // جلب بيانات المستخدم
    const userResult = await query('SELECT * FROM users WHERE id = $1', [userId]);
    const user = userResult.rows[0] || {};
    
    // عدد مرات الدخول
    const loginCountResult = await query(
      `SELECT COUNT(*) as count FROM activity_log WHERE user_id = $1 AND action = 'login'`,
      [userId]
    );
    const loginCount = parseInt(loginCountResult.rows[0]?.count || 0);
    
    // آخر دخول
    const lastLoginResult = await query(
      `SELECT created_at FROM activity_log WHERE user_id = $1 AND action = 'login' ORDER BY created_at DESC LIMIT 1`,
      [userId]
    );
    const lastLogin = lastLoginResult.rows[0]?.created_at || new Date();
    
    // نشاط الأسبوع (آخر 7 أيام)
    const weekActivityResult = await query(`
      SELECT DATE(created_at) as date, COUNT(*) as count
      FROM activity_log
      WHERE user_id = $1 AND created_at >= CURRENT_DATE - INTERVAL '7 days'
      GROUP BY DATE(created_at)
      ORDER BY date
    `, [userId]);
    
    // نشاط الشهر (آخر 30 يوم)
    const monthActivityResult = await query(`
      SELECT DATE(created_at) as date, COUNT(*) as count
      FROM activity_log
      WHERE user_id = $1 AND created_at >= CURRENT_DATE - INTERVAL '30 days'
      GROUP BY DATE(created_at)
      ORDER BY date
    `, [userId]);
    
    // الصفحات الأكثر زيارة
    const topPagesResult = await query(`
      SELECT entity_type as page, COUNT(*) as visits
      FROM activity_log
      WHERE user_id = $1 AND action = 'view'
      GROUP BY entity_type
      ORDER BY visits DESC
      LIMIT 10
    `, [userId]);
    
    // الأجهزة المستخدمة
    const devicesResult = await query(`
      SELECT 
        COALESCE(details->>'device', 'desktop') as device,
        COUNT(*) as count
      FROM activity_log
      WHERE user_id = $1 AND action = 'login'
      GROUP BY details->>'device'
    `, [userId]);
    
    // إجمالي النشاطات
    const totalActionsResult = await query(
      `SELECT COUNT(*) as count FROM activity_log WHERE user_id = $1`,
      [userId]
    );
    
    // النشاطات حسب النوع
    const actionsByTypeResult = await query(`
      SELECT action, COUNT(*) as count
      FROM activity_log
      WHERE user_id = $1
      GROUP BY action
      ORDER BY count DESC
    `, [userId]);
    
    res.json({
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        role: user.role,
        createdAt: user.created_at,
        lastPasswordChange: user.password_changed_at
      },
      stats: {
        loginCount,
        lastLogin,
        totalActions: parseInt(totalActionsResult.rows[0]?.count || 0),
        joinDate: user.created_at
      },
      weekActivity: weekActivityResult.rows,
      monthActivity: monthActivityResult.rows,
      topPages: topPagesResult.rows,
      devices: devicesResult.rows.length > 0 ? devicesResult.rows : [
        { device: 'desktop', count: loginCount }
      ],
      actionsByType: actionsByTypeResult.rows
    });
  } catch (error) {
    console.error('Error fetching account stats:', error);
    res.status(500).json({ message: 'خطأ في جلب إحصائيات الحساب', error: error.message });
  }
});

// ==================== Activity Log ====================
app.get('/api/settings/activity-log', auth, async (req, res) => {
  try {
    const { limit = 50 } = req.query;
    const result = await query(`
      SELECT al.*, u.name as user_name, u.username
      FROM activity_log al
      LEFT JOIN users u ON al.user_id = u.id
      ORDER BY al.created_at DESC
      LIMIT $1
    `, [parseInt(limit)]);

    res.json({ logs: result.rows });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط³ط¬ظ„ ط§ظ„ظ†ط´ط§ط·ط§طھ', error: error.message });
  }
});

// طھط³ط¬ظٹظ„ ظ†ط´ط§ط· ط¬ط¯ظٹط¯
app.post('/api/settings/activity-log', auth, async (req, res) => {
  try {
    const { action, entity_type, entity_id, details } = req.body;

    await query(`
      INSERT INTO activity_log (user_id, action, entity_type, entity_id, details, ip_address)
      VALUES ($1, $2, $3, $4, $5, $6)
    `, [req.user.id, action, entity_type, entity_id, JSON.stringify(details || {}), req.ip]);

    res.json({ message: 'طھظ… طھط³ط¬ظٹظ„ ط§ظ„ظ†ط´ط§ط·' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھط³ط¬ظٹظ„ ط§ظ„ظ†ط´ط§ط·', error: error.message });
  }
});

// ==================== Profile Update ====================
app.put('/api/auth/profile', auth, async (req, res) => {
  try {
    const {
      name, username, email, phone, avatar,
      jobTitle, department, employeeId, bio, location,
      socialLinks, signature
    } = req.body;

    // ط§ظ„طھط­ظ‚ظ‚ ظ…ظ† ط¹ط¯ظ… طھظƒط±ط§ط± ط§ط³ظ… ط§ظ„ظ…ط³طھط®ط¯ظ…
    if (username) {
      const existing = await query(
        'SELECT id FROM users WHERE username = $1 AND id != $2',
        [username, req.user.id]
      );
      if (existing.rows.length > 0) {
        return res.status(400).json({ message: 'ط§ط³ظ… ط§ظ„ظ…ط³طھط®ط¯ظ… ظ…ط³طھط®ط¯ظ… ظ…ط³ط¨ظ‚ط§ظ‹' });
      }
    }

    await query(`
      UPDATE users SET 
        name = COALESCE($1, name),
        username = COALESCE($2, username),
        email = COALESCE($3, email),
        phone = COALESCE($4, phone),
        avatar = COALESCE($5, avatar),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $6
    `, [name, username, email, phone, avatar, req.user.id]);

    // ط­ظپط¸ ط§ظ„ط¨ظٹط§ظ†ط§طھ ط§ظ„ط¥ط¶ط§ظپظٹط© ظپظٹ settings
    const extraData = { jobTitle, department, employeeId, bio, location, socialLinks, signature };
    await query(`
      INSERT INTO settings (key, value, category) VALUES ($1, $2, 'user_profile')
      ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = CURRENT_TIMESTAMP
    `, [`user_profile_${req.user.id}`, JSON.stringify(extraData)]);

    // ط¬ظ„ط¨ ط§ظ„ط¨ظٹط§ظ†ط§طھ ط§ظ„ظ…ط­ط¯ط«ط©
    const userResult = await query('SELECT * FROM users WHERE id = $1', [req.user.id]);
    const user = userResult.rows[0];
    delete user.password;
    delete user.totp_secret;
    delete user.totp_temp_secret;

    res.json({
      message: 'طھظ… طھط­ط¯ظٹط« ط§ظ„ظ…ظ„ظپ ط§ظ„ط´ط®طµظٹ ط¨ظ†ط¬ط§ط­',
      user: { ...user, ...extraData }
    });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھط­ط¯ظٹط« ط§ظ„ظ…ظ„ظپ ط§ظ„ط´ط®طµظٹ', error: error.message });
  }
});

// ==================== Users Management ====================
app.get('/api/users', auth, async (req, res) => {
  try {
    const result = await query(`
      SELECT id, username, name, email, phone, role, is_active, avatar, created_at, updated_at
      FROM users
      ORDER BY created_at DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„ظ…ط³طھط®ط¯ظ…ظٹظ†', error: error.message });
  }
});

app.post('/api/users', auth, async (req, res) => {
  try {
    const { username, password, name, email, phone, role } = req.body;

    // ط§ظ„طھط­ظ‚ظ‚ ظ…ظ† ط¹ط¯ظ… طھظƒط±ط§ط± ط§ط³ظ… ط§ظ„ظ…ط³طھط®ط¯ظ…
    const existing = await query('SELECT id FROM users WHERE username = $1', [username]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ message: 'ط§ط³ظ… ط§ظ„ظ…ط³طھط®ط¯ظ… ظ…ط³طھط®ط¯ظ… ظ…ط³ط¨ظ‚ط§ظ‹' });
    }

    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await query(`
      INSERT INTO users (username, password, name, email, phone, role)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id
    `, [username, hashedPassword, name, email, phone, role || 'user']);

    res.status(201).json({ message: 'طھظ… ط¥ظ†ط´ط§ط، ط§ظ„ظ…ط³طھط®ط¯ظ… ط¨ظ†ط¬ط§ط­', id: result.rows[0].id });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¥ظ†ط´ط§ط، ط§ظ„ظ…ط³طھط®ط¯ظ…', error: error.message });
  }
});

app.put('/api/users/:id', auth, async (req, res) => {
  try {
    const { username, name, email, phone, role, is_active, password } = req.body;

    let updateQuery = `
      UPDATE users SET 
        username = COALESCE($1, username),
        name = COALESCE($2, name),
        email = COALESCE($3, email),
        phone = COALESCE($4, phone),
        role = COALESCE($5, role),
        is_active = COALESCE($6, is_active),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $7
    `;
    let params = [username, name, email, phone, role, is_active, req.params.id];

    // طھط­ط¯ظٹط« ظƒظ„ظ…ط© ط§ظ„ظ…ط±ظˆط± ط¥ط°ط§ طھظ… طھظˆظپظٹط±ظ‡ط§
    if (password) {
      const bcrypt = require('bcryptjs');
      const hashedPassword = await bcrypt.hash(password, 10);
      updateQuery = `
        UPDATE users SET 
          username = COALESCE($1, username),
          name = COALESCE($2, name),
          email = COALESCE($3, email),
          phone = COALESCE($4, phone),
          role = COALESCE($5, role),
          is_active = COALESCE($6, is_active),
          password = $8,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $7
      `;
      params.push(hashedPassword);
    }

    await query(updateQuery, params);

    res.json({ message: 'طھظ… طھط­ط¯ظٹط« ط§ظ„ظ…ط³طھط®ط¯ظ… ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھط­ط¯ظٹط« ط§ظ„ظ…ط³طھط®ط¯ظ…', error: error.message });
  }
});

app.delete('/api/users/:id', auth, async (req, res) => {
  try {
    // ظ…ظ†ط¹ ط­ط°ظپ ط§ظ„ظ…ط³طھط®ط¯ظ… ط§ظ„ط­ط§ظ„ظٹ
    if (parseInt(req.params.id) === req.user.id) {
      return res.status(400).json({ message: 'ظ„ط§ ظٹظ…ظƒظ†ظƒ ط­ط°ظپ ط­ط³ط§ط¨ظƒ ط§ظ„ط®ط§طµ' });
    }

    await query('DELETE FROM users WHERE id = $1', [req.params.id]);
    res.json({ message: 'طھظ… ط­ط°ظپ ط§ظ„ظ…ط³طھط®ط¯ظ… ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„ظ…ط³طھط®ط¯ظ…', error: error.message });
  }
});

// ==================== Reports Routes ====================
// طھظ‚ط±ظٹط± ط§ظ„ط³ط§ط¦ظ‚ظٹظ†
app.get('/api/reports/drivers', auth, async (req, res) => {
  try {
    const { status, from_date, to_date, include_stats } = req.query;
    let whereClause = '1=1';
    const params = [];
    let paramIndex = 1;

    if (status && status !== 'all') {
      whereClause += ` AND d.status = $${paramIndex++}`;
      params.push(status);
    }
    if (from_date) {
      whereClause += ` AND d.join_date >= $${paramIndex++}`;
      params.push(from_date);
    }
    if (to_date) {
      whereClause += ` AND d.join_date <= $${paramIndex++}`;
      params.push(to_date);
    }

    const drivers = await query(`
      SELECT 
        d.*,
        v.plate_number as vehicle_plate,
        v.brand as vehicle_brand,
        v.model as vehicle_model,
        (SELECT COUNT(*) FROM payments WHERE driver_id = d.id) as total_payments,
        (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE driver_id = d.id AND status = 'paid') as paid_amount,
        (SELECT COALESCE(SUM(total_amount), 0) FROM debts WHERE driver_id = d.id) as total_debt,
        (SELECT COALESCE(SUM(paid_amount), 0) FROM debts WHERE driver_id = d.id) as debt_paid
      FROM drivers d
      LEFT JOIN vehicles v ON d.vehicle_id = v.id
      WHERE ${whereClause}
      ORDER BY d.created_at DESC
    `, params);

    let stats = null;
    if (include_stats === 'true') {
      const statsResult = await query(`
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
          SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END) as inactive,
          SUM(CASE WHEN status = 'suspended' THEN 1 ELSE 0 END) as suspended
        FROM drivers d
        WHERE ${whereClause}
      `, params);
      stats = statsResult.rows[0];
    }

    res.json({ data: drivers.rows, stats, count: drivers.rows.length });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ طھظ‚ط±ظٹط± ط§ظ„ط³ط§ط¦ظ‚ظٹظ†', error: error.message });
  }
});

// طھظ‚ط±ظٹط± ط§ظ„ظ…ط±ظƒط¨ط§طھ
app.get('/api/reports/vehicles', auth, async (req, res) => {
  try {
    const { status, brand, include_stats } = req.query;
    let whereClause = '1=1';
    const params = [];
    let paramIndex = 1;

    if (status && status !== 'all') {
      whereClause += ` AND v.status = $${paramIndex++}`;
      params.push(status);
    }
    if (brand) {
      whereClause += ` AND v.brand = $${paramIndex++}`;
      params.push(brand);
    }

    const vehicles = await query(`
      SELECT 
        v.*,
        d.name as driver_name,
        d.phone as driver_phone,
        (SELECT COUNT(*) FROM maintenance WHERE vehicle_id = v.id) as maintenance_count,
        (SELECT COALESCE(SUM(cost), 0) FROM maintenance WHERE vehicle_id = v.id) as total_maintenance_cost,
        (SELECT COUNT(*) FROM insurance WHERE vehicle_id = v.id AND end_date >= CURRENT_DATE) as active_insurance
      FROM vehicles v
      LEFT JOIN drivers d ON v.assigned_driver = d.id
      WHERE ${whereClause}
      ORDER BY v.created_at DESC
    `, params);

    let stats = null;
    if (include_stats === 'true') {
      const statsResult = await query(`
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) as available,
          SUM(CASE WHEN status = 'assigned' THEN 1 ELSE 0 END) as assigned,
          SUM(CASE WHEN status = 'maintenance' THEN 1 ELSE 0 END) as in_maintenance,
          SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END) as inactive
        FROM vehicles v
        WHERE ${whereClause}
      `, params);
      stats = statsResult.rows[0];
    }

    res.json({ data: vehicles.rows, stats, count: vehicles.rows.length });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ طھظ‚ط±ظٹط± ط§ظ„ظ…ط±ظƒط¨ط§طھ', error: error.message });
  }
});

// طھظ‚ط±ظٹط± ط§ظ„ظ…ط¯ظپظˆط¹ط§طھ
app.get('/api/reports/payments', auth, async (req, res) => {
  try {
    const { status, driver_id, from_date, to_date, include_stats } = req.query;
    let whereClause = '1=1';
    const params = [];
    let paramIndex = 1;

    if (status && status !== 'all') {
      whereClause += ` AND p.status = $${paramIndex++}`;
      params.push(status);
    }
    if (driver_id) {
      whereClause += ` AND p.driver_id = $${paramIndex++}`;
      params.push(driver_id);
    }
    if (from_date) {
      whereClause += ` AND p.payment_date >= $${paramIndex++}`;
      params.push(from_date);
    }
    if (to_date) {
      whereClause += ` AND p.payment_date <= $${paramIndex++}`;
      params.push(to_date);
    }

    const payments = await query(`
      SELECT 
        p.*,
        d.name as driver_name,
        d.phone as driver_phone,
        v.plate_number as vehicle_plate
      FROM payments p
      LEFT JOIN drivers d ON p.driver_id = d.id
      LEFT JOIN vehicles v ON p.vehicle_id = v.id
      WHERE ${whereClause}
      ORDER BY p.payment_date DESC
    `, params);

    let stats = null;
    if (include_stats === 'true') {
      const statsResult = await query(`
        SELECT 
          COUNT(*) as total_count,
          COALESCE(SUM(amount), 0) as total_amount,
          COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END), 0) as paid_amount,
          COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0) as pending_amount,
          COUNT(CASE WHEN status = 'paid' THEN 1 END) as paid_count,
          COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_count
        FROM payments p
        WHERE ${whereClause}
      `, params);
      stats = statsResult.rows[0];
    }

    res.json({ data: payments.rows, stats, count: payments.rows.length });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ طھظ‚ط±ظٹط± ط§ظ„ظ…ط¯ظپظˆط¹ط§طھ', error: error.message });
  }
});

// طھظ‚ط±ظٹط± ط§ظ„ط¯ظٹظˆظ†
app.get('/api/reports/debts', auth, async (req, res) => {
  try {
    const { status, driver_id, include_stats } = req.query;
    let whereClause = '1=1';
    const params = [];
    let paramIndex = 1;

    if (status && status !== 'all') {
      whereClause += ` AND d.status = $${paramIndex++}`;
      params.push(status);
    }
    if (driver_id) {
      whereClause += ` AND d.driver_id = $${paramIndex++}`;
      params.push(driver_id);
    }

    const debts = await query(`
      SELECT 
        d.*,
        dr.name as driver_name,
        dr.phone as driver_phone,
        (d.total_amount - COALESCE(d.paid_amount, 0)) as remaining_amount
      FROM debts d
      LEFT JOIN drivers dr ON d.driver_id = dr.id
      WHERE ${whereClause}
      ORDER BY d.created_at DESC
    `, params);

    let stats = null;
    if (include_stats === 'true') {
      const statsResult = await query(`
        SELECT 
          COUNT(*) as total_count,
          COALESCE(SUM(total_amount), 0) as total_debt,
          COALESCE(SUM(paid_amount), 0) as total_paid,
          COALESCE(SUM(total_amount - COALESCE(paid_amount, 0)), 0) as total_remaining
        FROM debts d
        WHERE ${whereClause}
      `, params);
      stats = statsResult.rows[0];
    }

    res.json({ data: debts.rows, stats, count: debts.rows.length });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ طھظ‚ط±ظٹط± ط§ظ„ط¯ظٹظˆظ†', error: error.message });
  }
});

// طھظ‚ط±ظٹط± ط§ظ„طھظ…ظ„ظٹظƒ
app.get('/api/reports/ownership', auth, async (req, res) => {
  try {
    const { status, driver_id, include_stats } = req.query;
    let whereClause = '1=1';
    const params = [];
    let paramIndex = 1;

    if (status && status !== 'all') {
      whereClause += ` AND o.status = $${paramIndex++}`;
      params.push(status);
    }
    if (driver_id) {
      whereClause += ` AND o.driver_id = $${paramIndex++}`;
      params.push(driver_id);
    }

    const ownership = await query(`
      SELECT 
        o.*,
        d.name as driver_name,
        d.phone as driver_phone,
        v.plate_number as vehicle_plate,
        v.brand as vehicle_brand,
        v.model as vehicle_model,
        (o.total_price - COALESCE(o.paid_amount, 0)) as remaining_amount,
        ROUND((COALESCE(o.paid_amount, 0) * 100.0 / NULLIF(o.total_price, 0)), 2) as completion_percentage
      FROM ownership_vehicles o
      LEFT JOIN drivers d ON o.driver_id = d.id
      LEFT JOIN vehicles v ON o.vehicle_id = v.id
      WHERE ${whereClause}
      ORDER BY o.created_at DESC
    `, params);

    let stats = null;
    if (include_stats === 'true') {
      const statsResult = await query(`
        SELECT 
          COUNT(*) as total_contracts,
          COALESCE(SUM(total_price), 0) as total_value,
          COALESCE(SUM(paid_amount), 0) as total_paid,
          COALESCE(SUM(total_price - COALESCE(paid_amount, 0)), 0) as total_remaining,
          COUNT(CASE WHEN status = 'active' THEN 1 END) as active_count,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_count
        FROM ownership_vehicles o
        WHERE ${whereClause}
      `, params);
      stats = statsResult.rows[0];
    }

    res.json({ data: ownership.rows, stats, count: ownership.rows.length });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ طھظ‚ط±ظٹط± ط§ظ„طھظ…ظ„ظٹظƒ', error: error.message });
  }
});

// طھظ‚ط±ظٹط± ط§ظ„طµظٹط§ظ†ط©
app.get('/api/reports/maintenance', auth, async (req, res) => {
  try {
    const { status, vehicle_id, from_date, to_date, include_stats } = req.query;
    let whereClause = '1=1';
    const params = [];
    let paramIndex = 1;

    if (status && status !== 'all') {
      whereClause += ` AND m.status = $${paramIndex++}`;
      params.push(status);
    }
    if (vehicle_id) {
      whereClause += ` AND m.vehicle_id = $${paramIndex++}`;
      params.push(vehicle_id);
    }
    if (from_date) {
      whereClause += ` AND m.date >= $${paramIndex++}`;
      params.push(from_date);
    }
    if (to_date) {
      whereClause += ` AND m.date <= $${paramIndex++}`;
      params.push(to_date);
    }

    const maintenance = await query(`
      SELECT 
        m.*,
        v.plate_number as vehicle_plate,
        v.brand as vehicle_brand,
        v.model as vehicle_model
      FROM maintenance m
      LEFT JOIN vehicles v ON m.vehicle_id = v.id
      WHERE ${whereClause}
      ORDER BY m.date DESC
    `, params);

    let stats = null;
    if (include_stats === 'true') {
      const statsResult = await query(`
        SELECT 
          COUNT(*) as total_count,
          COALESCE(SUM(cost), 0) as total_cost,
          AVG(cost) as avg_cost,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_count,
          COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_count
        FROM maintenance m
        WHERE ${whereClause}
      `, params);
      stats = statsResult.rows[0];
    }

    res.json({ data: maintenance.rows, stats, count: maintenance.rows.length });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ طھظ‚ط±ظٹط± ط§ظ„طµظٹط§ظ†ط©', error: error.message });
  }
});

// طھظ‚ط±ظٹط± ط§ظ„طھط£ظ…ظٹظ†
app.get('/api/reports/insurance', auth, async (req, res) => {
  try {
    const { status, vehicle_id, include_stats } = req.query;
    let whereClause = '1=1';
    const params = [];
    let paramIndex = 1;

    if (status === 'active') {
      whereClause += ' AND i.end_date >= CURRENT_DATE';
    } else if (status === 'expired') {
      whereClause += ' AND i.end_date < CURRENT_DATE';
    }
    if (vehicle_id) {
      whereClause += ` AND i.vehicle_id = $${paramIndex++}`;
      params.push(vehicle_id);
    }

    const insurance = await query(`
      SELECT 
        i.*,
        v.plate_number as vehicle_plate,
        v.brand as vehicle_brand,
        v.model as vehicle_model,
        CASE WHEN i.end_date >= CURRENT_DATE THEN 'ط³ط§ط±ظٹ' ELSE 'ظ…ظ†طھظ‡ظٹ' END as status_text,
        (i.end_date - CURRENT_DATE)::INTEGER as days_remaining
      FROM insurance i
      LEFT JOIN vehicles v ON i.vehicle_id = v.id
      WHERE ${whereClause}
      ORDER BY i.end_date ASC
    `, params);

    let stats = null;
    if (include_stats === 'true') {
      const statsResult = await query(`
        SELECT 
          COUNT(*) as total_count,
          COALESCE(SUM(amount), 0) as total_amount,
          COUNT(CASE WHEN end_date >= CURRENT_DATE THEN 1 END) as active_count,
          COUNT(CASE WHEN end_date < CURRENT_DATE THEN 1 END) as expired_count,
          COUNT(CASE WHEN end_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days' THEN 1 END) as expiring_soon
        FROM insurance i
        WHERE ${whereClause}
      `, params);
      stats = statsResult.rows[0];
    }

    res.json({ data: insurance.rows, stats, count: insurance.rows.length });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ طھظ‚ط±ظٹط± ط§ظ„طھط£ظ…ظٹظ†', error: error.message });
  }
});

// طھظ‚ط±ظٹط± ط§ظ„ط±ط®طµ
app.get('/api/reports/licenses', auth, async (req, res) => {
  try {
    const { status, include_stats } = req.query;
    let whereClause = '1=1';

    if (status === 'active') {
      whereClause += ' AND l.expiry_date >= CURRENT_DATE';
    } else if (status === 'expired') {
      whereClause += ' AND l.expiry_date < CURRENT_DATE';
    }

    const licenses = await query(`
      SELECT 
        l.*,
        v.plate_number as vehicle_plate,
        CASE WHEN l.expiry_date >= CURRENT_DATE THEN 'ط³ط§ط±ظٹط©' ELSE 'ظ…ظ†طھظ‡ظٹط©' END as status_text,
        (l.expiry_date - CURRENT_DATE)::INTEGER as days_remaining
      FROM licenses l
      LEFT JOIN vehicles v ON l.vehicle_id = v.id
      WHERE ${whereClause}
      ORDER BY l.expiry_date ASC
    `);

    let stats = null;
    if (include_stats === 'true') {
      const statsResult = await query(`
        SELECT 
          COUNT(*) as total_count,
          COUNT(CASE WHEN expiry_date >= CURRENT_DATE THEN 1 END) as active_count,
          COUNT(CASE WHEN expiry_date < CURRENT_DATE THEN 1 END) as expired_count,
          COUNT(CASE WHEN expiry_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days' THEN 1 END) as expiring_soon
        FROM licenses l
        WHERE ${whereClause}
      `);
      stats = statsResult.rows[0];
    }

    res.json({ data: licenses.rows, stats, count: licenses.rows.length });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ طھظ‚ط±ظٹط± ط§ظ„ط±ط®طµ', error: error.message });
  }
});

// طھظ‚ط±ظٹط± ط§ظ„ظ…طµط±ظˆظپط§طھ
app.get('/api/reports/expenses', auth, async (req, res) => {
  try {
    const { category, vehicle_id, from_date, to_date, include_stats } = req.query;
    let whereClause = '1=1';
    const params = [];
    let paramIndex = 1;

    if (category) {
      whereClause += ` AND e.category = $${paramIndex++}`;
      params.push(category);
    }
    if (vehicle_id) {
      whereClause += ` AND e.vehicle_id = $${paramIndex++}`;
      params.push(vehicle_id);
    }
    if (from_date) {
      whereClause += ` AND e.expense_date >= $${paramIndex++}`;
      params.push(from_date);
    }
    if (to_date) {
      whereClause += ` AND e.expense_date <= $${paramIndex++}`;
      params.push(to_date);
    }

    const expenses = await query(`
      SELECT 
        e.*,
        v.plate_number as vehicle_plate
      FROM expenses e
      LEFT JOIN vehicles v ON e.vehicle_id = v.id
      WHERE ${whereClause}
      ORDER BY e.expense_date DESC
    `, params);

    let stats = null;
    if (include_stats === 'true') {
      const statsResult = await query(`
        SELECT 
          COUNT(*) as total_count,
          COALESCE(SUM(amount), 0) as total_amount,
          AVG(amount) as avg_amount
        FROM expenses e
        WHERE ${whereClause}
      `, params);
      stats = statsResult.rows[0];
    }

    res.json({ data: expenses.rows, stats, count: expenses.rows.length });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ طھظ‚ط±ظٹط± ط§ظ„ظ…طµط±ظˆظپط§طھ', error: error.message });
  }
});

// ط§ظ„طھظ‚ط±ظٹط± ط§ظ„ط´ط§ظ…ظ„
app.get('/api/reports/summary', auth, async (req, res) => {
  try {
    const driversResult = await query(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
        SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END) as inactive
      FROM drivers
    `);

    const vehiclesResult = await query(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) as available,
        SUM(CASE WHEN status = 'assigned' THEN 1 ELSE 0 END) as assigned,
        SUM(CASE WHEN status = 'maintenance' THEN 1 ELSE 0 END) as maintenance
      FROM vehicles
    `);

    const paymentsResult = await query(`
      SELECT 
        COUNT(*) as total,
        COALESCE(SUM(amount), 0) as total_amount,
        COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END), 0) as paid,
        COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0) as pending
      FROM payments
    `);

    const debtsResult = await query(`
      SELECT 
        COUNT(*) as total,
        COALESCE(SUM(total_amount), 0) as total_debt,
        COALESCE(SUM(paid_amount), 0) as paid,
        COALESCE(SUM(total_amount - COALESCE(paid_amount, 0)), 0) as remaining
      FROM debts
    `);

    const ownershipResult = await query(`
      SELECT 
        COUNT(*) as total,
        COALESCE(SUM(total_price), 0) as total_value,
        COALESCE(SUM(paid_amount), 0) as paid,
        COALESCE(SUM(total_price - COALESCE(paid_amount, 0)), 0) as remaining
      FROM ownership_vehicles
    `);

    const maintenanceResult = await query(`
      SELECT 
        COUNT(*) as total,
        COALESCE(SUM(cost), 0) as total_cost
      FROM maintenance
    `);

    const insuranceResult = await query(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN end_date >= CURRENT_DATE THEN 1 END) as active,
        COUNT(CASE WHEN end_date < CURRENT_DATE THEN 1 END) as expired,
        COUNT(CASE WHEN end_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days' THEN 1 END) as expiring_soon
      FROM insurance
    `);

    const expensesResult = await query(`
      SELECT 
        COUNT(*) as total,
        COALESCE(SUM(amount), 0) as total_amount
      FROM expenses
    `);

    res.json({
      drivers: driversResult.rows[0],
      vehicles: vehiclesResult.rows[0],
      payments: paymentsResult.rows[0],
      debts: debtsResult.rows[0],
      ownership: ownershipResult.rows[0],
      maintenance: maintenanceResult.rows[0],
      insurance: insuranceResult.rows[0],
      expenses: expensesResult.rows[0]
    });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„طھظ‚ط±ظٹط± ط§ظ„ط´ط§ظ…ظ„', error: error.message });
  }
});

// ظ‚ظˆط§ظ„ط¨ ط§ظ„طھظ‚ط§ط±ظٹط±
app.get('/api/reports/templates', auth, async (req, res) => {
  try {
    const result = await query(`
      SELECT rt.*, u.name as created_by_name
      FROM report_templates rt
      LEFT JOIN users u ON rt.created_by = u.id
      WHERE rt.is_public = true OR rt.created_by = $1
      ORDER BY rt.created_at DESC
    `, [req.user.id]);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„ظ‚ظˆط§ظ„ط¨', error: error.message });
  }
});

app.post('/api/reports/templates', auth, async (req, res) => {
  try {
    const { name, description, report_type, filters, columns, sort_by, sort_order, is_public } = req.body;
    const result = await query(`
      INSERT INTO report_templates (name, description, report_type, filters, columns, sort_by, sort_order, is_public, created_by)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id
    `, [
      name, description, report_type,
      JSON.stringify(filters || {}),
      JSON.stringify(columns || []),
      sort_by, sort_order || 'DESC',
      is_public || false, req.user.id
    ]);
    res.json({ id: result.rows[0].id, message: 'طھظ… ط­ظپط¸ ط§ظ„ظ‚ط§ظ„ط¨ ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ظپط¸ ط§ظ„ظ‚ط§ظ„ط¨', error: error.message });
  }
});

app.delete('/api/reports/templates/:id', auth, async (req, res) => {
  try {
    await query('DELETE FROM report_templates WHERE id = $1 AND created_by = $2', [req.params.id, req.user.id]);
    res.json({ message: 'طھظ… ط­ط°ظپ ط§ظ„ظ‚ط§ظ„ط¨' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„ظ‚ط§ظ„ط¨', error: error.message });
  }
});

// ط§ظ„طھظ‚ط§ط±ظٹط± ط§ظ„ظ…ط¬ط¯ظˆظ„ط©
app.get('/api/reports/scheduled', auth, async (req, res) => {
  try {
    const result = await query(`
      SELECT sr.*, u.name as created_by_name
      FROM scheduled_reports sr
      LEFT JOIN users u ON sr.created_by = u.id
      ORDER BY sr.created_at DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„طھظ‚ط§ط±ظٹط± ط§ظ„ظ…ط¬ط¯ظˆظ„ط©', error: error.message });
  }
});

app.post('/api/reports/scheduled', auth, async (req, res) => {
  try {
    const { name, report_type, schedule_type, schedule_time, recipients, export_format, filters, is_active } = req.body;
    const result = await query(`
      INSERT INTO scheduled_reports (name, report_type, schedule_type, schedule_time, recipients, export_format, filters, is_active, created_by)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id
    `, [
      name, report_type, schedule_type, schedule_time,
      JSON.stringify(recipients || []),
      export_format || 'pdf',
      JSON.stringify(filters || {}),
      is_active !== false, req.user.id
    ]);
    res.json({ id: result.rows[0].id, message: 'طھظ… ط¥ظ†ط´ط§ط، ط§ظ„طھظ‚ط±ظٹط± ط§ظ„ظ…ط¬ط¯ظˆظ„' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¥ظ†ط´ط§ط، ط§ظ„طھظ‚ط±ظٹط± ط§ظ„ظ…ط¬ط¯ظˆظ„', error: error.message });
  }
});

app.delete('/api/reports/scheduled/:id', auth, async (req, res) => {
  try {
    await query('DELETE FROM scheduled_reports WHERE id = $1', [req.params.id]);
    res.json({ message: 'طھظ… ط­ط°ظپ ط§ظ„طھظ‚ط±ظٹط± ط§ظ„ظ…ط¬ط¯ظˆظ„' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„طھظ‚ط±ظٹط± ط§ظ„ظ…ط¬ط¯ظˆظ„', error: error.message });
  }
});

// ط³ط¬ظ„ ط§ظ„طھظ‚ط§ط±ظٹط±
app.get('/api/reports/history', auth, async (req, res) => {
  try {
    const result = await query(`
      SELECT rh.*, u.name as generated_by_name
      FROM report_history rh
      LEFT JOIN users u ON rh.generated_by = u.id
      ORDER BY rh.created_at DESC
      LIMIT 100
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط³ط¬ظ„ ط§ظ„طھظ‚ط§ط±ظٹط±', error: error.message });
  }
});

app.post('/api/reports/history', auth, async (req, res) => {
  try {
    const { report_type, report_name, filters, record_count, export_format } = req.body;
    const result = await query(`
      INSERT INTO report_history (report_type, report_name, filters, record_count, export_format, generated_by)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id
    `, [report_type, report_name, JSON.stringify(filters || {}), record_count, export_format, req.user.id]);
    res.json({ id: result.rows[0].id });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ظپط¸ ط³ط¬ظ„ ط§ظ„طھظ‚ط±ظٹط±', error: error.message });
  }
});

// ==================== Settings Export/Import ====================
// طھطµط¯ظٹط± ط¬ظ…ظٹط¹ ط§ظ„ط¥ط¹ط¯ط§ط¯ط§طھ
app.get('/api/settings/export', auth, async (req, res) => {
  try {
    const result = await query('SELECT * FROM settings');
    const settings = {};
    result.rows.forEach(row => {
      try {
        settings[row.key] = JSON.parse(row.value);
      } catch {
        settings[row.key] = row.value;
      }
    });

    const exportData = {
      exported_at: new Date().toISOString(),
      exported_by: req.user.username,
      version: '1.0',
      settings
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename=settings_export.json');
    res.json(exportData);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھطµط¯ظٹط± ط§ظ„ط¥ط¹ط¯ط§ط¯ط§طھ', error: error.message });
  }
});

// ط§ط³طھظٹط±ط§ط¯ ط§ظ„ط¥ط¹ط¯ط§ط¯ط§طھ
app.post('/api/settings/import', auth, async (req, res) => {
  try {
    const { settings } = req.body;

    if (!settings || typeof settings !== 'object') {
      return res.status(400).json({ message: 'ط¨ظٹط§ظ†ط§طھ ط§ظ„ط¥ط¹ط¯ط§ط¯ط§طھ ط؛ظٹط± طµط§ظ„ط­ط©' });
    }

    let imported = 0;
    for (const [key, value] of Object.entries(settings)) {
      const settingValue = typeof value === 'object' ? JSON.stringify(value) : value;
      await query(`
        INSERT INTO settings (key, value) VALUES ($1, $2)
        ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = CURRENT_TIMESTAMP
      `, [key, settingValue]);
      imported++;
    }

    // طھط³ط¬ظٹظ„ ط§ظ„ظ†ط´ط§ط·
    await query(`
      INSERT INTO activity_log (user_id, action, entity_type, details)
      VALUES ($1, 'import_settings', 'settings', $2)
    `, [req.user.id, JSON.stringify({ count: imported })]);

    res.json({ message: `طھظ… ط§ط³طھظٹط±ط§ط¯ ${imported} ط¥ط¹ط¯ط§ط¯ ط¨ظ†ط¬ط§ط­` });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط§ط³طھظٹط±ط§ط¯ ط§ظ„ط¥ط¹ط¯ط§ط¯ط§طھ', error: error.message });
  }
});

// ==================== Print Settings ====================
// ط¬ظ„ط¨ ط¥ط¹ط¯ط§ط¯ط§طھ ط§ظ„ط·ط¨ط§ط¹ط©
app.get('/api/settings/print', auth, async (req, res) => {
  try {
    const result = await query(`SELECT value FROM settings WHERE key = 'print_settings'`);
    const defaultSettings = {
      paperSize: 'A4',
      orientation: 'portrait',
      margins: { top: 20, right: 15, bottom: 20, left: 15 },
      header: {
        enabled: true,
        showLogo: true,
        showCompanyName: true,
        showDate: true,
        height: 60
      },
      footer: {
        enabled: true,
        showPageNumber: true,
        showSignature: false,
        text: '',
        height: 40
      },
      fonts: {
        family: 'Cairo',
        titleSize: 18,
        bodySize: 12,
        headerSize: 10
      },
      colors: {
        primary: '#1e40af',
        secondary: '#64748b',
        accent: '#0ea5e9'
      },
      templates: {
        invoice: { enabled: true, columns: ['item', 'quantity', 'price', 'total'] },
        receipt: { enabled: true, showQR: true },
        contract: { enabled: true, showWatermark: false },
        report: { enabled: true, showCharts: true }
      }
    };

    const settings = result.rows.length > 0 ? JSON.parse(result.rows[0].value) : defaultSettings;
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط¥ط¹ط¯ط§ط¯ط§طھ ط§ظ„ط·ط¨ط§ط¹ط©', error: error.message });
  }
});

// ط­ظپط¸ ط¥ط¹ط¯ط§ط¯ط§طھ ط§ظ„ط·ط¨ط§ط¹ط©
app.put('/api/settings/print', auth, async (req, res) => {
  try {
    const printSettings = req.body;

    await query(`
      INSERT INTO settings (key, value, category) VALUES ('print_settings', $1, 'print')
      ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = CURRENT_TIMESTAMP
    `, [JSON.stringify(printSettings)]);

    res.json({ message: 'طھظ… ط­ظپط¸ ط¥ط¹ط¯ط§ط¯ط§طھ ط§ظ„ط·ط¨ط§ط¹ط© ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ظپط¸ ط¥ط¹ط¯ط§ط¯ط§طھ ط§ظ„ط·ط¨ط§ط¹ط©', error: error.message });
  }
});

// ==================== Branches Management ====================
// ط¬ظ„ط¨ ط§ظ„ظپط±ظˆط¹
app.get('/api/branches', auth, async (req, res) => {
  try {
    const result = await query(`SELECT value FROM settings WHERE key = 'branches'`);
    const branches = result.rows.length > 0 ? JSON.parse(result.rows[0].value || '[]') : [];
    res.json(branches);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„ظپط±ظˆط¹', error: error.message });
  }
});

// ط¥ط¶ط§ظپط© ظپط±ط¹
app.post('/api/branches', auth, async (req, res) => {
  try {
    const newBranch = {
      id: Date.now(),
      ...req.body,
      created_at: new Date().toISOString()
    };

    const result = await query(`SELECT value FROM settings WHERE key = 'branches'`);
    const branches = result.rows.length > 0 ? JSON.parse(result.rows[0].value || '[]') : [];
    branches.push(newBranch);

    await query(`
      INSERT INTO settings (key, value, category) VALUES ('branches', $1, 'company')
      ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = CURRENT_TIMESTAMP
    `, [JSON.stringify(branches)]);

    // طھط³ط¬ظٹظ„ ط§ظ„ظ†ط´ط§ط·
    await query(`
      INSERT INTO activity_log (user_id, action, entity_type, entity_id, details)
      VALUES ($1, 'create', 'branch', $2, $3)
    `, [req.user.id, newBranch.id, JSON.stringify({ name: newBranch.name })]);

    res.status(201).json({ message: 'طھظ… ط¥ط¶ط§ظپط© ط§ظ„ظپط±ط¹ ط¨ظ†ط¬ط§ط­', branch: newBranch });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¥ط¶ط§ظپط© ط§ظ„ظپط±ط¹', error: error.message });
  }
});

// طھط­ط¯ظٹط« ظپط±ط¹
app.put('/api/branches/:id', auth, async (req, res) => {
  try {
    const branchId = parseInt(req.params.id);

    const result = await query(`SELECT value FROM settings WHERE key = 'branches'`);
    let branches = result.rows.length > 0 ? JSON.parse(result.rows[0].value || '[]') : [];

    const index = branches.findIndex(b => b.id === branchId);
    if (index === -1) {
      return res.status(404).json({ message: 'ط§ظ„ظپط±ط¹ ط؛ظٹط± ظ…ظˆط¬ظˆط¯' });
    }

    branches[index] = { ...branches[index], ...req.body, updated_at: new Date().toISOString() };

    await query(`
      INSERT INTO settings (key, value, category) VALUES ('branches', $1, 'company')
      ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = CURRENT_TIMESTAMP
    `, [JSON.stringify(branches)]);

    res.json({ message: 'طھظ… طھط­ط¯ظٹط« ط§ظ„ظپط±ط¹ ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھط­ط¯ظٹط« ط§ظ„ظپط±ط¹', error: error.message });
  }
});

// ط­ط°ظپ ظپط±ط¹
app.delete('/api/branches/:id', auth, async (req, res) => {
  try {
    const branchId = parseInt(req.params.id);

    const result = await query(`SELECT value FROM settings WHERE key = 'branches'`);
    let branches = result.rows.length > 0 ? JSON.parse(result.rows[0].value || '[]') : [];

    const index = branches.findIndex(b => b.id === branchId);
    if (index === -1) {
      return res.status(404).json({ message: 'ط§ظ„ظپط±ط¹ ط؛ظٹط± ظ…ظˆط¬ظˆط¯' });
    }

    const deletedBranch = branches[index];
    branches = branches.filter(b => b.id !== branchId);

    await query(`
      INSERT INTO settings (key, value, category) VALUES ('branches', $1, 'company')
      ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = CURRENT_TIMESTAMP
    `, [JSON.stringify(branches)]);

    // طھط³ط¬ظٹظ„ ط§ظ„ظ†ط´ط§ط·
    await query(`
      INSERT INTO activity_log (user_id, action, entity_type, entity_id, details)
      VALUES ($1, 'delete', 'branch', $2, $3)
    `, [req.user.id, branchId, JSON.stringify({ name: deletedBranch.name })]);

    res.json({ message: 'طھظ… ط­ط°ظپ ط§ظ„ظپط±ط¹ ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„ظپط±ط¹', error: error.message });
  }
});

// ==================== Activity Log Enhancement ====================
// طھط³ط¬ظٹظ„ ظ†ط´ط§ط· طھظ„ظ‚ط§ط¦ظٹ (middleware)
const logActivity = async (userId, action, entityType, entityId = null, details = {}, ip = null) => {
  try {
    await query(`
      INSERT INTO activity_log (user_id, action, entity_type, entity_id, details, ip_address)
      VALUES ($1, $2, $3, $4, $5, $6)
    `, [userId, action, entityType, entityId, JSON.stringify(details), ip]);
  } catch (error) {
    console.error('Error logging activity:', error);
  }
};

// ط¬ظ„ط¨ ط³ط¬ظ„ ط§ظ„ظ†ط´ط§ط·ط§طھ ظ…ط¹ ظپظ„ط§طھط±
app.get('/api/activity-log', auth, async (req, res) => {
  try {
    const { limit = 100, offset = 0, action, entity_type, user_id, from_date, to_date } = req.query;

    let whereClause = '1=1';
    const params = [];
    let paramIndex = 1;

    if (action) {
      whereClause += ` AND al.action = $${paramIndex++}`;
      params.push(action);
    }
    if (entity_type) {
      whereClause += ` AND al.entity_type = $${paramIndex++}`;
      params.push(entity_type);
    }
    if (user_id) {
      whereClause += ` AND al.user_id = $${paramIndex++}`;
      params.push(user_id);
    }
    if (from_date) {
      whereClause += ` AND al.created_at >= $${paramIndex++}`;
      params.push(from_date);
    }
    if (to_date) {
      whereClause += ` AND al.created_at <= $${paramIndex++}`;
      params.push(to_date);
    }

    params.push(parseInt(limit), parseInt(offset));

    const result = await query(`
      SELECT al.*, u.name as user_name, u.username, u.avatar as user_avatar
      FROM activity_log al
      LEFT JOIN users u ON al.user_id = u.id
      WHERE ${whereClause}
      ORDER BY al.created_at DESC
      LIMIT $${paramIndex++} OFFSET $${paramIndex}
    `, params);

    // ط¥ط­طµط§ط¦ظٹط§طھ
    const statsResult = await query(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN created_at >= CURRENT_DATE THEN 1 END) as today,
        COUNT(CASE WHEN created_at >= CURRENT_DATE - INTERVAL '7 days' THEN 1 END) as this_week
      FROM activity_log
    `);

    res.json({
      logs: result.rows,
      stats: statsResult.rows[0],
      pagination: { limit: parseInt(limit), offset: parseInt(offset) }
    });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط³ط¬ظ„ ط§ظ„ظ†ط´ط§ط·ط§طھ', error: error.message });
  }
});

// ط­ط°ظپ ط³ط¬ظ„ط§طھ ظ‚ط¯ظٹظ…ط©
app.delete('/api/activity-log/cleanup', auth, async (req, res) => {
  try {
    const { days = 90 } = req.query;

    const result = await query(`
      DELETE FROM activity_log 
      WHERE created_at < CURRENT_DATE - INTERVAL '${parseInt(days)} days'
      RETURNING id
    `);

    res.json({ message: `طھظ… ط­ط°ظپ ${result.rowCount} ط³ط¬ظ„ ظ‚ط¯ظٹظ…` });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„ط³ط¬ظ„ط§طھ', error: error.message });
  }
});

// ==================== Roles & Permissions ====================
// ط§ظ„طµظ„ط§ط­ظٹط§طھ ط§ظ„ظ…طھط§ط­ط© ظپظٹ ط§ظ„ظ†ط¸ط§ظ…
const systemPermissions = [
  // ط§ظ„ط³ط§ط¦ظ‚ظٹظ†
  { id: 'drivers.view', name: 'ط¹ط±ط¶ ط§ظ„ط³ط§ط¦ظ‚ظٹظ†', module: 'drivers' },
  { id: 'drivers.create', name: 'ط¥ط¶ط§ظپط© ط³ط§ط¦ظ‚', module: 'drivers' },
  { id: 'drivers.edit', name: 'طھط¹ط¯ظٹظ„ ط³ط§ط¦ظ‚', module: 'drivers' },
  { id: 'drivers.delete', name: 'ط­ط°ظپ ط³ط§ط¦ظ‚', module: 'drivers' },
  // ط§ظ„ظ…ط±ظƒط¨ط§طھ
  { id: 'vehicles.view', name: 'ط¹ط±ط¶ ط§ظ„ظ…ط±ظƒط¨ط§طھ', module: 'vehicles' },
  { id: 'vehicles.create', name: 'ط¥ط¶ط§ظپط© ظ…ط±ظƒط¨ط©', module: 'vehicles' },
  { id: 'vehicles.edit', name: 'طھط¹ط¯ظٹظ„ ظ…ط±ظƒط¨ط©', module: 'vehicles' },
  { id: 'vehicles.delete', name: 'ط­ط°ظپ ظ…ط±ظƒط¨ط©', module: 'vehicles' },
  // ط§ظ„ظ…ط¯ظپظˆط¹ط§طھ
  { id: 'payments.view', name: 'ط¹ط±ط¶ ط§ظ„ظ…ط¯ظپظˆط¹ط§طھ', module: 'payments' },
  { id: 'payments.create', name: 'ط¥ط¶ط§ظپط© ط¯ظپط¹ط©', module: 'payments' },
  { id: 'payments.edit', name: 'طھط¹ط¯ظٹظ„ ط¯ظپط¹ط©', module: 'payments' },
  { id: 'payments.delete', name: 'ط­ط°ظپ ط¯ظپط¹ط©', module: 'payments' },
  // ط§ظ„طھظ‚ط§ط±ظٹط±
  { id: 'reports.view', name: 'ط¹ط±ط¶ ط§ظ„طھظ‚ط§ط±ظٹط±', module: 'reports' },
  { id: 'reports.export', name: 'طھطµط¯ظٹط± ط§ظ„طھظ‚ط§ط±ظٹط±', module: 'reports' },
  // ط§ظ„ط¥ط¹ط¯ط§ط¯ط§طھ
  { id: 'settings.view', name: 'ط¹ط±ط¶ ط§ظ„ط¥ط¹ط¯ط§ط¯ط§طھ', module: 'settings' },
  { id: 'settings.edit', name: 'طھط¹ط¯ظٹظ„ ط§ظ„ط¥ط¹ط¯ط§ط¯ط§طھ', module: 'settings' },
  // ط§ظ„ظ…ط³طھط®ط¯ظ…ظٹظ†
  { id: 'users.view', name: 'ط¹ط±ط¶ ط§ظ„ظ…ط³طھط®ط¯ظ…ظٹظ†', module: 'users' },
  { id: 'users.create', name: 'ط¥ط¶ط§ظپط© ظ…ط³طھط®ط¯ظ…', module: 'users' },
  { id: 'users.edit', name: 'طھط¹ط¯ظٹظ„ ظ…ط³طھط®ط¯ظ…', module: 'users' },
  { id: 'users.delete', name: 'ط­ط°ظپ ظ…ط³طھط®ط¯ظ…', module: 'users' },
  // ط§ظ„ط£ط¯ظˆط§ط±
  { id: 'roles.view', name: 'ط¹ط±ط¶ ط§ظ„ط£ط¯ظˆط§ط±', module: 'roles' },
  { id: 'roles.manage', name: 'ط¥ط¯ط§ط±ط© ط§ظ„ط£ط¯ظˆط§ط±', module: 'roles' },
];

// ط¬ظ„ط¨ ط¬ظ…ظٹط¹ ط§ظ„ط£ط¯ظˆط§ط±
app.get('/api/roles', auth, async (req, res) => {
  try {
    const result = await query(`SELECT * FROM roles ORDER BY created_at DESC`);

    // ط¬ظ„ط¨ طµظ„ط§ط­ظٹط§طھ ظƒظ„ ط¯ظˆط±
    const roles = await Promise.all(result.rows.map(async (role) => {
      const permsResult = await query(`
        SELECT permission_id FROM role_permissions WHERE role_id = $1
      `, [role.id]);
      return {
        ...role,
        permissions: permsResult.rows.map(p => ({ id: p.permission_id }))
      };
    }));

    res.json(roles);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„ط£ط¯ظˆط§ط±', error: error.message });
  }
});

// ط¬ظ„ط¨ ط¬ظ…ظٹط¹ ط§ظ„طµظ„ط§ط­ظٹط§طھ
app.get('/api/roles/permissions/all', auth, async (req, res) => {
  try {
    // طھط¬ظ…ظٹط¹ ط§ظ„طµظ„ط§ط­ظٹط§طھ ط­ط³ط¨ ط§ظ„ظ…ظˆط¯ظٹظˆظ„
    const grouped = {};
    systemPermissions.forEach(perm => {
      if (!grouped[perm.module]) {
        grouped[perm.module] = [];
      }
      grouped[perm.module].push(perm);
    });

    res.json({ permissions: systemPermissions, grouped });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„طµظ„ط§ط­ظٹط§طھ', error: error.message });
  }
});

// ط¬ظ„ط¨ طµظ„ط§ط­ظٹط§طھ ط§ظ„ظ…ط³طھط®ط¯ظ… ط§ظ„ط­ط§ظ„ظٹ
app.get('/api/roles/my/permissions', auth, async (req, res) => {
  try {
    const userResult = await query('SELECT role FROM users WHERE id = $1', [req.user.id]);
    const userRole = userResult.rows[0]?.role;

    // ط§ظ„ظ…ط¯ظٹط± ظ„ط¯ظٹظ‡ ظƒظ„ ط§ظ„طµظ„ط§ط­ظٹط§طھ
    if (userRole === 'admin') {
      return res.json({
        permissions: systemPermissions.map(p => p.id),
        isAdmin: true
      });
    }

    // ط¬ظ„ط¨ طµظ„ط§ط­ظٹط§طھ ط§ظ„ط¯ظˆط±
    const roleResult = await query('SELECT id FROM roles WHERE name = $1', [userRole]);
    if (roleResult.rows.length === 0) {
      return res.json({ permissions: [], isAdmin: false });
    }

    const permsResult = await query(`
      SELECT permission_id FROM role_permissions WHERE role_id = $1
    `, [roleResult.rows[0].id]);

    res.json({
      permissions: permsResult.rows.map(p => p.permission_id),
      isAdmin: false
    });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„طµظ„ط§ط­ظٹط§طھ', error: error.message });
  }
});

// ط¬ظ„ط¨ ط¯ظˆط± ظˆط§ط­ط¯
app.get('/api/roles/:id', auth, async (req, res) => {
  try {
    const result = await query('SELECT * FROM roles WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'ط§ظ„ط¯ظˆط± ط؛ظٹط± ظ…ظˆط¬ظˆط¯' });
    }

    const permsResult = await query(`
      SELECT permission_id FROM role_permissions WHERE role_id = $1
    `, [req.params.id]);

    res.json({
      ...result.rows[0],
      permissions: permsResult.rows.map(p => ({ id: p.permission_id }))
    });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„ط¯ظˆط±', error: error.message });
  }
});

// ط¥ظ†ط´ط§ط، ط¯ظˆط± ط¬ط¯ظٹط¯
app.post('/api/roles', auth, async (req, res) => {
  try {
    const { name, name_ar, description, permissions } = req.body;

    const result = await query(`
      INSERT INTO roles (name, name_ar, description, is_system)
      VALUES ($1, $2, $3, false)
      RETURNING id
    `, [name, name_ar, description]);

    const roleId = result.rows[0].id;

    // ط¥ط¶ط§ظپط© ط§ظ„طµظ„ط§ط­ظٹط§طھ
    if (permissions && permissions.length > 0) {
      for (const permId of permissions) {
        await query(`
          INSERT INTO role_permissions (role_id, permission_id)
          VALUES ($1, $2)
        `, [roleId, permId]);
      }
    }

    res.status(201).json({ message: 'طھظ… ط¥ظ†ط´ط§ط، ط§ظ„ط¯ظˆط± ط¨ظ†ط¬ط§ط­', id: roleId });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¥ظ†ط´ط§ط، ط§ظ„ط¯ظˆط±', error: error.message });
  }
});

// طھط­ط¯ظٹط« ط¯ظˆط±
app.put('/api/roles/:id', auth, async (req, res) => {
  try {
    const { name, name_ar, description, permissions } = req.body;

    // ط§ظ„طھط­ظ‚ظ‚ ظ…ظ† ط£ظ† ط§ظ„ط¯ظˆط± ظ„ظٹط³ ظ†ط¸ط§ظ…ظٹط§ظ‹
    const roleCheck = await query('SELECT is_system FROM roles WHERE id = $1', [req.params.id]);
    if (roleCheck.rows[0]?.is_system) {
      return res.status(400).json({ message: 'ظ„ط§ ظٹظ…ظƒظ† طھط¹ط¯ظٹظ„ ط¯ظˆط± ظ†ط¸ط§ظ…ظٹ' });
    }

    await query(`
      UPDATE roles SET name = $1, name_ar = $2, description = $3, updated_at = CURRENT_TIMESTAMP
      WHERE id = $4
    `, [name, name_ar, description, req.params.id]);

    // طھط­ط¯ظٹط« ط§ظ„طµظ„ط§ط­ظٹط§طھ
    await query('DELETE FROM role_permissions WHERE role_id = $1', [req.params.id]);

    if (permissions && permissions.length > 0) {
      for (const permId of permissions) {
        await query(`
          INSERT INTO role_permissions (role_id, permission_id)
          VALUES ($1, $2)
        `, [req.params.id, permId]);
      }
    }

    res.json({ message: 'طھظ… طھط­ط¯ظٹط« ط§ظ„ط¯ظˆط± ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھط­ط¯ظٹط« ط§ظ„ط¯ظˆط±', error: error.message });
  }
});

// ط­ط°ظپ ط¯ظˆط±
app.delete('/api/roles/:id', auth, async (req, res) => {
  try {
    // ط§ظ„طھط­ظ‚ظ‚ ظ…ظ† ط£ظ† ط§ظ„ط¯ظˆط± ظ„ظٹط³ ظ†ط¸ط§ظ…ظٹط§ظ‹
    const roleCheck = await query('SELECT is_system FROM roles WHERE id = $1', [req.params.id]);
    if (roleCheck.rows[0]?.is_system) {
      return res.status(400).json({ message: 'ظ„ط§ ظٹظ…ظƒظ† ط­ط°ظپ ط¯ظˆط± ظ†ط¸ط§ظ…ظٹ' });
    }

    await query('DELETE FROM role_permissions WHERE role_id = $1', [req.params.id]);
    await query('DELETE FROM roles WHERE id = $1', [req.params.id]);

    res.json({ message: 'طھظ… ط­ط°ظپ ط§ظ„ط¯ظˆط± ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„ط¯ظˆط±', error: error.message });
  }
});

// ==================== Dashboard Stats ====================
app.get('/api/dashboard/stats', auth, async (req, res) => {
  try {
    const drivers = await query('SELECT COUNT(*) as count FROM drivers WHERE status = $1', ['active']);
    const vehicles = await query('SELECT COUNT(*) as count FROM vehicles WHERE status = $1', ['active']);
    const expiringInsurance = await query(`
      SELECT COUNT(*) as count FROM insurance 
      WHERE end_date <= CURRENT_DATE + INTERVAL '30 days' AND end_date >= CURRENT_DATE
    `);
    const expiringLicenses = await query(`
      SELECT COUNT(*) as count FROM licenses 
      WHERE expiry_date <= CURRENT_DATE + INTERVAL '30 days' AND expiry_date >= CURRENT_DATE
    `);
    const totalExpenses = await query('SELECT COALESCE(SUM(amount), 0) as total FROM expenses');
    const totalPayments = await query('SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE status = $1', ['paid']);

    res.json({
      activeDrivers: parseInt(drivers.rows[0].count),
      activeVehicles: parseInt(vehicles.rows[0].count),
      expiringInsurance: parseInt(expiringInsurance.rows[0].count),
      expiringLicenses: parseInt(expiringLicenses.rows[0].count),
      totalExpenses: parseFloat(totalExpenses.rows[0].total),
      totalPayments: parseFloat(totalPayments.rows[0].total)
    });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„ط¥ط­طµط§ط¦ظٹط§طھ', error: error.message });
  }
});

// ==================== Analytics Routes ====================
// Dashboard Overview
app.get('/api/analytics/dashboard', auth, async (req, res) => {
  try {
    const { period = 'month' } = req.query;

    // ط¥ط­طµط§ط¦ظٹط§طھ ط§ظ„ط³ط§ط¦ظ‚ظٹظ†
    const drivers = await query(`
      SELECT COUNT(*) as total, 
             COUNT(CASE WHEN status = 'active' THEN 1 END) as active 
      FROM drivers
    `);

    // ط¥ط­طµط§ط¦ظٹط§طھ ط§ظ„ظ…ط±ظƒط¨ط§طھ
    const vehicles = await query(`
      SELECT COUNT(*) as total,
             COUNT(CASE WHEN status IN ('available', 'assigned', 'active') THEN 1 END) as active
      FROM vehicles
    `);

    // ط§ظ„ط¥ظٹط±ط§ط¯ط§طھ
    const revenue = await query(`
      SELECT COALESCE(SUM(amount), 0) as total 
      FROM payments 
      WHERE status = 'paid'
    `);

    // ط§ظ„ظ…طµط±ظˆظپط§طھ
    const expenses = await query(`
      SELECT COALESCE(SUM(amount), 0) as total FROM expenses
    `);

    // ط§ظ„طµظٹط§ظ†ط©
    const maintenance = await query(`
      SELECT COALESCE(SUM(cost), 0) as total, COUNT(*) as count FROM maintenance
    `);

    // ط§ظ„ط¯ظٹظˆظ†
    const debts = await query(`
      SELECT COALESCE(SUM(total_amount), 0) as total, 
             COALESCE(SUM(paid_amount), 0) as paid 
      FROM debts
    `);

    // ط§ظ„طھظ…ظ„ظٹظƒ
    const ownership = await query(`
      SELECT COUNT(*) as total,
             COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
             COALESCE(SUM(total_price), 0) as value,
             COALESCE(SUM(paid_amount), 0) as paid
      FROM ownership_vehicles
    `);

    const revenueTotal = parseFloat(revenue.rows[0].total) || 0;
    const expensesTotal = parseFloat(expenses.rows[0].total) || 0;
    const maintenanceTotal = parseFloat(maintenance.rows[0].total) || 0;
    const netProfit = revenueTotal - expensesTotal - maintenanceTotal;
    const profitMargin = revenueTotal > 0 ? ((netProfit / revenueTotal) * 100).toFixed(1) : 0;

    res.json({
      summary: {
        drivers: {
          total: parseInt(drivers.rows[0].total),
          active: parseInt(drivers.rows[0].active)
        },
        vehicles: {
          total: parseInt(vehicles.rows[0].total),
          active: parseInt(vehicles.rows[0].active)
        },
        revenue: { total: revenueTotal, growth: 0 },
        expenses: { total: expensesTotal, growth: 0 },
        maintenance: {
          total: maintenanceTotal,
          count: parseInt(maintenance.rows[0].count)
        },
        debts: {
          total: parseFloat(debts.rows[0].total) || 0,
          paid: parseFloat(debts.rows[0].paid) || 0,
          remaining: (parseFloat(debts.rows[0].total) || 0) - (parseFloat(debts.rows[0].paid) || 0)
        },
        ownership: {
          total: parseInt(ownership.rows[0].total),
          completed: parseInt(ownership.rows[0].completed),
          value: parseFloat(ownership.rows[0].value) || 0,
          paid: parseFloat(ownership.rows[0].paid) || 0
        },
        profit: { net: netProfit, margin: parseFloat(profitMargin) }
      },
      period
    });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„ط¨ظٹط§ظ†ط§طھ', error: error.message });
  }
});

// Revenue Analytics
app.get('/api/analytics/revenue', auth, async (req, res) => {
  try {
    // الإيرادات حسب الشهر
    const revenueByPeriod = await query(`
      SELECT TO_CHAR(payment_date, 'YYYY-MM') as period,
             SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END) as revenue,
             SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END) as pending,
             COUNT(*) as count
      FROM payments
      WHERE payment_date >= CURRENT_DATE - INTERVAL '12 months'
      GROUP BY TO_CHAR(payment_date, 'YYYY-MM')
      ORDER BY period
    `);

    // أعلى السائقين إيراداً
    const topDrivers = await query(`
      SELECT d.name, d.id, SUM(p.amount) as total, COUNT(p.id) as payments
      FROM payments p
      JOIN drivers d ON p.driver_id = d.id
      WHERE p.status = 'paid'
      GROUP BY d.id, d.name
      ORDER BY total DESC
      LIMIT 10
    `);

    res.json({
      byPeriod: revenueByPeriod.rows,
      byType: [],
      topDrivers: topDrivers.rows
    });
  } catch (error) {
    res.status(500).json({ message: 'خطأ', error: error.message });
  }
});

// Revenue Summary - ملخص الإيرادات
app.get('/api/analytics/revenue/summary', auth, async (req, res) => {
  try {
    // إجمالي الإيرادات
    const totalRevenue = await query(`
      SELECT 
        COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END), 0) as total_paid,
        COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0) as total_pending,
        COALESCE(SUM(CASE WHEN status = 'overdue' THEN amount ELSE 0 END), 0) as total_overdue,
        COALESCE(SUM(amount), 0) as grand_total,
        COUNT(*) as total_count
      FROM payments
    `);

    // إيرادات الشهر الحالي
    const currentMonth = await query(`
      SELECT 
        COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END), 0) as paid,
        COALESCE(SUM(amount), 0) as total,
        COUNT(*) as count
      FROM payments
      WHERE TO_CHAR(payment_date, 'YYYY-MM') = TO_CHAR(CURRENT_DATE, 'YYYY-MM')
    `);

    // إيرادات الشهر السابق
    const lastMonth = await query(`
      SELECT 
        COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END), 0) as paid,
        COALESCE(SUM(amount), 0) as total
      FROM payments
      WHERE TO_CHAR(payment_date, 'YYYY-MM') = TO_CHAR(CURRENT_DATE - INTERVAL '1 month', 'YYYY-MM')
    `);

    // حساب نسبة النمو
    const currentPaid = parseFloat(currentMonth.rows[0]?.paid || 0);
    const lastPaid = parseFloat(lastMonth.rows[0]?.paid || 0);
    const growth = lastPaid > 0 ? ((currentPaid - lastPaid) / lastPaid * 100).toFixed(1) : 0;

    res.json({
      total: totalRevenue.rows[0],
      currentMonth: currentMonth.rows[0],
      lastMonth: lastMonth.rows[0],
      growth: parseFloat(growth),
      currency: 'SAR'
    });
  } catch (error) {
    res.status(500).json({ message: 'خطأ في جلب ملخص الإيرادات', error: error.message });
  }
});

// Expenses Analytics
app.get('/api/analytics/expenses', auth, async (req, res) => {
  try {
    // ط§ظ„ظ…طµط±ظˆظپط§طھ ط­ط³ط¨ ط§ظ„ط´ظ‡ط±
    const expensesByPeriod = await query(`
      SELECT TO_CHAR(expense_date, 'YYYY-MM') as period,
             SUM(amount) as total, COUNT(*) as count
      FROM expenses
      WHERE expense_date >= CURRENT_DATE - INTERVAL '12 months'
      GROUP BY TO_CHAR(expense_date, 'YYYY-MM')
      ORDER BY period
    `);

    // ط§ظ„ظ…طµط±ظˆظپط§طھ ط­ط³ط¨ ط§ظ„ظپط¦ط©
    const expensesByCategory = await query(`
      SELECT category, SUM(amount) as total, COUNT(*) as count
      FROM expenses
      GROUP BY category ORDER BY total DESC
    `);

    // ط§ظ„طµظٹط§ظ†ط© ط­ط³ط¨ ط§ظ„ط´ظ‡ط±
    const maintenanceByPeriod = await query(`
      SELECT TO_CHAR(date, 'YYYY-MM') as period,
             SUM(cost) as total, COUNT(*) as count
      FROM maintenance
      WHERE date >= CURRENT_DATE - INTERVAL '12 months'
      GROUP BY TO_CHAR(date, 'YYYY-MM')
      ORDER BY period
    `);

    res.json({
      expensesByPeriod: expensesByPeriod.rows,
      expensesByCategory: expensesByCategory.rows,
      maintenanceByPeriod: maintenanceByPeriod.rows,
      maintenanceByType: []
    });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£', error: error.message });
  }
});

// Drivers Analytics
app.get('/api/analytics/drivers', auth, async (req, res) => {
  try {
    // طھظˆط²ظٹط¹ ط§ظ„ط­ط§ظ„ط§طھ
    const statusDistribution = await query(`
      SELECT status, COUNT(*) as count FROM drivers GROUP BY status
    `);

    // ط£ط¯ط§ط، ط§ظ„ط³ط§ط¦ظ‚ظٹظ†
    const driverPerformance = await query(`
      SELECT d.id, d.name, d.status, d.rating,
        (SELECT COUNT(*) FROM payments WHERE driver_id = d.id AND status = 'paid') as paid_count,
        (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE driver_id = d.id AND status = 'paid') as total_paid,
        (SELECT COUNT(*) FROM payments WHERE driver_id = d.id AND status = 'overdue') as overdue_count,
        (SELECT COALESCE(SUM(total_amount), 0) FROM debts WHERE driver_id = d.id) as total_debt
      FROM drivers d
      ORDER BY total_paid DESC
      LIMIT 20
    `);

    res.json({
      statusDistribution: statusDistribution.rows,
      driverPerformance: driverPerformance.rows,
      newDriversByMonth: [],
      ratingDistribution: []
    });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£', error: error.message });
  }
});

// Vehicles Analytics
app.get('/api/analytics/vehicles', auth, async (req, res) => {
  try {
    // طھظˆط²ظٹط¹ ط§ظ„ط­ط§ظ„ط§طھ
    const statusDistribution = await query(`
      SELECT status, COUNT(*) as count FROM vehicles GROUP BY status
    `);

    // طھظˆط²ظٹط¹ ط­ط³ط¨ ط§ظ„ظ…ط§ط±ظƒط©
    const brandDistribution = await query(`
      SELECT brand, COUNT(*) as count FROM vehicles 
      WHERE brand IS NOT NULL GROUP BY brand ORDER BY count DESC
    `);

    // ط§ظ„ظ…ط±ظƒط¨ط§طھ ط§ظ„ظ…ط¹ظٹظ†ط© vs ط؛ظٹط± ط§ظ„ظ…ط¹ظٹظ†ط©
    const assignmentStatus = await query(`
      SELECT 
        COUNT(CASE WHEN assigned_driver IS NOT NULL THEN 1 END) as assigned,
        COUNT(CASE WHEN assigned_driver IS NULL THEN 1 END) as unassigned
      FROM vehicles
    `);

    res.json({
      statusDistribution: statusDistribution.rows,
      brandDistribution: brandDistribution.rows,
      yearDistribution: [],
      maintenanceCosts: [],
      assignmentStatus: assignmentStatus.rows[0],
      fleetAge: {}
    });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£', error: error.message });
  }
});

// Financial Trends
app.get('/api/analytics/trends', auth, async (req, res) => {
  try {
    const { months = 12 } = req.query;
    const monthsInt = parseInt(months) || 12;

    // ط§ظ„ط¥ظٹط±ط§ط¯ط§طھ ط§ظ„ط´ظ‡ط±ظٹط©
    const monthlyRevenue = await query(`
      SELECT TO_CHAR(payment_date, 'YYYY-MM') as month,
             SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END) as revenue
      FROM payments
      WHERE payment_date >= CURRENT_DATE - INTERVAL '1 year'
      GROUP BY TO_CHAR(payment_date, 'YYYY-MM')
      ORDER BY month
    `);

    // ط§ظ„ظ…طµط±ظˆظپط§طھ ط§ظ„ط´ظ‡ط±ظٹط©
    const monthlyExpenses = await query(`
      SELECT TO_CHAR(expense_date, 'YYYY-MM') as month,
             SUM(amount) as expenses
      FROM expenses
      WHERE expense_date >= CURRENT_DATE - INTERVAL '1 year'
      GROUP BY TO_CHAR(expense_date, 'YYYY-MM')
      ORDER BY month
    `);

    // ط¯ظ…ط¬ ط§ظ„ط¨ظٹط§ظ†ط§طھ
    const allMonths = new Set([
      ...monthlyRevenue.rows.map(r => r.month),
      ...monthlyExpenses.rows.map(e => e.month)
    ]);

    const trends = Array.from(allMonths).sort().map(month => {
      const rev = monthlyRevenue.rows.find(r => r.month === month) || { revenue: 0 };
      const exp = monthlyExpenses.rows.find(e => e.month === month) || { expenses: 0 };
      const revenue = parseFloat(rev.revenue) || 0;
      const expenses = parseFloat(exp.expenses) || 0;
      return { month, revenue, expenses, maintenance: 0, profit: revenue - expenses };
    });

    res.json({ trends });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£', error: error.message });
  }
});

// KPIs
app.get('/api/analytics/kpis', auth, async (req, res) => {
  try {
    const driversTotal = await query('SELECT COUNT(*) as total FROM drivers');
    const driversActive = await query("SELECT COUNT(*) as total FROM drivers WHERE status = 'active'");
    const vehiclesTotal = await query('SELECT COUNT(*) as total FROM vehicles');
    const vehiclesActive = await query("SELECT COUNT(*) as total FROM vehicles WHERE status IN ('available', 'assigned', 'active')");
    const currentRevenue = await query("SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE status = 'paid'");
    const currentExpenses = await query('SELECT COALESCE(SUM(amount), 0) as total FROM expenses');
    const totalDebts = await query('SELECT COALESCE(SUM(total_amount), 0) as total FROM debts');
    const paidDebts = await query('SELECT COALESCE(SUM(paid_amount), 0) as total FROM debts');

    const dTotal = parseInt(driversTotal.rows[0].total) || 1;
    const dActive = parseInt(driversActive.rows[0].total) || 0;
    const vTotal = parseInt(vehiclesTotal.rows[0].total) || 1;
    const vActive = parseInt(vehiclesActive.rows[0].total) || 0;
    const revenue = parseFloat(currentRevenue.rows[0].total) || 0;
    const expenses = parseFloat(currentExpenses.rows[0].total) || 0;
    const debtsT = parseFloat(totalDebts.rows[0].total) || 0;
    const debtsP = parseFloat(paidDebts.rows[0].total) || 0;

    const kpis = {
      driverUtilization: ((dActive / dTotal) * 100).toFixed(1),
      vehicleUtilization: ((vActive / vTotal) * 100).toFixed(1),
      revenueGrowth: 0,
      profitMargin: revenue > 0 ? (((revenue - expenses) / revenue) * 100).toFixed(1) : 0,
      debtRecoveryRate: debtsT > 0 ? ((debtsP / debtsT) * 100).toFixed(1) : 0,
      paymentCollectionRate: 100,
      avgRevenuePerDriver: dActive > 0 ? (revenue / dActive).toFixed(0) : 0,
      avgMaintenanceCost: 0
    };

    res.json({ kpis, period: 'month' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£', error: error.message });
  }
});

// Comparison
app.get('/api/analytics/comparison', auth, async (req, res) => {
  try {
    const current = {
      revenue: (await query("SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE status = 'paid'")).rows[0].total,
      expenses: (await query('SELECT COALESCE(SUM(amount), 0) as total FROM expenses')).rows[0].total,
      maintenance: (await query('SELECT COALESCE(SUM(cost), 0) as total FROM maintenance')).rows[0].total
    };

    const comparison = {
      revenue: { current: parseFloat(current.revenue) || 0, previous: 0, change: 0 },
      expenses: { current: parseFloat(current.expenses) || 0, previous: 0, change: 0 },
      maintenance: { current: parseFloat(current.maintenance) || 0, previous: 0, change: 0 },
      profit: {
        current: (parseFloat(current.revenue) || 0) - (parseFloat(current.expenses) || 0) - (parseFloat(current.maintenance) || 0),
        previous: 0,
        change: 0
      }
    };

    res.json({ comparison, period: 'month' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£', error: error.message });
  }
});

// ==================== Reports Routes ====================

// طھظ‚ط±ظٹط± ط§ظ„ط³ط§ط¦ظ‚ظٹظ†
app.get('/api/reports/drivers', auth, async (req, res) => {
  try {
    const { status, from_date, to_date, include_stats } = req.query;
    let whereClause = '1=1';
    const params = [];
    let paramIndex = 1;

    if (status && status !== 'all') {
      whereClause += ` AND d.status = $${paramIndex++}`;
      params.push(status);
    }
    if (from_date) {
      whereClause += ` AND d.join_date >= $${paramIndex++}`;
      params.push(from_date);
    }
    if (to_date) {
      whereClause += ` AND d.join_date <= $${paramIndex++}`;
      params.push(to_date);
    }

    const result = await query(`
      SELECT d.*, v.plate_number as vehicle_plate, v.brand as vehicle_brand, v.model as vehicle_model
      FROM drivers d
      LEFT JOIN vehicles v ON d.vehicle_id = v.id
      WHERE ${whereClause}
      ORDER BY d.created_at DESC
    `, params);

    let stats = null;
    if (include_stats === 'true') {
      const statsResult = await query(`
        SELECT COUNT(*) as total,
          SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
          SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END) as inactive
        FROM drivers
      `);
      stats = statsResult.rows[0];
    }

    res.json({ data: result.rows, stats, count: result.rows.length });
  } catch (error) {
    console.error('Error in drivers report:', error);
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ طھظ‚ط±ظٹط± ط§ظ„ط³ط§ط¦ظ‚ظٹظ†', error: error.message });
  }
});

// ==================== Reports Routes ====================

// طھظ‚ط±ظٹط± ط§ظ„ط³ط§ط¦ظ‚ظٹظ†
app.get('/api/reports/drivers', auth, async (req, res) => {
  try {
    const { status, from_date, to_date, include_stats } = req.query;
    let whereClause = '1=1';
    const params = [];
    let paramIndex = 1;

    if (status && status !== 'all') {
      whereClause += ` AND d.status = $${paramIndex++}`;
      params.push(status);
    }
    if (from_date) {
      whereClause += ` AND d.join_date >= $${paramIndex++}`;
      params.push(from_date);
    }
    if (to_date) {
      whereClause += ` AND d.join_date <= $${paramIndex++}`;
      params.push(to_date);
    }

    const result = await query(`
      SELECT d.*, v.plate_number as vehicle_plate, v.brand as vehicle_brand, v.model as vehicle_model,
        (SELECT COUNT(*) FROM payments WHERE driver_id = d.id) as total_payments,
        (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE driver_id = d.id AND status = 'paid') as paid_amount,
        (SELECT COALESCE(SUM(total_amount), 0) FROM debts WHERE driver_id = d.id) as total_debt
      FROM drivers d
      LEFT JOIN vehicles v ON d.vehicle_id = v.id
      WHERE ${whereClause}
      ORDER BY d.created_at DESC
    `, params);

    let stats = null;
    if (include_stats === 'true') {
      const statsResult = await query(`
        SELECT COUNT(*) as total,
          SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
          SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END) as inactive,
          AVG(rating) as avg_rating
        FROM drivers
      `);
      stats = statsResult.rows[0];
    }

    res.json({ data: result.rows, stats, count: result.rows.length });
  } catch (error) {
    console.error('Error in drivers report:', error);
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ طھظ‚ط±ظٹط± ط§ظ„ط³ط§ط¦ظ‚ظٹظ†', error: error.message });
  }
});

// طھظ‚ط±ظٹط± ط§ظ„ظ…ط±ظƒط¨ط§طھ
app.get('/api/reports/vehicles', auth, async (req, res) => {
  try {
    const { status, brand, include_stats } = req.query;
    let whereClause = '1=1';
    const params = [];
    let paramIndex = 1;

    if (status && status !== 'all') {
      whereClause += ` AND v.status = $${paramIndex++}`;
      params.push(status);
    }
    if (brand) {
      whereClause += ` AND v.brand = $${paramIndex++}`;
      params.push(brand);
    }

    const result = await query(`
      SELECT v.*, d.name as driver_name, d.phone as driver_phone,
        (SELECT COUNT(*) FROM maintenance WHERE vehicle_id = v.id) as maintenance_count,
        (SELECT COALESCE(SUM(cost), 0) FROM maintenance WHERE vehicle_id = v.id) as total_maintenance_cost
      FROM vehicles v
      LEFT JOIN drivers d ON v.assigned_driver = d.id
      WHERE ${whereClause}
      ORDER BY v.created_at DESC
    `, params);

    let stats = null;
    if (include_stats === 'true') {
      const statsResult = await query(`
        SELECT COUNT(*) as total,
          SUM(CASE WHEN status = 'active' OR status = 'available' THEN 1 ELSE 0 END) as available,
          SUM(CASE WHEN assigned_driver IS NOT NULL THEN 1 ELSE 0 END) as assigned,
          SUM(CASE WHEN status = 'maintenance' THEN 1 ELSE 0 END) as in_maintenance
        FROM vehicles
      `);
      stats = statsResult.rows[0];
    }

    res.json({ data: result.rows, stats, count: result.rows.length });
  } catch (error) {
    console.error('Error in vehicles report:', error);
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ طھظ‚ط±ظٹط± ط§ظ„ظ…ط±ظƒط¨ط§طھ', error: error.message });
  }
});

// طھظ‚ط±ظٹط± ط§ظ„ظ…ط¯ظپظˆط¹ط§طھ
app.get('/api/reports/payments', auth, async (req, res) => {
  try {
    const { status, driver_id, from_date, to_date, include_stats } = req.query;
    let whereClause = '1=1';
    const params = [];
    let paramIndex = 1;

    if (status && status !== 'all') {
      whereClause += ` AND p.status = $${paramIndex++}`;
      params.push(status);
    }
    if (driver_id) {
      whereClause += ` AND p.driver_id = $${paramIndex++}`;
      params.push(driver_id);
    }
    if (from_date) {
      whereClause += ` AND p.payment_date >= $${paramIndex++}`;
      params.push(from_date);
    }
    if (to_date) {
      whereClause += ` AND p.payment_date <= $${paramIndex++}`;
      params.push(to_date);
    }

    const result = await query(`
      SELECT p.*, d.name as driver_name, d.phone as driver_phone, v.plate_number as vehicle_plate
      FROM payments p
      LEFT JOIN drivers d ON p.driver_id = d.id
      LEFT JOIN vehicles v ON p.vehicle_id = v.id
      WHERE ${whereClause}
      ORDER BY p.payment_date DESC
    `, params);

    let stats = null;
    if (include_stats === 'true') {
      const statsResult = await query(`
        SELECT COUNT(*) as total_count,
          COALESCE(SUM(amount), 0) as total_amount,
          COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END), 0) as paid_amount,
          COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0) as pending_amount,
          COALESCE(SUM(CASE WHEN status = 'overdue' THEN amount ELSE 0 END), 0) as overdue_amount
        FROM payments
      `);
      stats = statsResult.rows[0];
    }

    res.json({ data: result.rows, stats, count: result.rows.length });
  } catch (error) {
    console.error('Error in payments report:', error);
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ طھظ‚ط±ظٹط± ط§ظ„ظ…ط¯ظپظˆط¹ط§طھ', error: error.message });
  }
});

// طھظ‚ط±ظٹط± ط§ظ„ط¯ظٹظˆظ†
app.get('/api/reports/debts', auth, async (req, res) => {
  try {
    const { status, driver_id, include_stats } = req.query;
    let whereClause = '1=1';
    const params = [];
    let paramIndex = 1;

    if (status && status !== 'all') {
      whereClause += ` AND d.status = $${paramIndex++}`;
      params.push(status);
    }
    if (driver_id) {
      whereClause += ` AND d.driver_id = $${paramIndex++}`;
      params.push(driver_id);
    }

    const result = await query(`
      SELECT d.*, dr.name as driver_name, dr.phone as driver_phone,
        (d.total_amount - COALESCE(d.paid_amount, 0)) as remaining_amount
      FROM debts d
      LEFT JOIN drivers dr ON d.driver_id = dr.id
      WHERE ${whereClause}
      ORDER BY d.created_at DESC
    `, params);

    let stats = null;
    if (include_stats === 'true') {
      const statsResult = await query(`
        SELECT COUNT(*) as total_count,
          COALESCE(SUM(total_amount), 0) as total_debt,
          COALESCE(SUM(paid_amount), 0) as total_paid,
          COALESCE(SUM(total_amount - COALESCE(paid_amount, 0)), 0) as total_remaining
        FROM debts
      `);
      stats = statsResult.rows[0];
    }

    res.json({ data: result.rows, stats, count: result.rows.length });
  } catch (error) {
    console.error('Error in debts report:', error);
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ طھظ‚ط±ظٹط± ط§ظ„ط¯ظٹظˆظ†', error: error.message });
  }
});

// طھظ‚ط±ظٹط± ط§ظ„طھظ…ظ„ظٹظƒ
app.get('/api/reports/ownership', auth, async (req, res) => {
  try {
    const { status, driver_id, include_stats } = req.query;
    let whereClause = '1=1';
    const params = [];
    let paramIndex = 1;

    if (status && status !== 'all') {
      whereClause += ` AND o.status = $${paramIndex++}`;
      params.push(status);
    }
    if (driver_id) {
      whereClause += ` AND o.driver_id = $${paramIndex++}`;
      params.push(driver_id);
    }

    const result = await query(`
      SELECT o.*, d.name as driver_name, d.phone as driver_phone,
        v.plate_number as vehicle_plate, v.brand as vehicle_brand, v.model as vehicle_model,
        (o.total_price - COALESCE(o.paid_amount, 0) - COALESCE(o.down_payment, 0)) as remaining_amount
      FROM ownership_vehicles o
      LEFT JOIN drivers d ON o.driver_id = d.id
      LEFT JOIN vehicles v ON o.vehicle_id = v.id
      WHERE ${whereClause}
      ORDER BY o.created_at DESC
    `, params);

    let stats = null;
    if (include_stats === 'true') {
      const statsResult = await query(`
        SELECT COUNT(*) as total_contracts,
          COALESCE(SUM(total_price), 0) as total_value,
          COALESCE(SUM(paid_amount), 0) + COALESCE(SUM(down_payment), 0) as total_paid,
          COALESCE(SUM(total_price - COALESCE(paid_amount, 0) - COALESCE(down_payment, 0)), 0) as total_remaining
        FROM ownership_vehicles
      `);
      stats = statsResult.rows[0];
    }

    res.json({ data: result.rows, stats, count: result.rows.length });
  } catch (error) {
    console.error('Error in ownership report:', error);
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ طھظ‚ط±ظٹط± ط§ظ„طھظ…ظ„ظٹظƒ', error: error.message });
  }
});

// طھظ‚ط±ظٹط± ط§ظ„طµظٹط§ظ†ط©
app.get('/api/reports/maintenance', auth, async (req, res) => {
  try {
    const { status, vehicle_id, type, from_date, to_date, include_stats } = req.query;
    let whereClause = '1=1';
    const params = [];
    let paramIndex = 1;

    if (status && status !== 'all') {
      whereClause += ` AND m.status = $${paramIndex++}`;
      params.push(status);
    }
    if (vehicle_id) {
      whereClause += ` AND m.vehicle_id = $${paramIndex++}`;
      params.push(vehicle_id);
    }
    if (type) {
      whereClause += ` AND m.type = $${paramIndex++}`;
      params.push(type);
    }
    if (from_date) {
      whereClause += ` AND m.date >= $${paramIndex++}`;
      params.push(from_date);
    }
    if (to_date) {
      whereClause += ` AND m.date <= $${paramIndex++}`;
      params.push(to_date);
    }

    const result = await query(`
      SELECT m.*, v.plate_number as vehicle_plate, v.brand as vehicle_brand, v.model as vehicle_model
      FROM maintenance m
      LEFT JOIN vehicles v ON m.vehicle_id = v.id
      WHERE ${whereClause}
      ORDER BY m.date DESC
    `, params);

    let stats = null;
    if (include_stats === 'true') {
      const statsResult = await query(`
        SELECT COUNT(*) as total_count,
          COALESCE(SUM(cost), 0) as total_cost,
          AVG(cost) as avg_cost
        FROM maintenance
      `);
      stats = statsResult.rows[0];
    }

    res.json({ data: result.rows, stats, count: result.rows.length });
  } catch (error) {
    console.error('Error in maintenance report:', error);
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ طھظ‚ط±ظٹط± ط§ظ„طµظٹط§ظ†ط©', error: error.message });
  }
});

// طھظ‚ط±ظٹط± ط§ظ„طھط£ظ…ظٹظ†
app.get('/api/reports/insurance', auth, async (req, res) => {
  try {
    const { status, vehicle_id, include_stats } = req.query;
    let whereClause = '1=1';
    const params = [];
    let paramIndex = 1;

    if (status === 'active') {
      whereClause += ' AND i.end_date >= CURRENT_DATE';
    } else if (status === 'expired') {
      whereClause += ' AND i.end_date < CURRENT_DATE';
    }
    if (vehicle_id) {
      whereClause += ` AND i.vehicle_id = $${paramIndex++}`;
      params.push(vehicle_id);
    }

    const result = await query(`
      SELECT i.*, v.plate_number as vehicle_plate, v.brand as vehicle_brand, v.model as vehicle_model,
        CASE WHEN i.end_date >= CURRENT_DATE THEN 'ط³ط§ط±ظٹ' ELSE 'ظ…ظ†طھظ‡ظٹ' END as status_text,
        (i.end_date - CURRENT_DATE) as days_remaining
      FROM insurance i
      LEFT JOIN vehicles v ON i.vehicle_id = v.id
      WHERE ${whereClause}
      ORDER BY i.end_date ASC
    `, params);

    let stats = null;
    if (include_stats === 'true') {
      const statsResult = await query(`
        SELECT COUNT(*) as total_count,
          COALESCE(SUM(amount), 0) as total_amount,
          COUNT(CASE WHEN end_date >= CURRENT_DATE THEN 1 END) as active_count,
          COUNT(CASE WHEN end_date < CURRENT_DATE THEN 1 END) as expired_count
        FROM insurance
      `);
      stats = statsResult.rows[0];
    }

    res.json({ data: result.rows, stats, count: result.rows.length });
  } catch (error) {
    console.error('Error in insurance report:', error);
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ طھظ‚ط±ظٹط± ط§ظ„طھط£ظ…ظٹظ†', error: error.message });
  }
});

// طھظ‚ط±ظٹط± ط§ظ„ط±ط®طµ
app.get('/api/reports/licenses', auth, async (req, res) => {
  try {
    const { status, type, include_stats } = req.query;
    let whereClause = '1=1';

    if (status === 'active') {
      whereClause += ' AND l.expiry_date >= CURRENT_DATE';
    } else if (status === 'expired') {
      whereClause += ' AND l.expiry_date < CURRENT_DATE';
    }

    const result = await query(`
      SELECT l.*, v.plate_number as vehicle_plate,
        CASE WHEN l.expiry_date >= CURRENT_DATE THEN 'ط³ط§ط±ظٹط©' ELSE 'ظ…ظ†طھظ‡ظٹط©' END as status_text,
        (l.expiry_date - CURRENT_DATE) as days_remaining
      FROM licenses l
      LEFT JOIN vehicles v ON l.vehicle_id = v.id
      WHERE ${whereClause}
      ORDER BY l.expiry_date ASC
    `);

    let stats = null;
    if (include_stats === 'true') {
      const statsResult = await query(`
        SELECT COUNT(*) as total_count,
          COUNT(CASE WHEN expiry_date >= CURRENT_DATE THEN 1 END) as active_count,
          COUNT(CASE WHEN expiry_date < CURRENT_DATE THEN 1 END) as expired_count
        FROM licenses
      `);
      stats = statsResult.rows[0];
    }

    res.json({ data: result.rows, stats, count: result.rows.length });
  } catch (error) {
    console.error('Error in licenses report:', error);
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ طھظ‚ط±ظٹط± ط§ظ„ط±ط®طµ', error: error.message });
  }
});

// طھظ‚ط±ظٹط± ط§ظ„ظ…طµط±ظˆظپط§طھ
app.get('/api/reports/expenses', auth, async (req, res) => {
  try {
    const { category, vehicle_id, from_date, to_date, include_stats } = req.query;
    let whereClause = '1=1';
    const params = [];
    let paramIndex = 1;

    if (category) {
      whereClause += ` AND e.category = $${paramIndex++}`;
      params.push(category);
    }
    if (vehicle_id) {
      whereClause += ` AND e.vehicle_id = $${paramIndex++}`;
      params.push(vehicle_id);
    }
    if (from_date) {
      whereClause += ` AND e.expense_date >= $${paramIndex++}`;
      params.push(from_date);
    }
    if (to_date) {
      whereClause += ` AND e.expense_date <= $${paramIndex++}`;
      params.push(to_date);
    }

    const result = await query(`
      SELECT e.*, v.plate_number as vehicle_plate
      FROM expenses e
      LEFT JOIN vehicles v ON e.vehicle_id = v.id
      WHERE ${whereClause}
      ORDER BY e.expense_date DESC
    `, params);

    let stats = null;
    if (include_stats === 'true') {
      const statsResult = await query(`
        SELECT COUNT(*) as total_count,
          COALESCE(SUM(amount), 0) as total_amount,
          AVG(amount) as avg_amount
        FROM expenses
      `);
      stats = statsResult.rows[0];
    }

    res.json({ data: result.rows, stats, count: result.rows.length });
  } catch (error) {
    console.error('Error in expenses report:', error);
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ طھظ‚ط±ظٹط± ط§ظ„ظ…طµط±ظˆظپط§طھ', error: error.message });
  }
});

// ط§ظ„طھظ‚ط±ظٹط± ط§ظ„ط´ط§ظ…ظ„
app.get('/api/reports/summary', auth, async (req, res) => {
  try {
    const drivers = await query(`
      SELECT COUNT(*) as total,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
        SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END) as inactive
      FROM drivers
    `);

    const vehicles = await query(`
      SELECT COUNT(*) as total,
        SUM(CASE WHEN status = 'active' OR status = 'available' THEN 1 ELSE 0 END) as available,
        SUM(CASE WHEN assigned_driver IS NOT NULL THEN 1 ELSE 0 END) as assigned
      FROM vehicles
    `);

    const payments = await query(`
      SELECT COUNT(*) as total,
        COALESCE(SUM(amount), 0) as total_amount,
        COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END), 0) as paid,
        COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0) as pending
      FROM payments
    `);

    const debts = await query(`
      SELECT COUNT(*) as total,
        COALESCE(SUM(total_amount), 0) as total_debt,
        COALESCE(SUM(paid_amount), 0) as paid,
        COALESCE(SUM(total_amount - COALESCE(paid_amount, 0)), 0) as remaining
      FROM debts
    `);

    const ownership = await query(`
      SELECT COUNT(*) as total,
        COALESCE(SUM(total_price), 0) as total_value,
        COALESCE(SUM(paid_amount), 0) + COALESCE(SUM(down_payment), 0) as paid,
        COALESCE(SUM(total_price - COALESCE(paid_amount, 0) - COALESCE(down_payment, 0)), 0) as remaining
      FROM ownership_vehicles
    `);

    const maintenance = await query(`
      SELECT COUNT(*) as total, COALESCE(SUM(cost), 0) as total_cost FROM maintenance
    `);

    const insurance = await query(`
      SELECT COUNT(*) as total,
        COUNT(CASE WHEN end_date >= CURRENT_DATE THEN 1 END) as active,
        COUNT(CASE WHEN end_date < CURRENT_DATE THEN 1 END) as expired
      FROM insurance
    `);

    const expenses = await query(`
      SELECT COUNT(*) as total, COALESCE(SUM(amount), 0) as total_amount FROM expenses
    `);

    res.json({
      drivers: drivers.rows[0],
      vehicles: vehicles.rows[0],
      payments: payments.rows[0],
      debts: debts.rows[0],
      ownership: ownership.rows[0],
      maintenance: maintenance.rows[0],
      insurance: insurance.rows[0],
      expenses: expenses.rows[0]
    });
  } catch (error) {
    console.error('Error in summary report:', error);
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„طھظ‚ط±ظٹط± ط§ظ„ط´ط§ظ…ظ„', error: error.message });
  }
});

// ظ‚ظˆط§ظ„ط¨ ط§ظ„طھظ‚ط§ط±ظٹط±
app.get('/api/reports/templates', auth, async (req, res) => {
  try {
    const result = await query(`
      SELECT rt.*, u.name as created_by_name
      FROM report_templates rt
      LEFT JOIN users u ON rt.created_by = u.id
      WHERE rt.is_public = true OR rt.created_by = $1
      ORDER BY rt.created_at DESC
    `, [req.user.id]);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„ظ‚ظˆط§ظ„ط¨', error: error.message });
  }
});

app.post('/api/reports/templates', auth, async (req, res) => {
  try {
    const { name, description, report_type, filters, columns, sort_by, sort_order, is_public } = req.body;
    const result = await query(`
      INSERT INTO report_templates (name, description, report_type, filters, columns, sort_by, sort_order, is_public, created_by)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id
    `, [name, description, report_type, JSON.stringify(filters || {}), JSON.stringify(columns || []), sort_by, sort_order || 'DESC', is_public || false, req.user.id]);
    res.json({ id: result.rows[0].id, message: 'طھظ… ط­ظپط¸ ط§ظ„ظ‚ط§ظ„ط¨ ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ظپط¸ ط§ظ„ظ‚ط§ظ„ط¨', error: error.message });
  }
});

app.delete('/api/reports/templates/:id', auth, async (req, res) => {
  try {
    await query('DELETE FROM report_templates WHERE id = $1 AND created_by = $2', [req.params.id, req.user.id]);
    res.json({ message: 'طھظ… ط­ط°ظپ ط§ظ„ظ‚ط§ظ„ط¨' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„ظ‚ط§ظ„ط¨', error: error.message });
  }
});

// ط§ظ„طھظ‚ط§ط±ظٹط± ط§ظ„ظ…ط¬ط¯ظˆظ„ط©
app.get('/api/reports/scheduled', auth, async (req, res) => {
  try {
    const result = await query(`
      SELECT sr.*, u.name as created_by_name
      FROM scheduled_reports sr
      LEFT JOIN users u ON sr.created_by = u.id
      ORDER BY sr.created_at DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„طھظ‚ط§ط±ظٹط± ط§ظ„ظ…ط¬ط¯ظˆظ„ط©', error: error.message });
  }
});

app.post('/api/reports/scheduled', auth, async (req, res) => {
  try {
    const { name, report_type, schedule_type, schedule_time, schedule_day, schedule_date, recipients, export_format, filters, is_active } = req.body;
    const result = await query(`
      INSERT INTO scheduled_reports (name, report_type, schedule_type, schedule_time, schedule_day, schedule_date, recipients, export_format, filters, is_active, created_by)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING id
    `, [name, report_type, schedule_type, schedule_time, schedule_day, schedule_date, JSON.stringify(recipients || []), export_format || 'pdf', JSON.stringify(filters || {}), is_active !== false, req.user.id]);
    res.json({ id: result.rows[0].id, message: 'طھظ… ط¥ظ†ط´ط§ط، ط§ظ„طھظ‚ط±ظٹط± ط§ظ„ظ…ط¬ط¯ظˆظ„' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¥ظ†ط´ط§ط، ط§ظ„طھظ‚ط±ظٹط± ط§ظ„ظ…ط¬ط¯ظˆظ„', error: error.message });
  }
});

app.put('/api/reports/scheduled/:id', auth, async (req, res) => {
  try {
    const { name, report_type, schedule_type, schedule_time, schedule_day, schedule_date, recipients, export_format, filters, is_active } = req.body;
    await query(`
      UPDATE scheduled_reports SET name=$1, report_type=$2, schedule_type=$3, schedule_time=$4, schedule_day=$5, schedule_date=$6, recipients=$7, export_format=$8, filters=$9, is_active=$10
      WHERE id=$11
    `, [name, report_type, schedule_type, schedule_time, schedule_day, schedule_date, JSON.stringify(recipients || []), export_format, JSON.stringify(filters || {}), is_active, req.params.id]);
    res.json({ message: 'طھظ… طھط­ط¯ظٹط« ط§ظ„طھظ‚ط±ظٹط± ط§ظ„ظ…ط¬ط¯ظˆظ„' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھط­ط¯ظٹط« ط§ظ„طھظ‚ط±ظٹط± ط§ظ„ظ…ط¬ط¯ظˆظ„', error: error.message });
  }
});

app.delete('/api/reports/scheduled/:id', auth, async (req, res) => {
  try {
    await query('DELETE FROM scheduled_reports WHERE id = $1', [req.params.id]);
    res.json({ message: 'طھظ… ط­ط°ظپ ط§ظ„طھظ‚ط±ظٹط± ط§ظ„ظ…ط¬ط¯ظˆظ„' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„طھظ‚ط±ظٹط± ط§ظ„ظ…ط¬ط¯ظˆظ„', error: error.message });
  }
});

app.post('/api/reports/scheduled/:id/run', auth, async (req, res) => {
  try {
    await query('UPDATE scheduled_reports SET last_run = CURRENT_TIMESTAMP WHERE id = $1', [req.params.id]);
    res.json({ message: 'طھظ… طھط´ط؛ظٹظ„ ط§ظ„طھظ‚ط±ظٹط±' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھط´ط؛ظٹظ„ ط§ظ„طھظ‚ط±ظٹط±', error: error.message });
  }
});

// ط³ط¬ظ„ ط§ظ„طھظ‚ط§ط±ظٹط±
app.get('/api/reports/history', auth, async (req, res) => {
  try {
    const { limit = 50 } = req.query;
    const result = await query(`
      SELECT rh.*, u.name as generated_by_name
      FROM report_history rh
      LEFT JOIN users u ON rh.generated_by = u.id
      ORDER BY rh.created_at DESC
      LIMIT $1
    `, [parseInt(limit)]);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط³ط¬ظ„ ط§ظ„طھظ‚ط§ط±ظٹط±', error: error.message });
  }
});

app.post('/api/reports/history', auth, async (req, res) => {
  try {
    const { report_type, report_name, filters, record_count, export_format } = req.body;
    await query(`
      INSERT INTO report_history (report_type, report_name, filters, record_count, export_format, generated_by)
      VALUES ($1, $2, $3, $4, $5, $6)
    `, [report_type, report_name, JSON.stringify(filters || {}), record_count, export_format, req.user.id]);
    res.json({ message: 'تم حفظ السجل' });
  } catch (error) {
    res.status(500).json({ message: 'خطأ في حفظ السجل', error: error.message });
  }
});

// ==================== Additional Notifications API ====================
// جلب الإشعارات مع الفلاتر
app.get('/api/notifications', auth, async (req, res) => {
  try {
    const { category, type, is_read, limit = 50 } = req.query;

    let whereClause = '1=1';
    const params = [];
    let paramIndex = 1;

    if (category && category !== 'all') {
      whereClause += ` AND category = $${paramIndex++}`;
      params.push(category);
    }
    if (type && type !== 'all') {
      whereClause += ` AND type = $${paramIndex++}`;
      params.push(type);
    }
    if (is_read !== undefined && is_read !== 'all') {
      whereClause += ` AND is_read = $${paramIndex++}`;
      params.push(is_read === 'true');
    }

    params.push(parseInt(limit));

    const result = await query(`
      SELECT * FROM notifications 
      WHERE ${whereClause}
      ORDER BY priority DESC, created_at DESC
      LIMIT $${paramIndex}
    `, params);

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„ط¥ط´ط¹ط§ط±ط§طھ', error: error.message });
  }
});

// طھط­ط¯ظٹط« ط­ط§ظ„ط© ط§ظ„ظ‚ط±ط§ط،ط©
app.put('/api/notifications/:id/read', auth, async (req, res) => {
  try {
    await query(`
      UPDATE notifications SET is_read = true, read_at = CURRENT_TIMESTAMP
      WHERE id = $1
    `, [req.params.id]);
    res.json({ message: 'طھظ… طھط­ط¯ظٹط« ط§ظ„ط¥ط´ط¹ط§ط±' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھط­ط¯ظٹط« ط§ظ„ط¥ط´ط¹ط§ط±', error: error.message });
  }
});

// طھط­ط¯ظٹط¯ ط¬ظ…ظٹط¹ ط§ظ„ط¥ط´ط¹ط§ط±ط§طھ ظƒظ…ظ‚ط±ظˆط،ط©
app.put('/api/notifications/read-all', auth, async (req, res) => {
  try {
    await query(`
      UPDATE notifications SET is_read = true, read_at = CURRENT_TIMESTAMP
      WHERE is_read = false
    `);
    res.json({ message: 'طھظ… طھط­ط¯ظٹط« ط¬ظ…ظٹط¹ ط§ظ„ط¥ط´ط¹ط§ط±ط§طھ' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ طھط­ط¯ظٹط« ط§ظ„ط¥ط´ط¹ط§ط±ط§طھ', error: error.message });
  }
});

// ط­ط°ظپ ط¥ط´ط¹ط§ط±
app.delete('/api/notifications/:id', auth, async (req, res) => {
  try {
    await query('DELETE FROM notifications WHERE id = $1', [req.params.id]);
    res.json({ message: 'طھظ… ط­ط°ظپ ط§ظ„ط¥ط´ط¹ط§ط±' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„ط¥ط´ط¹ط§ط±', error: error.message });
  }
});

// ط­ط°ظپ ط§ظ„ط¥ط´ط¹ط§ط±ط§طھ ط§ظ„ظ…ظ‚ط±ظˆط،ط©
app.delete('/api/notifications/clear/read', auth, async (req, res) => {
  try {
    const result = await query('DELETE FROM notifications WHERE is_read = true');
    res.json({ message: 'طھظ… ط­ط°ظپ ط§ظ„ط¥ط´ط¹ط§ط±ط§طھ ط§ظ„ظ…ظ‚ط±ظˆط،ط©', count: result.rowCount });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„ط¥ط´ط¹ط§ط±ط§طھ', error: error.message });
  }
});

// ط­ط°ظپ ط¬ظ…ظٹط¹ ط§ظ„ط¥ط´ط¹ط§ط±ط§طھ
app.delete('/api/notifications/clear/all', auth, async (req, res) => {
  try {
    const result = await query('DELETE FROM notifications');
    res.json({ message: 'طھظ… ط­ط°ظپ ط¬ظ…ظٹط¹ ط§ظ„ط¥ط´ط¹ط§ط±ط§طھ', count: result.rowCount });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„ط¥ط´ط¹ط§ط±ط§طھ', error: error.message });
  }
});

// ط¥ط­طµط§ط¦ظٹط§طھ ط§ظ„ط¥ط´ط¹ط§ط±ط§طھ
app.get('/api/notifications/stats', auth, async (req, res) => {
  try {
    const result = await query(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN is_read = false THEN 1 END) as unread,
        COUNT(CASE WHEN category = 'insurance' THEN 1 END) as insurance,
        COUNT(CASE WHEN category = 'license' THEN 1 END) as license,
        COUNT(CASE WHEN category = 'payment' THEN 1 END) as payment,
        COUNT(CASE WHEN category = 'maintenance' THEN 1 END) as maintenance,
        COUNT(CASE WHEN category = 'contract' THEN 1 END) as contract,
        COUNT(CASE WHEN priority = 2 THEN 1 END) as high_priority,
        COUNT(CASE WHEN priority = 1 THEN 1 END) as medium_priority,
        COUNT(CASE WHEN priority = 0 THEN 1 END) as low_priority
      FROM notifications
    `);
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„ط¥ط­طµط§ط¦ظٹط§طھ', error: error.message });
  }
});

// ==================== Search Routes ====================
// ط§ظ„ط¨ط­ط« ط§ظ„ط´ط§ظ…ظ„
app.get('/api/search', auth, async (req, res) => {
  try {
    const { q, category, limit = 20 } = req.query;

    if (!q || q.length < 2) {
      return res.json({ results: [], total: 0 });
    }

    const searchQuery = `%${q.toLowerCase()}%`;
    const results = [];
    const maxPerCategory = Math.ceil(limit / 4);

    // ط§ظ„ط¨ط­ط« ظپظٹ ط§ظ„ط³ط§ط¦ظ‚ظٹظ†
    if (!category || category === 'drivers') {
      const driversResult = await query(`
        SELECT id, name, phone, national_id, status
        FROM drivers
        WHERE LOWER(name) LIKE $1 OR phone LIKE $1 OR national_id LIKE $1
        ORDER BY CASE WHEN LOWER(name) LIKE $2 THEN 0 ELSE 1 END, name
        LIMIT $3
      `, [searchQuery, `${q.toLowerCase()}%`, maxPerCategory]);

      driversResult.rows.forEach(row => {
        results.push({
          id: row.id,
          title: row.name,
          subtitle: row.phone || row.national_id,
          category: 'drivers',
          status: row.status
        });
      });
    }

    // ط§ظ„ط¨ط­ط« ظپظٹ ط§ظ„ظ…ط±ظƒط¨ط§طھ
    if (!category || category === 'vehicles') {
      const vehiclesResult = await query(`
        SELECT id, plate_number, brand, model, year, status
        FROM vehicles
        WHERE LOWER(plate_number) LIKE $1 OR LOWER(brand) LIKE $1 OR LOWER(model) LIKE $1
        ORDER BY CASE WHEN LOWER(plate_number) LIKE $2 THEN 0 ELSE 1 END, plate_number
        LIMIT $3
      `, [searchQuery, `${q.toLowerCase()}%`, maxPerCategory]);

      vehiclesResult.rows.forEach(row => {
        results.push({
          id: row.id,
          title: row.plate_number,
          subtitle: `${row.brand} ${row.model} ${row.year || ''}`.trim(),
          category: 'vehicles',
          status: row.status
        });
      });
    }

    // ط§ظ„ط¨ط­ط« ظپظٹ ط§ظ„ظ…ط¯ظپظˆط¹ط§طھ
    if (!category || category === 'payments') {
      const paymentsResult = await query(`
        SELECT p.id, p.amount, p.status, p.payment_type, d.name as driver_name
        FROM payments p
        LEFT JOIN drivers d ON p.driver_id = d.id
        WHERE LOWER(d.name) LIKE $1 OR CAST(p.amount AS TEXT) LIKE $1
        ORDER BY p.payment_date DESC
        LIMIT $2
      `, [searchQuery, maxPerCategory]);

      paymentsResult.rows.forEach(row => {
        results.push({
          id: row.id,
          title: row.driver_name || 'ظ…ط¯ظپظˆط¹ط§طھ',
          subtitle: `${Number(row.amount).toLocaleString('ar-SA')} ط±.ط³`,
          category: 'payments',
          status: row.status
        });
      });
    }

    res.json({ results: results.slice(0, limit), total: results.length, query: q });
  } catch (error) {
    console.error('ط®ط·ط£ ظپظٹ ط§ظ„ط¨ط­ط«:', error);
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط§ظ„ط¨ط­ط«', error: error.message, results: [] });
  }
});

// ط§ظ‚طھط±ط§ط­ط§طھ ط§ظ„ط¨ط­ط«
app.get('/api/search/suggestions', auth, async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.length < 1) return res.json({ suggestions: [] });

    const searchQuery = `${q.toLowerCase()}%`;
    const suggestions = [];

    const driversResult = await query(`SELECT DISTINCT name FROM drivers WHERE LOWER(name) LIKE $1 LIMIT 5`, [searchQuery]);
    driversResult.rows.forEach(row => suggestions.push({ text: row.name, type: 'driver' }));

    const vehiclesResult = await query(`SELECT DISTINCT plate_number FROM vehicles WHERE LOWER(plate_number) LIKE $1 LIMIT 5`, [searchQuery]);
    vehiclesResult.rows.forEach(row => suggestions.push({ text: row.plate_number, type: 'vehicle' }));

    res.json({ suggestions: suggestions.slice(0, 10) });
  } catch (error) {
    res.status(500).json({ suggestions: [] });
  }
});

// ==================== Documents & Upload Routes ====================
const multer = require('multer');

// ط¥ظ†ط´ط§ط، ظ…ط¬ظ„ط¯ uploads
const uploadsDir = require('path').join(__dirname, 'uploads');
const fsModule = require('fs');
if (!fsModule.existsSync(uploadsDir)) {
  fsModule.mkdirSync(uploadsDir, { recursive: true });
}

// ط¥ط¹ط¯ط§ط¯ multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const type = req.params.entityType || 'documents';
    const typeDir = require('path').join(uploadsDir, type);
    if (!fsModule.existsSync(typeDir)) {
      fsModule.mkdirSync(typeDir, { recursive: true });
    }
    cb(null, typeDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = require('path').extname(file.originalname);
    cb(null, 'file-' + uniqueSuffix + ext);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|xls|xlsx/;
    const extname = allowedTypes.test(require('path').extname(file.originalname).toLowerCase());
    if (extname) {
      return cb(null, true);
    }
    cb(new Error('ظ†ظˆط¹ ط§ظ„ظ…ظ„ظپ ط؛ظٹط± ظ…ط³ظ…ظˆط­'));
  }
});

// Serve uploaded files
app.use('/uploads', express.static(uploadsDir));

// ط¬ظ„ط¨ ظ…ط³طھظ†ط¯ط§طھ ط§ظ„ظƒظٹط§ظ† (ط³ط§ط¦ظ‚ ط£ظˆ ظ…ط±ظƒط¨ط©)
app.get('/api/documents/:entityType/:entityId', auth, async (req, res) => {
  try {
    const { entityType, entityId } = req.params;
    const table = entityType === 'driver' ? 'driver_documents' : 'vehicle_documents';
    const idField = entityType === 'driver' ? 'driver_id' : 'vehicle_id';

    const result = await query(`
      SELECT * FROM ${table} 
      WHERE ${idField} = $1 
      ORDER BY created_at DESC
    `, [entityId]);

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط¬ظ„ط¨ ط§ظ„ظ…ط³طھظ†ط¯ط§طھ', error: error.message });
  }
});

// ط±ظپط¹ ظ…ط³طھظ†ط¯ ط¬ط¯ظٹط¯
app.post('/api/documents/:entityType/:entityId/upload', auth, upload.single('file'), async (req, res) => {
  try {
    const { entityType, entityId } = req.params;
    const { document_type, document_name, document_number, issue_date, expiry_date, issuing_authority, notes } = req.body;

    const table = entityType === 'driver' ? 'driver_documents' : 'vehicle_documents';
    const idField = entityType === 'driver' ? 'driver_id' : 'vehicle_id';

    let file_url = null;
    let file_type = null;
    let file_size = null;

    if (req.file) {
      file_url = `/uploads/${entityType}/${req.file.filename}`;
      file_type = req.file.mimetype;
      file_size = req.file.size;
    }

    const result = await query(`
      INSERT INTO ${table} (${idField}, document_type, document_number, issue_date, expiry_date, file_path, notes, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, 'valid')
      RETURNING *
    `, [entityId, document_type, document_number, issue_date || null, expiry_date || null, file_url, notes]);

    // ط¥ط¶ط§ظپط© ط§ظ„ط­ظ‚ظˆظ„ ط§ظ„ط¥ط¶ط§ظپظٹط© ظ„ظ„ط§ط³طھط¬ط§ط¨ط©
    const doc = result.rows[0];
    doc.document_name = document_name || document_type;
    doc.file_url = file_url;
    doc.file_type = file_type;
    doc.file_size = file_size;

    res.status(201).json({ message: 'طھظ… ط±ظپط¹ ط§ظ„ظ…ط³طھظ†ط¯ ط¨ظ†ط¬ط§ط­', document: doc });
  } catch (error) {
    console.error('ط®ط·ط£ ظپظٹ ط±ظپط¹ ط§ظ„ظ…ط³طھظ†ط¯:', error);
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط±ظپط¹ ط§ظ„ظ…ط³طھظ†ط¯', error: error.message });
  }
});

// ط­ط°ظپ ظ…ط³طھظ†ط¯
app.delete('/api/documents/:entityType/:docId', auth, async (req, res) => {
  try {
    const { entityType, docId } = req.params;
    const table = entityType === 'driver' ? 'driver_documents' : 'vehicle_documents';

    // ط¬ظ„ط¨ ظ…ط³ط§ط± ط§ظ„ظ…ظ„ظپ ظ‚ط¨ظ„ ط§ظ„ط­ط°ظپ
    const doc = await query(`SELECT file_path FROM ${table} WHERE id = $1`, [docId]);

    if (doc.rows.length > 0 && doc.rows[0].file_path) {
      const filePath = require('path').join(__dirname, doc.rows[0].file_path);
      if (fsModule.existsSync(filePath)) {
        fsModule.unlinkSync(filePath);
      }
    }

    await query(`DELETE FROM ${table} WHERE id = $1`, [docId]);
    res.json({ message: 'طھظ… ط­ط°ظپ ط§ظ„ظ…ط³طھظ†ط¯ ط¨ظ†ط¬ط§ط­' });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط­ط°ظپ ط§ظ„ظ…ط³طھظ†ط¯', error: error.message });
  }
});

// ط±ظپط¹ ظ…ظ„ظپ ط¹ط§ظ…
app.post('/api/upload', auth, upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'ظ„ظ… ظٹطھظ… ط±ظپط¹ ط£ظٹ ظ…ظ„ظپ' });
    }
    const fileUrl = `/uploads/general/${req.file.filename}`;
    res.json({
      message: 'طھظ… ط±ظپط¹ ط§ظ„ظ…ظ„ظپ ط¨ظ†ط¬ط§ط­',
      file: {
        filename: req.file.filename,
        originalname: req.file.originalname,
        url: fileUrl,
        size: req.file.size
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'ط®ط·ط£ ظپظٹ ط±ظپط¹ ط§ظ„ظ…ظ„ظپ', error: error.message });
  }
});

// ==================== Backup Routes ====================
// ط¬ظ„ط¨ ظ‚ط§ط¦ظ…ط© ط§ظ„ظ†ط³ط® ط§ظ„ط§ط­طھظٹط§ط·ظٹط©
app.get('/api/backup', auth, (req, res) => {
  try {
    const result = backupService.listBackups();
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ط¥ط­طµط§ط¦ظٹط§طھ ط§ظ„ظ†ط³ط® ط§ظ„ط§ط­طھظٹط§ط·ظٹ
app.get('/api/backup/stats', auth, (req, res) => {
  try {
    const stats = backupService.getBackupStats();
    res.json({ success: true, stats });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ط¥ظ†ط´ط§ط، ظ†ط³ط®ط© ط§ط­طھظٹط§ط·ظٹط©
app.post('/api/backup/create', auth, async (req, res) => {
  try {
    const { description, tables } = req.body;
    const result = await backupService.createBackup({
      type: 'manual',
      description: description || 'ظ†ط³ط®ط© ط§ط­طھظٹط§ط·ظٹط© ظٹط¯ظˆظٹط©',
      tables,
      createdBy: req.user.id
    });
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ط§ط³طھط¹ط§ط¯ط© ظ†ط³ط®ط© ط§ط­طھظٹط§ط·ظٹط©
app.post('/api/backup/restore/:id', auth, async (req, res) => {
  try {
    const { tables, clearExisting, skipErrors } = req.body;
    const result = await backupService.restoreBackup(req.params.id, {
      tables,
      clearExisting: clearExisting !== false,
      skipErrors: skipErrors === true
    });
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// طھط­ظ…ظٹظ„ ظ†ط³ط®ط© ط§ط­طھظٹط§ط·ظٹط©
app.get('/api/backup/download/:id', auth, (req, res) => {
  try {
    const backup = backupService.getBackupFile(req.params.id);
    if (!backup) {
      return res.status(404).json({ success: false, error: 'ط§ظ„ظ†ط³ط®ط© ط؛ظٹط± ظ…ظˆط¬ظˆط¯ط©' });
    }
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${backup.filename}"`);
    res.send(backup.content);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ط­ط°ظپ ظ†ط³ط®ط© ط§ط­طھظٹط§ط·ظٹط©
app.delete('/api/backup/:id', auth, (req, res) => {
  try {
    const result = backupService.deleteBackup(req.params.id);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// طھظپط¹ظٹظ„/ط¥ظٹظ‚ط§ظپ ط§ظ„ظ†ط³ط® ط§ظ„طھظ„ظ‚ط§ط¦ظٹ
app.post('/api/backup/auto', auth, (req, res) => {
  try {
    const { enabled, intervalHours = 24 } = req.body;
    if (enabled) {
      backupService.startAutoBackup(intervalHours);
      res.json({ success: true, message: `طھظ… طھظپط¹ظٹظ„ ط§ظ„ظ†ط³ط® ط§ظ„طھظ„ظ‚ط§ط¦ظٹ ظƒظ„ ${intervalHours} ط³ط§ط¹ط©` });
    } else {
      backupService.stopAutoBackup();
      res.json({ success: true, message: 'طھظ… ط¥ظٹظ‚ط§ظپ ط§ظ„ظ†ط³ط® ط§ظ„طھظ„ظ‚ط§ط¦ظٹ' });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== Static Files ====================
// خدمة الملفات المرفوعة
app.use('/uploads', express.static(require('path').join(__dirname, 'uploads')));

// ==================== External Routes ====================
// استخدام الـ routes المحدثة
const settingsRoutes = require('./routes/settings');
const paymentsRoutes = require('./routes/payments');
const driversRoutes = require('./routes/drivers');
const documentsRoutes = require('./routes/documents');
const licensesRoutes = require('./routes/licenses');

app.use('/api/settings', settingsRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/drivers', driversRoutes);
app.use('/api/documents', documentsRoutes);
app.use('/api/licenses', licensesRoutes);

// ==================== Health Check ====================
app.get('/api/health', async (req, res) => {
  try {
    await query('SELECT 1');
    res.json({ 
      status: 'ok', 
      timestamp: new Date().toISOString(),
      database: 'connected'
    });
  } catch (error) {
    res.status(503).json({ 
      status: 'error', 
      timestamp: new Date().toISOString(),
      database: 'disconnected',
      error: error.message 
    });
  }
});

// ==================== Error Handling ====================
// ظ…ط¹ط§ظ„ط¬ ط§ظ„ظ€ 404
app.use(notFoundHandler);

// ظ…ط¹ط§ظ„ط¬ ط§ظ„ط£ط®ط·ط§ط، ط§ظ„ط¹ط§ظ…
app.use(errorHandler);

// ==================== Start Server ====================
async function startServer() {
  try {
    // طھظ‡ظٹط¦ط© ظ‚ط§ط¹ط¯ط© ط§ظ„ط¨ظٹط§ظ†ط§طھ
    await initDatabase();

    // طھظپط¹ظٹظ„ ظ†ط¸ط§ظ… ط§ظ„ط¥ط´ط¹ط§ط±ط§طھ ط§ظ„طھظ„ظ‚ط§ط¦ظٹط©
    notificationGenerator.start();

    app.listen(PORT, () => {
      console.log(`ًںڑ€ ط§ظ„ط³ظٹط±ظپط± ظٹط¹ظ…ظ„ ط¹ظ„ظ‰ ط§ظ„ظ…ظ†ظپط° ${PORT}`);
      console.log(`ًں“¦ ظ‚ط§ط¹ط¯ط© ط§ظ„ط¨ظٹط§ظ†ط§طھ: PostgreSQL`);
      console.log(`ًں”” ظ†ط¸ط§ظ… ط§ظ„ط¥ط´ط¹ط§ط±ط§طھ ط§ظ„طھظ„ظ‚ط§ط¦ظٹط©: ظ…ظپط¹ظ‘ظ„`);
    });
  } catch (error) {
    console.error('â‌Œ ظپط´ظ„ طھط´ط؛ظٹظ„ ط§ظ„ط³ظٹط±ظپط±:', error);
    process.exit(1);
  }
}

startServer();

module.exports = app;
