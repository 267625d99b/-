/**
 * Security Middleware
 * يوفر حماية شاملة للـ API
 */

// ==================== Rate Limiting ====================
const rateLimitStore = new Map();

/**
 * Rate Limiter مخصص (بدون مكتبات خارجية)
 */
const createRateLimiter = (options = {}) => {
  const {
    windowMs = 60 * 1000,      // نافذة زمنية (1 دقيقة افتراضياً)
    max = 100,                  // أقصى عدد طلبات
    message = 'تم تجاوز الحد الأقصى للطلبات، حاول لاحقاً',
    keyGenerator = (req) => req.ip || req.connection.remoteAddress,
    skip = () => false,
    onLimitReached = null
  } = options;

  // تنظيف دوري للذاكرة
  setInterval(() => {
    const now = Date.now();
    for (const [key, data] of rateLimitStore.entries()) {
      if (now - data.startTime > windowMs) {
        rateLimitStore.delete(key);
      }
    }
  }, windowMs);

  return (req, res, next) => {
    if (skip(req)) return next();

    const key = keyGenerator(req);
    const now = Date.now();
    
    let record = rateLimitStore.get(key);
    
    if (!record || now - record.startTime > windowMs) {
      record = { count: 1, startTime: now };
      rateLimitStore.set(key, record);
    } else {
      record.count++;
    }

    // إضافة headers
    const remaining = Math.max(0, max - record.count);
    const resetTime = Math.ceil((record.startTime + windowMs - now) / 1000);
    
    res.setHeader('X-RateLimit-Limit', max);
    res.setHeader('X-RateLimit-Remaining', remaining);
    res.setHeader('X-RateLimit-Reset', resetTime);

    if (record.count > max) {
      if (onLimitReached) onLimitReached(req, res);
      
      res.setHeader('Retry-After', resetTime);
      return res.status(429).json({
        success: false,
        message,
        retryAfter: resetTime
      });
    }

    next();
  };
};

// Rate limiters مختلفة لكل نوع من الـ endpoints
const rateLimiters = {
  // عام - 2000 طلب/دقيقة (زيادة للتطوير)
  general: createRateLimiter({
    windowMs: 60 * 1000,
    max: 2000,
    message: 'تم تجاوز الحد الأقصى للطلبات'
  }),

  // تسجيل الدخول - 20 محاولات/15 دقيقة
  auth: createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: 'تم تجاوز عدد محاولات تسجيل الدخول، انتظر 15 دقيقة',
    keyGenerator: (req) => `auth_${req.ip}_${req.body?.username || ''}`
  }),

  // API عام - 3000 طلب/دقيقة
  api: createRateLimiter({
    windowMs: 60 * 1000,
    max: 3000,
    message: 'تم تجاوز الحد الأقصى لطلبات API'
  }),

  // التقارير - 200 طلب/دقيقة
  reports: createRateLimiter({
    windowMs: 60 * 1000,
    max: 200,
    message: 'تم تجاوز الحد الأقصى لطلبات التقارير'
  }),

  // التصدير - 100 طلبات/دقيقة
  export: createRateLimiter({
    windowMs: 60 * 1000,
    max: 100,
    message: 'تم تجاوز الحد الأقصى لطلبات التصدير'
  }),

  // رفع الملفات - 100 طلب/دقيقة
  upload: createRateLimiter({
    windowMs: 60 * 1000,
    max: 100,
    message: 'تم تجاوز الحد الأقصى لرفع الملفات'
  })
};

// ==================== Input Sanitization ====================
/**
 * تنظيف المدخلات من XSS والأكواد الضارة
 */
const sanitizeInput = (input) => {
  if (typeof input === 'string') {
    // إزالة HTML tags
    let clean = input.replace(/<[^>]*>/g, '');
    // إزالة JavaScript events
    clean = clean.replace(/on\w+\s*=/gi, '');
    // إزالة javascript: URLs
    clean = clean.replace(/javascript:/gi, '');
    // إزالة data: URLs
    clean = clean.replace(/data:/gi, '');
    // تحويل الرموز الخاصة
    clean = clean
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;');
    return clean.trim();
  }
  return input;
};

/**
 * تنظيف كائن كامل
 */
const sanitizeObject = (obj) => {
  if (obj === null || obj === undefined) return obj;
  
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item));
  }
  
  if (typeof obj === 'object') {
    const sanitized = {};
    for (const [key, value] of Object.entries(obj)) {
      // تجاهل الحقول الحساسة
      if (['password', 'token', 'secret'].includes(key.toLowerCase())) {
        sanitized[key] = value;
      } else {
        sanitized[key] = sanitizeObject(value);
      }
    }
    return sanitized;
  }
  
  if (typeof obj === 'string') {
    return sanitizeInput(obj);
  }
  
  return obj;
};

