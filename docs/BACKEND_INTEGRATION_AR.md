# 🔗 دليل ربط Frontend بـ Backend

## ✅ ما تم إنجازه

تم إنشاء Backend API كامل مع قاعدة بيانات MySQL وربطه بـ Frontend!

---

## 📁 الملفات المنشأة

### Backend:
```
backend/
├── package.json              # المكتبات المطلوبة
├── .env.example              # مثال لملف البيئة
├── server.js                 # السيرفر الرئيسي
├── config/
│   └── database.js           # إعدادات قاعدة البيانات
├── middleware/
│   └── auth.js               # middleware للمصادقة
├── routes/
│   ├── auth.js               # مسارات المصادقة
│   ├── drivers.js            # مسارات السائقين
│   ├── vehicles.js           # مسارات المركبات
│   ├── payments.js           # مسارات المدفوعات
│   ├── debts.js              # مسارات الديون
│   ├── ownership.js          # مسارات التمليك
│   └── notifications.js      # مسارات الإشعارات
├── scripts/
│   └── initDatabase.js       # سكريبت إنشاء قاعدة البيانات
└── README.md                 # التوثيق الكامل
```

### Frontend:
```
src/
├── services/
│   └── api.js                # خدمات API للتواصل مع Backend
└── .env.example              # مثال لملف البيئة
```

---

## 🚀 خطوات التشغيل

### 1. إعداد Backend

#### أ. الانتقال لمجلد Backend
```bash
cd backend
```

#### ب. تثبيت المكتبات
```bash
npm install
```

#### ج. إنشاء ملف .env
```bash
cp .env.example .env
```

#### د. تعديل ملف .env
افتح ملف `.env` وعدل البيانات:
```env
PORT=5000
NODE_ENV=development

# بيانات MySQL
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password_here
DB_NAME=driver_management
DB_PORT=3306

# مفتاح JWT (غيره لمفتاح عشوائي قوي)
JWT_SECRET=your_super_secret_jwt_key_change_this
JWT_EXPIRE=7d

FRONTEND_URL=http://localhost:5173
```

#### هـ. إنشاء قاعدة البيانات
```bash
npm run init-db
```

**ملاحظة:** تأكد من تشغيل MySQL قبل تنفيذ هذا الأمر!

#### و. تشغيل Backend
```bash
npm run dev
```

السيرفر سيعمل على: `http://localhost:5000`

---

### 2. إعداد Frontend

#### أ. العودة لمجلد المشروع الرئيسي
```bash
cd ..
```

#### ب. تثبيت axios (إذا لم يكن مثبتاً)
```bash
npm install axios
```

#### ج. إنشاء ملف .env
```bash
cp .env.example .env
```

محتوى الملف:
```env
VITE_API_URL=http://localhost:5000/api
```

#### د. تشغيل Frontend
```bash
npm run dev
```

Frontend سيعمل على: `http://localhost:5173`

---

## 🔐 تسجيل الدخول

### بيانات المستخدم الافتراضي:
- **Username:** `admin`
- **Password:** `admin123`
- **Role:** `admin`

---

## 📊 كيفية استخدام API في Frontend

### مثال 1: جلب السائقين

```javascript
import { driversAPI } from '../services/api';

// في component أو slice
const fetchDrivers = async () => {
  try {
    const response = await driversAPI.getAll();
    console.log(response.data); // البيانات من Backend
  } catch (error) {
    console.error('خطأ في جلب السائقين:', error);
  }
};
```

### مثال 2: إضافة سائق جديد

```javascript
import { driversAPI } from '../services/api';

const addDriver = async (driverData) => {
  try {
    const response = await driversAPI.create(driverData);
    console.log('تم الإضافة:', response.data);
  } catch (error) {
    console.error('خطأ في الإضافة:', error);
  }
};
```

### مثال 3: تسجيل الدخول

```javascript
import { authAPI } from '../services/api';

const login = async (username, password) => {
  try {
    const response = await authAPI.login({ username, password });
    
    // حفظ التوكن
    localStorage.setItem('token', response.data.token);
    
    // حفظ بيانات المستخدم
    localStorage.setItem('user', JSON.stringify(response.data.user));
    
    console.log('تم تسجيل الدخول بنجاح');
  } catch (error) {
    console.error('خطأ في تسجيل الدخول:', error);
  }
};
```

---

## 🔄 تحديث Redux Slices

### مثال: تحديث driversSlice

