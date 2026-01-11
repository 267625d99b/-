import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { debounce, throttle, memoizeAsync } from '../utils/performance';

/**
 * Hook للبحث المحسّن مع Debounce
 */
export const useOptimizedSearch = (searchFn, delay = 300) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  const debouncedSearch = useMemo(
    () => debounce(async (q) => {
      if (!q.trim()) {
        setResults([]);
        setIsSearching(false);
        return;
      }

      setIsSearching(true);
      try {
        const data = await searchFn(q);
        setResults(data);
      } catch (error) {
        console.error('Search error:', error);
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, delay),
    [searchFn, delay]
  );

  useEffect(() => {
    debouncedSearch(query);
    return () => debouncedSearch.cancel?.();
  }, [query, debouncedSearch]);

  return {
    query,
    setQuery,
    results,
    isSearching,
    clearResults: () => setResults([]),
  };
};

/**
 * Hook للتحميل الكسول للبيانات
 */
export const useLazyLoad = (fetchFn, options = {}) => {
  const { threshold = 100, enabled = true } = options;
  const [data, setData] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const observerRef = useRef(null);
  const loadMoreRef = useRef(null);

  const loadMore = useCallback(async () => {
    if (isLoading || !hasMore) return;

    setIsLoading(true);
    try {
      const newData = await fetchFn(page);
      if (newData.length === 0) {
        setHasMore(false);
      } else {
        setData(prev => [...prev, ...newData]);
        setPage(prev => prev + 1);
      }
    } catch (error) {
      console.error('Load more error:', error);
    } finally {
      setIsLoading(false);
    }
  }, [fetchFn, page, isLoading, hasMore]);

  useEffect(() => {
    if (!enabled) return;

    observerRef.current = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          loadMore();
        }
      },
      { rootMargin: `${threshold}px` }
    );

    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }

    return () => observerRef.current?.disconnect();
  }, [loadMore, threshold, enabled]);

  const reset = useCallback(() => {
    setData([]);
    setPage(1);
    setHasMore(true);
  }, []);

  return {
    data,
    isLoading,
    hasMore,
    loadMoreRef,
    loadMore,
    reset,
  };
};

/**
 * Hook للـ Intersection Observer
 */
export const useIntersectionObserver = (options = {}) => {
  const { threshold = 0, rootMargin = '0px', triggerOnce = false } = options;
  const [isIntersecting, setIsIntersecting] = useState(false);
  const [hasIntersected, setHasIntersected] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    if (triggerOnce && hasIntersected) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsIntersecting(entry.isIntersecting);
        if (entry.isIntersecting) {
          setHasIntersected(true);
          if (triggerOnce) {
            observer.disconnect();
          }
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [threshold, rootMargin, triggerOnce, hasIntersected]);

  return { ref, isIntersecting, hasIntersected };
};

/**
 * Hook للـ Window Size مع Throttle
 */
export const useWindowSize = (throttleMs = 100) => {
  const [size, setSize] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 0,
    height: typeof window !== 'undefined' ? window.innerHeight : 0,
  });

  useEffect(() => {
    const handleResize = throttle(() => {
      setSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    }, throttleMs);

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [throttleMs]);

  return size;
};

/**
 * Hook للـ Scroll Position مع Throttle
 */
export const useScrollPosition = (throttleMs = 100) => {
  const [position, setPosition] = useState({
    x: 0,
    y: 0,
    direction: null,
  });
  const lastY = useRef(0);

  useEffect(() => {
    const handleScroll = throttle(() => {
      const y = window.scrollY;
      const direction = y > lastY.current ? 'down' : 'up';
      lastY.current = y;

      setPosition({
        x: window.scrollX,
        y,
        direction,
      });
    }, throttleMs);

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [throttleMs]);

  return position;
};

/**
 * Hook للـ Previous Value
 */
export const usePrevious = (value) => {
  const ref = useRef();
  
  useEffect(() => {
    ref.current = value;
  }, [value]);

  return ref.current;
};

/**
 * Hook للـ Stable Callback
 */
export const useStableCallback = (callback) => {
  const callbackRef = useRef(callback);
  
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  return useCallback((...args) => callbackRef.current(...args), []);
};

/**
 * Hook للـ Async State
 */
export const useAsync = (asyncFn, deps = []) => {
  const [state, setState] = useState({
    data: null,
    error: null,
    isLoading: true,
  });

  const execute = useCallback(async () => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    
    try {
      const data = await asyncFn();
      setState({ data, error: null, isLoading: false });
      return data;
    } catch (error) {
      setState({ data: null, error, isLoading: false });
      throw error;
    }
  }, deps);

  useEffect(() => {
    execute();
  }, [execute]);

  return { ...state, execute, refetch: execute };
};

/**
 * Hook للـ Cached Data
 */
export const useCachedData = (key, fetchFn, options = {}) => {
  const { ttl = 5 * 60 * 1000, staleWhileRevalidate = true } = options;
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const getCached = useCallback(() => {
    try {
      const cached = localStorage.getItem(`cache_${key}`);
      if (cached) {
        const { data, timestamp } = JSON.parse(cached);
        const isStale = Date.now() - timestamp > ttl;
        return { data, isStale };
      }
    } catch (e) {
      // تجاهل
    }
    return { data: null, isStale: true };
  }, [key, ttl]);

  const setCache = useCallback((newData) => {
    try {
      localStorage.setItem(`cache_${key}`, JSON.stringify({
        data: newData,
        timestamp: Date.now(),
      }));
    } catch (e) {
      // تجاهل
    }
  }, [key]);

  const fetchData = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    setError(null);

    try {
      const newData = await fetchFn();
      setData(newData);
      setCache(newData);
    } catch (err) {
      setError(err);
    } finally {
      setIsLoading(false);
    }
  }, [fetchFn, setCache]);

  useEffect(() => {
    const { data: cached, isStale } = getCached();
    
    if (cached) {
      setData(cached);
      setIsLoading(false);
      
      if (isStale && staleWhileRevalidate) {
        fetchData(false);
      }
    } else {
      fetchData();
    }
  }, [getCached, fetchData, staleWhileRevalidate]);

  return {
    data,
    isLoading,
    error,
    refetch: () => fetchData(true),
    invalidate: () => {
      localStorage.removeItem(`cache_${key}`);
      fetchData();
    },
  };
};

/**
 * Hook للـ Render Count (للتصحيح)
 */
export const useRenderCount = (componentName = 'Component') => {
  const renderCount = useRef(0);
  renderCount.current++;

  useEffect(() => {
    console.log(`🔄 ${componentName} rendered ${renderCount.current} times`);
  });

  return renderCount.current;
};

export default {
  useOptimizedSearch,
  useLazyLoad,
  useIntersectionObserver,
  useWindowSize,
  useScrollPosition,
  usePrevious,
  useStableCallback,
  useAsync,
  useCachedData,
  useRenderCount,
};
