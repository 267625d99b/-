import { useState, useMemo, useCallback, memo, useRef, useEffect } from 'react';
import { FiChevronUp, FiChevronDown, FiSearch, FiFilter } from 'react-icons/fi';

/**
 * جدول محسّن مع Virtual Scrolling
 */
const OptimizedTable = memo(({
  data = [],
  columns = [],
  rowHeight = 52,
  headerHeight = 48,
  maxHeight = 500,
  sortable = true,
  searchable = true,
  selectable = false,
  onRowClick,
  onSelectionChange,
  emptyMessage = 'لا توجد بيانات',
  className = '',
  stickyHeader = true,
}) => {
  const containerRef = useRef(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRows, setSelectedRows] = useState(new Set());
  const [containerWidth, setContainerWidth] = useState(0);

  // مراقبة حجم الحاوية
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver((entries) => {
      setContainerWidth(entries[0].contentRect.width);
    });

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // فلترة وترتيب البيانات
  const processedData = useMemo(() => {
    let result = [...data];

    // البحث
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(row =>
        columns.some(col => {
          const value = row[col.key];
          return value?.toString().toLowerCase().includes(query);
        })
      );
    }

    // الترتيب
    if (sortConfig.key) {
      result.sort((a, b) => {
        const aVal = a[sortConfig.key] ?? '';
        const bVal = b[sortConfig.key] ?? '';
        
        if (typeof aVal === 'number' && typeof bVal === 'number') {
          return sortConfig.direction === 'asc' ? aVal - bVal : bVal - aVal;
        }
        
        const comparison = String(aVal).localeCompare(String(bVal), 'ar');
        return sortConfig.direction === 'asc' ? comparison : -comparison;
      });
    }

    return result;
  }, [data, columns, searchQuery, sortConfig]);

  // حساب العناصر المرئية
  const visibleHeight = maxHeight - headerHeight;
  const totalHeight = processedData.length * rowHeight;
  const overscan = 5;
  
  const startIndex = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
  const endIndex = Math.min(
    processedData.length,
    Math.ceil((scrollTop + visibleHeight) / rowHeight) + overscan
  );
  
  const visibleRows = processedData.slice(startIndex, endIndex);
  const offsetY = startIndex * rowHeight;

  // معالجة التمرير
  const handleScroll = useCallback((e) => {
    setScrollTop(e.target.scrollTop);
  }, []);

  // معالجة الترتيب
  const handleSort = useCallback((key) => {
    if (!sortable) return;
    
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  }, [sortable]);

  // معالجة التحديد
  const handleSelectRow = useCallback((id) => {
    if (!selectable) return;
    
    setSelectedRows(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      onSelectionChange?.(Array.from(newSet));
      return newSet;
    });
  }, [selectable, onSelectionChange]);

  const handleSelectAll = useCallback(() => {
    if (!selectable) return;
    
    if (selectedRows.size === processedData.length) {
      setSelectedRows(new Set());
      onSelectionChange?.([]);
    } else {
      const allIds = new Set(processedData.map(row => row.id));
      setSelectedRows(allIds);
      onSelectionChange?.(Array.from(allIds));
    }
  }, [selectable, processedData, selectedRows.size, onSelectionChange]);

  // حساب عرض الأعمدة
  const columnWidths = useMemo(() => {
    const totalFlex = columns.reduce((sum, col) => sum + (col.flex || 1), 0);
    const availableWidth = containerWidth - (selectable ? 48 : 0);
    
    return columns.map(col => ({
      ...col,
      width: col.width || (availableWidth * (col.flex || 1)) / totalFlex,
    }));
  }, [columns, containerWidth, selectable]);

  if (processedData.length === 0) {
    return (
      <div className={`bg-white rounded-xl border ${className}`}>
        {searchable && (
          <div className="p-4 border-b">
            <div className="relative">
              <FiSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="بحث..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pr-10 pl-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
        )}
        <div className="flex flex-col items-center justify-center py-12 text-gray-500">
          <FiFilter className="w-12 h-12 mb-4 opacity-50" />
          <p>{emptyMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`bg-white rounded-xl border overflow-hidden ${className}`}>
      {/* شريط البحث */}
      {searchable && (
        <div className="p-4 border-b bg-gray-50">
          <div className="relative max-w-md">
            <FiSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="بحث..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pr-10 pl-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <p className="text-sm text-gray-500 mt-2">
            عرض {processedData.length} من {data.length} سجل
          </p>
        </div>
      )}

      {/* الجدول */}
      <div 
        className="overflow-auto"
        style={{ maxHeight }}
        onScroll={handleScroll}
      >
        {/* Header */}
        <div 
          className={`flex bg-gray-50 border-b ${stickyHeader ? 'sticky top-0 z-10' : ''}`}
          style={{ height: headerHeight }}
        >
          {selectable && (
            <div className="flex items-center justify-center w-12 border-l">
              <input
                type="checkbox"
                checked={selectedRows.size === processedData.length && processedData.length > 0}
                onChange={handleSelectAll}
                className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
            </div>
          )}
          {columnWidths.map((col) => (
            <div
              key={col.key}
              className={`flex items-center px-4 font-semibold text-gray-700 border-l ${
                sortable && col.sortable !== false ? 'cursor-pointer hover:bg-gray-100' : ''
              }`}
              style={{ width: col.width, minWidth: col.minWidth }}
              onClick={() => col.sortable !== false && handleSort(col.key)}
            >
              <span className="truncate">{col.title}</span>
              {sortable && sortConfig.key === col.key && (
                <span className="mr-1">
                  {sortConfig.direction === 'asc' ? (
                    <FiChevronUp className="w-4 h-4" />
                  ) : (
                    <FiChevronDown className="w-4 h-4" />
                  )}
                </span>
              )}
            </div>
          ))}
        </div>

        {/* Body with Virtual Scrolling */}
        <div style={{ height: totalHeight, position: 'relative' }}>
          <div style={{ transform: `translateY(${offsetY}px)` }}>
            {visibleRows.map((row, index) => (
              <div
                key={row.id || startIndex + index}
                className={`flex border-b hover:bg-gray-50 transition-colors ${
                  onRowClick ? 'cursor-pointer' : ''
                } ${selectedRows.has(row.id) ? 'bg-blue-50' : ''}`}
                style={{ height: rowHeight }}
                onClick={() => onRowClick?.(row)}
              >
                {selectable && (
                  <div 
                    className="flex items-center justify-center w-12 border-l"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectRow(row.id);
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={selectedRows.has(row.id)}
                      onChange={() => {}}
                      className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </div>
                )}
                {columnWidths.map((col) => (
                  <div
                    key={col.key}
                    className="flex items-center px-4 border-l"
                    style={{ width: col.width, minWidth: col.minWidth }}
                  >
                    {col.render ? (
                      col.render(row[col.key], row)
                    ) : (
                      <span className="truncate">{row[col.key] ?? '-'}</span>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
});

OptimizedTable.displayName = 'OptimizedTable';

export default OptimizedTable;
