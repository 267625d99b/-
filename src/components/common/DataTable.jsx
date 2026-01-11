import { memo, useState, useMemo, useCallback } from 'react';
import { FiSearch, FiX, FiChevronUp, FiChevronDown, FiFilter, FiRefreshCw } from 'react-icons/fi';
import { usePagination } from '../../hooks/usePagination';
import { useDebounce } from '../../hooks/useDebounce';
import Pagination from './Pagination';

/**
 * مكون DataTable متقدم مع:
 * - Pagination
 * - البحث
 * - الفرز
 * - التصفية
 * - تحسين الأداء
 */
const DataTable = memo(({
  data = [],
  columns = [],
  loading = false,
  searchable = true,
  sortable = true,
  filterable = false,
  paginated = true,
  initialLimit = 50,
  searchFields = [],
  filters = [],
  onRowClick = null,
  emptyMessage = 'لا توجد بيانات',
  className = '',
  headerClassName = '',
  rowClassName = '',
  stickyHeader = true,
  striped = true,
  hoverable = true,
  compact = false,
  serverSide = false,
  fetchFn = null,
  onRefresh = null,
  actions = null,
}) => {
  const [searchInput, setSearchInput] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const debouncedSearch = useDebounce(searchInput, 300);

  // استخدام hook الـ Pagination
  const {
    data: paginatedData,
    pagination,
    goToPage,
    changeLimit,
    handleSearch,
    sortBy,
    sortOrder,
    handleSort,
    filters: activeFilters,
    handleFilter,
    clearFilters,
    refresh,
  } = usePagination({
    data,
    initialLimit,
    serverSide,
    fetchFn,
    searchFields: searchFields.length > 0 ? searchFields : columns.map(c => c.key),
  });

  // تحديث البحث عند تغيير القيمة
  useMemo(() => {
    handleSearch(debouncedSearch);
  }, [debouncedSearch, handleSearch]);

  // معالجة النقر على الصف
  const handleRowClick = useCallback((row, index) => {
    if (onRowClick) {
      onRowClick(row, index);
    }
  }, [onRowClick]);

  // أيقونة الفرز
  const SortIcon = ({ column }) => {
    if (!sortable || column.sortable === false) return null;
    
    const isActive = sortBy === column.key;
    
    return (
      <span className="inline-flex flex-col mr-1">
        <FiChevronUp 
          className={`w-3 h-3 -mb-1 ${isActive && sortOrder === 'asc' ? 'text-blue-600' : 'text-gray-300'}`} 
        />
        <FiChevronDown 
          className={`w-3 h-3 ${isActive && sortOrder === 'desc' ? 'text-blue-600' : 'text-gray-300'}`} 
        />
      </span>
    );
  };

  // حجم الخلايا
  const cellPadding = compact ? 'px-3 py-2' : 'px-4 py-3';

  return (
    <div className={`bg-white rounded-xl border shadow-sm overflow-hidden ${className}`}>
      {/* شريط الأدوات */}
      {(searchable || filterable || actions || onRefresh) && (
        <div className="p-4 border-b bg-gray-50/50">
          <div className="flex flex-wrap items-center gap-3">
            {/* البحث */}
            {searchable && (
              <div className="relative flex-1 min-w-[200px] max-w-md">
                <FiSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="بحث..."
                  className="w-full pr-10 pl-10 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
                {searchInput && (
                  <button
                    onClick={() => setSearchInput('')}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <FiX className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}

            {/* زر الفلاتر */}
            {filterable && filters.length > 0 && (
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`px-3 py-2 border rounded-lg text-sm flex items-center gap-2 transition-colors ${
                  showFilters ? 'bg-blue-50 border-blue-200 text-blue-600' : 'hover:bg-gray-100'
                }`}
              >
                <FiFilter className="w-4 h-4" />
                تصفية
                {Object.keys(activeFilters).length > 0 && (
                  <span className="bg-blue-600 text-white text-xs px-1.5 py-0.5 rounded-full">
                    {Object.keys(activeFilters).length}
                  </span>
                )}
              </button>
            )}

            {/* زر التحديث */}
            {(onRefresh || serverSide) && (
              <button
                onClick={onRefresh || refresh}
                disabled={loading}
                className="px-3 py-2 border rounded-lg text-sm hover:bg-gray-100 disabled:opacity-50"
              >
                <FiRefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            )}

            {/* أزرار إضافية */}
            {actions && (
              <div className="flex items-center gap-2 mr-auto">
                {actions}
              </div>
            )}
          </div>

          {/* الفلاتر */}
          {showFilters && filters.length > 0 && (
            <div className="mt-3 pt-3 border-t flex flex-wrap items-center gap-3">
              {filters.map(filter => (
                <div key={filter.key} className="flex items-center gap-2">
                  <label className="text-sm text-gray-600">{filter.label}:</label>
                  <select
                    value={activeFilters[filter.key] || ''}
                    onChange={(e) => handleFilter(filter.key, e.target.value)}
                    className="px-3 py-1.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    <option value="">الكل</option>
                    {filter.options.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              ))}
              
              {Object.keys(activeFilters).length > 0 && (
                <button
                  onClick={clearFilters}
                  className="px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded-lg"
                >
                  مسح الفلاتر
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* الجدول */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className={`bg-gray-50 ${stickyHeader ? 'sticky top-0 z-10' : ''} ${headerClassName}`}>
            <tr>
              {columns.map(column => (
                <th
                  key={column.key}
                  onClick={() => sortable && column.sortable !== false && handleSort(column.key)}
                  className={`
                    ${cellPadding} text-right text-sm font-semibold text-gray-700 border-b
                    ${sortable && column.sortable !== false ? 'cursor-pointer hover:bg-gray-100 select-none' : ''}
                    ${column.width ? `w-[${column.width}]` : ''}
                    ${column.className || ''}
                  `}
                  style={column.width ? { width: column.width } : {}}
                >
                  <div className="flex items-center">
                    {column.label}
                    <SortIcon column={column} />
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              // Skeleton Loading
              [...Array(5)].map((_, i) => (
                <tr key={i} className="animate-pulse">
                  {columns.map((col, j) => (
                    <td key={j} className={cellPadding}>
                      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    </td>
                  ))}
                </tr>
              ))
            ) : paginatedData.length === 0 ? (
              // رسالة فارغة
              <tr>
                <td colSpan={columns.length} className="py-12 text-center text-gray-500">
                  <div className="flex flex-col items-center">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-3">
                      <FiSearch className="w-8 h-8 text-gray-400" />
                    </div>
                    <p>{emptyMessage}</p>
                  </div>
                </td>
              </tr>
            ) : (
              // البيانات
              paginatedData.map((row, rowIndex) => (
                <tr
                  key={row.id || rowIndex}
                  onClick={() => handleRowClick(row, rowIndex)}
                  className={`
                    ${striped && rowIndex % 2 === 1 ? 'bg-gray-50/50' : ''}
                    ${hoverable ? 'hover:bg-blue-50/50' : ''}
                    ${onRowClick ? 'cursor-pointer' : ''}
                    ${rowClassName}
                  `}
                >
                  {columns.map(column => (
                    <td
                      key={column.key}
                      className={`${cellPadding} text-sm text-gray-700 ${column.cellClassName || ''}`}
                    >
                      {column.render 
                        ? column.render(row[column.key], row, rowIndex)
                        : row[column.key] ?? '-'
                      }
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {paginated && !loading && paginatedData.length > 0 && (
        <div className="p-4 border-t bg-gray-50/50">
          <Pagination
            pagination={pagination}
            onPageChange={goToPage}
            onLimitChange={changeLimit}
          />
        </div>
      )}
    </div>
  );
});

DataTable.displayName = 'DataTable';

export default DataTable;
