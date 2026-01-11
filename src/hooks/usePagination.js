import { useState, useCallback, useMemo, useEffect } from 'react';

/**
 * Hook متقدم للـ Pagination مع دعم:
 * - التحميل التدريجي
 * - البحث المحلي والخارجي
 * - الفرز
 * - التصفية
 * - Virtual Scrolling
 */
export const usePagination = (options = {}) => {
  const {
    data = [],
    initialPage = 1,
    initialLimit = 50,
    serverSide = false,
    fetchFn = null,
    searchFields = [],
    defaultSort = null,
  } = options;

  const [page, setPage] = useState(initialPage);
  const [limit, setLimit] = useState(initialLimit);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState(defaultSort?.field || null);
  const [sortOrder, setSortOrder] = useState(defaultSort?.order || 'asc');
  const [filters, setFilters] = useState({});
  const [loading, setLoading] = useState(false);
  const [serverData, setServerData] = useState([]);
  const [totalCount, setTotalCount] = useState(0);

  // البحث المحلي
  const filteredData = useMemo(() => {
    if (serverSide) return serverData;

    let result = [...data];

    // تطبيق البحث
    if (search && searchFields.length > 0) {
      const searchLower = search.toLowerCase();
      result = result.filter(item =>
        searchFields.some(field => {
          const value = item[field];
          return value && String(value).toLowerCase().includes(searchLower);
        })
      );
    }

    // تطبيق الفلاتر
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== '' && value !== null && value !== undefined && value !== 'all') {
        result = result.filter(item => item[key] === value);
      }
    });

    // تطبيق الفرز
    if (sortBy) {
      result.sort((a, b) => {
        const aVal = a[sortBy];
        const bVal = b[sortBy];
        
        if (aVal === null || aVal === undefined) return 1;
        if (bVal === null || bVal === undefined) return -1;
        
        if (typeof aVal === 'number' && typeof bVal === 'number') {
          return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
        }
        
        const comparison = String(aVal).localeCompare(String(bVal), 'ar');
        return sortOrder === 'asc' ? comparison : -comparison;
      });
    }

    return result;
  }, [data, serverData, serverSide, search, searchFields, filters, sortBy, sortOrder]);

  // حساب البيانات المعروضة
  const paginatedData = useMemo(() => {
    if (serverSide) return filteredData;
    
    const start = (page - 1) * limit;
    const end = start + limit;
    return filteredData.slice(start, end);
  }, [filteredData, page, limit, serverSide]);

  // حساب معلومات الصفحات
  const pagination = useMemo(() => {
    const total = serverSide ? totalCount : filteredData.length;
    const totalPages = Math.ceil(total / limit);
    const hasNext = page < totalPages;
    const hasPrev = page > 1;
    const start = (page - 1) * limit + 1;
    const end = Math.min(page * limit, total);

    return {
      page,
      limit,
      total,
      totalPages,
      hasNext,
      hasPrev,
      start,
      end,
      showing: `${start}-${end} من ${total}`,
    };
  }, [page, limit, filteredData.length, totalCount, serverSide]);

  // جلب البيانات من السيرفر
  const fetchData = useCallback(async () => {
    if (!serverSide || !fetchFn) return;

    setLoading(true);
    try {
      const params = {
        page,
        limit,
        search,
        sortBy,
        sortOrder,
        ...filters,
      };
      
      const response = await fetchFn(params);
      setServerData(response.data?.data || response.data || []);
      setTotalCount(response.data?.total || response.data?.length || 0);
    } catch (error) {
      console.error('خطأ في جلب البيانات:', error);
    } finally {
      setLoading(false);
    }
  }, [serverSide, fetchFn, page, limit, search, sortBy, sortOrder, filters]);

  // جلب البيانات عند تغيير المعايير
  useEffect(() => {
    if (serverSide) {
      fetchData();
    }
  }, [fetchData, serverSide]);

  // التنقل بين الصفحات
  const goToPage = useCallback((newPage) => {
    setPage(Math.max(1, Math.min(newPage, pagination.totalPages)));
  }, [pagination.totalPages]);

  const nextPage = useCallback(() => {
    if (pagination.hasNext) setPage(p => p + 1);
  }, [pagination.hasNext]);

  const prevPage = useCallback(() => {
    if (pagination.hasPrev) setPage(p => p - 1);
  }, [pagination.hasPrev]);

  const firstPage = useCallback(() => setPage(1), []);
  
  const lastPage = useCallback(() => {
    setPage(pagination.totalPages);
  }, [pagination.totalPages]);

  // تغيير عدد العناصر في الصفحة
  const changeLimit = useCallback((newLimit) => {
    setLimit(newLimit);
    setPage(1);
  }, []);

  // البحث مع debounce
  const handleSearch = useCallback((value) => {
    setSearch(value);
    setPage(1);
  }, []);

  // الفرز
  const handleSort = useCallback((field) => {
    if (sortBy === field) {
      setSortOrder(order => order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setPage(1);
  }, [sortBy]);

  // الفلترة
  const handleFilter = useCallback((key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPage(1);
  }, []);

  const clearFilters = useCallback(() => {
    setFilters({});
    setSearch('');
    setPage(1);
  }, []);

  // إعادة التحميل
  const refresh = useCallback(() => {
    if (serverSide) {
      fetchData();
    }
  }, [serverSide, fetchData]);

  return {
    // البيانات
    data: paginatedData,
    allData: filteredData,
    loading,
    
    // معلومات الصفحات
    pagination,
    
    // التنقل
    goToPage,
    nextPage,
    prevPage,
    firstPage,
    lastPage,
    changeLimit,
    
    // البحث والفرز
    search,
    handleSearch,
    sortBy,
    sortOrder,
    handleSort,
    
    // الفلترة
    filters,
    handleFilter,
    clearFilters,
    
    // إعادة التحميل
    refresh,
  };
};

/**
 * Hook للـ Infinite Scroll
 */
export const useInfiniteScroll = (options = {}) => {
  const {
    fetchFn,
    initialLimit = 20,
    threshold = 200,
  } = options;

  const [data, setData] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;

    setLoading(true);
    try {
      const response = await fetchFn({ page, limit: initialLimit });
      const newData = response.data?.data || response.data || [];
      
      if (newData.length < initialLimit) {
        setHasMore(false);
      }
      
      setData(prev => [...prev, ...newData]);
      setPage(p => p + 1);
    } catch (error) {
      console.error('خطأ في تحميل المزيد:', error);
    } finally {
      setLoading(false);
    }
  }, [fetchFn, page, initialLimit, loading, hasMore]);

  const reset = useCallback(() => {
    setData([]);
    setPage(1);
    setHasMore(true);
  }, []);

  // مراقبة التمرير
  const handleScroll = useCallback((e) => {
    const { scrollTop, scrollHeight, clientHeight } = e.target;
    if (scrollHeight - scrollTop - clientHeight < threshold) {
      loadMore();
    }
  }, [loadMore, threshold]);

  return {
    data,
    loading,
    hasMore,
    loadMore,
    reset,
    handleScroll,
  };
};

