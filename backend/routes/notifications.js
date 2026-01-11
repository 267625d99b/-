const express = require('express');
const { query } = require('../config/database-pg');
const { auth } = require('../middleware/auth');
const { success, error, created, deleted } = require('../utils/responseHelper');
const { asyncHandler } = require('../middleware/errorHandler');
const router = express.Router();

// استيراد خدمات الإشعارات
let notificationService, smsService, pushService;
try {
  notificationService = require('../services/notificationService');
  smsService = require('../services/smsService');
  pushService = require('../services/pushNotificationService');
} catch (e) {
  console.log('⚠️ بعض خدمات الإشعارات غير متاحة');
}

router.get('/', auth, asyncHandler(async (req, res) => {
  const result = await query(
    'SELECT * FROM notifications WHERE user_id = $1 OR user_id IS NULL ORDER BY created_at DESC LIMIT 50',
    [req.user.id]
  );
  return success(res, result.rows);
}));

router.put('/:id/read', auth, asyncHandler(async (req, res) => {
  await query('UPDATE notifications SET is_read = TRUE WHERE id = $1', [req.params.id]);
  return success(res, null, 'تم تحديث الإشعار');
}));

router.put('/mark-all-read', auth, asyncHandler(async (req, res) => {
  await query('UPDATE notifications SET is_read = TRUE WHERE user_id = $1 OR user_id IS NULL', [req.user.id]);
  return success(res, null, 'تم تحديث جميع الإشعارات');
}));

// توليد الإشعارات تلقائياً
router.post('/generate', auth, asyncHandler(async (req, res) => {
  const notifications = [];
  
  // 1. التحقق من المدفوعات المتأخرة
  const overduePayments = await query(`
    SELECT p.*, d.name as driver_name 
    FROM payments p 
    LEFT JOIN drivers d ON p.driver_id = d.id
    WHERE p.status = 'pending' AND p.due_date < CURRENT_DATE
  `);
  
  for (const payment of overduePayments.rows) {
    await query(
      'INSERT INTO notifications (user_id, title, message, type) VALUES ($1, $2, $3, $4)',
      [req.user.id, 'دفعة متأخرة', `دفعة متأخرة للسائق ${payment.driver_name} بمبلغ ${payment.amount} ر.س`, 'warning']
    );
    notifications.push({ type: 'payment', count: 1 });
  }
  
  return success(res, { count: notifications.length }, 'تم توليد الإشعارات بنجاح');
}));

// جلب ملخص التنبيهات
router.get('/summary', auth, asyncHandler(async (req, res) => {
  const overduePayments = await query(`
    SELECT COUNT(*) as count, COALESCE(SUM(amount), 0) as total
    FROM payments WHERE status = 'overdue'
  `);

  const todayPayments = await query(`
    SELECT COUNT(*) as count, COALESCE(SUM(amount), 0) as total
    FROM payments WHERE status = 'pending' AND due_date = CURRENT_DATE
  `);

  const weekPayments = await query(`
    SELECT COUNT(*) as count, COALESCE(SUM(amount), 0) as total
    FROM payments 
    WHERE status = 'pending' 
      AND due_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '7 days')
  `);

  const expiringInsurance = await query(`
    SELECT COUNT(*) as count FROM vehicle_insurance 
    WHERE status = 'active' 
      AND expiry_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '30 days')
  `);

  const upcomingMaintenance = await query(`
    SELECT COUNT(*) as count FROM maintenance 
    WHERE next_maintenance_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '7 days')
  `);

  const unreadNotifications = await query(`
    SELECT COUNT(*) as count FROM notifications 
    WHERE is_read = FALSE AND (user_id = $1 OR user_id IS NULL)
  `, [req.user.id]);

  return success(res, {
    overduePayments: overduePayments.rows[0],
    todayPayments: todayPayments.rows[0],
    weekPayments: weekPayments.rows[0],
    expiringInsurance: expiringInsurance.rows[0].count,
    upcomingMaintenance: upcomingMaintenance.rows[0].count,
    unreadNotifications: unreadNotifications.rows[0].count
  });
}));

