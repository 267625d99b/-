/**
 * Security Utilities - أدوات الأمان للواجهة الأمامية
 */

// ==================== Password Validation ====================
/**
 * التحقق من قوة كلمة المرور
 */
export const validatePassword = (password) => {
  const errors = [];
  const strength = { score: 0, level: 'weak', color: 'red' };

  if (!password) {
    errors.push('كلمة المرور مطلوبة');
    return { isValid: false, errors, strength };
  }

  // الحد الأدنى للطول
  if (password.length < 8) {
    errors.push('كلمة المرور يجب أن تكون 8 أحرف على الأقل');
  } else {
    strength.score += 1;
  }

  // وجود أحرف كبيرة
  if (!/[A-Z]/.test(password)) {
    errors.push('يجب أن تحتوي على حرف كبير واحد على الأقل');
  } else {
    strength.score += 1;
  }

  // وجود أحرف صغيرة
  if (!/[a-z]/.test(password)) {
    errors.push('يجب أن تحتوي على حرف صغير واحد على الأقل');
  } else {
    strength.score += 1;
  }

  // وجود أرقام
  if (!/[0-9]/.test(password)) {
    errors.push('يجب أن تحتوي على رقم واحد على الأقل');
  } else {
    strength.score += 1;
  }

  // وجود رموز خاصة
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push('يُفضل إضافة رمز خاص (!@#$%^&*)');
  } else {
    strength.score += 1;
  }

  // طول إضافي
  if (password.length >= 12) {
    strength.score += 1;
  }

  // تحديد مستوى القوة
  if (strength.score <= 2) {
    strength.level = 'weak';
    strength.color = 'red';
    strength.text = 'ضعيفة';
  } else if (strength.score <= 4) {
    strength.level = 'medium';
    strength.color = 'yellow';
    strength.text = 'متوسطة';
  } else {
    strength.level = 'strong';
    strength.color = 'green';
    strength.text = 'قوية';
  }

  return {
    isValid: errors.length === 0 || (errors.length === 1 && errors[0].includes('يُفضل')),
    errors: errors.filter(e => !e.includes('يُفضل')),
    warnings: errors.filter(e => e.includes('يُفضل')),
    strength
  };
};

// ==================== Input Sanitization ====================
/**
 * تنظيف المدخلات من XSS
 */
export const sanitizeInput = (input) => {
  if (typeof input !== 'string') return input;
  
  return input
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;')
    .trim();
};

/**
 * تنظيف HTML
 */
export const sanitizeHTML = (html) => {
  if (typeof html !== 'string') return html;
  
  // إزالة script tags
  let clean = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  // إزالة event handlers
  clean = clean.replace(/on\w+\s*=\s*["'][^"']*["']/gi, '');
  // إزالة javascript: URLs
  clean = clean.replace(/javascript:/gi, '');
  
  return clean;
};

// ==================== Session Security ====================
/**
 * التحقق من صلاحية الجلسة
 */
export const isSessionValid = () => {
  const token = localStorage.getItem('token');
  if (!token) return false;

  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
};

/**
 * الحصول على وقت انتهاء الجلسة
 */
export const getSessionExpiry = () => {
  const token = localStorage.getItem('token');
  if (!token) return null;

  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return new Date(payload.exp * 1000);
  } catch {
    return null;
  }
};

/**
 * الوقت المتبقي للجلسة بالدقائق
 */
export const getSessionRemainingMinutes = () => {
  const expiry = getSessionExpiry();
  if (!expiry) return 0;
  
  const remaining = (expiry.getTime() - Date.now()) / (1000 * 60);
  return Math.max(0, Math.floor(remaining));
};

// ==================== CSRF Protection ====================
let csrfToken = null;

/**
 * الحصول على CSRF Token
 */
export const getCsrfToken = () => csrfToken;

/**
 * تعيين CSRF Token
 */
export const setCsrfToken = (token) => {
  csrfToken = token;
};

