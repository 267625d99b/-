import { useState, useRef, useEffect, memo } from 'react';

/**
 * مكون صورة محسّن مع Lazy Loading و Placeholder
 */
const OptimizedImage = memo(({
  src,
  alt = '',
  className = '',
  width,
  height,
  placeholder = 'blur', // 'blur' | 'skeleton' | 'none'
  fallback = '/images/placeholder.png',
  objectFit = 'cover',
  lazy = true,
  onLoad,
  onError,
  ...props
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isInView, setIsInView] = useState(!lazy);
  const imgRef = useRef(null);

  // Intersection Observer للـ Lazy Loading
  useEffect(() => {
    if (!lazy || isInView) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '100px', threshold: 0.1 }
    );

    if (imgRef.current) {
      observer.observe(imgRef.current);
    }

    return () => observer.disconnect();
  }, [lazy, isInView]);

  const handleLoad = (e) => {
    setIsLoaded(true);
    onLoad?.(e);
  };

  const handleError = (e) => {
    setHasError(true);
    onError?.(e);
  };

  const imageSrc = hasError ? fallback : src;

  // Placeholder styles
  const placeholderStyles = {
    blur: 'bg-gray-200 animate-pulse filter blur-sm',
    skeleton: 'bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200 animate-shimmer',
    none: 'bg-gray-100',
  };

  return (
    <div
      ref={imgRef}
      className={`relative overflow-hidden ${className}`}
      style={{ width, height }}
    >
      {/* Placeholder */}
      {!isLoaded && (
        <div 
          className={`absolute inset-0 ${placeholderStyles[placeholder]}`}
          style={{ width, height }}
        />
      )}

      {/* الصورة */}
      {isInView && (
        <img
          src={imageSrc}
          alt={alt}
          className={`transition-opacity duration-300 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
          style={{ 
            width: '100%', 
            height: '100%', 
            objectFit,
          }}
          onLoad={handleLoad}
          onError={handleError}
          loading={lazy ? 'lazy' : 'eager'}
          decoding="async"
          {...props}
        />
      )}
    </div>
  );
});

OptimizedImage.displayName = 'OptimizedImage';

/**
 * مكون Avatar محسّن
 */
export const Avatar = memo(({
  src,
  name = '',
  size = 'md',
  className = '',
  ...props
}) => {
  const sizes = {
    xs: 'w-6 h-6 text-xs',
    sm: 'w-8 h-8 text-sm',
    md: 'w-10 h-10 text-base',
    lg: 'w-12 h-12 text-lg',
    xl: 'w-16 h-16 text-xl',
    '2xl': 'w-20 h-20 text-2xl',
  };

  const initials = name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const colors = [
    'bg-blue-500', 'bg-green-500', 'bg-purple-500', 
    'bg-orange-500', 'bg-pink-500', 'bg-teal-500'
  ];
  
  const colorIndex = name.length % colors.length;

  if (!src) {
    return (
      <div 
        className={`${sizes[size]} ${colors[colorIndex]} rounded-full flex items-center justify-center text-white font-medium ${className}`}
        {...props}
      >
        {initials || '?'}
      </div>
    );
  }

  return (
    <OptimizedImage
      src={src}
      alt={name}
      className={`${sizes[size]} rounded-full ${className}`}
      placeholder="skeleton"
      fallback={null}
      {...props}
    />
  );
});

Avatar.displayName = 'Avatar';

/**
 * مكون صورة المركبة
 */
export const VehicleImage = memo(({
  src,
  make,
  model,
  className = '',
  ...props
}) => {
  const defaultImage = 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=400&q=80';
  
  return (
    <OptimizedImage
      src={src || defaultImage}
      alt={`${make} ${model}`}
      className={`rounded-lg ${className}`}
      placeholder="blur"
      fallback={defaultImage}
      {...props}
    />
  );
});

VehicleImage.displayName = 'VehicleImage';

export default OptimizedImage;