/**
 * Middleware لتنظيف المدخلات
 */
const sanitizeMiddleware = (req, res, next) => {
  if (req.body) {
    req.body = sanitizeObject(req.body);
  }
  if (req.query) {
    req.query = sanitizeObject(req.query);
  }
  if (req.params) {
    req.params = sanitizeObject(req.params);
  }
  next();
};

// ==================== Input Validation ====================
/**
 * قواعد التحقق الشائعة
 */
const validators = {
  // التحقق من البريد الإلكتروني
  isEmail: (value) => {
    if (!value) return true; // اختياري
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(value);
  },

  // التحقق من رقم الهاتف السعودي
  isPhone: (value) => {
    if (!value) return true;
    const phoneRegex = /^(05|5|009665|\+9665)[0-9]{8}$/;
    return phoneRegex.test(value.replace(/\s/g, ''));
  },

  // التحقق من الرقم
  isNumber: (value) => {
    if (value === null || value === undefined || value === '') return true;
    return !isNaN(parseFloat(value)) && isFinite(value);
  },

  // التحقق من الرقم الموجب
  isPositiveNumber: (value) => {
    if (!validators.isNumber(value)) return false;
    return parseFloat(value) >= 0;
  },

  // التحقق من التاريخ
  isDate: (value) => {
    if (!value) return true;
    const date = new Date(value);
    return !isNaN(date.getTime());
  },

  // التحقق من الطول
  minLength: (min) => (value) => {
    if (!value) return true;
    return String(value).length >= min;
  },

  maxLength: (max) => (value) => {
    if (!value) return true;
    return String(value).length <= max;
  },

  // التحقق من القيم المسموحة
  isIn: (allowedValues) => (value) => {
    if (!value) return true;
    return allowedValues.includes(value);
  },

  // التحقق من رقم الهوية السعودية
  isNationalId: (value) => {
    if (!value) return true;
    return /^[12]\d{9}$/.test(value);
  },

  // التحقق من لوحة السيارة
  isPlateNumber: (value) => {
    if (!value) return true;
    // لوحة سعودية: 3 أحرف عربية + 4 أرقام أو العكس
    return value.length >= 4 && value.length <= 10;
  },

  // التحقق من عدم وجود SQL Injection
  noSqlInjection: (value) => {
    if (!value || typeof value !== 'string') return true;
    const sqlPatterns = [
      /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|UNION|ALTER|CREATE|TRUNCATE)\b)/i,
      /(--|;|\/\*|\*\/)/,
      /(\bOR\b|\bAND\b).*=/i
    ];
    return !sqlPatterns.some(pattern => pattern.test(value));
  }
};

/**
 * إنشاء middleware للتحقق
 */
const validate = (schema) => {
  return (req, res, next) => {
    const errors = [];

    for (const [field, rules] of Object.entries(schema)) {
      const value = req.body[field] ?? req.query[field] ?? req.params[field];

      for (const rule of rules) {
        if (typeof rule === 'function') {
          if (!rule(value)) {
            errors.push({ field, message: `قيمة غير صالحة للحقل ${field}` });
            break;
          }
        } else if (typeof rule === 'object') {
          if (rule.required && (value === null || value === undefined || value === '')) {
            errors.push({ field, message: rule.message || `الحقل ${field} مطلوب` });
            break;
          }
          if (rule.validator && !rule.validator(value)) {
            errors.push({ field, message: rule.message || `قيمة غير صالحة للحقل ${field}` });
            break;
          }
        }
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'خطأ في البيانات المدخلة',
        errors
      });
    }

    next();
  };
};

// ==================== Security Headers ====================
/**
 * إضافة headers أمنية
 */
const securityHeaders = (req, res, next) => {
  // منع تضمين الصفحة في iframe
  res.setHeader('X-Frame-Options', 'DENY');
  
  // منع MIME type sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');
  
  // تفعيل XSS filter
  res.setHeader('X-XSS-Protection', '1; mode=block');
  
  // Referrer Policy
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // Content Security Policy
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'");
  
  // إزالة header الخادم
  res.removeHeader('X-Powered-By');
  
  next();
};

// ==================== CSRF Protection ====================
const csrfTokens = new Map();

/**
 * توليد CSRF Token
 */
const generateCsrfToken = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let token = '';
  for (let i = 0; i < 32; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
};

/**
 * Middleware للحصول على CSRF Token
 */
