import { memo } from 'react';
import { FiChevronRight, FiChevronLeft, FiChevronsRight, FiChevronsLeft } from 'react-icons/fi';

/**
 * مكون Pagination متقدم وقابل لإعادة الاستخدام
 */
const Pagination = memo(({
  pagination,
  onPageChange,
  onLimitChange,
  showLimitSelector = true,
  showInfo = true,
  showFirstLast = true,
  limitOptions = [10, 25, 50, 100, 200],
  className = '',
  size = 'md', // sm, md, lg
}) => {
  const {
    page,
    limit,
    total,
    totalPages,
    hasNext,
    hasPrev,
    showing,
  } = pagination;

  // حساب أرقام الصفحات المعروضة
  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;
    
    let start = Math.max(1, page - Math.floor(maxVisible / 2));
    let end = Math.min(totalPages, start + maxVisible - 1);
    
    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    return pages;
  };

  const pageNumbers = getPageNumbers();

  // أحجام الأزرار
  const sizeClasses = {
    sm: 'px-2 py-1 text-xs',
    md: 'px-3 py-1.5 text-sm',
    lg: 'px-4 py-2 text-base',
  };

  const buttonClass = `
    ${sizeClasses[size]}
    rounded-lg border transition-all duration-200
    disabled:opacity-50 disabled:cursor-not-allowed
    hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20
  `;

  const activeButtonClass = `
    ${sizeClasses[size]}
    rounded-lg bg-blue-600 text-white border-blue-600
    hover:bg-blue-700
  `;

  if (total === 0) return null;

  return (
    <div className={`flex flex-wrap items-center justify-between gap-4 ${className}`}>
      {/* معلومات العرض */}
      {showInfo && (
        <div className="text-sm text-gray-600">
          عرض <span className="font-medium text-gray-900">{showing}</span>
        </div>
      )}

      {/* أزرار التنقل */}
      <div className="flex items-center gap-1">
        {/* الصفحة الأولى */}
        {showFirstLast && (
          <button
            onClick={() => onPageChange(1)}
            disabled={!hasPrev}
            className={buttonClass}
            title="الصفحة الأولى"
          >
            <FiChevronsRight className="w-4 h-4" />
          </button>
        )}

        {/* الصفحة السابقة */}
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={!hasPrev}
          className={buttonClass}
          title="الصفحة السابقة"
        >
          <FiChevronRight className="w-4 h-4" />
        </button>

        {/* أرقام الصفحات */}
        <div className="flex items-center gap-1">
          {pageNumbers[0] > 1 && (
            <>
              <button
                onClick={() => onPageChange(1)}
                className={buttonClass}
              >
                1
              </button>
              {pageNumbers[0] > 2 && (
                <span className="px-2 text-gray-400">...</span>
              )}
            </>
          )}

          {pageNumbers.map(num => (
            <button
              key={num}
              onClick={() => onPageChange(num)}
              className={num === page ? activeButtonClass : buttonClass}
            >
              {num}
            </button>
          ))}

          {pageNumbers[pageNumbers.length - 1] < totalPages && (
            <>
              {pageNumbers[pageNumbers.length - 1] < totalPages - 1 && (
                <span className="px-2 text-gray-400">...</span>
              )}
              <button
                onClick={() => onPageChange(totalPages)}
                className={buttonClass}
              >
                {totalPages}
              </button>
            </>
          )}
        </div>

        {/* الصفحة التالية */}
        <button
          onClick={() => onPageChange(page + 1)}
          disabled={!hasNext}
          className={buttonClass}
          title="الصفحة التالية"
        >
          <FiChevronLeft className="w-4 h-4" />
        </button>

        {/* الصفحة الأخيرة */}
        {showFirstLast && (
          <button
            onClick={() => onPageChange(totalPages)}
            disabled={!hasNext}
            className={buttonClass}
            title="الصفحة الأخيرة"
          >
            <FiChevronsLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* محدد عدد العناصر */}
      {showLimitSelector && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">عرض:</span>
          <select
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            className={`${sizeClasses[size]} border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20`}
          >
            {limitOptions.map(opt => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
});

Pagination.displayName = 'Pagination';

/**
 * مكون بسيط للـ Pagination
 */
export const SimplePagination = memo(({
  page,
  totalPages,
  onPageChange,
  className = '',
}) => {
  return (
    <div className={`flex items-center justify-center gap-2 ${className}`}>
      <button
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        className="px-3 py-1.5 text-sm rounded-lg border hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        السابق
      </button>
      
      <span className="px-3 py-1.5 text-sm">
        {page} / {totalPages}
      </span>
      
      <button
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        className="px-3 py-1.5 text-sm rounded-lg border hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        التالي
      </button>
    </div>
  );
});

SimplePagination.displayName = 'SimplePagination';

/**
 * مكون Load More
 */
export const LoadMoreButton = memo(({
  loading,
  hasMore,
  onLoadMore,
  className = '',
}) => {
  if (!hasMore) return null;

  return (
    <div className={`flex justify-center py-4 ${className}`}>
      <button
        onClick={onLoadMore}
        disabled={loading}
        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
      >
        {loading ? (
          <>
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            جاري التحميل...
          </>
        ) : (
          'تحميل المزيد'
        )}
      </button>
    </div>
  );
});

LoadMoreButton.displayName = 'LoadMoreButton';

export default Pagination;
