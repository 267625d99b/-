const cron = require('node-cron');
const { generateExpiryAlerts } = require('../services/alertEngine');

// استيراد خدمات الإشعارات
let notificationService;
try {
  notificationService = require('../services/notificationService');
} catch (e) {
  console.log('⚠️ خدمة الإشعارات الموحدة غير متاحة');
}

// جدولة تشغيل محرك التنبيهات يومياً في الساعة 8 صباحاً
function startAlertScheduler() {
  // تشغيل يومياً في الساعة 8:00 صباحاً - توليد التنبيهات
  cron.schedule('0 8 * * *', async () => {
    console.log('\n⏰ تشغيل محرك التنبيهات المجدول - ' + new Date().toLocaleString('ar-SA'));
    try {
      await generateExpiryAlerts();
    } catch (error) {
      console.error('❌ خطأ في تشغيل محرك التنبيهات:', error);
    }
  }, {
    timezone: "Asia/Riyadh"
  });

  // إرسال تذكيرات المدفوعات يومياً في الساعة 9 صباحاً
  cron.schedule('0 9 * * *', async () => {
    console.log('\n📧 إرسال تذكيرات المدفوعات - ' + new Date().toLocaleString('ar-SA'));
    try {
      await sendPaymentReminders();
    } catch (error) {
      console.error('❌ خطأ في إرسال تذكيرات المدفوعات:', error);
    }
  }, {
    timezone: "Asia/Riyadh"
  });

  // إرسال التقرير اليومي في الساعة 6 مساءً
  cron.schedule('0 18 * * *', async () => {
    console.log('\n📊 إرسال التقرير اليومي - ' + new Date().toLocaleString('ar-SA'));
    try {
      await sendDailyReportEmail();
    } catch (error) {
      console.error('❌ خطأ في إرسال التقرير اليومي:', error);
    }
  }, {
    timezone: "Asia/Riyadh"
  });

  // تحديث حالات المدفوعات المتأخرة كل ساعة
  cron.schedule('0 * * * *', async () => {
    try {
      await updateOverduePayments();
    } catch (error) {
      console.error('❌ خطأ في تحديث المدفوعات المتأخرة:', error);
    }
  }, {
    timezone: "Asia/Riyadh"
  });

  console.log('✅ تم تفعيل جدولة محرك التنبيهات:');
  console.log('   - توليد التنبيهات: 8:00 صباحاً');
  console.log('   - تذكيرات المدفوعات: 9:00 صباحاً');
  console.log('   - التقرير اليومي: 6:00 مساءً');
  console.log('   - تحديث المتأخرات: كل ساعة');

  // تشغيل فوري عند بدء السيرفر (اختياري)
  if (process.env.NODE_ENV === 'development') {
    console.log('🔄 تشغيل فحص أولي للتنبيهات...');
    generateExpiryAlerts().catch(error => {
      console.error('❌ خطأ في الفحص الأولي:', error);
    });
  }
}

// إرسال تذكيرات المدفوعات
async function sendPaymentReminders() {
  const { pool } = require('../config/database');
  
  // المدفوعات المستحقة خلال يومين
  const [upcomingPayments] = await pool.query(`
    SELECT p.*, d.name as driver_name, d.phone as driver_phone, d.email as driver_email
    FROM payments p
    LEFT JOIN drivers d ON p.driver_id = d.id
    WHERE p.status = 'pending' 
      AND p.due_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 2 DAY)
  `);

  let sent = 0;
  for (const payment of upcomingPayments) {
    if (notificationService && payment.driver_phone) {
      try {
        await notificationService.sendPaymentReminder(
          payment,
          { 
            name: payment.driver_name, 
            email: payment.driver_email, 
            phone: payment.driver_phone 
          },
          { email: true, sms: true, push: false }
        );
        sent++;
      } catch (e) {
        console.error(`خطأ في إرسال تذكير للسائق ${payment.driver_name}:`, e.message);
      }
    }
  }

  // المدفوعات المتأخرة
  const [overduePayments] = await pool.query(`
    SELECT p.*, d.name as driver_name, d.phone as driver_phone, d.email as driver_email,
           DATEDIFF(CURDATE(), p.due_date) as days_overdue
    FROM payments p
    LEFT JOIN drivers d ON p.driver_id = d.id
    WHERE (p.status = 'overdue' OR (p.status = 'pending' AND p.due_date < CURDATE()))
  `);

  for (const payment of overduePayments) {
    if (notificationService && payment.driver_phone) {
      try {
        await notificationService.sendOverdueAlert(
          payment,
          { 
            name: payment.driver_name, 
            email: payment.driver_email, 
            phone: payment.driver_phone 
          },
          payment.days_overdue,
          { email: true, sms: true, push: false }
        );
        sent++;
      } catch (e) {
        console.error(`خطأ في إرسال تنبيه تأخير للسائق ${payment.driver_name}:`, e.message);
      }
    }
  }

  console.log(`✅ تم إرسال ${sent} تذكير/تنبيه`);
  return sent;
}

