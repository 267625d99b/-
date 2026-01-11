import { memo } from 'react';

/**
 * مكونات Skeleton Loading لتحسين تجربة المستخدم
 */

// Skeleton أساسي
export const Skeleton = memo(({ 
  className = '', 
  width, 
  height,
  rounded = 'md',
  animate = true 
}) => {
  const roundedClasses = {
    none: '',
    sm: 'rounded-sm',
    md: 'rounded',
    lg: 'rounded-lg',
    xl: 'rounded-xl',
    full: 'rounded-full',
  };

  return (
    <div
      className={`bg-gray-200 ${animate ? 'animate-pulse' : ''} ${roundedClasses[rounded]} ${className}`}
      style={{ width, height }}
    />
  );
});

Skeleton.displayName = 'Skeleton';

// Skeleton للنص
export const TextSkeleton = memo(({ lines = 1, className = '' }) => (
  <div className={`space-y-2 ${className}`}>
    {[...Array(lines)].map((_, i) => (
      <Skeleton 
        key={i} 
        height="1rem" 
        className={i === lines - 1 ? 'w-3/4' : 'w-full'} 
      />
    ))}
  </div>
));

TextSkeleton.displayName = 'TextSkeleton';

// Skeleton للصورة
export const ImageSkeleton = memo(({ 
  size = 'md', 
  shape = 'square',
  className = '' 
}) => {
  const sizes = {
    sm: 'w-8 h-8',
    md: 'w-12 h-12',
    lg: 'w-16 h-16',
    xl: 'w-24 h-24',
  };

  return (
    <Skeleton 
      className={`${sizes[size]} ${className}`}
      rounded={shape === 'circle' ? 'full' : 'lg'}
    />
  );
});

ImageSkeleton.displayName = 'ImageSkeleton';

// Skeleton للبطاقة
export const CardSkeleton = memo(({ className = '' }) => (
  <div className={`bg-white rounded-xl border p-4 animate-pulse ${className}`}>
    <div className="flex items-center gap-3 mb-4">
      <Skeleton className="w-10 h-10" rounded="full" animate={false} />
      <div className="flex-1">
        <Skeleton height="1rem" className="w-1/2 mb-2" animate={false} />
        <Skeleton height="0.75rem" className="w-1/3" animate={false} />
      </div>
    </div>
    <Skeleton height="4rem" className="w-full" animate={false} />
  </div>
));

CardSkeleton.displayName = 'CardSkeleton';

// Skeleton للإحصائيات
export const StatsSkeleton = memo(({ count = 4, className = '' }) => (
  <div className={`grid grid-cols-2 md:grid-cols-4 gap-4 ${className}`}>
    {[...Array(count)].map((_, i) => (
      <div key={i} className="bg-white rounded-xl border p-4 animate-pulse">
        <div className="flex items-center justify-between mb-3">
          <Skeleton className="w-10 h-10" rounded="lg" animate={false} />
          <Skeleton className="w-16 h-4" animate={false} />
        </div>
        <Skeleton height="2rem" className="w-1/2 mb-2" animate={false} />
        <Skeleton height="0.75rem" className="w-3/4" animate={false} />
      </div>
    ))}
  </div>
));

StatsSkeleton.displayName = 'StatsSkeleton';

