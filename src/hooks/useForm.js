import { useState, useCallback, useMemo } from 'react';

/**
 * Hook متقدم لإدارة النماذج مع التحقق
 */
export const useForm = (initialValues = {}, validationRules = {}) => {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // قواعد التحقق الشائعة
  const validators = useMemo(() => ({
    required: (value, message = 'هذا الحقل مطلوب') => {
      if (value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0)) {
        return message;
      }
      return null;
    },
    
    email: (value, message = 'البريد الإلكتروني غير صالح') => {
      if (!value) return null;
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return emailRegex.test(value) ? null : message;
    },
    
    phone: (value, message = 'رقم الهاتف غير صالح') => {
      if (!value) return null;
      const phoneRegex = /^(05|5|009665|\+9665)[0-9]{8}$/;
      return phoneRegex.test(value.replace(/\s/g, '')) ? null : message;
    },
    
    minLength: (min, message) => (value) => {
      if (!value) return null;
      return value.length >= min ? null : (message || `يجب أن يكون ${min} أحرف على الأقل`);
    },
    
    maxLength: (max, message) => (value) => {
      if (!value) return null;
      return value.length <= max ? null : (message || `يجب ألا يتجاوز ${max} حرف`);
    },
    
    min: (minVal, message) => (value) => {
      if (value === null || value === undefined || value === '') return null;
      return parseFloat(value) >= minVal ? null : (message || `يجب أن يكون ${minVal} على الأقل`);
    },
    
    max: (maxVal, message) => (value) => {
      if (value === null || value === undefined || value === '') return null;
      return parseFloat(value) <= maxVal ? null : (message || `يجب ألا يتجاوز ${maxVal}`);
    },
    
    pattern: (regex, message = 'القيمة غير صالحة') => (value) => {
      if (!value) return null;
      return regex.test(value) ? null : message;
    },
    
    match: (fieldName, message) => (value, allValues) => {
      if (!value) return null;
      return value === allValues[fieldName] ? null : (message || 'القيم غير متطابقة');
    },
    
    custom: (validatorFn) => validatorFn,
  }), []);

  // التحقق من حقل واحد
  const validateField = useCallback((name, value, allValues = values) => {
    const rules = validationRules[name];
    if (!rules) return null;

    for (const rule of rules) {
      let error = null;
      
      if (typeof rule === 'string') {
        // قاعدة بسيطة مثل 'required'
        error = validators[rule]?.(value);
      } else if (typeof rule === 'function') {
        // دالة تحقق مخصصة
        error = rule(value, allValues);
      } else if (typeof rule === 'object') {
        // قاعدة مع معاملات
        const { type, ...params } = rule;
        const validator = validators[type];
        if (validator) {
          if (typeof validator === 'function' && validator.length > 1) {
            // validator factory
            const validatorFn = validator(params.value || params.min || params.max || params.pattern, params.message);
            error = validatorFn(value, allValues);
          } else {
            error = validator(value, params.message);
          }
        }
      }
      
      if (error) return error;
    }
    
    return null;
  }, [validationRules, validators, values]);

  // التحقق من جميع الحقول
  const validateAll = useCallback(() => {
    const newErrors = {};
    let isValid = true;

    for (const name of Object.keys(validationRules)) {
      const error = validateField(name, values[name], values);
      if (error) {
        newErrors[name] = error;
        isValid = false;
      }
    }

    setErrors(newErrors);
    return isValid;
  }, [validationRules, validateField, values]);

  // تحديث قيمة حقل
  const setValue = useCallback((name, value) => {
    setValues(prev => ({ ...prev, [name]: value }));
    
    // التحقق عند التغيير إذا كان الحقل ملموس
    if (touched[name]) {
      const error = validateField(name, value);
      setErrors(prev => ({ ...prev, [name]: error }));
    }
  }, [touched, validateField]);

  // معالج التغيير
  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    const newValue = type === 'checkbox' ? checked : value;
    setValue(name, newValue);
  }, [setValue]);

  // معالج الـ blur
  const handleBlur = useCallback((e) => {
    const { name } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
    
    const error = validateField(name, values[name]);
    setErrors(prev => ({ ...prev, [name]: error }));
  }, [validateField, values]);

  // إعادة تعيين النموذج
  const reset = useCallback((newValues = initialValues) => {
    setValues(newValues);
    setErrors({});
    setTouched({});
    setIsSubmitting(false);
  }, [initialValues]);

  // تعيين قيم متعددة
  const setMultipleValues = useCallback((newValues) => {
    setValues(prev => ({ ...prev, ...newValues }));
  }, []);

  // تعيين خطأ يدوياً
  const setError = useCallback((name, error) => {
    setErrors(prev => ({ ...prev, [name]: error }));
  }, []);

  // مسح الأخطاء
  const clearErrors = useCallback(() => {
    setErrors({});
  }, []);

  // معالج الإرسال
  const handleSubmit = useCallback((onSubmit) => async (e) => {
    e?.preventDefault();
    
    // تحديد جميع الحقول كملموسة
    const allTouched = {};
    Object.keys(validationRules).forEach(key => {
      allTouched[key] = true;
    });
    setTouched(allTouched);
    
    // التحقق
    if (!validateAll()) return;
    
    setIsSubmitting(true);
    try {
      await onSubmit(values);
    } finally {
      setIsSubmitting(false);
    }
  }, [validateAll, validationRules, values]);

  // حالة الصلاحية
  const isValid = useMemo(() => {
    return Object.keys(errors).every(key => !errors[key]);
  }, [errors]);

  // هل تم تعديل النموذج
  const isDirty = useMemo(() => {
    return JSON.stringify(values) !== JSON.stringify(initialValues);
  }, [values, initialValues]);

  // خصائص الحقل للربط السريع
  const getFieldProps = useCallback((name) => ({
    name,
    value: values[name] ?? '',
    onChange: handleChange,
    onBlur: handleBlur,
    error: touched[name] ? errors[name] : null,
  }), [values, handleChange, handleBlur, touched, errors]);

  return {
    values,
    errors,
    touched,
    isSubmitting,
    isValid,
    isDirty,
    setValue,
    setMultipleValues,
    setError,
    clearErrors,
    handleChange,
    handleBlur,
    handleSubmit,
    validateField,
    validateAll,
    reset,
    getFieldProps,
  };
};

export default useForm;