// إرسال التقرير اليومي
async function sendDailyReportEmail() {
  const { pool } = require('../config/database');
  
  // جمع البيانات
  const today = new Date().toISOString().split('T')[0];
  
  const [payments] = await pool.query(`
    SELECT 
      COALESCE(SUM(CASE WHEN status IN ('paid', 'completed') AND DATE(paid_date) = CURDATE() THEN amount ELSE 0 END), 0) as todayCollected,
      COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0) as pending,
      COALESCE(SUM(CASE WHEN status = 'overdue' THEN amount ELSE 0 END), 0) as overdue,
      COUNT(CASE WHEN status = 'overdue' THEN 1 END) as overdueCount
    FROM payments
  `);

  const [insurance] = await pool.query(`
    SELECT COUNT(*) as count FROM vehicle_insurance 
    WHERE expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)
  `);

  const [maintenance] = await pool.query(`
    SELECT COUNT(*) as count FROM maintenance 
    WHERE next_maintenance_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 7 DAY)
  `);

  // جلب بريد المدير
  const [admins] = await pool.query(`SELECT email FROM users WHERE role = 'admin' AND email IS NOT NULL`);
  
  if (admins.length > 0 && notificationService) {
    const reportData = {
      date: today,
      todayCollected: payments[0]?.todayCollected || 0,
      pending: payments[0]?.pending || 0,
      overdue: payments[0]?.overdue || 0,
      overdueCount: payments[0]?.overdueCount || 0,
      expiringInsurance: insurance[0]?.count || 0,
      upcomingMaintenance: maintenance[0]?.count || 0
    };

    for (const admin of admins) {
      try {
        await notificationService.sendDailyReport(reportData, admin.email);
        console.log(`✅ تم إرسال التقرير اليومي إلى: ${admin.email}`);
      } catch (e) {
        console.error(`خطأ في إرسال التقرير إلى ${admin.email}:`, e.message);
      }
    }
  }
}

// تحديث حالات المدفوعات المتأخرة
async function updateOverduePayments() {
  const { pool } = require('../config/database');
  
  const [result] = await pool.query(`
    UPDATE payments 
    SET status = 'overdue' 
    WHERE status = 'pending' AND due_date < CURDATE()
  `);

  if (result.affectedRows > 0) {
    console.log(`📌 تم تحديث ${result.affectedRows} مدفوعات إلى متأخرة`);
  }
}

// دالة لتشغيل الفحص يدوياً (للاختبار)
async function runManualCheck() {
  console.log('\n🔍 تشغيل فحص يدوي للتنبيهات...');
  try {
    const results = await generateExpiryAlerts();
    return results;
  } catch (error) {
    console.error('❌ خطأ في الفحص اليدوي:', error);
    throw error;
  }
}

// تشغيل إرسال التذكيرات يدوياً
async function runPaymentReminders() {
  console.log('\n📧 تشغيل إرسال تذكيرات المدفوعات يدوياً...');
  try {
    const sent = await sendPaymentReminders();
    return { success: true, sent };
  } catch (error) {
    console.error('❌ خطأ:', error);
    throw error;
  }
}

module.exports = {
  startAlertScheduler,
  runManualCheck,
  runPaymentReminders,
  sendPaymentReminders,
  sendDailyReportEmail,
  updateOverduePayments
};
