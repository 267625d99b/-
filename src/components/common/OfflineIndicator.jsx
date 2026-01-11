import React, { memo, useState, useEffect } from 'react';
import { FiWifiOff, FiWifi, FiX, FiRefreshCw } from 'react-icons/fi';

/**
 * Hook محلي لمراقبة حالة الاتصال
 */
const useOnlineStatusLocal = () => {
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setWasOffline(true);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return { isOnline, wasOffline };
};

/**
 * مكون لعرض حالة الاتصال
 */
const OfflineIndicator = memo(({ 
  position = 'bottom',
  showWhenOnline = false,
  autoHide = true,
  autoHideDelay = 3000 
}) => {
  const { isOnline, wasOffline } = useOnlineStatusLocal();
  const [visible, setVisible] = useState(!isOnline);

  useEffect(() => {
    if (!isOnline) {
      setVisible(true);
    } else if (wasOffline) {
      setVisible(true);
      
      if (autoHide) {
        const timer = setTimeout(() => {
          setVisible(false);
        }, autoHideDelay);
        return () => clearTimeout(timer);
      }
    } else if (!showWhenOnline) {
      setVisible(false);
    }
  }, [isOnline, wasOffline, autoHide, autoHideDelay, showWhenOnline]);

  if (!visible) return null;

  const positionClasses = {
    top: 'top-0 left-0 right-0',
    bottom: 'bottom-0 left-0 right-0',
    'top-right': 'top-4 right-4',
    'bottom-right': 'bottom-4 right-4',
  };

  return (
    <div 
      className={`fixed z-50 ${positionClasses[position]} ${
        position.includes('right') ? '' : 'px-4 py-2'
      }`}
    >
      <div 
        className={`
          flex items-center justify-center gap-2 px-4 py-2 rounded-lg shadow-lg
          ${position.includes('right') ? '' : 'max-w-md mx-auto'}
          ${isOnline 
            ? 'bg-green-500 text-white' 
            : 'bg-red-500 text-white'
          }
          animate-slideIn
        `}
      >
        {isOnline ? (
          <>
            <FiWifi className="w-5 h-5" />
            <span className="font-medium">تم استعادة الاتصال</span>
          </>
        ) : (
          <>
            <FiWifiOff className="w-5 h-5 animate-pulse" />
            <span className="font-medium">لا يوجد اتصال بالإنترنت</span>
          </>
        )}
        
        {(autoHide || position.includes('right')) && (
          <button
            onClick={() => setVisible(false)}
            className="p-1 hover:bg-white/20 rounded"
          >
            <FiX className="w-4 h-4" />
          </button>
        )}
      </div>
      
      <style jsx>{`
        @keyframes slideIn {
          from {
            transform: translateY(${position === 'top' ? '-100%' : '100%'});
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
        .animate-slideIn {
          animation: slideIn 0.3s ease-out;
        }
      `}</style>
    </div>
  );
});

OfflineIndicator.displayName = 'OfflineIndicator';

/**
 * مكون لعرض محتوى بديل عند عدم الاتصال
 */
export const OfflineFallback = memo(({ 
  children,
  fallback,
  showCachedData = true 
}) => {
  const { isOnline } = useOnlineStatus();

  if (!isOnline) {
    if (fallback) return fallback;
    
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-20 h-20 mb-4 bg-gray-100 rounded-full flex items-center justify-center">
          <FiWifiOff className="w-10 h-10 text-gray-400" />
        </div>
        <h3 className="text-xl font-semibold text-gray-800 mb-2">
          لا يوجد اتصال بالإنترنت
        </h3>
        <p className="text-gray-500 mb-4 max-w-md">
          {showCachedData 
            ? 'يتم عرض البيانات المخزنة مؤقتاً. بعض الميزات قد لا تعمل.'
            : 'يرجى التحقق من اتصالك بالإنترنت والمحاولة مرة أخرى.'
          }
        </p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <FiRefreshCw className="w-4 h-4" />
          إعادة المحاولة
        </button>
      </div>
    );
  }

  return children;
});

OfflineFallback.displayName = 'OfflineFallback';

/**
 * مكون لعرض عدد الطلبات المعلقة
 */
export const PendingRequestsBadge = memo(({ count, onClick }) => {
  if (!count || count === 0) return null;

  return (
    <button
      onClick={onClick}
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 px-4 py-2 bg-yellow-500 text-white rounded-full shadow-lg hover:bg-yellow-600 transition-colors"
    >
      <FiRefreshCw className="w-4 h-4 animate-spin" />
      <span className="font-medium">{count} طلب معلق</span>
    </button>
  );
});

PendingRequestsBadge.displayName = 'PendingRequestsBadge';

export default OfflineIndicator;
