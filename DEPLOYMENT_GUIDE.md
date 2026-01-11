# 🚀 دليل النشر المجاني الكامل

## المتطلبات
- حساب GitHub
- حساب Vercel (مجاني)
- حساب Render (مجاني)
- حساب Neon (مجاني)

---

## الخطوة 1: رفع المشروع على GitHub

1. أنشئ repository جديد على GitHub
2. ارفع المشروع:
```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

---

## الخطوة 2: إنشاء قاعدة البيانات (Neon - مجاني)

1. اذهب إلى [neon.tech](https://neon.tech)
2. سجل دخول بحساب GitHub
3. اضغط "Create Project"
4. اختر اسم للمشروع: `driver-management`
5. اختر المنطقة الأقرب لك
6. انسخ الـ **Connection String** (ستحتاجه لاحقاً)

مثال على Connection String:
```
postgresql://username:password@ep-xxx.region.aws.neon.tech/neondb?sslmode=require
```

---

## الخطوة 3: نشر Backend على Render (مجاني)

1. اذهب إلى [render.com](https://render.com)
2. سجل دخول بحساب GitHub
3. اضغط "New" → "Web Service"
4. اختر الـ repository الخاص بك
5. أدخل الإعدادات التالية:

| الإعداد | القيمة |
|---------|--------|
| Name | `driver-management-api` |
| Root Directory | `نظام ويب ذوق الخيال/backend` |
| Environment | `Node` |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Plan | `Free` |

6. اضغط "Advanced" وأضف Environment Variables:

| المتغير | القيمة |
|---------|--------|
| `DATABASE_URL` | (الـ Connection String من Neon) |
| `JWT_SECRET` | (اختر كلمة سرية طويلة وعشوائية) |
| `NODE_ENV` | `production` |
| `CORS_ORIGIN` | `https://your-frontend.vercel.app` |

7. اضغط "Create Web Service"
8. انتظر حتى يكتمل النشر (5-10 دقائق)
9. انسخ الرابط (مثل: `https://driver-management-api.onrender.com`)

---

## الخطوة 4: تهيئة قاعدة البيانات

بعد نشر Backend، افتح Shell من Render Dashboard:

```bash
npm run init-db
```

أو يمكنك تشغيل السكربت محلياً مع DATABASE_URL:

```bash
DATABASE_URL="postgresql://..." node scripts/init-postgres.js
```

---

## الخطوة 5: نشر Frontend على Vercel (مجاني)

1. اذهب إلى [vercel.com](https://vercel.com)
2. سجل دخول بحساب GitHub
3. اضغط "Add New" → "Project"
4. اختر الـ repository الخاص بك
5. أدخل الإعدادات:

| الإعداد | القيمة |
|---------|--------|
| Framework Preset | `Vite` |
| Root Directory | `نظام ويب ذوق الخيال` |
| Build Command | `npm run build` |
| Output Directory | `dist` |

6. أضف Environment Variable:

| المتغير | القيمة |
|---------|--------|
| `VITE_API_URL` | `https://driver-management-api.onrender.com/api` |

7. اضغط "Deploy"
8. انتظر حتى يكتمل النشر (2-3 دقائق)

---

## الخطوة 6: تحديث CORS في Backend

بعد الحصول على رابط Vercel، عد إلى Render وحدث:

```
CORS_ORIGIN=https://your-app.vercel.app
```

---

## ✅ تم النشر!

الآن لديك:
- **Frontend**: `https://your-app.vercel.app`
- **Backend**: `https://driver-management-api.onrender.com`
- **Database**: Neon PostgreSQL

---

## 🔐 إنشاء أول مستخدم

بعد النشر، أنشئ مستخدم admin:

```bash
# من Render Shell أو محلياً
DATABASE_URL="postgresql://..." node add-user.js
```

أو استخدم API مباشرة:
```bash
curl -X POST https://your-backend.onrender.com/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"Admin@123456","email":"admin@example.com","role":"admin","name":"المدير"}'
```

---

## ⚠️ ملاحظات مهمة

### حدود الخطة المجانية:

**Render (Free)**:
- ينام الخادم بعد 15 دقيقة من عدم النشاط
- أول طلب بعد النوم يستغرق 30-60 ثانية
- 750 ساعة/شهر

**Vercel (Free)**:
- 100GB bandwidth/شهر
- Serverless Functions محدودة

**Neon (Free)**:
- 0.5GB storage
- 1 project
- Auto-suspend بعد 5 دقائق

### للحفاظ على الخادم نشطاً:
استخدم خدمة مثل [UptimeRobot](https://uptimerobot.com) لعمل ping كل 14 دقيقة.

---

## 🔄 التحديثات

عند تحديث الكود:
1. ادفع التغييرات إلى GitHub
2. Vercel و Render سيعيدان النشر تلقائياً

---

## 🆘 حل المشاكل

### الخادم لا يعمل:
- تحقق من Logs في Render Dashboard
- تأكد من DATABASE_URL صحيح

### خطأ CORS:
- تأكد من CORS_ORIGIN يطابق رابط Vercel بالضبط

### قاعدة البيانات لا تتصل:
- تأكد من SSL مفعل في Connection String
- جرب إضافة `?sslmode=require` للرابط
