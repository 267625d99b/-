import { memo, useEffect, useState } from 'react';
import { FiCheck, FiX, FiAlertCircle, FiInfo, FiAlertTriangle } from 'react-icons/fi';

/**
 * مكون Toast محسّن
 */
const Toast = memo(({
  type = 'info',
  title,
  message,
  duration = 4000,
  onClose,
  position = 'top-right',
  showProgress = true,
  closable = true,
}) => {
  const [isVisible, setIsVisible] = useState(true);
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    if (duration > 0) {
      const interval = setInterval(() => {
        setProgress(prev => {
          const newProgress = prev - (100 / (duration / 100));
          if (newProgress <= 0) {
            clearInterval(interval);
            handleClose();
          }
          return newProgress;
        });
      }, 100);

      return () => clearInterval(interval);
    }
  }, [duration]);

  const handleClose = () => {
    setIsVisible(false);
    setTimeout(() => onClose?.(), 300);
  };

  const icons = {
    success: <FiCheck className="w-5 h-5" />,
    error: <FiX className="w-5 h-5" />,
    warning: <FiAlertTriangle className="w-5 h-5" />,
    info: <FiInfo className="w-5 h-5" />,
  };

  const colors = {
    success: 'bg-green-500',
    error: 'bg-red-500',
    warning: 'bg-yellow-500',
    info: 'bg-blue-500',
  };

  const bgColors = {
    success: 'bg-green-50 border-green-200',
    error: 'bg-red-50 border-red-200',
    warning: 'bg-yellow-50 border-yellow-200',
    info: 'bg-blue-50 border-blue-200',
  };

  const textColors = {
    success: 'text-green-800',
    error: 'text-red-800',
    warning: 'text-yellow-800',
    info: 'text-blue-800',
  };

  if (!isVisible) return null;

  return (
    <div
      className={`
        fixed z-50 max-w-sm w-full shadow-lg rounded-lg overflow-hidden border
        transform transition-all duration-300
        ${isVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'}
        ${bgColors[type]}
        ${position === 'top-right' ? 'top-4 right-4' : ''}
        ${position === 'top-left' ? 'top-4 left-4' : ''}
        ${position === 'bottom-right' ? 'bottom-4 right-4' : ''}
        ${position === 'bottom-left' ? 'bottom-4 left-4' : ''}
      `}
    >
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className={`flex-shrink-0 p-2 rounded-full ${colors[type]} text-white`}>
            {icons[type]}
          </div>
          <div className="flex-1 min-w-0">
            {title && (
              <p className={`font-semibold ${textColors[type]}`}>{title}</p>
            )}
            {message && (
              <p className={`text-sm mt-1 ${textColors[type]} opacity-80`}>{message}</p>
            )}
          </div>
          {closable && (
            <button
              onClick={handleClose}
              className={`flex-shrink-0 p-1 rounded hover:bg-black/10 ${textColors[type]}`}
            >
              <FiX className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
      
      {showProgress && duration > 0 && (
        <div className="h-1 bg-black/10">
          <div
            className={`h-full ${colors[type]} transition-all duration-100`}
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </div>
  );
});

Toast.displayName = 'Toast';

/**
 * مكون إدارة التنبيهات
 */
export const ToastContainer = memo(({ toasts = [], onRemove }) => {
  return (
    <div className="fixed top-4 right-4 z-50 space-y-2">
      {toasts.map((toast, index) => (
        <Toast
          key={toast.id || index}
          {...toast}
          onClose={() => onRemove?.(toast.id || index)}
        />
      ))}
    </div>
  );
});

ToastContainer.displayName = 'ToastContainer';

export default Toast;
