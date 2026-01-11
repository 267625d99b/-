/**
 * خدمة Push Notifications للمتصفح
 * تستخدم Web Push API
 */

const webpush = require('web-push');

// إعدادات VAPID Keys
// يمكن توليدها باستخدام: npx web-push generate-vapid-keys
const vapidKeys = {
  publicKey: process.env.VAPID_PUBLIC_KEY || '',
  privateKey: process.env.VAPID_PRIVATE_KEY || '',
  subject: process.env.VAPID_SUBJECT || 'mailto:admin@example.com'
};

// تهيئة web-push
if (vapidKeys.publicKey && vapidKeys.privateKey) {
  webpush.setVapidDetails(
    vapidKeys.subject,
    vapidKeys.publicKey,
    vapidKeys.privateKey
  );
}

// تخزين الاشتراكات (في الإنتاج يجب حفظها في قاعدة البيانات)
let subscriptions = new Map();

/**
 * حفظ اشتراك جديد
 */
const saveSubscription = (userId, subscription) => {
  subscriptions.set(userId.toString(), subscription);
  console.log(`✅ تم حفظ اشتراك Push للمستخدم: ${userId}`);
  return { success: true };
};

/**
 * حذف اشتراك
 */
const removeSubscription = (userId) => {
  subscriptions.delete(userId.toString());
  console.log(`🗑️ تم حذف اشتراك Push للمستخدم: ${userId}`);
  return { success: true };
};

/**
 * الحصول على اشتراك مستخدم
 */
const getSubscription = (userId) => {
  return subscriptions.get(userId.toString());
};

/**
 * إرسال Push Notification لمستخدم واحد
 */
const sendPushNotification = async (userId, notification) => {
  try {
    if (!vapidKeys.publicKey || !vapidKeys.privateKey) {
      console.log('⚠️ VAPID Keys غير مُعدة');
      console.log('📢 سيتم تسجيل الإشعار بدلاً من إرساله:');
      console.log(`   المستخدم: ${userId}`);
      console.log(`   العنوان: ${notification.title}`);
      console.log(`   الرسالة: ${notification.body}`);
      return { success: false, message: 'VAPID Keys غير مُعدة', logged: true };
    }

    const subscription = getSubscription(userId);
    if (!subscription) {
      return { success: false, message: 'المستخدم غير مشترك في الإشعارات' };
    }

    const payload = JSON.stringify({
      title: notification.title,
      body: notification.body,
      icon: notification.icon || '/logo192.png',
      badge: notification.badge || '/badge.png',
      tag: notification.tag || 'default',
      data: {
        url: notification.url || '/',
        ...notification.data
      },
      actions: notification.actions || [],
      requireInteraction: notification.requireInteraction || false,
      silent: notification.silent || false
    });

    await webpush.sendNotification(subscription, payload);
    console.log(`✅ تم إرسال Push Notification للمستخدم: ${userId}`);
    return { success: true };

  } catch (error) {
    console.error('❌ خطأ في إرسال Push:', error.message);
    
    // إذا كان الاشتراك غير صالح، احذفه
    if (error.statusCode === 410 || error.statusCode === 404) {
      removeSubscription(userId);
    }
    
    return { success: false, message: error.message };
  }
};

/**
 * إرسال Push Notification لجميع المستخدمين
 */
const sendPushToAll = async (notification) => {
  const results = [];
  for (const [userId, subscription] of subscriptions) {
    const result = await sendPushNotification(userId, notification);
    results.push({ userId, ...result });
  }
  return results;
};

/**
 * إرسال Push Notification لمجموعة مستخدمين
 */
const sendPushToUsers = async (userIds, notification) => {
  const results = [];
  for (const userId of userIds) {
    const result = await sendPushNotification(userId, notification);
    results.push({ userId, ...result });
  }
  return results;
};

// قوالب الإشعارات
const pushTemplates = {
  paymentReminder: (data) => ({
    title: '⏰ تذكير بدفعة مستحقة',
    body: `دفعة مستحقة للسائق ${data.driverName} بمبلغ ${data.amount} ر.س`,
    tag: 'payment-reminder',
    url: '/payments',
    actions: [
      { action: 'view', title: 'عرض' },
      { action: 'dismiss', title: 'تجاهل' }
    ]
  }),

  overduePayment: (data) => ({
    title: '🚨 دفعة متأخرة!',
    body: `دفعة متأخرة ${data.daysOverdue} يوم للسائق ${data.driverName} - ${data.amount} ر.س`,
    tag: 'payment-overdue',
    url: '/payments',
    requireInteraction: true,
    actions: [
      { action: 'view', title: 'عرض' },
      { action: 'call', title: 'اتصال' }
    ]
  }),

  insuranceExpiry: (data) => ({
    title: '🛡️ تنبيه انتهاء تأمين',
    body: `تأمين المركبة ${data.plateNumber} سينتهي في ${data.expiryDate}`,
    tag: 'insurance-expiry',
    url: '/insurance'
  }),

  licenseExpiry: (data) => ({
    title: '📄 تنبيه انتهاء رخصة',
    body: `رخصة ${data.name} ستنتهي في ${data.expiryDate}`,
    tag: 'license-expiry',
    url: '/licenses'
  }),

  maintenanceReminder: (data) => ({
    title: '🔧 موعد صيانة',
    body: `صيانة المركبة ${data.plateNumber} في ${data.nextDate}`,
    tag: 'maintenance',
    url: '/maintenance'
  }),

  newNotification: (data) => ({
    title: data.title || '🔔 إشعار جديد',
    body: data.message,
    tag: 'notification',
    url: '/notifications'
  })
};

/**
 * إرسال إشعار باستخدام قالب
 */
const sendTemplatedPush = async (userId, templateName, data) => {
  const template = pushTemplates[templateName];
  if (!template) {
    return { success: false, message: 'قالب الإشعار غير موجود' };
  }
  
  const notification = template(data);
  return sendPushNotification(userId, notification);
};

/**
 * الحصول على المفتاح العام للـ VAPID
 */
const getPublicKey = () => {
  return vapidKeys.publicKey;
};

module.exports = {
  saveSubscription,
  removeSubscription,
  getSubscription,
  sendPushNotification,
  sendPushToAll,
  sendPushToUsers,
  sendTemplatedPush,
  getPublicKey,
  pushTemplates
};
