# 🐘 دليل إعداد PostgreSQL

## الخطوة 1: تثبيت PostgreSQL

### Windows:
1. حمّل PostgreSQL من: https://www.postgresql.org/download/windows/
2. شغّل المثبت واتبع الخطوات
3. تذكر كلمة المرور التي تختارها لـ `postgres`

### macOS:
```bash
brew install postgresql@15
brew services start postgresql@15
```

### Linux (Ubuntu/Debian):
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
```

---

## الخطوة 2: إنشاء قاعدة البيانات

افتح Terminal أو Command Prompt:

```bash
# الدخول لـ PostgreSQL
psql -U postgres

# إنشاء قاعدة البيانات
CREATE DATABASE fleet_management;

# للخروج
\q
```

أو بأمر واحد:
```bash
psql -U postgres -c "CREATE DATABASE fleet_management;"
```

---

## الخطوة 3: تعديل ملف .env

عدّل الملف `backend/.env`:

```env
PG_HOST=localhost
PG_PORT=5432
PG_DATABASE=fleet_management
PG_USER=postgres
PG_PASSWORD=كلمة_المرور_حقك
```

---

## الخطوة 4: تهيئة الجداول

```bash
cd backend
npm run init-postgres
```

سترى:
```
✅ تم الاتصال بقاعدة بيانات PostgreSQL
🚀 بدء إنشاء جداول PostgreSQL...
✅ تم إنشاء المستخدم الافتراضي (admin/admin123)
✅ تم إنشاء جميع الجداول بنجاح!
```

---

## الخطوة 5: تشغيل السيرفر

```bash
# للتطوير (مع إعادة التشغيل التلقائي)
npm run dev

# للإنتاج
npm start
```

---

## 🔄 نقل البيانات من SQLite (اختياري)

إذا عندك بيانات في SQLite وتبغى تنقلها:

```bash
node scripts/migrate-sqlite-to-postgres.js
```

---

## ✅ التحقق من الاتصال

```bash
# اختبار الاتصال
psql -U postgres -d fleet_management -c "SELECT COUNT(*) FROM users;"
```

---

## 🔧 أوامر مفيدة

```bash
# عرض الجداول
psql -U postgres -d fleet_management -c "\dt"

# عرض المستخدمين
psql -U postgres -d fleet_management -c "SELECT id, username, role FROM users;"

# نسخ احتياطي
pg_dump -U postgres fleet_management > backup.sql

# استعادة
psql -U postgres fleet_management < backup.sql
```

---

## ❓ مشاكل شائعة

### خطأ: password authentication failed
- تأكد من كلمة المرور في `.env`

### خطأ: database "fleet_management" does not exist
- أنشئ القاعدة: `CREATE DATABASE fleet_management;`

### خطأ: connection refused
- تأكد أن PostgreSQL شغال: `sudo systemctl status postgresql`
