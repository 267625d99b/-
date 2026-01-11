import { useState, useEffect, useCallback } from 'react';

/**
 * Hook لمراقبة حالة الاتصال بالإنترنت
 */
export const useOnlineStatus = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      if (wasOffline) {
        // تم استعادة الاتصال
        window.dispatchEvent(new CustomEvent('connectionRestored'));
      }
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
  }, [wasOffline]);

  return { isOnline, wasOffline };
};

/**
 * Hook للتخزين المحلي مع مزامنة
 */
export const useLocalStorage = (key, initialValue) => {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error('Error reading localStorage:', error);
      return initialValue;
    }
  });

  const setValue = useCallback((value) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.error('Error setting localStorage:', error);
    }
  }, [key, storedValue]);

  const removeValue = useCallback(() => {
    try {
      localStorage.removeItem(key);
      setStoredValue(initialValue);
    } catch (error) {
      console.error('Error removing localStorage:', error);
    }
  }, [key, initialValue]);

  return [storedValue, setValue, removeValue];
};

/**
 * Hook لإدارة الطلبات المعلقة (Offline Queue)
 */
export const useOfflineQueue = () => {
  const [queue, setQueue] = useLocalStorage('offlineQueue', []);
  const { isOnline } = useOnlineStatus();

  // إضافة طلب للقائمة
  const addToQueue = useCallback((request) => {
    const queueItem = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      ...request
    };
    setQueue(prev => [...prev, queueItem]);
    return queueItem.id;
  }, [setQueue]);

  // إزالة طلب من القائمة
  const removeFromQueue = useCallback((id) => {
    setQueue(prev => prev.filter(item => item.id !== id));
  }, [setQueue]);

  // مسح القائمة
  const clearQueue = useCallback(() => {
    setQueue([]);
  }, [setQueue]);

  // معالجة القائمة عند استعادة الاتصال
  const processQueue = useCallback(async (processor) => {
    if (!isOnline || queue.length === 0) return;

    const results = [];
    for (const item of queue) {
      try {
        await processor(item);
        removeFromQueue(item.id);
        results.push({ id: item.id, success: true });
      } catch (error) {
        results.push({ id: item.id, success: false, error });
      }
    }
    return results;
  }, [isOnline, queue, removeFromQueue]);

  return {
    queue,
    queueLength: queue.length,
    addToQueue,
    removeFromQueue,
    clearQueue,
    processQueue,
    isOnline
  };
};

export default useOnlineStatus;
