/**
 * خدمة الإشعارات الموحدة
 * تجمع بين Email, SMS, Push Notifications
 */

const { sendEmail, sendBulkEmail } = require('./emailService');
const { sendSMS, sendBulkSMS } = require('./smsService');
const { sendPushNotification, sendPushToUsers, sendTemplatedPush } = require('./pushNotificationService');

// إعدادات الإشعارات الافتراضية
const defaultSettings = {
  email: {
    enabled: true,
    templates: ['paymentReminder', 'overduePayment', 'insuranceExpiry', 'licenseExpiry', 'maintenanceReminder', 'dailyReport']
  },
  sms: {
    enabled: true,
    templates: ['paymentReminder', 'overduePayment', 'insuranceExpiry', 'licenseExpiry']
  },
  push: {
    enabled: true,
    templates: ['paymentReminder', 'overduePayment', 'insuranceExpiry', 'licenseExpiry', 'maintenanceReminder', 'newNotification']
  }
};

/**
 * إرسال إشعار عبر جميع القنوات المتاحة
 * @param {object} options - خيارات الإشعار
 * @param {string} options.templateName - اسم القالب
 * @param {object} options.data - البيانات للقالب
 * @param {object} options.recipient - معلومات المستلم
 * @param {string} options.recipient.email - البريد الإلكتروني
 * @param {string} options.recipient.phone - رقم الهاتف
 * @param {string|number} options.recipient.userId - معرف المستخدم للـ Push
 * @param {object} options.channels - القنوات المطلوبة
 */
const sendNotification = async (options) => {
  const { templateName, data, recipient, channels = {} } = options;
  const results = {
    email: null,
    sms: null,
    push: null,
    success: false
  };

  try {
    // إرسال Email
    if (channels.email !== false && recipient.email && defaultSettings.email.enabled) {
      if (defaultSettings.email.templates.includes(templateName)) {
        results.email = await sendEmail(recipient.email, templateName, data);
      }
    }

    // إرسال SMS
    if (channels.sms !== false && recipient.phone && defaultSettings.sms.enabled) {
      if (defaultSettings.sms.templates.includes(templateName)) {
        results.sms = await sendSMS(recipient.phone, templateName, data);
      }
    }

    // إرسال Push Notification
    if (channels.push !== false && recipient.userId && defaultSettings.push.enabled) {
      if (defaultSettings.push.templates.includes(templateName)) {
        results.push = await sendTemplatedPush(recipient.userId, templateName, data);
      }
    }

    // تحديد نجاح العملية
    results.success = !!(results.email?.success || results.sms?.success || results.push?.success);
    
    return results;

  } catch (error) {
    console.error('❌ خطأ في إرسال الإشعار:', error.message);
    return { ...results, error: error.message };
  }
};

/**
 * إرسال إشعار لمجموعة مستلمين
 */
const sendBulkNotification = async (options) => {
  const { templateName, data, recipients, channels = {} } = options;
  const results = [];

  for (const recipient of recipients) {
    const result = await sendNotification({
      templateName,
      data: { ...data, ...recipient.data },
      recipient,
      channels
    });
    results.push({ recipient, ...result });
  }

  return {
    total: recipients.length,
    successful: results.filter(r => r.success).length,
    failed: results.filter(r => !r.success).length,
    results
  };
};

/**
 * إرسال تذكير بالمدفوعات
 */
const sendPaymentReminder = async (payment, driver, channels = {}) => {
  return sendNotification({
    templateName: 'paymentReminder',
    data: {
      driverName: driver.name,
      amount: parseFloat(payment.amount).toLocaleString(),
      dueDate: payment.due_date,
      plan: payment.plan
    },
    recipient: {
      email: driver.email,
      phone: driver.phone,
      userId: driver.user_id
    },
    channels
  });
};

/**
 * إرسال تنبيه دفعة متأخرة
 */
const sendOverdueAlert = async (payment, driver, daysOverdue, channels = {}) => {
  return sendNotification({
    templateName: 'overduePayment',
    data: {
      driverName: driver.name,
      amount: parseFloat(payment.amount).toLocaleString(),
      dueDate: payment.due_date,
      daysOverdue
    },
    recipient: {
      email: driver.email,
      phone: driver.phone,
      userId: driver.user_id
    },
    channels
  });
};

/**
 * إرسال تنبيه انتهاء تأمين
 */
const sendInsuranceExpiryAlert = async (insurance, vehicle, daysRemaining, adminEmail, channels = {}) => {
  return sendNotification({
    templateName: 'insuranceExpiry',
    data: {
      plateNumber: vehicle.plate_number,
      company: insurance.company,
      expiryDate: insurance.expiry_date,
      daysRemaining
    },
    recipient: {
      email: adminEmail,
      userId: 1 // المدير
    },
    channels
  });
};

/**
 * إرسال تنبيه انتهاء رخصة
 */
const sendLicenseExpiryAlert = async (license, entity, daysRemaining, recipientEmail, channels = {}) => {
  return sendNotification({
    templateName: 'licenseExpiry',
    data: {
      type: license.license_type === 'driver' ? 'رخصة قيادة' : 'رخصة مركبة',
      name: entity.name || entity.plate_number,
      licenseNumber: license.license_number,
      expiryDate: license.expiry_date,
      daysRemaining
    },
    recipient: {
      email: recipientEmail,
      phone: entity.phone,
      userId: entity.user_id
    },
    channels
  });
};

/**
 * إرسال تذكير صيانة
 */
const sendMaintenanceReminder = async (maintenance, vehicle, adminEmail, channels = {}) => {
  return sendNotification({
    templateName: 'maintenanceReminder',
    data: {
      plateNumber: vehicle.plate_number,
      maintenanceType: maintenance.maintenance_type,
      nextDate: maintenance.next_maintenance_date,
      currentMileage: vehicle.mileage
    },
    recipient: {
      email: adminEmail,
      userId: 1
    },
    channels
  });
};

/**
 * إرسال التقرير اليومي
 */
const sendDailyReport = async (reportData, adminEmail) => {
  return sendNotification({
    templateName: 'dailyReport',
    data: reportData,
    recipient: {
      email: adminEmail
    },
    channels: { email: true, sms: false, push: false }
  });
};

/**
 * تحديث إعدادات الإشعارات
 */
const updateSettings = (newSettings) => {
  Object.assign(defaultSettings, newSettings);
  return defaultSettings;
};

/**
 * الحصول على الإعدادات الحالية
 */
const getSettings = () => {
  return { ...defaultSettings };
};

module.exports = {
  sendNotification,
  sendBulkNotification,
  sendPaymentReminder,
  sendOverdueAlert,
  sendInsuranceExpiryAlert,
  sendLicenseExpiryAlert,
  sendMaintenanceReminder,
  sendDailyReport,
  updateSettings,
  getSettings
};
