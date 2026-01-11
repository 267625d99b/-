# 📚 التوثيق الكامل - نظام إدارة السائقين

## 🎯 نظرة عامة

نظام إدارة سائقين متكامل مبني بتقنيات حديثة يوفر إدارة شاملة للسائقين والمركبات والمدفوعات والديون وعقود التمليك.

---

## 🏗️ البنية التقنية

### Frontend:
- **React 18** - مكتبة واجهة المستخدم
- **Redux Toolkit** - إدارة الحالة
- **React Router** - التنقل
- **Tailwind CSS** - التصميم
- **Framer Motion** - الحركات
- **Recharts** - الرسوم البيانية
- **Axios** - طلبات HTTP
- **React Toastify** - الإشعارات

### Backend:
- **Node.js** - بيئة التشغيل
- **Express** - إطار العمل
- **MySQL** - قاعدة البيانات
- **JWT** - المصادقة
- **Bcrypt** - تشفير كلمات المرور
- **Multer** - رفع الملفات

---

## 📁 هيكل المشروع

```
نظام-إدارة-السائقين/
├── backend/                    # Backend API
│   ├── config/                # إعدادات قاعدة البيانات
│   ├── middleware/            # Middleware (auth)
│   ├── routes/                # API Routes
│   │   ├── auth.js           # المصادقة
│   │   ├── drivers.js        # السائقين
│   │   ├── vehicles.js       # المركبات
│   │   ├── payments.js       # المدفوعات
│   │   ├── debts.js          # الديون
│   │   ├── ownership.js      # التمليك
│   │   ├── notifications.js  # الإشعارات
│   │   ├── upload.js         # رفع الملفات
│   │   └── backup.js         # النسخ الاحتياطي
│   ├── scripts/              # Scripts
│   │   ├── initDatabase.js  # إنشاء قاعدة البيانات
│   │   ├── backup.js        # النسخ الاحتياطي
│   │   └── restore.js       # الاستعادة
│   ├── uploads/             # الملفات المرفوعة
│   ├── backups/             # النسخ الاحتياطية
│   ├── .env                 # المتغيرات البيئية
│   ├── server.js            # نقطة الدخول
│   └── package.json
│
├── src/                      # Frontend
│   ├── components/          # المكونات
│   │   ├── Layout/         # التخطيط
│   │   ├── common/         # مكونات مشتركة
│   │   ├── Drivers/        # مكونات السائقين
│   │   ├── Vehicles/       # مكونات المركبات
│   │   ├── Payments/       # مكونات المدفوعات
│   │   ├── Debts/          # مكونات الديون
│   │   ├── OwnershipVehicles/ # مكونات التمليك
│   │   ├── Analytics/      # مكونات التحليلات
│   │   └── Settings/       # مكونات الإعدادات
│   ├── pages/              # الصفحات
│   │   ├── Dashboard.jsx   # لوحة التحكم
│   │   ├── Drivers.jsx     # السائقين
│   │   ├── Vehicles.jsx    # المركبات
│   │   ├── Payments.jsx    # المدفوعات
│   │   ├── Debts.jsx       # الديون
│   │   ├── OwnershipVehicles.jsx # التمليك
│   │   ├── Analytics.jsx   # التحليلات
│   │   ├── Reports.jsx     # التقارير
│   │   └── Settings.jsx    # الإعدادات
│   ├── store/              # Redux Store
│   │   ├── slices/        # Redux Slices
│   │   └── store.js       # Store Configuration
│   ├── services/          # API Services
│   │   └── api.js        # API Client
│   ├── utils/            # Utilities
│   │   └── exportUtils.js # تصدير البيانات
│   ├── App.jsx           # المكون الرئيسي
│   └── main.jsx          # نقطة الدخول
│
├── .env                   # متغيرات Frontend
├── package.json
└── README.md
```

---

## 🗄️ قاعدة البيانات

### الجداول (9 جداول):

#### 1. users
```sql
- id (PK)
- username
- email
- password (hashed)
- role (admin/manager/user)
- created_at
- updated_at
```

