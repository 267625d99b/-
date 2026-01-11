import { memo } from 'react';
import { motion } from 'framer-motion';
import { 
  FiAlertTriangle, FiAlertCircle, FiInfo, FiCheckCircle,
  FiRefreshCw, FiHome, FiArrowRight, FiWifiOff, FiServer
} from 'react-icons/fi';

/**
 * أنواع الأخطاء
 */
const errorTypes = {
  error: {
    icon: FiAlertTriangle,
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200',
    iconColor: 'text-red-500',
    titleColor: 'text-red-800',
    textColor: 'text-red-600',
  },
  warning: {
    icon: FiAlertCircle,
    bgColor: 'bg-yellow-50',
    borderColor: 'border-yellow-200',
    iconColor: 'text-yellow-500',
    titleColor: 'text-yellow-800',
    textColor: 'text-yellow-600',
  },
  info: {
    icon: FiInfo,
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    iconColor: 'text-blue-500',
    titleColor: 'text-blue-800',
    textColor: 'text-blue-600',
  },
  success: {
    icon: FiCheckCircle,
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200',
    iconColor: 'text-green-500',
    titleColor: 'text-green-800',
    textColor: 'text-green-600',
  },
  offline: {
    icon: FiWifiOff,
    bgColor: 'bg-gray-50',
    borderColor: 'border-gray-200',
    iconColor: 'text-gray-500',
    titleColor: 'text-gray-800',
    textColor: 'text-gray-600',
  },
  server: {
    icon: FiServer,
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-200',
    iconColor: 'text-purple-500',
    titleColor: 'text-purple-800',
    textColor: 'text-purple-600',
  },
};

/**
 * رسائل الخطأ المعروفة
 */
const errorMessages = {
  'Network Error': {
    title: 'خطأ في الاتصال',
    message: 'تعذر الاتصال بالخادم. تحقق من اتصالك بالإنترنت.',
    type: 'offline',
  },
  'Request failed with status code 401': {
    title: 'غير مصرح',
    message: 'انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى.',
    type: 'warning',
  },
  'Request failed with status code 403': {
    title: 'غير مسموح',
    message: 'ليس لديك صلاحية للوصول إلى هذا المورد.',
    type: 'error',
  },
  'Request failed with status code 404': {
    title: 'غير موجود',
    message: 'المورد المطلوب غير موجود.',
    type: 'warning',
  },
  'Request failed with status code 500': {
    title: 'خطأ في الخادم',
    message: 'حدث خطأ داخلي في الخادم. يرجى المحاولة لاحقاً.',
    type: 'server',
  },
};

/**
 * مكون عرض الخطأ الرئيسي
 */
