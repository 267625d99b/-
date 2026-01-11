import { Component } from 'react';
import { FiAlertTriangle, FiRefreshCw, FiHome, FiCopy } from 'react-icons/fi';

/**
 * Error Boundary لالتقاط الأخطاء في React
 */
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { 
      hasError: false, 
      error: null, 
      errorInfo: null,
      copied: false
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo });
    
    // تسجيل الخطأ (يمكن إرساله لخدمة تتبع الأخطاء)
    console.error('Error caught by boundary:', error, errorInfo);
    
    // حفظ في localStorage للتصحيح
    try {
      const errorLog = {
        timestamp: new Date().toISOString(),
        error: error.toString(),
        stack: error.stack,
        componentStack: errorInfo?.componentStack
      };
      const logs = JSON.parse(localStorage.getItem('errorLogs') || '[]');
      logs.unshift(errorLog);
      localStorage.setItem('errorLogs', JSON.stringify(logs.slice(0, 10)));
    } catch (e) {
      // تجاهل
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  handleCopyError = () => {
    const { error, errorInfo } = this.state;
    const errorText = `
خطأ: ${error?.toString()}
Stack: ${error?.stack}
Component Stack: ${errorInfo?.componentStack}
    `.trim();
    
    navigator.clipboard.writeText(errorText).then(() => {
      this.setState({ copied: true });
      setTimeout(() => this.setState({ copied: false }), 2000);
    });
  };

  render() {
    if (this.state.hasError) {
      const { fallback, minimal } = this.props;
      
      // Fallback مخصص
      if (fallback) {
        return fallback(this.state.error, this.handleRetry);
      }

      // عرض مصغر
      if (minimal) {
        return (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center gap-2 text-red-600">
              <FiAlertTriangle className="w-5 h-5" />
              <span>حدث خطأ في تحميل هذا المكون</span>
            </div>
            <button
              onClick={this.handleRetry}
              className="mt-2 text-sm text-red-600 hover:text-red-700 underline"
            >
              إعادة المحاولة
            </button>
          </div>
        );
      }

      // عرض كامل
      return (
        <div className="min-h-[400px] flex items-center justify-center p-6">
          <div className="max-w-lg w-full text-center">
            {/* أيقونة */}
            <div className="w-20 h-20 mx-auto mb-6 bg-red-100 rounded-full flex items-center justify-center">
              <FiAlertTriangle className="w-10 h-10 text-red-500" />
            </div>
            
            {/* العنوان */}
            <h2 className="text-2xl font-bold text-gray-800 mb-2">
              عذراً، حدث خطأ غير متوقع
            </h2>
            <p className="text-gray-600 mb-6">
              نعتذر عن هذا الخطأ. يمكنك المحاولة مرة أخرى أو العودة للصفحة الرئيسية.
            </p>
            
            {/* الأزرار */}
            <div className="flex flex-wrap justify-center gap-3 mb-6">
              <button
                onClick={this.handleRetry}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
              >
                <FiRefreshCw className="w-4 h-4" />
                إعادة المحاولة
              </button>
              <button
                onClick={this.handleGoHome}
                className="px-6 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 flex items-center gap-2"
              >
                <FiHome className="w-4 h-4" />
                الصفحة الرئيسية
              </button>
            </div>
            
            {/* تفاصيل الخطأ (للمطورين) */}
            {process.env.NODE_ENV === 'development' && this.state.error && (
              <div className="text-right bg-gray-900 text-gray-100 rounded-lg p-4 text-sm overflow-auto max-h-48">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-red-400 font-mono">Error Details</span>
                  <button
                    onClick={this.handleCopyError}
                    className="text-gray-400 hover:text-white flex items-center gap-1"
                  >
                    <FiCopy className="w-4 h-4" />
                    {this.state.copied ? 'تم النسخ!' : 'نسخ'}
                  </button>
                </div>
                <pre className="text-left font-mono text-xs whitespace-pre-wrap">
                  {this.state.error.toString()}
                  {'\n\n'}
                  {this.state.error.stack}
                </pre>
              </div>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;

/**
 * مكون لعرض رسائل الخطأ
 */
export const ErrorMessage = ({ 
  error, 
  onRetry, 
  title = 'حدث خطأ',
  className = '' 
}) => {
  if (!error) return null;

  const errorMessage = typeof error === 'string' 
    ? error 
    : error.message || 'خطأ غير معروف';

  return (
    <div className={`bg-red-50 border border-red-200 rounded-lg p-4 ${className}`}>
      <div className="flex items-start gap-3">
        <FiAlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <h4 className="font-medium text-red-800">{title}</h4>
          <p className="text-sm text-red-600 mt-1">{errorMessage}</p>
          {onRetry && (
            <button
              onClick={onRetry}
              className="mt-2 text-sm text-red-700 hover:text-red-800 underline flex items-center gap-1"
            >
              <FiRefreshCw className="w-3 h-3" />
              إعادة المحاولة
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * مكون لعرض حالة فارغة
 */
export const EmptyState = ({
  icon: Icon,
  title = 'لا توجد بيانات',
  description,
  action,
  actionLabel,
  className = ''
}) => (
  <div className={`text-center py-12 ${className}`}>
    {Icon && (
      <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
        <Icon className="w-8 h-8 text-gray-400" />
      </div>
    )}
    <h3 className="text-lg font-medium text-gray-800 mb-1">{title}</h3>
    {description && (
      <p className="text-gray-500 mb-4">{description}</p>
    )}
    {action && actionLabel && (
      <button
        onClick={action}
        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

/**
 * مكون لعرض حالة التحميل الفاشل
 */
export const LoadingError = ({
  onRetry,
  message = 'فشل في تحميل البيانات',
  className = ''
}) => (
  <div className={`flex flex-col items-center justify-center py-12 ${className}`}>
    <div className="w-16 h-16 mb-4 bg-red-100 rounded-full flex items-center justify-center">
      <FiAlertTriangle className="w-8 h-8 text-red-500" />
    </div>
    <p className="text-gray-600 mb-4">{message}</p>
    {onRetry && (
      <button
        onClick={onRetry}
        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
      >
        <FiRefreshCw className="w-4 h-4" />
        إعادة المحاولة
      </button>
    )}
  </div>
);