/**
 * Hook للـ Virtual Scrolling (للقوائم الكبيرة جداً)
 */
export const useVirtualScroll = (options = {}) => {
  const {
    data = [],
    itemHeight = 50,
    containerHeight = 400,
    overscan = 5,
  } = options;

  const [scrollTop, setScrollTop] = useState(0);

  const visibleItems = useMemo(() => {
    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
    const endIndex = Math.min(
      data.length,
      Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan
    );

    return {
      items: data.slice(startIndex, endIndex).map((item, index) => ({
        ...item,
        _virtualIndex: startIndex + index,
        _style: {
          position: 'absolute',
          top: (startIndex + index) * itemHeight,
          height: itemHeight,
          width: '100%',
        },
      })),
      startIndex,
      endIndex,
      totalHeight: data.length * itemHeight,
    };
  }, [data, scrollTop, itemHeight, containerHeight, overscan]);

  const handleScroll = useCallback((e) => {
    setScrollTop(e.target.scrollTop);
  }, []);

  return {
    visibleItems: visibleItems.items,
    totalHeight: visibleItems.totalHeight,
    handleScroll,
    containerStyle: {
      height: containerHeight,
      overflow: 'auto',
      position: 'relative',
    },
    innerStyle: {
      height: visibleItems.totalHeight,
      position: 'relative',
    },
  };
};

export default usePagination;
