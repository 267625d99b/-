import { memo, forwardRef, useState } from 'react';
import { FiEye, FiEyeOff, FiSearch, FiX, FiAlertCircle, FiCheck } from 'react-icons/fi';

/**
 * مكون Input محسّن
 */
const Input = memo(forwardRef(({
  label,
  type = 'text',
  error,
  success,
  hint,
  icon: Icon,
  iconPosition = 'right',
  clearable = false,
  onClear,
  size = 'md',
  fullWidth = true,
  className = '',
  inputClassName = '',
  disabled = false,
  required = false,
  ...props
}, ref) => {
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-4 py-3 text-base',
  };

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-5 h-5',
  };

  const isPassword = type === 'password';
  const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;

  const hasRightIcon = Icon && iconPosition === 'left';
  const hasLeftIcon = Icon && iconPosition === 'right';
  const hasClear = clearable && props.value;
  const hasPasswordToggle = isPassword;

  return (
    <div className={`${fullWidth ? 'w-full' : ''} ${className}`}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {label}
          {required && <span className="text-red-500 mr-1">*</span>}
        </label>
      )}
      
      <div className="relative">
        {/* Right Icon */}
        {hasRightIcon && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
            <Icon className={iconSizes[size]} />
          </div>
        )}
        
        <input
          ref={ref}
          type={inputType}
          disabled={disabled}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          className={`
            w-full rounded-lg border transition-all duration-200
            focus:outline-none focus:ring-2 focus:ring-offset-0
            disabled:bg-gray-100 disabled:cursor-not-allowed
            ${sizes[size]}
            ${hasRightIcon ? 'pr-10' : ''}
            ${hasLeftIcon || hasClear || hasPasswordToggle ? 'pl-10' : ''}
            ${error 
              ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20' 
              : success 
                ? 'border-green-300 focus:border-green-500 focus:ring-green-500/20'
                : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500/20'
            }
            ${inputClassName}
          `}
          {...props}
        />
        
        {/* Left Icons Container */}
        <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
          {hasLeftIcon && !hasClear && !hasPasswordToggle && (
            <Icon className={`${iconSizes[size]} text-gray-400`} />
          )}
          
          {hasClear && (
            <button
              type="button"
              onClick={onClear}
              className="text-gray-400 hover:text-gray-600"
            >
              <FiX className={iconSizes[size]} />
            </button>
          )}
          
          {hasPasswordToggle && (
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="text-gray-400 hover:text-gray-600"
            >
              {showPassword ? (
                <FiEyeOff className={iconSizes[size]} />
              ) : (
                <FiEye className={iconSizes[size]} />
              )}
            </button>
          )}
        </div>
        
        {/* Status Icon */}
        {(error || success) && (
          <div className={`absolute left-10 top-1/2 -translate-y-1/2 ${error ? 'text-red-500' : 'text-green-500'}`}>
            {error ? <FiAlertCircle className={iconSizes[size]} /> : <FiCheck className={iconSizes[size]} />}
          </div>
        )}
      </div>
      
      {/* Error/Hint Message */}
      {(error || hint) && (
        <p className={`mt-1 text-sm ${error ? 'text-red-500' : 'text-gray-500'}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
}));

Input.displayName = 'Input';

/**
 * مكون Search Input
 */
export const SearchInput = memo(forwardRef(({
  placeholder = 'بحث...',
  onSearch,
  onClear,
  loading = false,
  className = '',
  ...props
}, ref) => {
  return (
    <div className={`relative ${className}`}>
      <FiSearch className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
      <input
        ref={ref}
        type="text"
        placeholder={placeholder}
        className="w-full pr-10 pl-10 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
        {...props}
      />
      {loading ? (
        <div className="absolute left-3 top-1/2 -translate-y-1/2">
          <div className="w-5 h-5 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin" />
        </div>
      ) : props.value ? (
        <button
          type="button"
          onClick={onClear}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
        >
          <FiX className="w-5 h-5" />
        </button>
      ) : null}
    </div>
  );
}));

SearchInput.displayName = 'SearchInput';

/**
 * مكون Textarea
 */
export const Textarea = memo(forwardRef(({
  label,
  error,
  hint,
  rows = 4,
  maxLength,
  showCount = false,
  className = '',
  required = false,
  ...props
}, ref) => {
  const charCount = props.value?.length || 0;

  return (
    <div className={className}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {label}
          {required && <span className="text-red-500 mr-1">*</span>}
        </label>
      )}
      
      <textarea
        ref={ref}
        rows={rows}
        maxLength={maxLength}
        className={`
          w-full px-4 py-2 border rounded-lg resize-none
          focus:outline-none focus:ring-2 focus:ring-offset-0
          ${error 
            ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20' 
            : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500/20'
          }
        `}
        {...props}
      />
      
      <div className="flex justify-between mt-1">
        {(error || hint) && (
          <p className={`text-sm ${error ? 'text-red-500' : 'text-gray-500'}`}>
            {error || hint}
          </p>
        )}
        {showCount && maxLength && (
          <p className={`text-sm ${charCount >= maxLength ? 'text-red-500' : 'text-gray-400'}`}>
            {charCount}/{maxLength}
          </p>
        )}
      </div>
    </div>
  );
}));

Textarea.displayName = 'Textarea';

/**
 * مكون Select
 */
export const Select = memo(forwardRef(({
  label,
  options = [],
  error,
  hint,
  placeholder = 'اختر...',
  size = 'md',
  className = '',
  required = false,
  ...props
}, ref) => {
  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-4 py-3 text-base',
  };

  return (
    <div className={className}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {label}
          {required && <span className="text-red-500 mr-1">*</span>}
        </label>
      )}
      
      <select
        ref={ref}
        className={`
          w-full rounded-lg border bg-white
          focus:outline-none focus:ring-2 focus:ring-offset-0
          ${sizes[size]}
          ${error 
            ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20' 
            : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500/20'
          }
        `}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      
      {(error || hint) && (
        <p className={`mt-1 text-sm ${error ? 'text-red-500' : 'text-gray-500'}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
}));

Select.displayName = 'Select';

export default Input;
