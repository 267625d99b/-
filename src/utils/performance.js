/**
 * أدوات تحسين الأداء
 */

// ==================== Memoization ====================

/**
 * Memoize function - تخزين نتائج الدوال
 */
export const memoize = (fn, options = {}) => {
  const { maxSize = 100, ttl = null } = options;
  const cache = new Map();

  return (...args) => {
    const key = JSON.stringify(args);
    
    if (cache.has(key)) {
      const cached = cache.get(key);
      if (!ttl || Date.now() - cached.timestamp < ttl) {
        return cached.value;
      }
    }

    const result = fn(...args);
    
    // إدارة حجم الكاش
    if (cache.size >= maxSize) {
      const firstKey = cache.keys().next().value;
      cache.delete(firstKey);
    }

    cache.set(key, { value: result, timestamp: Date.now() });
    return result;
  };
};

/**
 * Memoize async function
 */
export const memoizeAsync = (fn, options = {}) => {
  const { maxSize = 50, ttl = 60000 } = options;
  const cache = new Map();
  const pending = new Map();

  return async (...args) => {
    const key = JSON.stringify(args);

    // التحقق من الكاش
    if (cache.has(key)) {
      const cached = cache.get(key);
      if (Date.now() - cached.timestamp < ttl) {
        return cached.value;
      }
      cache.delete(key);
    }

    // التحقق من الطلبات المعلقة
    if (pending.has(key)) {
      return pending.get(key);
    }

    // تنفيذ الدالة
    const promise = fn(...args).then((result) => {
      pending.delete(key);
      
      if (cache.size >= maxSize) {
        const firstKey = cache.keys().next().value;
        cache.delete(firstKey);
      }

      cache.set(key, { value: result, timestamp: Date.now() });
      return result;
    }).catch((error) => {
      pending.delete(key);
      throw error;
    });

    pending.set(key, promise);
    return promise;
  };
};

// ==================== Debounce & Throttle ====================

/**
 * Debounce - تأخير التنفيذ
 */
export const debounce = (fn, delay = 300) => {
  let timeoutId;
  
  const debounced = (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };

  debounced.cancel = () => clearTimeout(timeoutId);
  debounced.flush = (...args) => {
    clearTimeout(timeoutId);
    fn(...args);
  };

  return debounced;
};

/**
 * Throttle - تحديد معدل التنفيذ
 */
export const throttle = (fn, limit = 300) => {
  let inThrottle = false;
  let lastArgs = null;

  const throttled = (...args) => {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => {
        inThrottle = false;
        if (lastArgs) {
          throttled(...lastArgs);
          lastArgs = null;
        }
      }, limit);
    } else {
      lastArgs = args;
    }
  };

  return throttled;
};

// ==================== Batch Processing ====================

/**
 * معالجة دفعية للعمليات
 */
export const batchProcessor = (processFn, options = {}) => {
  const { batchSize = 10, delay = 100 } = options;
  let queue = [];
  let timeoutId = null;

  const processQueue = async () => {
    if (queue.length === 0) return;

    const batch = queue.splice(0, batchSize);
    await processFn(batch);

    if (queue.length > 0) {
      timeoutId = setTimeout(processQueue, delay);
    }
  };

  return {
    add: (item) => {
      queue.push(item);
      if (!timeoutId) {
        timeoutId = setTimeout(processQueue, delay);
      }
    },
    addMany: (items) => {
      queue.push(...items);
      if (!timeoutId) {
        timeoutId = setTimeout(processQueue, delay);
      }
    },
    flush: () => {
      clearTimeout(timeoutId);
      timeoutId = null;
      return processFn(queue.splice(0));
    },
    clear: () => {
      clearTimeout(timeoutId);
      timeoutId = null;
      queue = [];
    },
    size: () => queue.length,
  };
};

// ==================== Request Animation Frame ====================

/**
 * تنفيذ في الـ Animation Frame
 */
export const rafThrottle = (fn) => {
  let rafId = null;
  let lastArgs = null;

  const throttled = (...args) => {
    lastArgs = args;
    
    if (rafId === null) {
      rafId = requestAnimationFrame(() => {
        fn(...lastArgs);
        rafId = null;
      });
    }
  };

  throttled.cancel = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  return throttled;
};

