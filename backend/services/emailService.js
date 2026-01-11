/**
 * خدمة البريد الإلكتروني
 * يمكن استخدام nodemailer لإرسال الإيميلات
 * npm install nodemailer
 */

// تكوين البريد الإلكتروني (يمكن تعديله حسب مزود الخدمة)
const emailConfig = {
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: process.env.SMTP_PORT || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || ''
  }
};

// قوالب البريد الإلكتروني
const emailTemplates = {
  paymentReminder: (data) => ({
    subject: `تذكير بدفعة مستحقة - ${data.driverName}`,
    html: `
      <div dir="rtl" style="font-family: Arial, sans-serif; padding: 20px;">
        <h2 style="color: #0ea5e9;">نظام إدارة السائقين</h2>
        <hr style="border: 1px solid #e5e7eb;">
        <h3>تذكير بدفعة مستحقة</h3>
        <p>السائق: <strong>${data.driverName}</strong></p>
        <p>المبلغ: <strong>${data.amount} ر.س</strong></p>
        <p>تاريخ الاستحقاق: <strong>${data.dueDate}</strong></p>
        <p>الخطة: <strong>${data.plan}</strong></p>
        <hr style="border: 1px solid #e5e7eb;">
        <p style="color: #6b7280; font-size: 12px;">هذا البريد تم إرساله تلقائياً من نظام إدارة السائقين</p>
      </div>
    `
  }),

  overduePayment: (data) => ({
    subject: `⚠️ دفعة متأخرة - ${data.driverName}`,
    html: `
      <div dir="rtl" style="font-family: Arial, sans-serif; padding: 20px;">
        <h2 style="color: #ef4444;">تنبيه: دفعة متأخرة</h2>
        <hr style="border: 1px solid #e5e7eb;">
        <p>السائق: <strong>${data.driverName}</strong></p>
        <p>المبلغ المتأخر: <strong style="color: #ef4444;">${data.amount} ر.س</strong></p>
        <p>تاريخ الاستحقاق: <strong>${data.dueDate}</strong></p>
        <p>أيام التأخير: <strong>${data.daysOverdue} يوم</strong></p>
        <hr style="border: 1px solid #e5e7eb;">
        <p style="color: #6b7280; font-size: 12px;">يرجى متابعة السائق لتحصيل المبلغ</p>
      </div>
    `
  }),

  insuranceExpiry: (data) => ({
    subject: `🔔 تنبيه انتهاء تأمين - ${data.plateNumber}`,
    html: `
      <div dir="rtl" style="font-family: Arial, sans-serif; padding: 20px;">
        <h2 style="color: #f59e0b;">تنبيه انتهاء تأمين</h2>
        <hr style="border: 1px solid #e5e7eb;">
        <p>المركبة: <strong>${data.plateNumber}</strong></p>
        <p>شركة التأمين: <strong>${data.company}</strong></p>
        <p>تاريخ الانتهاء: <strong>${data.expiryDate}</strong></p>
        <p>الأيام المتبقية: <strong>${data.daysRemaining} يوم</strong></p>
        <hr style="border: 1px solid #e5e7eb;">
        <p style="color: #6b7280; font-size: 12px;">يرجى تجديد التأمين قبل انتهاء الصلاحية</p>
      </div>
    `
  }),

  licenseExpiry: (data) => ({
    subject: `🔔 تنبيه انتهاء رخصة - ${data.name}`,
    html: `
      <div dir="rtl" style="font-family: Arial, sans-serif; padding: 20px;">
        <h2 style="color: #f59e0b;">تنبيه انتهاء رخصة</h2>
        <hr style="border: 1px solid #e5e7eb;">
        <p>النوع: <strong>${data.type}</strong></p>
        <p>الاسم: <strong>${data.name}</strong></p>
        <p>رقم الرخصة: <strong>${data.licenseNumber}</strong></p>
        <p>تاريخ الانتهاء: <strong>${data.expiryDate}</strong></p>
        <p>الأيام المتبقية: <strong>${data.daysRemaining} يوم</strong></p>
        <hr style="border: 1px solid #e5e7eb;">
        <p style="color: #6b7280; font-size: 12px;">يرجى تجديد الرخصة قبل انتهاء الصلاحية</p>
      </div>
    `
  }),

  maintenanceReminder: (data) => ({
    subject: `🔧 تذكير صيانة - ${data.plateNumber}`,
    html: `
      <div dir="rtl" style="font-family: Arial, sans-serif; padding: 20px;">
        <h2 style="color: #3b82f6;">تذكير بموعد صيانة</h2>
        <hr style="border: 1px solid #e5e7eb;">
        <p>المركبة: <strong>${data.plateNumber}</strong></p>
        <p>نوع الصيانة: <strong>${data.maintenanceType}</strong></p>
        <p>تاريخ الصيانة القادمة: <strong>${data.nextDate}</strong></p>
        <p>الكيلومترات الحالية: <strong>${data.currentMileage}</strong></p>
        <hr style="border: 1px solid #e5e7eb;">
        <p style="color: #6b7280; font-size: 12px;">يرجى جدولة موعد الصيانة</p>
      </div>
    `
  }),

  dailyReport: (data) => ({
    subject: `📊 التقرير اليومي - ${data.date}`,
    html: `
      <div dir="rtl" style="font-family: Arial, sans-serif; padding: 20px;">
        <h2 style="color: #0ea5e9;">التقرير اليومي</h2>
        <p>التاريخ: ${data.date}</p>
        <hr style="border: 1px solid #e5e7eb;">
        <h3>ملخص المدفوعات</h3>
        <ul>
          <li>المحصل اليوم: <strong>${data.todayCollected} ر.س</strong></li>
          <li>المعلق: <strong>${data.pending} ر.س</strong></li>
          <li>المتأخر: <strong>${data.overdue} ر.س</strong></li>
        </ul>
        <h3>التنبيهات</h3>
        <ul>
          <li>دفعات متأخرة: <strong>${data.overdueCount}</strong></li>
          <li>تأمينات قريبة من الانتهاء: <strong>${data.expiringInsurance}</strong></li>
          <li>صيانات قادمة: <strong>${data.upcomingMaintenance}</strong></li>
        </ul>
        <hr style="border: 1px solid #e5e7eb;">
        <p style="color: #6b7280; font-size: 12px;">نظام إدارة السائقين</p>
      </div>
    `
  })
};