const ErrorDisplay = memo(({
  error,
  type = 'error',
  title,
  message,
  onRetry,
  onGoHome,
  showDetails = false,
  className = '',
  size = 'md',
}) => {
  // تحديد نوع الخطأ ورسالته
  const errorString = error?.message || error?.toString() || '';
  const knownError = errorMessages[errorString];
  
  const finalType = knownError?.type || type;
  const finalTitle = title || knownError?.title || 'حدث خطأ';
  const finalMessage = message || knownError?.message || errorString || 'حدث خطأ غير متوقع';
  
  const config = errorTypes[finalType] || errorTypes.error;
  const Icon = config.icon;

  const sizes = {
    sm: {
      container: 'p-3',
      icon: 'w-8 h-8',
      iconInner: 'w-4 h-4',
      title: 'text-sm',
      message: 'text-xs',
      button: 'text-xs px-3 py-1.5',
    },
    md: {
      container: 'p-4',
      icon: 'w-12 h-12',
      iconInner: 'w-6 h-6',
      title: 'text-base',
      message: 'text-sm',
      button: 'text-sm px-4 py-2',
    },
    lg: {
      container: 'p-6',
      icon: 'w-16 h-16',
      iconInner: 'w-8 h-8',
      title: 'text-lg',
      message: 'text-base',
      button: 'text-base px-5 py-2.5',
    },
  };

  const sizeConfig = sizes[size];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`${config.bgColor} ${config.borderColor} border rounded-xl ${sizeConfig.container} ${className}`}
    >
      <div className="flex items-start gap-4">
        {/* الأيقونة */}
        <div className={`${sizeConfig.icon} ${config.bgColor} rounded-full flex items-center justify-center flex-shrink-0`}>
          <Icon className={`${sizeConfig.iconInner} ${config.iconColor}`} />
        </div>

        {/* المحتوى */}
        <div className="flex-1 min-w-0">
          <h4 className={`font-semibold ${config.titleColor} ${sizeConfig.title}`}>
            {finalTitle}
          </h4>
          <p className={`mt-1 ${config.textColor} ${sizeConfig.message}`}>
            {finalMessage}
          </p>

          {/* تفاصيل الخطأ (للمطورين) */}
          {showDetails && error && process.env.NODE_ENV === 'development' && (
            <details className="mt-3">
              <summary className={`cursor-pointer ${config.textColor} ${sizeConfig.message} hover:underline`}>
                تفاصيل تقنية
              </summary>
              <pre className="mt-2 p-2 bg-gray-900 text-gray-100 rounded text-xs overflow-auto max-h-32">
                {JSON.stringify(error, null, 2)}
              </pre>
            </details>
          )}

          {/* الأزرار */}
          {(onRetry || onGoHome) && (
            <div className="flex flex-wrap gap-2 mt-4">
              {onRetry && (
                <button
                  onClick={onRetry}
                  className={`inline-flex items-center gap-1.5 bg-white border ${config.borderColor} ${config.titleColor} rounded-lg hover:bg-gray-50 transition-colors ${sizeConfig.button}`}
                >
                  <FiRefreshCw className="w-4 h-4" />
                  إعادة المحاولة
                </button>
              )}
              {onGoHome && (
                <button
                  onClick={onGoHome}
                  className={`inline-flex items-center gap-1.5 text-gray-600 hover:text-gray-800 transition-colors ${sizeConfig.button}`}
                >
                  <FiHome className="w-4 h-4" />
                  الرئيسية
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
});

ErrorDisplay.displayName = 'ErrorDisplay';

/**
 * مكون خطأ صفحة كاملة
 */
export const FullPageError = memo(({
  error,
  title = 'عذراً، حدث خطأ',
  message = 'نعتذر عن هذا الخطأ. يمكنك المحاولة مرة أخرى.',
  onRetry,
  onGoHome = () => window.location.href = '/',
}) => (
  <div className="min-h-[60vh] flex items-center justify-center p-6">
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-md w-full text-center"
    >
      <div className="w-24 h-24 mx-auto mb-6 bg-red-100 rounded-full flex items-center justify-center">
        <FiAlertTriangle className="w-12 h-12 text-red-500" />
      </div>
      
      <h2 className="text-2xl font-bold text-gray-800 mb-3">{title}</h2>
      <p className="text-gray-600 mb-6">{message}</p>
      
      {error && process.env.NODE_ENV === 'development' && (
        <div className="mb-6 p-3 bg-gray-100 rounded-lg text-right">
          <p className="text-xs text-gray-500 font-mono">{error.toString()}</p>
        </div>
      )}
      
      <div className="flex flex-wrap justify-center gap-3">
        {onRetry && (
          <button
            onClick={onRetry}
            className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 transition-colors"
          >
            <FiRefreshCw className="w-4 h-4" />
            إعادة المحاولة
          </button>
        )}
        <button
          onClick={onGoHome}
          className="px-6 py-2.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 flex items-center gap-2 transition-colors"
        >
          <FiHome className="w-4 h-4" />
          الصفحة الرئيسية
        </button>
      </div>
    </motion.div>
  </div>
));

FullPageError.displayName = 'FullPageError';

/**
 * مكون خطأ مضمن (Inline)
 */
export const InlineError = memo(({
  message,
  onRetry,
  className = '',
}) => (
  <div className={`flex items-center gap-2 text-red-600 text-sm ${className}`}>
    <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
    <span>{message}</span>
    {onRetry && (
      <button
        onClick={onRetry}
        className="text-red-700 hover:text-red-800 underline flex items-center gap-1"
      >
        <FiRefreshCw className="w-3 h-3" />
        إعادة
      </button>
    )}
  </div>
));

InlineError.displayName = 'InlineError';

/**
 * مكون تنبيه
 */
export const Alert = memo(({
  type = 'info',
  title,
  message,
  onClose,
  action,
  actionLabel,
  className = '',
}) => {
  const config = errorTypes[type] || errorTypes.info;
  const Icon = config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className={`${config.bgColor} ${config.borderColor} border rounded-lg p-4 ${className}`}
    >
      <div className="flex items-start gap-3">
        <Icon className={`w-5 h-5 ${config.iconColor} flex-shrink-0 mt-0.5`} />
        <div className="flex-1">
          {title && (
            <h4 className={`font-medium ${config.titleColor}`}>{title}</h4>
          )}
          <p className={`${title ? 'mt-1' : ''} ${config.textColor} text-sm`}>
            {message}
          </p>
          {action && actionLabel && (
            <button
              onClick={action}
              className={`mt-2 text-sm font-medium ${config.titleColor} hover:underline flex items-center gap-1`}
            >
              {actionLabel}
              <FiArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className={`${config.textColor} hover:${config.titleColor} p-1`}
          >
            ×
          </button>
        )}
      </div>
    </motion.div>
  );
});

Alert.displayName = 'Alert';

export default ErrorDisplay;
