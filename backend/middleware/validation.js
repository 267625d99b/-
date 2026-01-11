/**
 * Validation Middleware - التحقق من صحة البيانات
 * يوفر قواعد تحقق موحدة لجميع الـ endpoints
 */

/**
 * التحقق من البريد الإلكتروني
 */
const isEmail = (value) => {
  if (!value) return true; // اختياري
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(value);
};

/**
 * التحقق من رقم الهاتف السعودي
 */
const isPhone = (value) => {
  if (!value) return true;
  const phoneRegex = /^(05|5|009665|\+9665)[0-9]{8}$/;
  return phoneRegex.test(value.replace(/\s/g, ''));
};

/**
 * التحقق من الرقم
 */
const isNumber = (value) => {
  if (value === null || value === undefined || value === '') return true;
  return !isNaN(parseFloat(value)) && isFinite(value);
};

/**
 * التحقق من الرقم الموجب
 */
const isPositiveNumber = (value) => {
  if (!isNumber(value)) return false;
  return parseFloat(value) >= 0;
};

/**
 * التحقق من التاريخ
 */
const isDate = (value) => {
  if (!value) return true;
  const date = new Date(value);
  return !isNaN(date.getTime());
};

/**
 * التحقق من الطول الأدنى
 */
const minLength = (min) => (value) => {
  if (!value) return true;
  return String(value).length >= min;
};

/**
 * التحقق من الطول الأقصى
 */
const maxLength = (max) => (value) => {
  if (!value) return true;
  return String(value).length <= max;
};

/**
 * التحقق من القيم المسموحة
 */
const isIn = (allowedValues) => (value) => {
  if (!value) return true;
  return allowedValues.includes(value);
};

/**
 * التحقق من رقم الهوية السعودية
 */
const isNationalId = (value) => {
  if (!value) return true;
  return /^[12]\d{9}$/.test(value);
};

/**
 * التحقق من لوحة السيارة
 */
const isPlateNumber = (value) => {
  if (!value) return true;
  return value.length >= 4 && value.length <= 10;
};

/**
 * التحقق من عدم وجود SQL Injection
 */
const noSqlInjection = (value) => {
  if (!value || typeof value !== 'string') return true;
  const sqlPatterns = [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|UNION|ALTER|CREATE|TRUNCATE)\b)/i,
    /(--|;|\/\*|\*\/)/,
    /(\bOR\b|\bAND\b).*=/i
  ];
  return !sqlPatterns.some(pattern => pattern.test(value));
};

/**
 * التحقق من عدم وجود XSS
 */
const noXss = (value) => {
  if (!value || typeof value !== 'string') return true;
  const xssPatterns = [
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi,
    /<iframe/gi
  ];
  return !xssPatterns.some(pattern => pattern.test(value));
};

/**
 * قواعد التحقق الجاهزة
 */
const rules = {
  email: isEmail,
  phone: isPhone,
  number: isNumber,
  positiveNumber: isPositiveNumber,
  date: isDate,
  minLength,
  maxLength,
  isIn,
  nationalId: isNationalId,
  plateNumber: isPlateNumber,
  noSqlInjection,
  noXss
};

/**
 * إنشاء schema للتحقق
 * @param {object} schema - قواعد التحقق
 * @returns {function} middleware
 */
