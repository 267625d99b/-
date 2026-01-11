/**
 * إصلاح النصوص العربية المشفرة بشكل خاطئ
 */

// قاموس لتصحيح النصوص الشائعة
const textMap = {
  // أنواع الرخص
  'ظ‚ظٹط§ط¯ط©': 'قيادة',
  'ط§ط³طھظ…ط§ط±ط©': 'استمارة',
  'ظپط­طµ': 'فحص',
  'طھط±ط®ظٹطµ': 'ترخيص',
  'ط®ط§طµط©': 'خاصة',
  'ط¹ط§ظ…ط©': 'عامة',
  'ظ†ظ‚ظ„ ط«ظ‚ظٹظ„': 'نقل ثقيل',
  
  // الحالات
  'ظ†ط´ط·': 'نشط',
  'ظ…ظˆظ‚ظˆظپ': 'موقوف',
  'ط؛ظٹط± ظ†ط´ط·': 'غير نشط',
  'ط³ط§ط±ظٹط©': 'سارية',
  'ظ…ظ†طھظ‡ظٹط©': 'منتهية',
  
  // رسائل عامة
  'طھظ… ط¨ظ†ط¬ط§ط­': 'تم بنجاح',
  'ط®ط·ط£': 'خطأ',
  'ظپط´ظ„': 'فشل',
};

/**
 * تصحيح النص المشفر بشكل خاطئ
 */
export function fixText(text) {
  if (!text || typeof text !== 'string') return text;
  
  // تحقق إذا كان النص يحتوي على أحرف مشفرة خاطئة
  if (text.includes('ط') || text.includes('ظ')) {
    // ابحث في القاموس
    for (const [wrong, correct] of Object.entries(textMap)) {
      if (text.includes(wrong)) {
        text = text.replace(new RegExp(wrong, 'g'), correct);
      }
    }
  }
  
  return text;
}

/**
 * تصحيح كائن كامل
 */
export function fixObject(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  
  const fixed = Array.isArray(obj) ? [] : {};
  
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      fixed[key] = fixText(value);
    } else if (typeof value === 'object' && value !== null) {
      fixed[key] = fixObject(value);
    } else {
      fixed[key] = value;
    }
  }
  
  return fixed;
}

/**
 * قاموس أنواع الرخص
 */
export const licenseTypeLabels = {
  'قيادة': 'قيادة',
  'استمارة': 'استمارة',
  'فحص': 'فحص دوري',
  'ترخيص': 'ترخيص تشغيل',
  'خاصة': 'خاصة',
  'عامة': 'عامة',
  'نقل ثقيل': 'نقل ثقيل',
  'private': 'خاصة',
  'public': 'عامة',
  'heavy': 'نقل ثقيل',
  'motorcycle': 'دراجة نارية',
};

/**
 * الحصول على اسم نوع الرخصة
 */
export function getLicenseTypeLabel(type) {
  if (!type) return 'قيادة';
  
  // تصحيح النص أولاً
  const fixedType = fixText(type);
  
  // البحث في القاموس
  return licenseTypeLabels[fixedType] || licenseTypeLabels[type] || fixedType || 'قيادة';
}

export default { fixText, fixObject, getLicenseTypeLabel, licenseTypeLabels };
