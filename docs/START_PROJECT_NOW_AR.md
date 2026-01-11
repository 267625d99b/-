# 🚀 تشغيل المشروع - دليل سريع

## ✅ خطوات التشغيل

### الخطوة 1: تشغيل قاعدة البيانات (MySQL)

**افتح XAMPP:**
1. شغّل **Apache**
2. شغّل **MySQL**
3. تأكد من اللون الأخضر

---

### الخطوة 2: تشغيل Backend

**في Terminal جديد:**
```bash
cd backend
npm start
```

**يجب أن ترى:**
```
✓ Server running on port 5000
✓ Database connected successfully
✓ Alert scheduler started
```

---

### الخطوة 3: تشغيل Frontend

**في Terminal جديد:**
```bash
npm run dev
```

**يجب أن ترى:**
```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

---

### الخطوة 4: فتح المتصفح

افتح: **http://localhost:5173**

---

## 🔧 إذا واجهت مشاكل

### مشكلة: Backend لا يعمل
```bash
cd backend
npm install
npm start
```

### مشكلة: Frontend لا يعمل
```bash
npm install
npm run dev
```

### مشكلة: قاعدة البيانات
```bash
cd backend
node scripts/initDatabase.js
```

---

## ✅ بعد التشغيل

ستجد في النظام:
- 🏠 Dashboard
- 👥 السائقين (مع الملف الشخصي)
- 🚗 المركبات (مع الملف الشخصي)
- 💰 المدفوعات (محسّن)
- 💳 الديون
- 🏆 التمليك
- 💸 المصروفات
- 🔧 الصيانة
- 🛡️ التأمين (جديد)
- 📄 الرخص (جديد)
- 📊 التحليلات
- 📈 التقارير

**استمتع بالنظام! 🎉**