// Skeleton للجدول
export const TableSkeleton = memo(({ 
  rows = 5, 
  columns = 5,
  className = '' 
}) => (
  <div className={`bg-white rounded-xl border overflow-hidden ${className}`}>
    {/* Header */}
    <div className="bg-gray-50 border-b p-4 animate-pulse">
      <div className="flex gap-4">
        {[...Array(columns)].map((_, i) => (
          <Skeleton key={i} height="1rem" className="flex-1" animate={false} />
        ))}
      </div>
    </div>
    
    {/* Rows */}
    <div className="divide-y">
      {[...Array(rows)].map((_, rowIndex) => (
        <div key={rowIndex} className="p-4 animate-pulse" style={{ animationDelay: `${rowIndex * 100}ms` }}>
          <div className="flex gap-4">
            {[...Array(columns)].map((_, colIndex) => (
              <Skeleton 
                key={colIndex} 
                height="1rem" 
                className="flex-1" 
                animate={false}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  </div>
));

TableSkeleton.displayName = 'TableSkeleton';

// Skeleton للقائمة
export const ListSkeleton = memo(({ 
  items = 5, 
  showAvatar = true,
  className = '' 
}) => (
  <div className={`space-y-3 ${className}`}>
    {[...Array(items)].map((_, i) => (
      <div 
        key={i} 
        className="flex items-center gap-3 p-3 bg-white rounded-lg border animate-pulse"
        style={{ animationDelay: `${i * 50}ms` }}
      >
        {showAvatar && (
          <Skeleton className="w-10 h-10" rounded="full" animate={false} />
        )}
        <div className="flex-1">
          <Skeleton height="1rem" className="w-1/3 mb-2" animate={false} />
          <Skeleton height="0.75rem" className="w-1/2" animate={false} />
        </div>
        <Skeleton className="w-16 h-6" rounded="lg" animate={false} />
      </div>
    ))}
  </div>
));

ListSkeleton.displayName = 'ListSkeleton';

// Skeleton للرسم البياني
export const ChartSkeleton = memo(({ 
  type = 'bar', 
  height = 300,
  className = '' 
}) => (
  <div className={`bg-white rounded-xl border p-4 ${className}`}>
    <div className="flex items-center justify-between mb-4 animate-pulse">
      <Skeleton height="1.5rem" className="w-1/4" animate={false} />
      <Skeleton height="2rem" className="w-24" rounded="lg" animate={false} />
    </div>
    
    <div 
      className="bg-gray-100 rounded-lg animate-pulse flex items-end justify-around p-4"
      style={{ height }}
    >
      {type === 'bar' && (
        [...Array(7)].map((_, i) => (
          <Skeleton 
            key={i}
            className="w-8"
            style={{ height: `${30 + Math.random() * 60}%` }}
            rounded="sm"
            animate={false}
          />
        ))
      )}
      
      {type === 'pie' && (
        <Skeleton className="w-48 h-48" rounded="full" animate={false} />
      )}
      
      {type === 'line' && (
        <div className="w-full h-full flex items-center justify-center">
          <Skeleton className="w-full h-1" animate={false} />
        </div>
      )}
    </div>
  </div>
));

ChartSkeleton.displayName = 'ChartSkeleton';

// Skeleton للصفحة الكاملة
export const PageSkeleton = memo(({ className = '' }) => (
  <div className={`space-y-6 p-6 ${className}`}>
    {/* Header */}
    <div className="flex items-center justify-between animate-pulse">
      <div>
        <Skeleton height="2rem" className="w-48 mb-2" animate={false} />
        <Skeleton height="1rem" className="w-32" animate={false} />
      </div>
      <Skeleton className="w-32 h-10" rounded="lg" animate={false} />
    </div>
    
    {/* Stats */}
    <StatsSkeleton />
    
    {/* Content */}
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <ChartSkeleton type="bar" />
      <ChartSkeleton type="pie" />
    </div>
    
    {/* Table */}
    <TableSkeleton />
  </div>
));

PageSkeleton.displayName = 'PageSkeleton';

// Skeleton للـ Dashboard
export const DashboardSkeleton = memo(() => (
  <div className="space-y-6">
    {/* Header */}
    <div className="animate-pulse">
      <Skeleton height="2rem" className="w-48 mb-2" />
      <Skeleton height="1rem" className="w-64" />
    </div>
    
    {/* Stats Cards */}
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {[...Array(8)].map((_, i) => (
        <div key={i} className="bg-white rounded-xl border p-4 animate-pulse">
          <div className="flex items-center gap-3 mb-3">
            <Skeleton className="w-10 h-10" rounded="lg" animate={false} />
            <Skeleton height="0.75rem" className="flex-1" animate={false} />
          </div>
          <Skeleton height="1.5rem" className="w-1/2 mb-1" animate={false} />
          <Skeleton height="0.75rem" className="w-3/4" animate={false} />
        </div>
      ))}
    </div>
    
    {/* Charts */}
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <ChartSkeleton type="bar" height={350} />
      <ChartSkeleton type="pie" height={350} />
    </div>
    
    {/* Lists */}
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white rounded-xl border p-4">
        <Skeleton height="1.25rem" className="w-1/3 mb-4" />
        <ListSkeleton items={5} />
      </div>
      <div className="bg-white rounded-xl border p-4">
        <Skeleton height="1.25rem" className="w-1/3 mb-4" />
        <ListSkeleton items={5} />
      </div>
    </div>
  </div>
));

DashboardSkeleton.displayName = 'DashboardSkeleton';

export default Skeleton;
