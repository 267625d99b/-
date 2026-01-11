/**
 * Error Handler Middleware - معالج الأخطاء الموحد
 * يعالج جميع الأخطاء بشكل موحد ويسجلها
 */

/**
 * رموز أخطاء PostgreSQL الشائعة
 */
const PG_ERROR_CODES = {
  '23505': { status: 409, message: 'البيانات موجودة مسبقاً', code: 'DUPLICATE_ENTRY' },
  '23503': { status: 400, message: 'مرجع غير صالح', code: 'INVALID_REFERENCE' },
  '23502': { status: 400, message: 'حقل مطلوب غير موجود', code: 'NOT_NULL_VIOLATION' },
  '22P02': { status: 400, message: 'نوع البيانات غير صالح', code: 'INVALID_DATA_TYPE' },
  '22001': { status: 400, message: 'النص طويل جداً', code: 'STRING_TOO_LONG' },
  '42P01': { status: 500, message: 'خطأ في قاعدة البيانات', code: 'TABLE_NOT_FOUND' },
  '42703': { status: 500, message: 'خطأ في قاعدة البيانات', code: 'COLUMN_NOT_FOUND' },
  '08006': { status: 503, message: 'خطأ في الاتصال بقاعدة البيانات', code: 'CONNECTION_ERROR' },
  '57014': { status: 504, message: 'انتهت مهلة الاستعلام', code: 'QUERY_TIMEOUT' }
};

/**
 * تسجيل الخطأ
 */
const logError = (err, req) => {
  const timestamp = new Date().toISOString();
  const logData = {
    timestamp,
    method: req.method,
    path: req.path,
    ip: req.ip || req.connection?.remoteAddress,
    userId: req.user?.id || null,
    error: {
      name: err.name,
      message: err.message,
      code: err.code,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    }
  };

  console.error(`❌ [${timestamp}] Error:`, JSON.stringify(logData, null, 2));
};

/**
 * معالج الأخطاء الرئيسي
 */
const errorHandler = (err, req, res, next) => {
  // تسجيل الخطأ
  logError(err, req);

  // أخطاء PostgreSQL
  if (err.code && PG_ERROR_CODES[err.code]) {
    const pgError = PG_ERROR_CODES[err.code];
    return res.status(pgError.status).json({
      success: false,
      message: pgError.message,
      errorCode: pgError.code,
      timestamp: new Date().toISOString()
    });
  }

  // أخطاء JWT
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'التوكن غير صالح',
      errorCode: 'INVALID_TOKEN',
      timestamp: new Date().toISOString()
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'انتهت صلاحية الجلسة',
      errorCode: 'TOKEN_EXPIRED',
      timestamp: new Date().toISOString()
    });
  }

  // أخطاء Validation
  if (err.name === 'ValidationError' || err.type === 'validation') {
    return res.status(400).json({
      success: false,
      message: err.message || 'خطأ في البيانات المدخلة',
      errorCode: 'VALIDATION_ERROR',
      errors: err.errors || null,
      timestamp: new Date().toISOString()
    });
  }

  // أخطاء Multer (رفع الملفات)
  if (err.name === 'MulterError') {
    let message = 'خطأ في رفع الملف';
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'حجم الملف كبير جداً';
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      message = 'عدد الملفات كبير جداً';
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      message = 'نوع الملف غير مسموح';
    }
    return res.status(400).json({
      success: false,
      message,
      errorCode: 'FILE_UPLOAD_ERROR',
      timestamp: new Date().toISOString()
    });
  }

  // أخطاء Syntax (JSON parsing)
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'صيغة JSON غير صالحة',
      errorCode: 'INVALID_JSON',
      timestamp: new Date().toISOString()
    });
  }

  // أخطاء مخصصة
  if (err.statusCode) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      errorCode: err.errorCode || 'CUSTOM_ERROR',
      timestamp: new Date().toISOString()
    });
  }

  // خطأ افتراضي
  const statusCode = err.status || err.statusCode || 500;
  const message = process.env.NODE_ENV === 'production' 
    ? 'حدث خطأ في السيرفر' 
    : err.message || 'حدث خطأ غير متوقع';

  return res.status(statusCode).json({
    success: false,
    message,
    errorCode: 'INTERNAL_ERROR',
    timestamp: new Date().toISOString()
  });
};

/**
 * معالج الـ 404 - Route غير موجود
 */
const notFoundHandler = (req, res) => {
  return res.status(404).json({
    success: false,
    message: 'المسار غير موجود',
    errorCode: 'ROUTE_NOT_FOUND',
    path: req.path,
    timestamp: new Date().toISOString()
  });
};

/**
 * إنشاء خطأ مخصص
 */
class AppError extends Error {
  constructor(message, statusCode = 500, errorCode = 'APP_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Async Handler - لتجنب try/catch في كل route
 */
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = {
  errorHandler,
  notFoundHandler,
  AppError,
  asyncHandler,
  logError
};