```javascript
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { driversAPI } from '../../services/api';

// Async thunk لجلب السائقين من Backend
export const fetchDrivers = createAsyncThunk(
  'drivers/fetchDrivers',
  async () => {
    const response = await driversAPI.getAll();
    return response.data;
  }
);

// Async thunk لإضافة سائق
export const addDriver = createAsyncThunk(
  'drivers/addDriver',
  async (driverData) => {
    const response = await driversAPI.create(driverData);
    return response.data;
  }
);

const driversSlice = createSlice({
  name: 'drivers',
  initialState: {
    drivers: [],
    loading: false,
    error: null
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      // جلب السائقين
      .addCase(fetchDrivers.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchDrivers.fulfilled, (state, action) => {
        state.loading = false;
        state.drivers = action.payload;
      })
      .addCase(fetchDrivers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      // إضافة سائق
      .addCase(addDriver.fulfilled, (state, action) => {
        state.drivers.push(action.payload);
      });
  }
});

export default driversSlice.reducer;
```

---

## 🗄️ قاعدة البيانات

### الجداول المنشأة:

1. ✅ **users** - المستخدمين والمصادقة
2. ✅ **drivers** - السائقين
3. ✅ **vehicles** - المركبات
4. ✅ **payments** - المدفوعات
5. ✅ **debts** - الديون
6. ✅ **debt_installments** - أقساط الديون
7. ✅ **ownership_vehicles** - عقود التمليك
8. ✅ **ownership_installments** - أقساط التمليك
9. ✅ **notifications** - الإشعارات

### العلاقات:
- السائقين ← المركبات (One to Many)
- السائقين ← المدفوعات (One to Many)
- السائقين ← الديون (One to Many)
- الديون ← أقساط الديون (One to Many)
- عقود التمليك ← أقساط التمليك (One to Many)

---

## 🔒 الأمان

### المميزات الأمنية:
- ✅ JWT Authentication
- ✅ تشفير كلمات المرور (bcrypt)
- ✅ CORS Protection
- ✅ SQL Injection Protection (Prepared Statements)
- ✅ Authorization Middleware
- ✅ Token Expiration

---

## 🧪 اختبار API

### استخدام Postman أو Thunder Client:

#### 1. تسجيل الدخول
```http
POST http://localhost:5000/api/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123"
}
```

#### 2. جلب السائقين (مع التوكن)
```http
GET http://localhost:5000/api/drivers
Authorization: Bearer {your_token_here}
```

---

## 📝 الخطوات التالية

### لربط كامل مع Frontend:

1. **تحديث authSlice:**
   - استخدم `authAPI.login()` بدلاً من البيانات الثابتة
   - احفظ التوكن في localStorage
   - أضف logout functionality

2. **تحديث driversSlice:**
   - استخدم `driversAPI` للعمليات CRUD
   - أضف async thunks
   - أضف loading states

3. **تحديث vehiclesSlice:**
   - نفس الخطوات للسائقين

4. **تحديث paymentsSlice:**
   - ربط مع Backend API

5. **تحديث debtsSlice:**
   - ربط مع Backend API

6. **تحديث ownershipVehiclesSlice:**
   - ربط مع Backend API

---

## 🐛 حل المشاكل الشائعة

### 1. خطأ في الاتصال بقاعدة البيانات
```bash
# تأكد من تشغيل MySQL
# تحقق من بيانات الاتصال في .env
# أعد تشغيل: npm run init-db
```

### 2. CORS Error
```bash
# تأكد من تطابق FRONTEND_URL في .env مع عنوان Frontend
# أعد تشغيل Backend
```

### 3. 401 Unauthorized
```bash
# تأكد من إرسال التوكن في Header
# سجل دخول جديد للحصول على توكن جديد
```

### 4. Cannot connect to MySQL
```bash
# تأكد من تشغيل MySQL
# تحقق من اسم المستخدم وكلمة المرور
# تحقق من المنفذ (3306)
```

---

## 📞 الدعم

للمساعدة:
1. راجع `backend/README.md` للتوثيق الكامل
2. تحقق من console logs في Backend
3. استخدم Postman لاختبار API مباشرة

---

## 🎉 النتيجة

الآن لديك:
- ✅ Backend API كامل
- ✅ قاعدة بيانات MySQL
- ✅ نظام مصادقة JWT
- ✅ جميع endpoints جاهزة
- ✅ خدمات API في Frontend
- ✅ توثيق شامل

**المشروع جاهز للربط الكامل! 🚀**