// ==================== Idle Callback ====================

/**
 * تنفيذ في وقت الخمول
 */
export const idleCallback = (fn, options = {}) => {
  const { timeout = 2000 } = options;

  if ('requestIdleCallback' in window) {
    return window.requestIdleCallback(fn, { timeout });
  }
  
  return setTimeout(fn, 1);
};

/**
 * تقسيم العمل على فترات الخمول
 */
export const scheduleWork = async (tasks, options = {}) => {
  const { onProgress, timeout = 50 } = options;
  const results = [];

  for (let i = 0; i < tasks.length; i++) {
    const task = tasks[i];
    
    await new Promise((resolve) => {
      idleCallback(async (deadline) => {
        const result = await task();
        results.push(result);
        onProgress?.(i + 1, tasks.length);
        resolve();
      }, { timeout });
    });
  }

  return results;
};

// ==================== Performance Monitoring ====================

/**
 * قياس أداء الدالة
 */
export const measurePerformance = (fn, label = 'Function') => {
  return async (...args) => {
    const start = performance.now();
    const result = await fn(...args);
    const end = performance.now();
    
    console.log(`⏱️ ${label}: ${(end - start).toFixed(2)}ms`);
    return result;
  };
};

/**
 * مراقب الأداء
 */
export class PerformanceMonitor {
  constructor() {
    this.metrics = new Map();
  }

  start(label) {
    this.metrics.set(label, {
      start: performance.now(),
      marks: [],
    });
  }

  mark(label, markName) {
    const metric = this.metrics.get(label);
    if (metric) {
      metric.marks.push({
        name: markName,
        time: performance.now() - metric.start,
      });
    }
  }

  end(label) {
    const metric = this.metrics.get(label);
    if (!metric) return null;

    const duration = performance.now() - metric.start;
    this.metrics.delete(label);

    return {
      label,
      duration,
      marks: metric.marks,
    };
  }

  report() {
    const entries = performance.getEntriesByType('measure');
    return entries.map(entry => ({
      name: entry.name,
      duration: entry.duration,
    }));
  }
}

// ==================== Memory Management ====================

/**
 * تنظيف الذاكرة
 */
export const cleanupMemory = () => {
  // تنظيف الكاش
  if ('caches' in window) {
    caches.keys().then(names => {
      names.forEach(name => {
        if (name.includes('temp') || name.includes('old')) {
          caches.delete(name);
        }
      });
    });
  }

  // تنظيف localStorage القديم
  const now = Date.now();
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith('cache_')) {
      try {
        const data = JSON.parse(localStorage.getItem(key));
        if (data.expiry && data.expiry < now) {
          localStorage.removeItem(key);
        }
      } catch (e) {
        // تجاهل
      }
    }
  }
};

/**
 * مراقبة استخدام الذاكرة
 */
export const getMemoryUsage = () => {
  if ('memory' in performance) {
    const memory = performance.memory;
    return {
      usedJSHeapSize: formatBytes(memory.usedJSHeapSize),
      totalJSHeapSize: formatBytes(memory.totalJSHeapSize),
      jsHeapSizeLimit: formatBytes(memory.jsHeapSizeLimit),
      percentage: ((memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100).toFixed(2),
    };
  }
  return null;
};

const formatBytes = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// ==================== Lazy Loading ====================

/**
 * تحميل كسول للمكونات
 */
export const lazyWithRetry = (importFn, retries = 3, delay = 1000) => {
  return new Promise((resolve, reject) => {
    const attempt = (retriesLeft) => {
      importFn()
        .then(resolve)
        .catch((error) => {
          if (retriesLeft > 0) {
            setTimeout(() => attempt(retriesLeft - 1), delay);
          } else {
            reject(error);
          }
        });
    };
    attempt(retries);
  });
};

/**
 * Preload للمكونات
 */
export const preloadComponent = (importFn) => {
  const componentPromise = importFn();
  return () => componentPromise;
};

// ==================== Export ====================

export default {
  memoize,
  memoizeAsync,
  debounce,
  throttle,
  batchProcessor,
  rafThrottle,
  idleCallback,
  scheduleWork,
  measurePerformance,
  PerformanceMonitor,
  cleanupMemory,
  getMemoryUsage,
  lazyWithRetry,
  preloadComponent,
};