const csrfToken = (req, res, next) => {
  const token = generateCsrfToken();
  const userId = req.user?.id || req.ip;
  
  csrfTokens.set(userId, {
    token,
    createdAt: Date.now()
  });
  
  // تنظيف tokens قديمة (أكثر من ساعة)
  const oneHour = 60 * 60 * 1000;
  for (const [key, data] of csrfTokens.entries()) {
    if (Date.now() - data.createdAt > oneHour) {
      csrfTokens.delete(key);
    }
  }
  
  res.locals.csrfToken = token;
  next();
};

/**
 * التحقق من CSRF Token
 */
const verifyCsrf = (req, res, next) => {
  // تجاهل GET requests
  if (req.method === 'GET') return next();
  
  const token = req.headers['x-csrf-token'] || req.body._csrf;
  const userId = req.user?.id || req.ip;
  const stored = csrfTokens.get(userId);
  
  if (!stored || stored.token !== token) {
    return res.status(403).json({
      success: false,
      message: 'CSRF token غير صالح'
    });
  }
  
  next();
};

// ==================== Encryption Utilities ====================
const crypto = require('crypto');

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-32-char-encryption-key!';
const IV_LENGTH = 16;

/**
 * تشفير البيانات
 */
const encrypt = (text) => {
  if (!text) return text;
  
  try {
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY.padEnd(32).slice(0, 32)), iv);
    let encrypted = cipher.update(text.toString());
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    return iv.toString('hex') + ':' + encrypted.toString('hex');
  } catch (error) {
    console.error('خطأ في التشفير:', error);
    return text;
  }
};

/**
 * فك التشفير
 */
const decrypt = (text) => {
  if (!text || !text.includes(':')) return text;
  
  try {
    const parts = text.split(':');
    const iv = Buffer.from(parts[0], 'hex');
    const encryptedText = Buffer.from(parts[1], 'hex');
    const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY.padEnd(32).slice(0, 32)), iv);
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString();
  } catch (error) {
    console.error('خطأ في فك التشفير:', error);
    return text;
  }
};

/**
 * Hash للبيانات الحساسة (غير قابل للعكس)
 */
const hashData = (data) => {
  return crypto.createHash('sha256').update(data).digest('hex');
};

// ==================== Audit Logging ====================
/**
 * تسجيل العمليات الأمنية
 */
