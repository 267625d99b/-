import { motion } from 'framer-motion';

const StatsCard = ({ icon: Icon, label, value, color, trend, trendValue, subtitle }) => {
  // تحويل لون الخلفية إلى gradient
  const getGradientClass = (bgColor) => {
    const colorMap = {
      'bg-blue-500': 'from-blue-500 to-blue-600',
      'bg-blue-600': 'from-blue-600 to-blue-700',
      'bg-green-500': 'from-green-500 to-green-600',
      'bg-emerald-500': 'from-emerald-500 to-emerald-600',
      'bg-red-500': 'from-red-500 to-red-600',
      'bg-red-600': 'from-red-600 to-red-700',
      'bg-orange-500': 'from-orange-500 to-orange-600',
      'bg-purple-500': 'from-purple-500 to-purple-600',
      'bg-yellow-500': 'from-yellow-500 to-yellow-600',
      'bg-indigo-500': 'from-indigo-500 to-indigo-600',
      'bg-pink-500': 'from-pink-500 to-pink-600',
      'bg-cyan-500': 'from-cyan-500 to-cyan-600',
      'bg-teal-500': 'from-teal-500 to-teal-600',
    };
    return colorMap[bgColor] || 'from-gray-500 to-gray-600';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5, scale: 1.02 }}
      className={`bg-gradient-to-br ${getGradientClass(color)} rounded-xl p-5 text-white shadow-lg relative overflow-hidden`}
    >
      {/* خلفية زخرفية */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
      <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full -ml-12 -mb-12"></div>
      
      <div className="relative z-10">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <p className="text-white/90 text-sm font-medium mb-1">{label}</p>
            <p className="text-3xl font-bold">{value}</p>
          </div>
          {/* أيقونة كبيرة شفافة في الخلفية */}
          <div className="absolute top-3 left-3 opacity-20">
            {Icon && <Icon style={{ width: '64px', height: '64px' }} />}
          </div>
        </div>
        
        {subtitle && (
          <p className="text-white/80 text-sm mt-2">{subtitle}</p>
        )}
        
        {trend && (
          <div className={`flex items-center gap-1 mt-2 text-sm ${
            trend === 'up' ? 'text-green-200' : 'text-red-200'
          }`}>
            <span>{trend === 'up' ? '↑' : '↓'}</span>
            <span>{trendValue}</span>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default StatsCard;
