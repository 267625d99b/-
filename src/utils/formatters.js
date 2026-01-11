// دوال تنسيق الأرقام والعملات

/**
 * تنسيق الأرقام بفواصل الآلاف (أرقام إنجليزية)
 * @param {number|string} num - الرقم المراد تنسيقه
 * @param {number} decimals - عدد الخانات العشرية (افتراضي: 0)
 * @returns {string} الرقم المنسق
 */
export const formatNumber = (num, decimals = 0) => {
  if (num === null || num === undefined || isNaN(num)) return '0';
  const number = parseFloat(num);
  return number.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
};

/**
 * تنسيق المبالغ المالية بالريال السعودي (أرقام إنجليزية)
 * @param {number|string} amount - المبلغ
 * @param {boolean} showCurrency - إظهار رمز العملة (افتراضي: true)
 * @returns {string} المبلغ المنسق
 */
export const formatCurrency = (amount, showCurrency = true) => {
  if (amount === null || amount === undefined || isNaN(amount)) return showCurrency ? '0 ر.س' : '0';
  const number = parseFloat(amount);
  const formatted = number.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });
  return showCurrency ? `${formatted} ر.س` : formatted;
};

/**
 * تنسيق النسبة المئوية
 * @param {number} value - القيمة
 * @param {number} total - الإجمالي
 * @param {number} decimals - عدد الخانات العشرية
 * @returns {string} النسبة المئوية
 */
export const formatPercentage = (value, total, decimals = 1) => {
  if (!total || total === 0) return '0%';
  const percentage = (value / total) * 100;
  return `${percentage.toFixed(decimals)}%`;
};

/**
 * تنسيق التاريخ بالعربية
 * @param {string|Date} date - التاريخ
 * @param {boolean} includeTime - تضمين الوقت
 * @returns {string} التاريخ المنسق
 */
export const formatDate = (date, includeTime = false) => {
  if (!date) return '-';
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return '-';
    
    const options = {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      ...(includeTime && { hour: '2-digit', minute: '2-digit' })
    };
    
    return d.toLocaleDateString('ar-SA', options);
  } catch {
    return '-';
  }
};

/**
 * تنسيق التاريخ بشكل مختصر
 * @param {string|Date} date - التاريخ
 * @returns {string} التاريخ المنسق
 */
export const formatDateShort = (date) => {
  if (!date) return '-';
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleDateString('ar-SA');
  } catch {
    return '-';
  }
};

/**
 * تنسيق التاريخ بشكل آمن - للاستخدام في JSX
 * @param {string|Date|null|undefined} date - التاريخ
 * @param {string} fallback - القيمة الافتراضية
 * @returns {string} التاريخ المنسق
 */
export const safeFormatDate = (date, fallback = '-') => {
  if (!date) return fallback;
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return fallback;
    return d.toLocaleDateString('ar-SA');
  } catch {
    return fallback;
  }
};

/**
 * تحويل التاريخ إلى ISO string بشكل آمن
 * @param {string|Date|null|undefined} date - التاريخ
 * @returns {string} التاريخ بصيغة ISO أو سلسلة فارغة
 */
export const safeToISODate = (date) => {
  if (!date) return '';
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';
    return d.toISOString().split('T')[0];
  } catch {
    return '';
  }
};

/**
 * تحويل الرقم إلى صيغة مختصرة (K, M, B)
 * @param {number} num - الرقم
 * @returns {string} الرقم المختصر
 */
export const formatCompactNumber = (num) => {
  if (num === null || num === undefined || isNaN(num)) return '0';
  const number = parseFloat(num);
  
  if (number >= 1000000000) {
    return (number / 1000000000).toFixed(1) + ' مليار';
  }
  if (number >= 1000000) {
    return (number / 1000000).toFixed(1) + ' مليون';
  }
  if (number >= 1000) {
    return (number / 1000).toFixed(1) + ' ألف';
  }
  return number.toString();
};


/**
 * قاموس تعريب أسماء الأعمدة
 */