const auditLog = (db) => (req, res, next) => {
  const startTime = Date.now();
  
  // تسجيل بعد انتهاء الطلب
  res.on('finish', () => {
    try {
      const duration = Date.now() - startTime;
      const logData = {
        timestamp: new Date().toISOString(),
        method: req.method,
        path: req.path,
        ip: req.ip || req.connection.remoteAddress,
        userId: req.user?.id || null,
        statusCode: res.statusCode,
        duration,
        userAgent: req.headers['user-agent']
      };
      
      // تسجيل في قاعدة البيانات (اختياري)
      if (db && (res.statusCode >= 400 || req.path.includes('/auth'))) {
        try {
          db.prepare(`
            INSERT INTO audit_logs (timestamp, method, path, ip, user_id, status_code, duration, user_agent)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            logData.timestamp,
            logData.method,
            logData.path,
            logData.ip,
            logData.userId,
            logData.statusCode,
            logData.duration,
            logData.userAgent
          );
        } catch (e) {
          // تجاهل أخطاء التسجيل
        }
      }
      
      // تسجيل في console للأخطاء
      if (res.statusCode >= 400) {
        console.log(`⚠️ [${logData.timestamp}] ${logData.method} ${logData.path} - ${logData.statusCode} (${duration}ms) - IP: ${logData.ip}`);
      }
    } catch (e) {
      // تجاهل
    }
  });
  
  next();
};

// ==================== Brute Force Protection ====================
const loginAttempts = new Map();

/**
 * حماية من هجمات Brute Force
 */
const bruteForceProtection = (options = {}) => {
  const {
    maxAttempts = 5,
    lockDuration = 15 * 60 * 1000, // 15 دقيقة
    cleanupInterval = 60 * 1000    // تنظيف كل دقيقة
  } = options;

  // تنظيف دوري
  setInterval(() => {
    const now = Date.now();
    for (const [key, data] of loginAttempts.entries()) {
      if (data.lockUntil && now > data.lockUntil) {
        loginAttempts.delete(key);
      }
    }
  }, cleanupInterval);

  return {
    check: (identifier) => {
      const record = loginAttempts.get(identifier);
      
      if (!record) {
        return { allowed: true, attempts: 0 };
      }

      if (record.lockUntil && Date.now() < record.lockUntil) {
        const remainingMs = record.lockUntil - Date.now();
        return {
          allowed: false,
          attempts: record.attempts,
          lockUntil: record.lockUntil,
          remainingMinutes: Math.ceil(remainingMs / 60000)
        };
      }

      return { allowed: true, attempts: record.attempts };
    },

    recordFailure: (identifier) => {
      let record = loginAttempts.get(identifier);
      
      if (!record) {
        record = { attempts: 0, lockUntil: null };
      }

      record.attempts++;

      if (record.attempts >= maxAttempts) {
        record.lockUntil = Date.now() + lockDuration;
      }

      loginAttempts.set(identifier, record);
      return record;
    },

    recordSuccess: (identifier) => {
      loginAttempts.delete(identifier);
    },

    reset: (identifier) => {
      loginAttempts.delete(identifier);
    }
  };
};

// إنشاء instance للحماية
const loginProtection = bruteForceProtection();

// ==================== IP Blacklist ====================
const ipBlacklist = new Set();
const ipWhitelist = new Set(['127.0.0.1', '::1', 'localhost']);

/**
 * فحص IP
 */
const checkIP = (req, res, next) => {
  const ip = req.ip || req.connection.remoteAddress;
  
  // تجاوز للـ IPs المسموحة
  if (ipWhitelist.has(ip)) {
    return next();
  }

  // حظر IPs المحظورة
  if (ipBlacklist.has(ip)) {
    return res.status(403).json({
      success: false,
      message: 'تم حظر الوصول من هذا العنوان'
    });
  }

  next();
};

/**
 * إضافة IP للقائمة السوداء
 */
const blacklistIP = (ip) => {
  ipBlacklist.add(ip);
};

/**
 * إزالة IP من القائمة السوداء
 */
const unblacklistIP = (ip) => {
  ipBlacklist.delete(ip);
};

// ==================== Request Size Limiter ====================
/**
 * تحديد حجم الطلبات
 */
const requestSizeLimiter = (maxSize = '10mb') => {
  const parseSize = (size) => {
    const units = { b: 1, kb: 1024, mb: 1024 * 1024, gb: 1024 * 1024 * 1024 };
    const match = size.toLowerCase().match(/^(\d+)(b|kb|mb|gb)?$/);
    if (!match) return 10 * 1024 * 1024; // 10MB default
    return parseInt(match[1]) * (units[match[2]] || 1);
  };

  const maxBytes = parseSize(maxSize);

  return (req, res, next) => {
    const contentLength = parseInt(req.headers['content-length'] || '0');
    
    if (contentLength > maxBytes) {
      return res.status(413).json({
        success: false,
        message: 'حجم الطلب كبير جداً'
      });
    }

    next();
  };
};

// ==================== Suspicious Activity Detection ====================
const suspiciousPatterns = [
  /(\.\.\/)/, // Path traversal
  /(union\s+select)/i, // SQL injection
  /(<script)/i, // XSS
  /(eval\s*\()/i, // Code injection
  /(base64_decode)/i, // PHP injection
];

/**
 * كشف النشاط المشبوه
 */
const detectSuspiciousActivity = (req, res, next) => {
  const checkValue = (value) => {
    if (typeof value !== 'string') return false;
    return suspiciousPatterns.some(pattern => pattern.test(value));
  };

  const checkObject = (obj) => {
    if (!obj || typeof obj !== 'object') return false;
    return Object.values(obj).some(value => {
      if (typeof value === 'object') return checkObject(value);
      return checkValue(value);
    });
  };

  // فحص URL
  if (checkValue(req.url)) {
    console.warn(`🚨 نشاط مشبوه في URL: ${req.url} من IP: ${req.ip}`);
    return res.status(400).json({
      success: false,
      message: 'طلب غير صالح'
    });
  }

  // فحص Body
  if (checkObject(req.body)) {
    console.warn(`🚨 نشاط مشبوه في Body من IP: ${req.ip}`);
    return res.status(400).json({
      success: false,
      message: 'بيانات غير صالحة'
    });
  }

  // فحص Query
  if (checkObject(req.query)) {
    console.warn(`🚨 نشاط مشبوه في Query من IP: ${req.ip}`);
    return res.status(400).json({
      success: false,
      message: 'معاملات غير صالحة'
    });
  }

  next();
};

// ==================== Exports ====================
module.exports = {
  // Rate Limiting
  rateLimiters,
  createRateLimiter,
  
  // Sanitization
  sanitizeInput,
  sanitizeObject,
  sanitizeMiddleware,
  
  // Validation
  validators,
  validate,
  
  // Security Headers
  securityHeaders,
  
  // CSRF
  csrfToken,
  verifyCsrf,
  generateCsrfToken,
  
  // Encryption
  encrypt,
  decrypt,
  hashData,
  
  // Audit
  auditLog,
  
  // Brute Force Protection
  bruteForceProtection,
  loginProtection,
  
  // IP Management
  checkIP,
  blacklistIP,
  unblacklistIP,
  
  // Request Size
  requestSizeLimiter,
  
  // Suspicious Activity
  detectSuspiciousActivity
};
