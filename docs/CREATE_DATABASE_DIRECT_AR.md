# 🗄️ إنشاء قاعدة البيانات مباشرة (بدون phpMyAdmin)

## الطريقة 1: استخدام MySQL من Terminal

### الخطوات:

#### 1. افتح Terminal (CMD):
اضغط `Win + R` واكتب `cmd` ثم Enter

#### 2. انتقل لمجلد MySQL:
```bash
cd C:\xampp\mysql\bin
```

#### 3. افتح MySQL:
```bash
mysql -u root
```

#### 4. أنشئ قاعدة البيانات:
```sql
CREATE DATABASE taxi_system;
```

#### 5. تحقق من الإنشاء:
```sql
SHOW DATABASES;
```

يجب أن ترى `taxi_system` في القائمة!

#### 6. اخرج:
```sql
EXIT;
```

---

## الطريقة 2: استخدام سكريبت جاهز

دعني أنشئ لك سكريبت يعمل تلقائياً!

### الخطوات:

#### 1. شغل هذا الأمر في Terminal المشروع:
```bash
cd backend
node -e "const mysql = require('mysql2'); const conn = mysql.createConnection({host:'localhost',user:'root',password:''}); conn.query('CREATE DATABASE IF NOT EXISTS taxi_system', (err) => {if(err) console.error(err); else console.log('✅ Database created!'); conn.end();});"
```

---

## ✅ بعد إنشاء قاعدة البيانات

### عدل ملف `.env` في backend:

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

### شغل سكريبت إنشاء الجداول:
```bash
cd backend
npm run init-db
```

### شغل Backend:
```bash
npm run dev
```

---

**جرب الآن! 🚀**
