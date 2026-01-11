/**
 * خدمة الرسائل النصية SMS
 * يدعم: Unifonic (السعودية) و Twilio (عالمي)
 */

const axios = require('axios');

// إعدادات SMS
const smsConfig = {
  provider: process.env.SMS_PROVIDER || 'unifonic', // unifonic, twilio
  
  // Unifonic (السعودية)
  unifonic: {
    appSid: process.env.UNIFONIC_APP_SID || '',
    senderId: process.env.UNIFONIC_SENDER_ID || 'DriverMgmt',
    baseUrl: 'https://el.cloud.unifonic.com/rest'
  },
  
  // Twilio (عالمي)
  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID || '',
    authToken: process.env.TWILIO_AUTH_TOKEN || '',
    phoneNumber: process.env.TWILIO_PHONE_NUMBER || ''
  }
};

// قوالب الرسائل النصية
const smsTemplates = {
  paymentReminder: (data) => 
    `تذكير: دفعة مستحقة بمبلغ ${data.amount} ر.س - تاريخ الاستحقاق: ${data.dueDate}. نظام إدارة السائقين`,
  
  overduePayment: (data) => 
    `تنبيه: دفعة متأخرة بمبلغ ${data.amount} ر.س منذ ${data.daysOverdue} يوم. يرجى السداد فوراً.`,
  
  insuranceExpiry: (data) => 
    `تنبيه: تأمين المركبة ${data.plateNumber} سينتهي في ${data.expiryDate}. يرجى التجديد.`,
  
  licenseExpiry: (data) => 
    `تنبيه: رخصة ${data.type} ستنتهي في ${data.expiryDate}. يرجى التجديد قبل الانتهاء.`,
  
  maintenanceReminder: (data) => 
    `تذكير: موعد صيانة المركبة ${data.plateNumber} في ${data.nextDate}. نوع الصيانة: ${data.maintenanceType}`,
  
  installmentDue: (data) => 
    `تذكير: قسط مستحق بمبلغ ${data.amount} ر.س - ${data.type}. تاريخ الاستحقاق: ${data.dueDate}`,
  
  welcomeDriver: (data) => 
    `مرحباً ${data.name}! تم تسجيلك في نظام إدارة السائقين. نتمنى لك التوفيق.`,
  
  contractExpiry: (data) => 
    `تنبيه: عقدك سينتهي في ${data.expiryDate}. يرجى التواصل لتجديد العقد.`,
  
  custom: (data) => data.message
};

/**
 * إرسال SMS عبر Unifonic
 */
const sendViaUnifonic = async (phone, message) => {
  const { appSid, senderId, baseUrl } = smsConfig.unifonic;
  
  if (!appSid) {
    throw new Error('Unifonic AppSid غير مُعد');
  }
  
  // تنسيق رقم الهاتف (إضافة 966 للسعودية)
  let formattedPhone = phone.replace(/\s+/g, '').replace(/^0/, '');
  if (!formattedPhone.startsWith('966') && !formattedPhone.startsWith('+966')) {
    formattedPhone = '966' + formattedPhone;
  }
  formattedPhone = formattedPhone.replace('+', '');
  
  const response = await axios.post(`${baseUrl}/Messages/Send`, null, {
    params: {
      AppSid: appSid,
      SenderID: senderId,
      Recipient: formattedPhone,
      Body: message
    }
  });
  
  if (response.data.success === true || response.data.Success === true) {
    return { success: true, messageId: response.data.data?.MessageID };
  } else {
    throw new Error(response.data.message || 'فشل إرسال الرسالة');
  }
};

/**
 * إرسال SMS عبر Twilio
 */
const sendViaTwilio = async (phone, message) => {
  const { accountSid, authToken, phoneNumber } = smsConfig.twilio;
  
  if (!accountSid || !authToken) {
    throw new Error('إعدادات Twilio غير مكتملة');
  }
  
  // تنسيق رقم الهاتف
  let formattedPhone = phone.replace(/\s+/g, '');
  if (!formattedPhone.startsWith('+')) {
    formattedPhone = '+966' + formattedPhone.replace(/^0/, '');
  }
  
  const response = await axios.post(
    `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
    new URLSearchParams({
      To: formattedPhone,
      From: phoneNumber,
      Body: message
    }),
    {
      auth: { username: accountSid, password: authToken }
    }
  );
  
  return { success: true, messageId: response.data.sid };
};

/**
 * إرسال رسالة SMS
 * @param {string} phone - رقم الهاتف
 * @param {string} templateName - اسم القالب
 * @param {object} data - البيانات للقالب
 */
const sendSMS = async (phone, templateName, data = {}) => {
  try {
    // التحقق من الإعدادات
    const provider = smsConfig.provider;
    const config = smsConfig[provider];
    
    if (!config || (!config.appSid && !config.accountSid)) {
      console.log('⚠️ إعدادات SMS غير مكتملة');
      console.log(`📱 سيتم تسجيل الرسالة بدلاً من إرسالها:`);
      console.log(`   إلى: ${phone}`);
      console.log(`   القالب: ${templateName}`);
      console.log(`   البيانات:`, data);
      return { success: false, message: 'إعدادات SMS غير مكتملة', logged: true };
    }
    
    // الحصول على نص الرسالة
    const template = smsTemplates[templateName];
    if (!template) {
      return { success: false, message: 'قالب الرسالة غير موجود' };
    }
    
    const message = template(data);
    
    // إرسال الرسالة حسب المزود
    let result;
    if (provider === 'unifonic') {
      result = await sendViaUnifonic(phone, message);
    } else if (provider === 'twilio') {
      result = await sendViaTwilio(phone, message);
    } else {
      throw new Error('مزود SMS غير معروف');
    }
    
    console.log(`✅ تم إرسال SMS إلى: ${phone}`);
    return { success: true, ...result };
    
  } catch (error) {
    console.error('❌ خطأ في إرسال SMS:', error.message);
    return { success: false, message: error.message };
  }
};

/**
 * إرسال SMS لعدة أرقام
 */
const sendBulkSMS = async (phones, templateName, data) => {
  const results = [];
  for (const phone of phones) {
    const result = await sendSMS(phone, templateName, data);
    results.push({ phone, ...result });
    // تأخير بسيط لتجنب rate limiting
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return results;
};

/**
 * التحقق من رصيد SMS (Unifonic)
 */
const checkBalance = async () => {
  try {
    if (smsConfig.provider !== 'unifonic') {
      return { success: false, message: 'هذه الميزة متاحة لـ Unifonic فقط' };
    }
    
    const { appSid, baseUrl } = smsConfig.unifonic;
    if (!appSid) {
      return { success: false, message: 'AppSid غير مُعد' };
    }
    
    const response = await axios.get(`${baseUrl}/Account/GetBalance`, {
      params: { AppSid: appSid }
    });
    
    return { 
      success: true, 
      balance: response.data.data?.Balance,
      currency: response.data.data?.CurrencyCode
    };
  } catch (error) {
    return { success: false, message: error.message };
  }
};

module.exports = {
  sendSMS,
  sendBulkSMS,
  checkBalance,
  smsTemplates,
  smsConfig
};
