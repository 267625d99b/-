# 🚀 دليل البدء السريع - Backend

## ✅ الحالة الحالية: يعمل بنجاح!

### 🟢 السيرفرات النشطة:

**Backend API:**
- المنفذ: `5000`
- الرابط: http://localhost:5000
- الحالة: ✅ يعمل

**Frontend:**
- المنفذ: `5173`
- الرابط: http://localhost:5173
- الحالة: ✅ يعمل

---

## 🔐 بيانات الدخول

```
Username: admin
Password: admin123
```

---

## 📡 اختبار API

### 1. الصفحة الرئيسية
افتح المتصفح:
```
http://localhost:5000
```

### 2. تسجيل الدخول
```bash
curl -X POST http://localhost:5000/api/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"username\":\"admin\",\"password\":\"admin123\"}"
```

### 3. الحصول على السائقين
```bash
curl http://localhost:5000/api/drivers ^
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 🔄 إدارة السيرفرات

### إيقاف السيرفرات:
اضغط `Ctrl + C` في Terminal

### إعادة تشغيل Backend:
```bash
cd backend
npm run dev
```

### إعادة تشغيل Frontend:
```bash
npm run dev
```

---

## 📊 API Endpoints المتاحة

### 🔐 المصادقة
- `POST /api/auth/login` - تسجيل الدخول
- `POST /api/auth/register` - تسجيل مستخدم جديد

### 👥 السائقين
- `GET /api/drivers` - جميع السائقين
- `POST /api/drivers` - إضافة سائق
- `PUT /api/drivers/:id` - تعديل سائق
- `DELETE /api/drivers/:id` - حذف سائق

### 🚗 المركبات
- `GET /api/vehicles` - جميع المركبات
- `POST /api/vehicles` - إضافة مركبة
- `PUT /api/vehicles/:id` - تعديل مركبة
- `DELETE /api/vehicles/:id` - حذف مركبة
- `POST /api/vehicles/:id/assign` - تعيين مركبة لسائق

### 💰 المدفوعات
- `GET /api/payments` - جميع المدفوعات
- `POST /api/payments` - إضافة دفعة
- `PUT /api/payments/:id` - تعديل دفعة
- `DELETE /api/payments/:id` - حذف دفعة
- `POST /api/payments/:id/mark-paid` - تحديد كمدفوع

### 💳 الديون
- `GET /api/debts` - جميع الديون
- `POST /api/debts` - إضافة دين
- `PUT /api/debts/:id` - تعديل دين
- `DELETE /api/debts/:id` - حذف دين
- `POST /api/debts/:id/pay-installment` - دفع قسط

### 🏆 التمليك
- `GET /api/ownership` - جميع عقود التمليك
- `POST /api/ownership` - إضافة عقد تمليك
- `PUT /api/ownership/:id` - تعديل عقد
- `DELETE /api/ownership/:id` - حذف عقد
- `POST /api/ownership/:id/pay-installment` - دفع قسط تمليك

### 🚕 الرحلات
- `GET /api/trips` - جميع الرحلات
- `POST /api/trips` - إضافة رحلة
- `PUT /api/trips/:id` - تعديل رحلة
- `DELETE /api/trips/:id` - حذف رحلة

### 📊 الإحصائيات
- `GET /api/analytics/dashboard` - إحصائيات لوحة التحكم
- `GET /api/analytics/financial` - التحليلات المالية
- `GET /api/analytics/vehicles` - تحليلات المركبات
- `GET /api/analytics/drivers` - تحليلات السائقين
- `GET /api/analytics/performance` - مؤشرات الأداء

### 📄 التقارير
- `GET /api/reports/drivers` - تقرير السائقين
- `GET /api/reports/vehicles` - تقرير المركبات
- `GET /api/reports/payments` - تقرير المدفوعات
- `GET /api/reports/debts` - تقرير الديون
- `GET /api/reports/ownership` - تقرير التمليك
- `GET /api/reports/financial` - التقرير المالي

---

## 🗄️ قاعدة البيانات

### النوع الحالي: In-Memory
- **الميزة:** لا يحتاج MySQL
- **العيب:** البيانات تُحذف عند إيقاف السيرفر
- **مناسب لـ:** التطوير والاختبار

### التحويل إلى MySQL:

1. **ثبت MySQL:**
   - حمل من: https://dev.mysql.com/downloads/mysql/

2. **أنشئ قاعدة البيانات:**
   ```sql
   CREATE DATABASE taxi_system;
   ```

3. **عدل ملف `.env` في backend:**
   ```env
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=taxi_system
   DB_PORT=3306
   ```

4. **شغل السكريبت:**
   ```bash
   cd backend
   npm run init-db
   ```

5. **استخدم MySQL:**
   ```bash
   npm run dev-mysql
   ```

---

## 🐛 حل المشاكل الشائعة

### Backend لا يعمل:
```bash
cd backend
npm install
npm run dev
```

### خطأ في المنفذ 5000:
```bash
# أوقف العملية على المنفذ 5000
netstat -ano | findstr :5000
taskkill /PID <PID> /F
```

### خطأ CORS:
- تأكد من أن Frontend على المنفذ 5173
- Backend يسمح بـ CORS من المنفذ 5173

### خطأ في تسجيل الدخول:
- تأكد من Backend يعمل
- استخدم: `admin` / `admin123`
- تحقق من Console في المتصفح

---

## 📝 ملفات مهمة

### Backend:
- `backend/server-simple.js` - السيرفر الرئيسي (In-Memory)
- `backend/server.js` - السيرفر مع MySQL
- `backend/.env` - إعدادات البيئة
- `backend/package.json` - التبعيات

### Frontend:
- `.env` - إعدادات Frontend
- `src/services/api.js` - اتصال API
- `vite.config.js` - إعدادات Vite

---

## 🎯 الخطوات التالية

### للتطوير:
1. ✅ Backend يعمل
2. ✅ Frontend يعمل
3. ✅ API جاهز
4. 🔄 أضف مميزات جديدة
5. 🔄 حول إلى MySQL للإنتاج

### للإنتاج:
1. استخدم MySQL بدلاً من In-Memory
2. غير JWT_SECRET في `.env`
3. فعّل HTTPS
4. استخدم PM2 لإدارة العمليات
5. أضف Nginx كـ Reverse Proxy

---

## 📚 التوثيق الكامل

راجع الملفات التالية:
- `backend/README.md` - توثيق Backend الكامل
- `BACKEND_INTEGRATION_AR.md` - دليل التكامل
- `PROJECT_RUNNING_AR.md` - حالة المشروع
- `COMPLETION_REPORT_AR.md` - تقرير الإنجاز

---

## ✅ النتيجة

🎉 **المشروع يعمل بنجاح!**

- ✅ Backend API على المنفذ 5000
- ✅ Frontend على المنفذ 5173
- ✅ 30+ API Endpoint جاهز
- ✅ جميع المميزات تعمل
- ✅ بدون أخطاء

**جاهز للاستخدام! 🚀**

---

*آخر تحديث: الآن*
*الحالة: يعمل بنجاح ✅*
