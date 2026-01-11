import { motion } from 'framer-motion';

const LoadingSpinner = ({ size = 'md', text = 'جاري التحميل...', variant = 'default' }) => {
  const sizeClasses = {
    sm: { container: 'w-8 h-8', dot: 'w-2 h-2' },
    md: { container: 'w-16 h-16', dot: 'w-3 h-3' },
    lg: { container: 'w-24 h-24', dot: 'w-4 h-4' },
    xl: { container: 'w-32 h-32', dot: 'w-5 h-5' }
  };

  const currentSize = sizeClasses[size];

  // Variant: دوائر متحركة
  if (variant === 'dots') {
    return (
      <div className="flex flex-col items-center justify-center p-8 gap-4 bg-gray-900 rounded-xl">
        <div className="flex gap-2">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className={`${currentSize.dot} bg-gradient-to-r from-yellow-400 to-yellow-600 rounded-full`}
              animate={{ y: [0, -12, 0], scale: [1, 1.2, 1] }}
              transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15, ease: "easeInOut" }}
            />
          ))}
        </div>
        {text && (
          <motion.p 
            className="text-yellow-400 text-sm"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          >
            {text}
          </motion.p>
        )}
      </div>
    );
  }

  // Variant: حلقات متداخلة
  if (variant === 'rings') {
    return (
      <div className="flex flex-col items-center justify-center p-8 gap-4 bg-gray-900 rounded-xl">
        <div className={`${currentSize.container} relative`}>
          <motion.div
            className="absolute inset-0 border-4 border-transparent border-t-yellow-400 rounded-full"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          />
          <motion.div
            className="absolute inset-2 border-4 border-transparent border-t-yellow-500 rounded-full"
            animate={{ rotate: -360 }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
          />
          <motion.div
            className="absolute inset-4 border-4 border-transparent border-t-yellow-600 rounded-full"
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          />
        </div>
        {text && (
          <motion.p 
            className="text-yellow-400 text-sm"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          >
            {text}
          </motion.p>
        )}
      </div>
    );
  }

  // Variant: نبض
  if (variant === 'pulse') {
    return (
      <div className="flex flex-col items-center justify-center p-8 gap-4 bg-gray-900 rounded-xl">
        <div className={`${currentSize.container} relative flex items-center justify-center`}>
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-yellow-400 to-yellow-600 rounded-full"
            animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut" }}
          />
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-yellow-400 to-yellow-600 rounded-full"
            animate={{ scale: [1, 1.3, 1], opacity: [0.7, 0, 0.7] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut", delay: 0.3 }}
          />
          <div className="w-1/2 h-1/2 bg-gradient-to-r from-yellow-400 to-yellow-600 rounded-full z-10" />
        </div>
        {text && (
          <motion.p 
            className="text-yellow-400 text-sm"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          >
            {text}
          </motion.p>
        )}
      </div>
    );
  }

  // Default: سيارة متحركة (مناسب لنظام إدارة المركبات) - أسود وذهبي
  return (
    <div className="flex flex-col items-center justify-center p-8 gap-6 bg-gray-900 rounded-xl min-h-[200px]">
      <div className="relative w-48 h-24">
        {/* الطريق */}
        <div className="absolute bottom-0 w-full h-2 bg-gray-700 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-yellow-600 via-yellow-400 to-yellow-600"
            animate={{ x: ['-100%', '100%'] }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            style={{ width: '50%' }}
          />
        </div>
        
        {/* السيارة */}
        <motion.div
          className="absolute bottom-2"
          animate={{ x: [0, 10, 0] }}
          transition={{ duration: 0.5, repeat: Infinity, ease: "easeInOut" }}
        >
          <svg width="60" height="40" viewBox="0 0 60 40" fill="none">
            {/* جسم السيارة */}
            <motion.path
              d="M5 25 L10 15 L20 10 L45 10 L55 20 L55 25 L5 25 Z"
              fill="url(#carGradientGold)"
              animate={{ y: [0, -1, 0] }}
              transition={{ duration: 0.3, repeat: Infinity }}
            />
            {/* النوافذ */}
            <path d="M15 15 L20 12 L35 12 L40 15 L15 15 Z" fill="#1F2937" opacity="0.9" />
            {/* العجلات */}
            <motion.circle cx="15" cy="28" r="5" fill="#1F2937" animate={{ rotate: 360 }} transition={{ duration: 0.5, repeat: Infinity, ease: "linear" }} />
            <motion.circle cx="45" cy="28" r="5" fill="#1F2937" animate={{ rotate: 360 }} transition={{ duration: 0.5, repeat: Infinity, ease: "linear" }} />
            <circle cx="15" cy="28" r="2" fill="#D4AF37" />
            <circle cx="45" cy="28" r="2" fill="#D4AF37" />
            {/* الأضواء */}
            <motion.circle cx="52" cy="20" r="2" fill="#FFD700" animate={{ opacity: [1, 0.5, 1] }} transition={{ duration: 0.5, repeat: Infinity }} />
            <defs>
              <linearGradient id="carGradientGold" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#D4AF37" />
                <stop offset="50%" stopColor="#FFD700" />
                <stop offset="100%" stopColor="#D4AF37" />
              </linearGradient>
            </defs>
          </svg>
        </motion.div>

        {/* دخان العادم */}
        <motion.div
          className="absolute bottom-4 left-0"
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: [0, 0.5, 0], scale: [0.5, 1.5], x: [-10, -30] }}
          transition={{ duration: 1, repeat: Infinity }}
        >
          <div className="w-3 h-3 bg-gray-600 rounded-full" />
        </motion.div>
      </div>

      {text && (
        <motion.div className="text-center">
          <motion.p 
            className="text-yellow-400 font-medium text-lg"
            animate={{ opacity: [0.7, 1, 0.7] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          >
            {text}
          </motion.p>
          <motion.div className="flex justify-center gap-1 mt-2">
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="w-2 h-2 bg-yellow-500 rounded-full"
                animate={{ scale: [1, 1.5, 1] }}
                transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.2 }}
              />
            ))}
          </motion.div>
        </motion.div>
      )}
    </div>
  );
};

export default LoadingSpinner;
