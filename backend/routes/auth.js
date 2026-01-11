const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');
const { auth } = require('../middleware/auth');
const { getUserPermissions, getUserRole } = require('../middleware/permissions');
const { logLogin, logLogout } = require('../services/auditService');

const router = express.Router();

// تسجيل الدخول
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const ipAddress = req.ip || req.connection?.remoteAddress;
    const userAgent = req.headers?.['user-agent'];

    if (!username || !password) {
      return res.status(400).json({ message: 'الرجاء إدخال اسم المستخدم وكلمة المرور' });
    }

    const [users] = await pool.query(
      'SELECT * FROM users WHERE username = ?',
      [username]
    );

    if (users.length === 0) {
      await logLogin(null, username, ipAddress, userAgent, false);
      return res.status(401).json({ message: 'اسم المستخدم أو كلمة المرور غير صحيحة' });
    }

    const user = users[0];

    // التحقق من حالة المستخدم
    if (user.status === 'inactive') {
      await logLogin(user.id, username, ipAddress, userAgent, false);
      return res.status(401).json({ message: 'الحساب غير مفعل' });
    }

    if (user.status === 'suspended') {
      await logLogin(user.id, username, ipAddress, userAgent, false);
      return res.status(401).json({ message: 'الحساب موقوف' });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      await logLogin(user.id, username, ipAddress, userAgent, false);
      return res.status(401).json({ message: 'اسم المستخدم أو كلمة المرور غير صحيحة' });
    }

    // جلب الدور والصلاحيات
    const [role, permissions] = await Promise.all([
      getUserRole(user.id),
      getUserPermissions(user.id)
    ]);

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role, role_id: user.role_id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    // تحديث آخر تسجيل دخول
    await pool.query('UPDATE users SET last_login = NOW() WHERE id = ?', [user.id]);

    // تسجيل عملية الدخول
    await logLogin(user.id, username, ipAddress, userAgent, true);

    res.json({
      message: 'تم تسجيل الدخول بنجاح',
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        phone: user.phone,
        name: user.name,
        role: user.role,
        role_id: user.role_id,
        role_name: role?.name,
        role_name_ar: role?.name_ar,
        status: user.status,
        avatar: user.avatar
      },
      permissions: permissions.map(p => p.name)
    });
  } catch (error) {
    console.error('خطأ في تسجيل الدخول:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// الحصول على معلومات المستخدم الحالي
router.get('/me', auth, async (req, res) => {
  try {
    const [users] = await pool.query(
      'SELECT id, username, email, name, phone, role, avatar, created_at FROM users WHERE id = ?',
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: 'المستخدم غير موجود' });
    }

    res.json(users[0]);
  } catch (error) {
    console.error('خطأ في جلب معلومات المستخدم:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// تحديث الملف الشخصي
router.put('/profile', auth, async (req, res) => {
  try {
    const { username, email, phone, name, avatar } = req.body;
    const userId = req.user.id;

    // التحقق من عدم تكرار البريد أو اسم المستخدم
    const [existing] = await pool.query(
      'SELECT id FROM users WHERE (username = ? OR email = ?) AND id != ?',
      [username, email, userId]
    );

    if (existing.length > 0) {
      return res.status(400).json({ message: 'اسم المستخدم أو البريد الإلكتروني مستخدم من قبل مستخدم آخر' });
    }

    await pool.query(
      'UPDATE users SET username = ?, email = ?, phone = ?, name = ?, avatar = ? WHERE id = ?',
      [username, email, phone || null, name || null, avatar || null, userId]
    );

    const [updatedUser] = await pool.query(
      'SELECT id, username, email, phone, name, role, avatar, created_at FROM users WHERE id = ?',
      [userId]
    );

    res.json({
      message: 'تم تحديث الملف الشخصي بنجاح',
      user: updatedUser[0]
    });
  } catch (error) {
    console.error('خطأ في تحديث الملف الشخصي:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// تغيير كلمة المرور
router.put('/change-password', auth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'الرجاء إدخال كلمة المرور الحالية والجديدة' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل' });
    }

    // جلب كلمة المرور الحالية
    const [users] = await pool.query('SELECT password FROM users WHERE id = ?', [userId]);
    
    if (users.length === 0) {
      return res.status(404).json({ message: 'المستخدم غير موجود' });
    }

    // التحقق من كلمة المرور الحالية
    const isMatch = await bcrypt.compare(currentPassword, users[0].password);
    if (!isMatch) {
      return res.status(401).json({ message: 'كلمة المرور الحالية غير صحيحة' });
    }

    // تشفير وحفظ كلمة المرور الجديدة
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, userId]);

    res.json({ message: 'تم تغيير كلمة المرور بنجاح' });
  } catch (error) {
    console.error('خطأ في تغيير كلمة المرور:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// تسجيل مستخدم جديد (للأدمن فقط)
router.post('/register', auth, async (req, res) => {
  try {
    const { username, email, password, role } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: 'الرجاء إدخال جميع الحقول المطلوبة' });
    }

    // التحقق من وجود المستخدم
    const [existing] = await pool.query(
      'SELECT id FROM users WHERE username = ? OR email = ?',
      [username, email]
    );

    if (existing.length > 0) {
      return res.status(400).json({ message: 'اسم المستخدم أو البريد الإلكتروني موجود مسبقاً' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
      [username, email, hashedPassword, role || 'user']
    );

    res.status(201).json({
      message: 'تم إنشاء المستخدم بنجاح',
      userId: result.insertId
    });
  } catch (error) {
    console.error('خطأ في إنشاء المستخدم:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

module.exports = router;
