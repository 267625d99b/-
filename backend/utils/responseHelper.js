/**
 * Response Helper - مساعد الاستجابات الموحدة
 * يوفر format موحد لجميع الاستجابات في الـ API
 */

/**
 * استجابة ناجحة
 * @param {object} res - Express response object
 * @param {any} data - البيانات المرجعة
 * @param {string} message - رسالة النجاح
 * @param {number} statusCode - كود الحالة HTTP
 */
const success = (res, data = null, message = 'تمت العملية بنجاح', statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    timestamp: new Date().toISOString()
  });
};

/**
 * استجابة خطأ
 * @param {object} res - Express response object
 * @param {string} message - رسالة الخطأ
 * @param {number} statusCode - كود الحالة HTTP
 * @param {string} errorCode - رمز الخطأ
 * @param {array} errors - تفاصيل الأخطاء
 */
const error = (res, message = 'حدث خطأ', statusCode = 500, errorCode = null, errors = null) => {
  const response = {
    success: false,
    message,
    timestamp: new Date().toISOString()
  };

  if (errorCode) response.errorCode = errorCode;
  if (errors) response.errors = errors;

  return res.status(statusCode).json(response);
};

/**
 * استجابة مع pagination
 * @param {object} res - Express response object
 * @param {array} data - البيانات
 * @param {object} pagination - معلومات الـ pagination
 * @param {string} message - رسالة النجاح
 */
const paginated = (res, data, pagination, message = 'تم جلب البيانات بنجاح') => {
  return res.status(200).json({
    success: true,
    message,
    data,
    pagination: {
      page: pagination.page || 1,
      limit: pagination.limit || 10,
      total: pagination.total || 0,
      totalPages: pagination.totalPages || Math.ceil((pagination.total || 0) / (pagination.limit || 10)),
      hasNext: pagination.page < Math.ceil((pagination.total || 0) / (pagination.limit || 10)),
      hasPrev: pagination.page > 1
    },
    timestamp: new Date().toISOString()
  });
};

/**
 * استجابة إنشاء ناجح
 * @param {object} res - Express response object
 * @param {any} data - البيانات المنشأة
 * @param {string} message - رسالة النجاح
 */
const created = (res, data = null, message = 'تم الإنشاء بنجاح') => {
  return success(res, data, message, 201);
};

/**
 * استجابة تحديث ناجح
 * @param {object} res - Express response object
 * @param {any} data - البيانات المحدثة
 * @param {string} message - رسالة النجاح
 */
const updated = (res, data = null, message = 'تم التحديث بنجاح') => {
  return success(res, data, message, 200);
};

/**
 * استجابة حذف ناجح
 * @param {object} res - Express response object
 * @param {string} message - رسالة النجاح
 */
const deleted = (res, message = 'تم الحذف بنجاح') => {
  return success(res, null, message, 200);
};

/**
 * خطأ غير موجود
 * @param {object} res - Express response object
 * @param {string} message - رسالة الخطأ
 */
const notFound = (res, message = 'العنصر غير موجود') => {
  return error(res, message, 404, 'NOT_FOUND');
};

/**
 * خطأ غير مصرح
 * @param {object} res - Express response object
 * @param {string} message - رسالة الخطأ
 */
const unauthorized = (res, message = 'غير مصرح') => {
  return error(res, message, 401, 'UNAUTHORIZED');
};

/**
 * خطأ ممنوع
 * @param {object} res - Express response object
 * @param {string} message - رسالة الخطأ
 */
const forbidden = (res, message = 'ممنوع الوصول') => {
  return error(res, message, 403, 'FORBIDDEN');
};

/**
 * خطأ في البيانات المدخلة
 * @param {object} res - Express response object
 * @param {string} message - رسالة الخطأ
 * @param {array} errors - تفاصيل الأخطاء
 */
const validationError = (res, message = 'خطأ في البيانات المدخلة', errors = null) => {
  return error(res, message, 400, 'VALIDATION_ERROR', errors);
};

/**
 * خطأ تكرار البيانات
 * @param {object} res - Express response object
 * @param {string} message - رسالة الخطأ
 */
const duplicate = (res, message = 'البيانات موجودة مسبقاً') => {
  return error(res, message, 409, 'DUPLICATE_ENTRY');
};

/**
 * خطأ في السيرفر
 * @param {object} res - Express response object
 * @param {string} message - رسالة الخطأ
 */
const serverError = (res, message = 'حدث خطأ في السيرفر') => {
  return error(res, message, 500, 'INTERNAL_ERROR');
};

/**
 * تجاوز الحد الأقصى للطلبات
 * @param {object} res - Express response object
 * @param {string} message - رسالة الخطأ
 */
const rateLimited = (res, message = 'تم تجاوز الحد الأقصى للطلبات') => {
  return error(res, message, 429, 'RATE_LIMITED');
};

module.exports = {
  success,
  error,
  paginated,
  created,
  updated,
  deleted,
  notFound,
  unauthorized,
  forbidden,
  validationError,
  duplicate,
  serverError,
  rateLimited
};