const validate = (schema) => {
  return (req, res, next) => {
    const errors = [];

    for (const [field, fieldRules] of Object.entries(schema)) {
      // الحصول على القيمة من body, query, أو params
      const value = req.body[field] ?? req.query[field] ?? req.params[field];

      for (const rule of fieldRules) {
        // قاعدة required
        if (rule.required && (value === null || value === undefined || value === '')) {
          errors.push({
            field,
            message: rule.message || `الحقل ${field} مطلوب`
          });
          break;
        }

        // قاعدة type
        if (rule.type && value !== null && value !== undefined && value !== '') {
          let isValid = true;
          switch (rule.type) {
            case 'email':
              isValid = isEmail(value);
              break;
            case 'phone':
              isValid = isPhone(value);
              break;
            case 'number':
              isValid = isNumber(value);
              break;
            case 'positiveNumber':
              isValid = isPositiveNumber(value);
              break;
            case 'date':
              isValid = isDate(value);
              break;
            case 'nationalId':
              isValid = isNationalId(value);
              break;
            case 'plateNumber':
              isValid = isPlateNumber(value);
              break;
          }
          if (!isValid) {
            errors.push({
              field,
              message: rule.message || `قيمة غير صالحة للحقل ${field}`
            });
            break;
          }
        }

        // قاعدة min length
        if (rule.minLength && value && String(value).length < rule.minLength) {
          errors.push({
            field,
            message: rule.message || `الحقل ${field} يجب أن يكون ${rule.minLength} أحرف على الأقل`
          });
          break;
        }

        // قاعدة max length
        if (rule.maxLength && value && String(value).length > rule.maxLength) {
          errors.push({
            field,
            message: rule.message || `الحقل ${field} يجب أن لا يتجاوز ${rule.maxLength} حرف`
          });
          break;
        }

        // قاعدة in (قيم محددة)
        if (rule.in && value && !rule.in.includes(value)) {
          errors.push({
            field,
            message: rule.message || `قيمة غير مسموحة للحقل ${field}`
          });
          break;
        }

        // قاعدة min (للأرقام)
        if (rule.min !== undefined && value !== null && value !== undefined && parseFloat(value) < rule.min) {
          errors.push({
            field,
            message: rule.message || `الحقل ${field} يجب أن يكون ${rule.min} على الأقل`
          });
          break;
        }

        // قاعدة max (للأرقام)
        if (rule.max !== undefined && value !== null && value !== undefined && parseFloat(value) > rule.max) {
          errors.push({
            field,
            message: rule.message || `الحقل ${field} يجب أن لا يتجاوز ${rule.max}`
          });
          break;
        }

        // قاعدة pattern (regex)
        if (rule.pattern && value && !rule.pattern.test(value)) {
          errors.push({
            field,
            message: rule.message || `صيغة غير صالحة للحقل ${field}`
          });
          break;
        }

        // قاعدة custom validator
        if (rule.validator && typeof rule.validator === 'function') {
          if (!rule.validator(value, req)) {
            errors.push({
              field,
              message: rule.message || `قيمة غير صالحة للحقل ${field}`
            });
            break;
          }
        }
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'خطأ في البيانات المدخلة',
        errorCode: 'VALIDATION_ERROR',
        errors,
        timestamp: new Date().toISOString()
      });
    }

    next();
  };
};

/**
 * التحقق من ID في params
 */
const validateId = (paramName = 'id') => {
  return (req, res, next) => {
    const id = req.params[paramName];
    if (!id || isNaN(parseInt(id)) || parseInt(id) < 1) {
      return res.status(400).json({
        success: false,
        message: 'معرف غير صالح',
        errorCode: 'INVALID_ID',
        timestamp: new Date().toISOString()
      });
    }
    next();
  };
};

/**
 * تنظيف المدخلات
 */
const sanitize = (value) => {
  if (typeof value !== 'string') return value;
  return value
    .replace(/<[^>]*>/g, '') // إزالة HTML tags
    .replace(/javascript:/gi, '') // إزالة javascript:
    .replace(/on\w+\s*=/gi, '') // إزالة event handlers
    .trim();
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
    return sanitize(obj);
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
  next();
};

module.exports = {
  validate,
  validateId,
  sanitize,
  sanitizeObject,
  sanitizeMiddleware,
  rules,
  isEmail,
  isPhone,
  isNumber,
  isPositiveNumber,
  isDate,
  minLength,
  maxLength,
  isIn,
  isNationalId,
  isPlateNumber,
  noSqlInjection,
  noXss
};