// حذف إشعار
router.delete('/:id', auth, asyncHandler(async (req, res) => {
  await query('DELETE FROM notifications WHERE id = $1', [req.params.id]);
  return deleted(res, 'تم حذف الإشعار');
}));

// حذف جميع الإشعارات المقروءة
router.delete('/clear/read', auth, asyncHandler(async (req, res) => {
  await query('DELETE FROM notifications WHERE is_read = TRUE AND (user_id = $1 OR user_id IS NULL)', [req.user.id]);
  return deleted(res, 'تم حذف الإشعارات المقروءة');
}));

// حذف جميع الإشعارات
router.delete('/clear/all', auth, asyncHandler(async (req, res) => {
  await query('DELETE FROM notifications WHERE user_id = $1 OR user_id IS NULL', [req.user.id]);
  return deleted(res, 'تم حذف جميع الإشعارات');
}));

// إرسال SMS
router.post('/send-sms', auth, asyncHandler(async (req, res) => {
  const { phone, template, data, message } = req.body;
  
  if (!phone) return error(res, 'رقم الهاتف مطلوب', 400);
  if (!smsService) return error(res, 'خدمة SMS غير متاحة', 500);

  let result;
  if (message) {
    result = await smsService.sendSMS(phone, 'custom', { message });
  } else if (template) {
    result = await smsService.sendSMS(phone, template, data);
  } else {
    return error(res, 'يجب تحديد رسالة أو قالب', 400);
  }

  return success(res, result);
}));

// الحصول على VAPID Public Key
router.get('/push/public-key', (req, res) => {
  if (!pushService) return res.status(500).json({ message: 'خدمة Push غير متاحة' });
  const publicKey = pushService.getPublicKey();
  if (!publicKey) return res.status(500).json({ message: 'VAPID Key غير مُعد' });
  res.json({ publicKey });
});

// تسجيل اشتراك Push
router.post('/push/subscribe', auth, asyncHandler(async (req, res) => {
  const { subscription } = req.body;
  if (!subscription) return error(res, 'بيانات الاشتراك مطلوبة', 400);
  if (!pushService) return error(res, 'خدمة Push غير متاحة', 500);

  await query(`
    INSERT INTO push_subscriptions (user_id, subscription, created_at)
    VALUES ($1, $2, NOW())
    ON CONFLICT (user_id) DO UPDATE SET subscription = $2, updated_at = NOW()
  `, [req.user.id, JSON.stringify(subscription)]);

  pushService.saveSubscription(req.user.id, subscription);
  return success(res, null, 'تم تسجيل الاشتراك بنجاح');
}));

// إرسال Push Notification
router.post('/push/send', auth, asyncHandler(async (req, res) => {
  const { userId, title, body, url, template, data } = req.body;
  if (!pushService) return error(res, 'خدمة Push غير متاحة', 500);

  let result;
  if (template) {
    result = await pushService.sendTemplatedPush(userId || req.user.id, template, data);
  } else {
    result = await pushService.sendPushNotification(userId || req.user.id, { title, body, url });
  }

  return success(res, result);
}));

// الحصول على إعدادات الإشعارات
router.get('/settings', auth, asyncHandler(async (req, res) => {
  if (notificationService) {
    return success(res, notificationService.getSettings());
  }
  return success(res, { email: { enabled: false }, sms: { enabled: false }, push: { enabled: false } });
}));

// تحديث إعدادات الإشعارات
router.put('/settings', auth, asyncHandler(async (req, res) => {
  const { settings } = req.body;
  if (notificationService) {
    const updatedSettings = notificationService.updateSettings(settings);
    return success(res, { settings: updatedSettings }, 'تم تحديث الإعدادات');
  }
  return error(res, 'خدمة الإشعارات غير متاحة', 500);
}));

module.exports = router;