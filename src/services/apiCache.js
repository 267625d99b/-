/**
 * نظام التخزين المؤقت للـ API
 * يحسن الأداء بتقليل الطلبات المتكررة
 */

class APICache {
  constructor() {
    this.cache = new Map();
    this.pendingRequests = new Map();
    
    // إعدادات افتراضية
    this.defaultTTL = 5 * 60 * 1000; // 5 دقائق
    this.maxSize = 100; // أقصى عدد للعناصر المخزنة
    
    // TTL مخصص لكل نوع من البيانات
    this.ttlConfig = {
      drivers: 3 * 60 * 1000,      // 3 دقائق
      vehicles: 3 * 60 * 1000,     // 3 دقائق
      payments: 2 * 60 * 1000,     // 2 دقائق
      debts: 5 * 60 * 1000,        // 5 دقائق
      expenses: 5 * 60 * 1000,     // 5 دقائق
      maintenance: 5 * 60 * 1000,  // 5 دقائق
      insurance: 10 * 60 * 1000,   // 10 دقائق
      licenses: 10 * 60 * 1000,    // 10 دقائق
      analytics: 1 * 60 * 1000,    // 1 دقيقة
      dashboard: 1 * 60 * 1000,    // 1 دقيقة
      notifications: 30 * 1000,    // 30 ثانية
      settings: 15 * 60 * 1000,    // 15 دقيقة
    };
  }

  /**
   * إنشاء مفتاح فريد للطلب
   */
  generateKey(url, params = {}) {
    const sortedParams = Object.keys(params)
      .sort()
      .map(key => `${key}=${params[key]}`)
      .join('&');
    return `${url}${sortedParams ? '?' + sortedParams : ''}`;
  }

  /**
   * الحصول على TTL المناسب
   */
  getTTL(url) {
    for (const [key, ttl] of Object.entries(this.ttlConfig)) {
      if (url.includes(key)) return ttl;
    }
    return this.defaultTTL;
  }

  /**
   * التحقق من صلاحية البيانات المخزنة
   */
  isValid(entry) {
    if (!entry) return false;
    return Date.now() - entry.timestamp < entry.ttl;
  }

  /**
   * الحصول على البيانات من الكاش
   */
  get(key) {
    const entry = this.cache.get(key);
    if (this.isValid(entry)) {
      entry.hits++;
      return entry.data;
    }
    this.cache.delete(key);
    return null;
  }

  /**
   * تخزين البيانات في الكاش
   */
  set(key, data, customTTL = null) {
    // تنظيف الكاش إذا وصل للحد الأقصى
    if (this.cache.size >= this.maxSize) {
      this.cleanup();
    }

    const ttl = customTTL || this.getTTL(key);
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl,
      hits: 0
    });
  }

  /**
   * حذف عنصر من الكاش
   */
  delete(key) {
    this.cache.delete(key);
  }

  /**
   * حذف جميع العناصر المتعلقة بنوع معين
   */
  invalidate(pattern) {
    for (const key of this.cache.keys()) {
      if (key.includes(pattern)) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * تنظيف الكاش من العناصر المنتهية أو الأقل استخداماً
   */
  cleanup() {
    const now = Date.now();
    const entries = [];

    // جمع العناصر المنتهية والصالحة
    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp >= entry.ttl) {
        this.cache.delete(key);
      } else {
        entries.push({ key, ...entry });
      }
    }

    // إذا لا زال الكاش ممتلئ، احذف الأقل استخداماً
    if (this.cache.size >= this.maxSize) {
      entries.sort((a, b) => a.hits - b.hits);
      const toRemove = Math.floor(this.maxSize * 0.2); // حذف 20%
      for (let i = 0; i < toRemove && i < entries.length; i++) {
        this.cache.delete(entries[i].key);
      }
    }
  }

  /**
   * مسح الكاش بالكامل
   */
  clear() {
    this.cache.clear();
    this.pendingRequests.clear();
  }

  /**
   * منع الطلبات المكررة (Deduplication)
   */
  async dedupe(key, fetchFn) {
    // إذا كان هناك طلب معلق لنفس المفتاح، انتظره
    if (this.pendingRequests.has(key)) {
      return this.pendingRequests.get(key);
    }

    // إنشاء طلب جديد
    const promise = fetchFn().finally(() => {
      this.pendingRequests.delete(key);
    });

    this.pendingRequests.set(key, promise);
    return promise;
  }

  /**
   * الحصول على إحصائيات الكاش
   */
  getStats() {
    let totalHits = 0;
    let validEntries = 0;
    const now = Date.now();

    for (const entry of this.cache.values()) {
      if (now - entry.timestamp < entry.ttl) {
        validEntries++;
        totalHits += entry.hits;
      }
    }

    return {
      size: this.cache.size,
      validEntries,
      totalHits,
      pendingRequests: this.pendingRequests.size
    };
  }
}

// إنشاء instance واحد
export const apiCache = new APICache();

/**
 * Wrapper للـ API calls مع دعم الكاش
 */
export const cachedFetch = async (url, fetchFn, options = {}) => {
  const { 
    forceRefresh = false, 
    customTTL = null,
    params = {}
  } = options;

  const key = apiCache.generateKey(url, params);

  // التحقق من الكاش أولاً
  if (!forceRefresh) {
    const cached = apiCache.get(key);
    if (cached) {
      return cached;
    }
  }

  try {
    // منع الطلبات المكررة وتنفيذ الطلب
    const result = await apiCache.dedupe(key, fetchFn);
    
    // تخزين النتيجة فقط إذا نجح الطلب
    if (result) {
      apiCache.set(key, result, customTTL);
    }
    
    return result;
  } catch (error) {
    // حذف الطلب المعلق في حالة الخطأ
    apiCache.pendingRequests.delete(key);
    
    // إعادة رمي الخطأ ليتم التعامل معه في المكان المناسب
    throw error;
  }
};

/**
 * Hook لإبطال الكاش عند التعديل
 */
export const invalidateCache = (patterns) => {
  if (Array.isArray(patterns)) {
    patterns.forEach(p => apiCache.invalidate(p));
  } else {
    apiCache.invalidate(patterns);
  }
};

export default apiCache;
