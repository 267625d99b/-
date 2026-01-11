# 🚀 دليل تشغيل المشروع الكامل

## 📋 المتطلبات الأساسية

قبل البدء، تأكد من تثبيت:
- ✅ Node.js (v16 أو أحدث)
- ✅ MySQL (عبر XAMPP أو مباشرة)
- ✅ Git (اختياري)

---

## 🔧 خطوات التشغيل

### 1️⃣ تشغيل MySQL

#### باستخدام XAMPP:
```
1. افتح XAMPP Control Panel
2. انقر على "Start" بجانب MySQL
3. تأكد من أن الحالة "Running"
```

#### أو باستخدام MySQL مباشرة:
```bash
# Windows
net start MySQL80

# أو من Services
services.msc -> MySQL -> Start
```

---

### 2️⃣ إعداد Backend

#### أ. الانتقال لمجلد Backend:
```bash
cd backend
```

#### ب. تثبيت المكتبات (إذا لم تكن مثبتة):
```bash
npm install
```

#### ج. إنشاء ملف .env (إذا لم يكن موجوداً):
```bash
# إنشاء الملف
echo. > .env
```

#### د. محتوى ملف .env:
```env
# Database
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=driver_management
DB_PORT=3306

# JWT
JWT_SECRET=your-secret-key-here-change-in-production

# Server
PORT=5000
NODE_ENV=development

# Frontend URL
FRONTEND_URL=http://localhost:3000
```

#### هـ. إنشاء قاعدة البيانات (أول مرة فقط):
```bash
npm run init-db
```

**النتيجة المتوقعة:**
```
🔄 جاري إنشاء قاعدة البيانات...
✅ تم إنشاء قاعدة البيانات
✅ تم إنشاء جدول المستخدمين
✅ تم إنشاء جدول السائقين
✅ تم إنشاء جدول المركبات
✅ تم إنشاء جدول المدفوعات
✅ تم إنشاء جدول الديون
✅ تم إنشاء جدول أقساط الديون
✅ تم إنشاء جدول عقود التمليك
✅ تم إنشاء جدول أقساط التمليك
✅ تم إنشاء جدول الإشعارات
✅ تم إضافة المستخدم الافتراضي (admin/admin123)
🎉 تم إنشاء قاعدة البيانات بنجاح!
```

#### و. تشغيل Backend:
```bash
npm start
```

**أو للتطوير مع إعادة التشغيل التلقائي:**
```bash
npm run dev
```

**النتيجة المتوقعة:**
```
🚀 السيرفر يعمل على المنفذ 5000
📍 http://localhost:5000
🌐 البيئة: development
```

---

### 3️⃣ إعداد Frontend

#### أ. فتح نافذة terminal جديدة

#### ب. الانتقال لمجلد المشروع الرئيسي:
```bash
cd ..
# أو إذا كنت في مجلد backend
cd ..
```

#### ج. تثبيت المكتبات (إذا لم تكن مثبتة):
```bash
npm install
```

#### د. إنشاء ملف .env (إذا لم يكن موجوداً):
```bash
# إنشاء الملف
echo. > .env
```

#### هـ. محتوى ملف .env:
```env
VITE_API_URL=http://localhost:5000/api
```

#### و. تشغيل Frontend:
```bash
npm run dev
```

**النتيجة المتوقعة:**
```
VITE v5.x.x  ready in xxx ms

➜  Local:   http://localhost:5173/
➜  Network: use --host to expose
➜  press h + enter to show help
```

---

### 4️⃣ فتح المتصفح

افتح المتصفح وانتقل إلى:
```
http://localhost:5173
```

---

### 5️⃣ تسجيل الدخول

استخدم بيانات المستخدم الافتراضي:
```
Username: admin
Password: admin123
```

---

## 🔍 حل المشاكل الشائعة

### ❌ مشكلة: Backend لا يعمل

#### الخطأ: `Error: connect ECONNREFUSED`
**السبب:** MySQL غير مشغل

**الحل:**
```bash
# تأكد من تشغيل MySQL
# افتح XAMPP وشغل MySQL
```

#### الخطأ: `ER_ACCESS_DENIED_ERROR`
**السبب:** بيانات الاتصال خاطئة

**الحل:**
```bash
# تحقق من ملف .env
# تأكد من:
DB_USER=root
DB_PASSWORD=  # فارغ أو كلمة المرور الصحيحة
```

