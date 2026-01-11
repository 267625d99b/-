# 🚀 دليل تثبيت XAMPP - خطوة بخطوة

## ✅ XAMPP مجاني 100%

- ✅ مجاني للاستخدام الشخصي
- ✅ مجاني للاستخدام التجاري
- ✅ Open Source
- ✅ بدون رسوم أو قيود

---

## 📥 الخطوة 1: التحميل

### الرابط:
```
https://www.apachefriends.org/download.html
```

### اختر:
- **نظام التشغيل:** Windows
- **الإصدار:** أحدث إصدار (مثلاً 8.2.12)
- **الحجم:** حوالي 150 MB

### التحميل:
- اضغط "Download"
- انتظر اكتمال التحميل

---

## 💿 الخطوة 2: التثبيت

### 1. شغل الملف:
- افتح الملف المحمل: `xampp-windows-x64-8.2.12-0-VS16-installer.exe`
- إذا ظهرت رسالة أمان، اضغط "Yes" أو "نعم"

### 2. اختر المكونات:
- ✅ MySQL (مهم!)
- ✅ phpMyAdmin (مهم!)
- ✅ Apache (اختياري)
- ✅ PHP (مهم!)
- اضغط "Next"

### 3. اختر مكان التثبيت:
- المكان الافتراضي: `C:\xampp`
- يمكنك تغييره إذا أردت
- اضغط "Next"

### 4. ابدأ التثبيت:
- اضغط "Next"
- انتظر 2-3 دقائق
- اضغط "Finish"

---

## 🎮 الخطوة 3: تشغيل XAMPP

### 1. افتح XAMPP Control Panel:
- ابحث عن "XAMPP Control Panel" في قائمة Start
- أو افتح من: `C:\xampp\xampp-control.exe`

### 2. شغل MySQL:
- اضغط زر "Start" بجانب **MySQL**
- انتظر حتى يتحول إلى أخضر
- يجب أن يظهر: "MySQL started"

### 3. (اختياري) شغل Apache:
- اضغط زر "Start" بجانب **Apache**
- هذا لـ phpMyAdmin فقط

---

## 🗄️ الخطوة 4: إنشاء قاعدة البيانات

### 1. افتح phpMyAdmin:
```
http://localhost/phpmyadmin
```

### 2. أنشئ قاعدة البيانات:
- اضغط "New" أو "جديد" في القائمة اليسرى
- اسم قاعدة البيانات: `taxi_system`
- Collation: `utf8mb4_general_ci` (للعربية)
- اضغط "Create" أو "إنشاء"

### 3. تأكد من الإنشاء:
- يجب أن ترى `taxi_system` في القائمة اليسرى
- ✅ جاهز!

---

## ⚙️ الخطوة 5: إعداد المشروع

### 1. عدل ملف `.env` في مجلد backend:

افتح `backend/.env` وعدل:

```env
# علق على In-Memory
# DB_TYPE=sqlite
# DB_PATH=./database.sqlite

# فعّل MySQL
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=taxi_system
DB_PORT=3306
```

**ملاحظة:** `DB_PASSWORD` فارغ في XAMPP الافتراضي!

### 2. شغل سكريبت إنشاء الجداول:

```bash
cd backend
npm run init-db
```

يجب أن ترى:
```
✅ Connected to MySQL database: taxi_system
✅ Database initialized successfully
```

### 3. شغل Backend:

```bash
npm run dev
```

يجب أن ترى:
```
✅ Connected to MySQL database: taxi_system
🚀 السيرفر يعمل على المنفذ 5000
```

---

## 🎯 التحقق من النجاح

### 1. تحقق من XAMPP:
- MySQL يعمل (أخضر) ✅
- phpMyAdmin يفتح ✅

### 2. تحقق من قاعدة البيانات:
- افتح: http://localhost/phpmyadmin
- اضغط على `taxi_system`
- يجب أن ترى الجداول:
  - users
  - drivers
  - vehicles
  - payments
  - debts
  - ownership_vehicles
  - trips

### 3. تحقق من Backend:
- Backend يعمل بدون أخطاء ✅
- يظهر: "Connected to MySQL database" ✅

### 4. تحقق من Frontend:
- افتح: http://localhost:3001
- سجل الدخول: admin / admin123
- أضف بيانات
- أوقف Backend وشغله مرة أخرى
- البيانات لا تزال موجودة! ✅

---

## 🐛 حل المشاكل

### MySQL لا يشتغل في XAMPP:

**المشكلة:** المنفذ 3306 مشغول

**الحل:**
1. افتح XAMPP Control Panel
2. اضغط "Config" بجانب MySQL
3. اضغط "my.ini"
4. ابحث عن `port=3306`
5. غيره إلى `port=3307`
6. احفظ الملف
7. شغل MySQL مرة أخرى
8. عدل `backend/.env`: `DB_PORT=3307`

---

### phpMyAdmin لا يفتح:

**الحل:**
1. تأكد أن Apache يعمل في XAMPP
2. اضغط "Start" بجانب Apache
3. افتح: http://localhost/phpmyadmin

---

### خطأ "Access denied":

**الحل:**
في `backend/.env`:
```env
DB_USER=root
DB_PASSWORD=
```
اترك `DB_PASSWORD` فارغ!

---

### خطأ "Unknown database":

**الحل:**
1. افتح phpMyAdmin
2. أنشئ قاعدة البيانات `taxi_system`
3. شغل `npm run init-db` مرة أخرى

---

## 📊 المقارنة: قبل وبعد

### قبل (In-Memory):
- ❌ البيانات تُحذف
- ❌ مؤقت
- ✅ سريع الإعداد

### بعد (XAMPP + MySQL):
- ✅ البيانات محفوظة للأبد
- ✅ دائم
- ✅ آمن
- ✅ مناسب للإنتاج

---

## 🎉 النتيجة

بعد اتباع هذه الخطوات:

- ✅ XAMPP مثبت ويعمل
- ✅ MySQL يعمل
- ✅ قاعدة البيانات `taxi_system` جاهزة
- ✅ Backend متصل بـ MySQL
- ✅ البيانات محفوظة للأبد!

---

## 💡 نصائح

### للاستخدام اليومي:
1. شغل XAMPP Control Panel
2. اضغط "Start" بجانب MySQL
3. شغل Backend: `npm run dev`
4. شغل Frontend: `npm run dev`

### عند إيقاف الكمبيوتر:
- لا تقلق! البيانات محفوظة
- في المرة القادمة، شغل MySQL من XAMPP فقط

### النسخ الاحتياطي:
1. افتح phpMyAdmin
2. اضغط على `taxi_system`
3. اضغط "Export" أو "تصدير"
4. اضغط "Go" أو "تنفيذ"
5. احفظ الملف `.sql`

### استعادة النسخة الاحتياطية:
1. افتح phpMyAdmin
2. اضغط على `taxi_system`
3. اضغط "Import" أو "استيراد"
4. اختر الملف `.sql`
5. اضغط "Go" أو "تنفيذ"

---

## 🚀 الخطوات التالية

1. ✅ ثبت XAMPP
2. ✅ شغل MySQL
3. ✅ أنشئ قاعدة البيانات
4. ✅ عدل `.env`
5. ✅ شغل `npm run init-db`
6. ✅ شغل Backend
7. ✅ استمتع بالبيانات الدائمة!

---

**XAMPP مجاني 100% وسهل الاستخدام! 🎊**

---

*آخر تحديث: الآن*
*الحالة: دليل كامل ✅*
