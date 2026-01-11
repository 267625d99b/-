# 🚀 Backend API - نظام إدارة السائقين

## 📋 المتطلبات

- Node.js (v14 أو أحدث)
- MySQL (v5.7 أو أحدث)
- npm أو yarn

## ⚙️ التثبيت والإعداد

### 1. تثبيت المكتبات

```bash
cd backend
npm install
```

### 2. إعداد قاعدة البيانات

#### أ. إنشاء ملف .env

```bash
cp .env.example .env
```

#### ب. تعديل ملف .env

```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=driver_management
DB_PORT=3306

JWT_SECRET=your_super_secret_key_here
JWT_EXPIRE=7d

FRONTEND_URL=http://localhost:5173
```

#### ج. إنشاء قاعدة البيانات

```bash
npm run init-db
```

هذا الأمر سيقوم بـ:
- إنشاء قاعدة البيانات
- إنشاء جميع الجداول
- إضافة مستخدم افتراضي (admin/admin123)

### 3. تشغيل السيرفر

#### وضع التطوير (مع إعادة التشغيل التلقائي):
```bash
npm run dev
```

#### وضع الإنتاج:
```bash
npm start
```

السيرفر سيعمل على: `http://localhost:5000`

---

## 📚 API Endpoints

### 🔐 المصادقة (Authentication)

#### تسجيل الدخول
```http
POST /api/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123"
}
```

**Response:**
```json
{
  "message": "تم تسجيل الدخول بنجاح",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "username": "admin",
    "email": "admin@example.com",
    "role": "admin"
  }
}
```

#### الحصول على معلومات المستخدم
```http
GET /api/auth/me
Authorization: Bearer {token}
```

---

### 👥 السائقين (Drivers)

#### جلب جميع السائقين
```http
GET /api/drivers
Authorization: Bearer {token}
```

#### جلب سائق واحد
```http
GET /api/drivers/:id
Authorization: Bearer {token}
```

#### إضافة سائق جديد
```http
POST /api/drivers
Authorization: Bearer {token}
Content-Type: application/json

{
  "name": "أحمد محمد",
  "phone": "0501234567",
  "email": "ahmed@example.com",
  "license_number": "123456",
  "license_expiry": "2025-12-31",
  "status": "active",
  "rating": 4.5,
  "vehicle": "تويوتا كامري",
  "join_date": "2024-01-01"
}
```

#### تحديث سائق
```http
PUT /api/drivers/:id
Authorization: Bearer {token}
Content-Type: application/json

{
  "name": "أحمد محمد",
  "phone": "0501234567",
  ...
}
```

#### حذف سائق
```http
DELETE /api/drivers/:id
Authorization: Bearer {token}
```

---

### 🚗 المركبات (Vehicles)

#### جلب جميع المركبات
```http
GET /api/vehicles
Authorization: Bearer {token}
```

#### إضافة مركبة جديدة
```http
POST /api/vehicles
Authorization: Bearer {token}
Content-Type: application/json

{
  "plate_number": "أ ب ج 1234",
  "make": "تويوتا",
  "model": "كامري",
  "year": 2020,
  "status": "active",
  "assigned_driver": 1,
  "mileage": 50000
}
```

---

### 💰 المدفوعات (Payments)

#### جلب جميع المدفوعات
```http
GET /api/payments
Authorization: Bearer {token}
```

#### إضافة مدفوعة جديدة
```http
POST /api/payments
Authorization: Bearer {token}
Content-Type: application/json

{
  "driver_id": 1,
  "driver_name": "أحمد محمد",
  "amount": 500,
  "plan": "daily",
  "status": "pending",
  "due_date": "2024-01-15",
  "paid_date": null
}
```

---

### 💳 الديون (Debts)

#### جلب جميع الديون
```http
GET /api/debts
Authorization: Bearer {token}
```

#### إضافة دين جديد
```http
POST /api/debts
Authorization: Bearer {token}
Content-Type: application/json

{
  "driver_id": 1,
  "driver_name": "أحمد محمد",
  "total_debt": 5000,
  "paid_amount": 0,
  "remaining_amount": 5000,
  "status": "active",
  "due_date": "2024-12-31",
  "created_date": "2024-01-01",
  "notes": "دين شهر يناير",
  "installments": [
    {
      "month": "يناير 2024",
      "amount": 1000,
      "dueDate": "2024-01-31",
      "status": "pending",
      "paidDate": null
    }
  ]
}
```

---

### 🏆 عقود التمليك (Ownership)

#### جلب جميع عقود التمليك
```http
GET /api/ownership
Authorization: Bearer {token}
```

#### إضافة عقد تمليك جديد
```http
POST /api/ownership
Authorization: Bearer {token}
Content-Type: application/json

{
  "contract_number": "OWN-2024-001",
  "vehicle_id": 1,
  "vehicle_plate": "أ ب ج 1234",
  "vehicle_type": "تويوتا كامري 2020",
  "driver_id": 1,
  "driver_name": "أحمد محمد",
  "total_price": 80000,
  "down_payment": 20000,
  "paid_amount": 0,
  "remaining_amount": 60000,
  "monthly_installment": 2500,
  "installment_period": 24,
  "start_date": "2024-01-01",
  "end_date": "2025-12-31",
  "status": "active",
  "completion_percentage": 0,
  "notes": "عقد تمليك",
  "installments": [...]
}
```

---

### 🔔 الإشعارات (Notifications)

#### جلب الإشعارات
```http
GET /api/notifications
Authorization: Bearer {token}
```

#### تحديث حالة الإشعار (مقروء)
```http
PUT /api/notifications/:id/read
Authorization: Bearer {token}
```

---

## 🗄️ هيكل قاعدة البيانات

### الجداول الرئيسية:

1. **users** - المستخدمين
2. **drivers** - السائقين
3. **vehicles** - المركبات
4. **payments** - المدفوعات
5. **debts** - الديون
6. **debt_installments** - أقساط الديون
7. **ownership_vehicles** - عقود التمليك
8. **ownership_installments** - أقساط التمليك
9. **notifications** - الإشعارات

---

## 🔒 الأمان

- جميع المسارات محمية بـ JWT
- كلمات المرور مشفرة بـ bcrypt
- CORS مفعل للـ Frontend
- التحقق من الصلاحيات

---

## 🧪 اختبار API

يمكنك استخدام:
- Postman
- Insomnia
- Thunder Client (VS Code Extension)

---

## 📝 ملاحظات مهمة

1. **المستخدم الافتراضي:**
   - Username: `admin`
   - Password: `admin123`
   - Role: `admin`

2. **التوكن:**
   - يجب إرسال التوكن في header:
   ```
   Authorization: Bearer {your_token_here}
   ```

3. **قاعدة البيانات:**
   - تأكد من تشغيل MySQL
   - تأكد من صحة بيانات الاتصال في .env

4. **المنفذ:**
   - Backend: 5000
   - Frontend: 5173

---

## 🐛 حل المشاكل

### خطأ في الاتصال بقاعدة البيانات:
```bash
# تأكد من تشغيل MySQL
# تحقق من بيانات الاتصال في .env
# أعد تشغيل: npm run init-db
```

### خطأ في التوكن:
```bash
# تأكد من إرسال التوكن في Header
# تأكد من صحة التوكن
# سجل دخول جديد للحصول على توكن جديد
```

---

## 📞 الدعم

للمساعدة أو الاستفسارات، راجع التوثيق أو تواصل مع فريق التطوير.

---

**تم إنشاء Backend كامل وجاهز للاستخدام! 🎉**