export const columnTranslations = {
  // أعمدة عامة
  id: 'م',
  status: 'الحالة',
  created_at: 'تاريخ الإنشاء',
  updated_at: 'تاريخ التحديث',
  notes: 'ملاحظات',
  description: 'الوصف',
  
  // السائقين
  name: 'الاسم',
  phone: 'الهاتف',
  email: 'البريد',
  license_number: 'رقم الرخصة',
  license_expiry: 'انتهاء الرخصة',
  national_id: 'رقم الهوية',
  national_id_expiry: 'انتهاء الهوية',
  address: 'العنوان',
  city: 'المدينة',
  nationality: 'الجنسية',
  join_date: 'تاريخ الانضمام',
  driver_id: 'السائق',
  driver_name: 'اسم السائق',
  
  // المركبات
  plate_number: 'رقم اللوحة',
  brand: 'الماركة',
  make: 'الماركة',
  model: 'الموديل',
  year: 'السنة',
  color: 'اللون',
  type: 'النوع',
  vehicle_id: 'المركبة',
  vehicle_name: 'اسم المركبة',
  mileage: 'المسافة',
  fuel_type: 'نوع الوقود',
  
  // المدفوعات
  amount: 'المبلغ',
  payment_date: 'تاريخ الدفع',
  payment_type: 'نوع الدفع',
  due_date: 'تاريخ الاستحقاق',
  paid_date: 'تاريخ السداد',
  paid_amount: 'المبلغ المدفوع',
  remaining_amount: 'المبلغ المتبقي',
  total_amount: 'المبلغ الإجمالي',
  
  // الديون
  debt_type: 'نوع الدين',
  creditor: 'الدائن',
  original_amount: 'المبلغ الأصلي',
  
  // التأمين
  insurance_company: 'شركة التأمين',
  policy_number: 'رقم الوثيقة',
  start_date: 'تاريخ البداية',
  end_date: 'تاريخ النهاية',
  expiry_date: 'تاريخ الانتهاء',
  premium: 'القسط',
  coverage_type: 'نوع التغطية',
  
  // الصيانة
  maintenance_type: 'نوع الصيانة',
  service_date: 'تاريخ الخدمة',
  next_service_date: 'الصيانة القادمة',
  cost: 'التكلفة',
  service_provider: 'مقدم الخدمة',
  
  // المصروفات
  expense_type: 'نوع المصروف',
  expense_date: 'تاريخ المصروف',
  category: 'الفئة',
  
  // الرخص
  license_type: 'نوع الرخصة',
  issue_date: 'تاريخ الإصدار',
  
  // الحالات
  active: 'نشط',
  inactive: 'غير نشط',
  pending: 'معلق',
  paid: 'مدفوع',
  unpaid: 'غير مدفوع',
  overdue: 'متأخر',
  expired: 'منتهي',
  valid: 'ساري',
  
  // أنواع الدفع
  cash: 'نقدي',
  bank_transfer: 'تحويل بنكي',
  check: 'شيك',
  credit_card: 'بطاقة ائتمان',
};

/**
 * تعريب اسم العمود
 * @param {string} columnName - اسم العمود بالإنجليزية
 * @returns {string} اسم العمود بالعربية
 */
export const translateColumn = (columnName) => {
  if (!columnName) return '';
  const key = columnName.toLowerCase().replace(/\s+/g, '_');
  return columnTranslations[key] || columnName.replace(/_/g, ' ');
};

/**
 * تعريب قيمة الحالة
 * @param {string} status - الحالة بالإنجليزية
 * @returns {string} الحالة بالعربية
 */
export const translateStatus = (status) => {
  if (!status) return '-';
  const key = status.toLowerCase();
  return columnTranslations[key] || status;
};

/**
 * تعريب صف كامل من البيانات
 * @param {object} row - صف البيانات
 * @returns {object} الصف المعرب
 */
export const translateRow = (row) => {
  if (!row) return {};
  const translated = {};
  
  Object.entries(row).forEach(([key, value]) => {
    const arabicKey = translateColumn(key);
    
    // تحويل التواريخ
    if (key.includes('date') || key.includes('expiry') || key === 'created_at' || key === 'updated_at') {
      translated[arabicKey] = formatDateShort(value);
    }
    // تحويل الحالات
    else if (key === 'status' || key === 'payment_type') {
      translated[arabicKey] = translateStatus(value);
    }
    // تحويل المبالغ
    else if (key.includes('amount') || key === 'cost' || key === 'premium') {
      translated[arabicKey] = formatCurrency(value);
    }
    else {
      translated[arabicKey] = value ?? '-';
    }
  });
  
  return translated;
};

/**
 * تعريب مصفوفة من البيانات
 * @param {array} data - مصفوفة البيانات
 * @returns {array} البيانات المعربة
 */
export const translateData = (data) => {
  if (!Array.isArray(data)) return [];
  return data.map(row => translateRow(row));
};