#### 2. drivers
```sql
- id (PK)
- name
- phone
- email
- license_number
- license_expiry
- status (active/inactive/suspended)
- rating
- vehicle
- join_date
- created_at
- updated_at
```

#### 3. vehicles
```sql
- id (PK)
- plate_number (UNIQUE)
- make
- model
- year
- status (active/maintenance/inactive)
- assigned_driver (FK -> drivers)
- mileage
- created_at
- updated_at
```

#### 4. payments
```sql
- id (PK)
- driver_id (FK -> drivers)
- driver_name
- amount
- plan (daily/weekly/monthly)
- status (paid/pending/overdue)
- due_date
- paid_date
- created_at
- updated_at
```

#### 5. debts
```sql
- id (PK)
- driver_id (FK -> drivers)
- driver_name
- total_debt
- paid_amount
- remaining_amount
- status (active/partial/paid/overdue)
- due_date
- created_date
- notes
- created_at
- updated_at
```

#### 6. debt_installments
```sql
- id (PK)
- debt_id (FK -> debts)
- month
- amount
- due_date
- status (pending/paid/overdue)
- paid_date
- created_at
```

#### 7. ownership_vehicles
```sql
- id (PK)
- contract_number (UNIQUE)
- vehicle_id (FK -> vehicles)
- vehicle_plate
- vehicle_type
- driver_id (FK -> drivers)
- driver_name
- total_price
- down_payment
- paid_amount
- remaining_amount
- monthly_installment
- installment_period
- start_date
- end_date
- status (active/completed/defaulted)
- completion_percentage
- notes
- created_at
- updated_at
```

#### 8. ownership_installments
```sql
- id (PK)
- ownership_id (FK -> ownership_vehicles)
- month
- amount
- due_date
- status (pending/paid/overdue)
- paid_date
- created_at
```

#### 9. notifications
```sql
- id (PK)
- user_id (FK -> users)
- title
- message
- type (info/warning/error/success)
- is_read
- created_at
```

---

## 🔌 API Endpoints

### Authentication
```
POST   /api/auth/login      # تسجيل الدخول
GET    /api/auth/me         # معلومات المستخدم
POST   /api/auth/register   # تسجيل مستخدم جديد
```

### Drivers
```
GET    /api/drivers         # جلب جميع السائقين
GET    /api/drivers/:id     # جلب سائق واحد
POST   /api/drivers         # إضافة سائق
PUT    /api/drivers/:id     # تحديث سائق
DELETE /api/drivers/:id     # حذف سائق
```

### Vehicles
```
GET    /api/vehicles        # جلب جميع المركبات
POST   /api/vehicles        # إضافة مركبة
PUT    /api/vehicles/:id    # تحديث مركبة
DELETE /api/vehicles/:id    # حذف مركبة
```

### Payments
```
GET    /api/payments        # جلب جميع المدفوعات
POST   /api/payments        # إضافة مدفوعة
PUT    /api/payments/:id    # تحديث مدفوعة
DELETE /api/payments/:id    # حذف مدفوعة
```

### Debts
```
GET    /api/debts           # جلب جميع الديون
POST   /api/debts           # إضافة دين
PUT    /api/debts/:id       # تحديث دين
DELETE /api/debts/:id       # حذف دين
POST   /api/debts/:id/pay-installment # دفع قسط
```

### Ownership
```
GET    /api/ownership       # جلب جميع عقود التمليك
POST   /api/ownership       # إضافة عقد
PUT    /api/ownership/:id   # تحديث عقد
DELETE /api/ownership/:id   # حذف عقد
POST   /api/ownership/:id/pay-installment # دفع قسط
```

### Notifications
```
GET    /api/notifications   # جلب الإشعارات
PUT    /api/notifications/:id/read # تحديد كمقروء
PUT    /api/notifications/mark-all-read # تحديد الكل
POST   /api/notifications/generate # توليد إشعارات
```

### Backup
```
POST   /api/backup/create   # إنشاء نسخة احتياطية
GET    /api/backup/list     # قائمة النسخ
GET    /api/backup/download/:filename # تحميل نسخة
DELETE /api/backup/:filename # حذف نسخة
```

