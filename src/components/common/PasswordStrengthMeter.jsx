/**
 * Password Strength Meter - مقياس قوة كلمة المرور
 */
import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { FiCheck, FiX, FiAlertCircle } from 'react-icons/fi';
import { validatePassword } from '../../utils/security';

const PasswordStrengthMeter = ({ password, showRequirements = true }) => {
  const validation = useMemo(() => validatePassword(password), [password]);

  const getBarColor = () => {
    switch (validation.strength.level) {
      case 'weak': return 'bg-red-500';
      case 'medium': return 'bg-yellow-500';
      case 'strong': return 'bg-green-500';
      default: return 'bg-gray-300';
    }
  };

  const getBarWidth = () => {
    const percentage = (validation.strength.score / 6) * 100;
    return `${percentage}%`;
  };

  const requirements = [
    { text: '8 أحرف على الأقل', met: password?.length >= 8 },
    { text: 'حرف كبير (A-Z)', met: /[A-Z]/.test(password || '') },
    { text: 'حرف صغير (a-z)', met: /[a-z]/.test(password || '') },
    { text: 'رقم (0-9)', met: /[0-9]/.test(password || '') },
    { text: 'رمز خاص (!@#$%)', met: /[!@#$%^&*(),.?":{}|<>]/.test(password || ''), optional: true }
  ];

  if (!password) return null;

  return (
    <div className="mt-2 space-y-3">
      {/* شريط القوة */}
      <div className="space-y-1">
        <div className="flex justify-between items-center text-sm">
          <span className="text-gray-500 dark:text-gray-400">قوة كلمة المرور:</span>
          <span className={`font-medium ${
            validation.strength.level === 'weak' ? 'text-red-500' :
            validation.strength.level === 'medium' ? 'text-yellow-500' : 'text-green-500'
          }`}>
            {validation.strength.text}
          </span>
        </div>
        <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: getBarWidth() }}
            transition={{ duration: 0.3 }}
            className={`h-full ${getBarColor()} rounded-full`}
          />
        </div>
      </div>

      {/* متطلبات كلمة المرور */}
      {showRequirements && (
        <div className="space-y-1">
          {requirements.map((req, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`flex items-center gap-2 text-sm ${
                req.met 
                  ? 'text-green-600 dark:text-green-400' 
                  : req.optional 
                    ? 'text-gray-400 dark:text-gray-500' 
                    : 'text-red-500 dark:text-red-400'
              }`}
            >
              {req.met ? (
                <FiCheck className="flex-shrink-0" />
              ) : req.optional ? (
                <FiAlertCircle className="flex-shrink-0" />
              ) : (
                <FiX className="flex-shrink-0" />
              )}
              <span>{req.text}</span>
              {req.optional && !req.met && (
                <span className="text-xs text-gray-400">(اختياري)</span>
              )}
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PasswordStrengthMeter;