/**
 * إرسال بريد إلكتروني
 * @param {string} to - البريد المستلم
 * @param {string} templateName - اسم القالب
 * @param {object} data - البيانات للقالب
 */
const sendEmail = async (to, templateName, data) => {
  try {
    // التحقق من وجود إعدادات البريد
    if (!emailConfig.auth.user || !emailConfig.auth.pass) {
      console.log('⚠️ إعدادات البريد الإلكتروني غير مكتملة');
      console.log('📧 سيتم تسجيل البريد بدلاً من إرساله:');
      console.log(`   إلى: ${to}`);
      console.log(`   القالب: ${templateName}`);
      console.log(`   البيانات:`, data);
      return { success: false, message: 'إعدادات البريد غير مكتملة' };
    }

    // استخدام nodemailer إذا كان مثبتاً
    let nodemailer;
    try {
      nodemailer = require('nodemailer');
    } catch (e) {
      console.log('⚠️ nodemailer غير مثبت. قم بتثبيته: npm install nodemailer');
      return { success: false, message: 'nodemailer غير مثبت' };
    }

    const template = emailTemplates[templateName];
    if (!template) {
      return { success: false, message: 'قالب البريد غير موجود' };
    }

    const emailContent = template(data);
    
    const transporter = nodemailer.createTransport(emailConfig);
    
    await transporter.sendMail({
      from: `"نظام إدارة السائقين" <${emailConfig.auth.user}>`,
      to: to,
      subject: emailContent.subject,
      html: emailContent.html
    });

    console.log(`✅ تم إرسال البريد إلى: ${to}`);
    return { success: true, message: 'تم إرسال البريد بنجاح' };

  } catch (error) {
    console.error('❌ خطأ في إرسال البريد:', error.message);
    return { success: false, message: error.message };
  }
};

/**
 * إرسال بريد لعدة مستلمين
 */
const sendBulkEmail = async (recipients, templateName, data) => {
  const results = [];
  for (const to of recipients) {
    const result = await sendEmail(to, templateName, data);
    results.push({ to, ...result });
  }
  return results;
};

module.exports = {
  sendEmail,
  sendBulkEmail,
  emailTemplates,
  emailConfig
};