### Upload
```
POST   /api/upload          # رفع ملف
```

---

## 🎨 الصفحات والميزات

### 1. لوحة التحكم (Dashboard)
- إحصائيات شاملة
- رسوم بيانية تفاعلية
- قوائم ديناميكية
- بيانات حقيقية

### 2. السائقين (Drivers)
- إضافة/تعديل/حذف
- رفع الصور
- البحث والتصفية
- التصدير والطباعة

### 3. المركبات (Vehicles)
- إدارة كاملة
- تخصيص للسائقين
- تتبع الصيانة
- البحث والفرز

### 4. المدفوعات (Payments)
- خطط دفع متعددة
- تحديد كمدفوع
- إحصائيات مالية
- التصدير

### 5. الديون (Debts)
- أقساط متعددة
- دفع الأقساط
- تتبع المبالغ
- إحصائيات شاملة

### 6. مركبات التمليك (Ownership)
- عقود تمليك
- دفع الأقساط
- تتبع نسبة الإنجاز
- إحصائيات مالية

### 7. التحليلات (Analytics)
- تحليلات شاملة
- رسوم بيانية
- مؤشرات أداء
- تقارير قابلة للتصدير

### 8. التقارير (Reports)
- 6 أنواع تقارير
- 4 صيغ تصدير
- تصفية متقدمة
- معاينة مباشرة

### 9. الإشعارات (Notifications)
- توليد تلقائي
- 5 أنواع تنبيهات
- تحديث كل 5 دقائق
- واجهة جميلة

### 10. الإعدادات (Settings)
- معلومات المستخدم
- إعدادات الإشعارات
- النسخ الاحتياطي
- تغيير كلمة المرور

---

## 🔒 الأمان

### المصادقة:
- JWT Tokens
- تشفير كلمات المرور (Bcrypt)
- حماية Routes
- Session Management

### الصلاحيات:
- Admin - كامل الصلاحيات
- Manager - صلاحيات محدودة
- User - قراءة فقط

### حماية البيانات:
- تشفير كلمات المرور
- CORS Protection
- Input Validation
- SQL Injection Prevention

---

## 📊 الإحصائيات

### الكود:
- 50+ ملف
- 10,000+ سطر
- 10 صفحات
- 9 جداول
- 8 API routes

### الميزات:
- ✅ إدارة كاملة للبيانات
- ✅ نظام مالي متكامل
- ✅ تقارير وتحليلات
- ✅ إشعارات تلقائية
- ✅ نسخ احتياطي
- ✅ أمان عالي

---

## 🚀 التشغيل

راجع ملف `START_PROJECT_GUIDE_AR.md` للتفاصيل الكاملة.

### باختصار:
```bash
# 1. شغل MySQL
# 2. Backend
cd backend
npm install
npm run init-db
npm start

# 3. Frontend
npm install
npm run dev

# 4. افتح المتصفح
http://localhost:5173

# 5. سجل دخول
Username: admin
Password: admin123
```

---

## 📚 ملفات التوثيق

- `START_PROJECT_GUIDE_AR.md` - دليل التشغيل
- `BACKUP_SYSTEM_AR.md` - نظام النسخ الاحتياطي
- `ADVANCED_REPORTS_SYSTEM_AR.md` - نظام التقارير
- `NOTIFICATIONS_SYSTEM_AR.md` - نظام الإشعارات
- `DASHBOARD_ANALYTICS_UPGRADE_AR.md` - التحليلات
- `DEBTS_OWNERSHIP_INTEGRATION_AR.md` - الديون والتمليك
- `FINAL_SYSTEM_COMPLETE_AR.md` - النظام الكامل

---

## 🎉 الخلاصة

نظام إدارة سائقين متكامل وجاهز للإنتاج يحتوي على:
- ✅ 10 صفحات متكاملة
- ✅ 9 جداول في قاعدة البيانات
- ✅ 8 API routes
- ✅ نظام مصادقة آمن
- ✅ إشعارات تلقائية
- ✅ تقارير متقدمة
- ✅ نسخ احتياطي
- ✅ واجهة احترافية

**النظام جاهز للاستخدام الفعلي!** 🚀