#### الخطأ: `ER_BAD_DB_ERROR`
**السبب:** قاعدة البيانات غير موجودة

**الحل:**
```bash
cd backend
npm run init-db
```

---

### ❌ مشكلة: Frontend لا يتصل بالـ Backend

#### الخطأ: `Network Error` أو `Failed to fetch`
**السبب:** Backend غير مشغل أو URL خاطئ

**الحل:**
```bash
# 1. تأكد من تشغيل Backend
cd backend
npm start

# 2. تحقق من ملف .env في Frontend
# يجب أن يحتوي على:
VITE_API_URL=http://localhost:5000/api
```

---

### ❌ مشكلة: Port مستخدم

#### الخطأ: `Port 5000 is already in use`
**الحل:**

**الطريقة 1: إيقاف العملية:**
```bash
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F
```

**الطريقة 2: تغيير Port:**
```bash
# في backend/.env
PORT=5001

# في frontend/.env
VITE_API_URL=http://localhost:5001/api
```

---

### ❌ مشكلة: npm install فشل

#### الخطأ: `npm ERR!`
**الحل:**
```bash
# حذف node_modules و package-lock.json
rm -rf node_modules package-lock.json

# إعادة التثبيت
npm install

# أو استخدم
npm install --legacy-peer-deps
```

---

## 📝 أوامر مفيدة

### Backend:
```bash
cd backend

# تشغيل عادي
npm start

# تشغيل مع إعادة تشغيل تلقائي
npm run dev

# إنشاء قاعدة البيانات
npm run init-db

# حذف جميع البيانات
npm run clear-data

# إنشاء نسخة احتياطية
npm run backup

# عرض النسخ الاحتياطية
npm run backup:list

# استعادة نسخة احتياطية
npm run restore backups/backup_xxx.sql
```

### Frontend:
```bash
# تشغيل
npm run dev

# بناء للإنتاج
npm run build

# معاينة البناء
npm run preview
```

---

## 🎯 التحقق من التشغيل الصحيح

### ✅ Backend يعمل:
```bash
# افتح المتصفح وانتقل إلى:
http://localhost:5000

# يجب أن ترى:
{
  "message": "مرحباً بك في API نظام إدارة السائقين",
  "version": "1.0.0",
  "endpoints": {...}
}
```

### ✅ Frontend يعمل:
```bash
# افتح المتصفح وانتقل إلى:
http://localhost:5173

# يجب أن ترى صفحة تسجيل الدخول
```

### ✅ الاتصال يعمل:
```bash
# سجل دخول بـ:
Username: admin
Password: admin123

# إذا نجح تسجيل الدخول، كل شيء يعمل! ✅
```

---

## 🔄 إعادة التشغيل

إذا واجهت أي مشكلة، جرب إعادة التشغيل الكاملة:

```bash
# 1. أوقف Backend (Ctrl+C)
# 2. أوقف Frontend (Ctrl+C)
# 3. أوقف MySQL (من XAMPP)

# 4. شغل MySQL
# 5. شغل Backend
cd backend
npm start

# 6. شغل Frontend (نافذة جديدة)
npm run dev
```

---

## 📊 حالة النظام

### ما يجب أن يعمل:
- ✅ تسجيل الدخول
- ✅ لوحة التحكم
- ✅ إدارة السائقين
- ✅ إدارة المركبات
- ✅ إدارة المدفوعات
- ✅ إدارة الديون
- ✅ إدارة عقود التمليك
- ✅ التحليلات
- ✅ التقارير
- ✅ الإشعارات
- ✅ النسخ الاحتياطي

---

## 🆘 الدعم

إذا واجهت مشكلة:

1. **تحقق من الأخطاء في Terminal**
   - Backend terminal
   - Frontend terminal

2. **تحقق من Console المتصفح**
   - F12 -> Console
   - ابحث عن أخطاء حمراء

3. **تحقق من ملفات .env**
   - backend/.env
   - .env (في المجلد الرئيسي)

4. **أعد تشغيل كل شيء**
   - MySQL
   - Backend
   - Frontend

---

## 🎉 النظام جاهز!

إذا اتبعت الخطوات بشكل صحيح، النظام الآن يعمل بالكامل! 🚀

استمتع باستخدام نظام إدارة السائقين المتكامل! 🎊
