# 🔔 ترقية نظام الإشعارات

## نظرة عامة

تم ترقية نظام الإشعارات ليدعم 3 قنوات للإرسال:
1. **البريد الإلكتروني (Email)** - عبر SMTP
2. **الرسائل النصية (SMS)** - عبر Unifonic أو Twilio
3. **إشعارات المتصفح (Push)** - عبر Web Push API

---

## 📧 إعداد البريد الإلكتروني

### Gmail
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
```

> ⚠️ لـ Gmail، يجب إنشاء "App Password" من إعدادات الأمان

### Outlook
```env
SMTP_HOST=smtp.office365.com
SMTP_PORT=587
SMTP_USER=your_email@outlook.com
SMTP_PASS=your_password
```

---

## 📱 إعداد الرسائل النصية SMS

### Unifonic (للسعودية)
```env
SMS_PROVIDER=unifonic
UNIFONIC_APP_SID=your_app_sid
UNIFONIC_SENDER_ID=DriverMgmt
```

للحصول على AppSid:
1. سجل في https://unifonic.com
2. أنشئ تطبيق جديد
3. انسخ AppSid

### Twilio (عالمي)
```env
SMS_PROVIDER=twilio
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+1234567890
```

---

## 🔔 إعداد Push Notifications

### توليد VAPID Keys
```bash
cd backend
npx web-push generate-vapid-keys
```

### إضافة المفاتيح
```env
VAPID_PUBLIC_KEY=BEl62iUYgU...
VAPID_PRIVATE_KEY=UUxI4O8k...
VAPID_SUBJECT=mailto:admin@example.com
```

---

## 🚀 التثبيت

```bash
cd backend
npm install axios web-push
node scripts/addPushSubscriptionsTable.js
```

---

## 📋 الملفات الجديدة

```
backend/
├── services/
│   ├── smsService.js          # خدمة SMS
│   ├── pushNotificationService.js  # خدمة Push
│   └── notificationService.js # خدمة موحدة
├── scripts/
│   └── addPushSubscriptionsTable.js
└── jobs/
    └── scheduler.js           # (محدث)

src/
├── components/Settings/
│   └── NotificationSettings.jsx
└── main.jsx                   # (محدث)

public/
└── sw.js                      # Service Worker
```

---

## 🔧 API Endpoints الجديدة

### SMS
```
POST /api/notifications/send-sms
POST /api/notifications/send-bulk-sms
GET  /api/notifications/sms-balance
```

### Push
```
GET  /api/notifications/push/public-key
POST /api/notifications/push/subscribe
POST /api/notifications/push/unsubscribe
POST /api/notifications/push/send
POST /api/notifications/push/broadcast
```

### موحد
```
POST /api/notifications/send-unified
POST /api/notifications/send-payment-reminders
GET  /api/notifications/settings
PUT  /api/notifications/settings
POST /api/notifications/test
```

---

## ⏰ الجدولة التلقائية

| الوقت | المهمة |
|-------|--------|
| 8:00 صباحاً | توليد التنبيهات |
| 9:00 صباحاً | إرسال تذكيرات المدفوعات |
| 6:00 مساءً | إرسال التقرير اليومي |
| كل ساعة | تحديث المدفوعات المتأخرة |

---

## 📝 قوالب الرسائل

### Email Templates
- `paymentReminder` - تذكير بدفعة
- `overduePayment` - دفعة متأخرة
- `insuranceExpiry` - انتهاء تأمين
- `licenseExpiry` - انتهاء رخصة
- `maintenanceReminder` - تذكير صيانة
- `dailyReport` - التقرير اليومي

### SMS Templates
- `paymentReminder`
- `overduePayment`
- `insuranceExpiry`
- `licenseExpiry`
- `maintenanceReminder`
- `installmentDue`
- `welcomeDriver`
- `contractExpiry`
- `custom`

### Push Templates
- `paymentReminder`
- `overduePayment`
- `insuranceExpiry`
- `licenseExpiry`
- `maintenanceReminder`
- `newNotification`

---

## 🧪 اختبار الإشعارات

### من الواجهة
1. اذهب إلى الإعدادات > الإشعارات
2. أدخل بريد/رقم للاختبار
3. اضغط "اختبار"

### من API
```bash
# اختبار Email
curl -X POST http://localhost:5000/api/notifications/test \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"channel": "email", "recipient": "test@example.com"}'

# اختبار SMS
curl -X POST http://localhost:5000/api/notifications/test \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"channel": "sms", "recipient": "0501234567"}'

# اختبار Push
curl -X POST http://localhost:5000/api/notifications/test \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"channel": "push"}'
```

---

## 💡 ملاحظات

1. **بدون إعدادات**: الإشعارات تُسجل في الـ console بدلاً من الإرسال
2. **SMS للسعودية**: Unifonic أفضل من حيث التكلفة والموثوقية
3. **Push**: يتطلب HTTPS في الإنتاج
4. **Rate Limiting**: تأخير 100ms بين رسائل SMS الجماعية

---

## ✅ الحالة

- ✅ خدمة Email محسنة
- ✅ خدمة SMS (Unifonic + Twilio)
- ✅ خدمة Push Notifications
- ✅ خدمة موحدة
- ✅ جدولة تلقائية
- ✅ واجهة إعدادات
- ✅ Service Worker
- ✅ API Endpoints

**النظام جاهز للاستخدام!** 🎉