// ==================== Secure Storage ====================
/**
 * تخزين آمن مع تشفير بسيط
 */
export const secureStorage = {
  set: (key, value) => {
    try {
      const encoded = btoa(encodeURIComponent(JSON.stringify(value)));
      localStorage.setItem(`secure_${key}`, encoded);
    } catch (e) {
      console.error('خطأ في التخزين الآمن:', e);
    }
  },

  get: (key) => {
    try {
      const encoded = localStorage.getItem(`secure_${key}`);
      if (!encoded) return null;
      return JSON.parse(decodeURIComponent(atob(encoded)));
    } catch (e) {
      console.error('خطأ في قراءة التخزين الآمن:', e);
      return null;
    }
  },

  remove: (key) => {
    localStorage.removeItem(`secure_${key}`);
  },

  clear: () => {
    Object.keys(localStorage)
      .filter(key => key.startsWith('secure_'))
      .forEach(key => localStorage.removeItem(key));
  }
};

// ==================== Activity Monitoring ====================
let lastActivity = Date.now();
let activityListeners = [];

/**
 * تحديث وقت آخر نشاط
 */
export const updateLastActivity = () => {
  lastActivity = Date.now();
};

/**
 * الحصول على وقت آخر نشاط
 */
export const getLastActivity = () => lastActivity;

/**
 * التحقق من عدم النشاط
 */
export const isInactive = (timeoutMinutes = 30) => {
  return Date.now() - lastActivity > timeoutMinutes * 60 * 1000;
};

/**
 * بدء مراقبة النشاط
 */
export const startActivityMonitoring = (onInactive, timeoutMinutes = 30) => {
  const events = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart'];
  
  const handleActivity = () => {
    updateLastActivity();
  };

  events.forEach(event => {
    document.addEventListener(event, handleActivity, { passive: true });
  });

  const checkInterval = setInterval(() => {
    if (isInactive(timeoutMinutes)) {
      onInactive();
    }
  }, 60000); // فحص كل دقيقة

  return () => {
    events.forEach(event => {
      document.removeEventListener(event, handleActivity);
    });
    clearInterval(checkInterval);
  };
};

// ==================== Rate Limiting (Client-side) ====================
const rateLimitStore = new Map();

/**
 * التحقق من Rate Limit
 */
export const checkRateLimit = (action, maxAttempts = 5, windowMs = 60000) => {
  const now = Date.now();
  const key = action;
  
  let record = rateLimitStore.get(key);
  
  if (!record || now - record.startTime > windowMs) {
    record = { count: 1, startTime: now };
    rateLimitStore.set(key, record);
    return { allowed: true, remaining: maxAttempts - 1 };
  }
  
  record.count++;
  
  if (record.count > maxAttempts) {
    const resetTime = Math.ceil((record.startTime + windowMs - now) / 1000);
    return { allowed: false, remaining: 0, resetIn: resetTime };
  }
  
  return { allowed: true, remaining: maxAttempts - record.count };
};

// ==================== Fingerprinting ====================
/**
 * إنشاء بصمة بسيطة للمتصفح
 */
export const getBrowserFingerprint = () => {
  const components = [
    navigator.userAgent,
    navigator.language,
    screen.width + 'x' + screen.height,
    screen.colorDepth,
    new Date().getTimezoneOffset(),
    navigator.hardwareConcurrency || 'unknown',
    navigator.platform
  ];
  
  // Simple hash
  let hash = 0;
  const str = components.join('|');
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  
  return Math.abs(hash).toString(16);
};

// ==================== Exports ====================
export default {
  validatePassword,
  sanitizeInput,
  sanitizeHTML,
  isSessionValid,
  getSessionExpiry,
  getSessionRemainingMinutes,
  getCsrfToken,
  setCsrfToken,
  secureStorage,
  updateLastActivity,
  getLastActivity,
  isInactive,
  startActivityMonitoring,
  checkRateLimit,
  getBrowserFingerprint
};
