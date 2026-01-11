-- إضافة أعمدة المصادقة الثنائية (Google Authenticator) لجدول المستخدمين
-- شغل هذا الملف في pgAdmin 4

-- إضافة عمود السر الرئيسي
ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_secret VARCHAR(255);

-- إضافة عمود السر المؤقت (أثناء الإعداد)
ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_temp_secret VARCHAR(255);

-- إضافة عمود حالة التفعيل
ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_enabled BOOLEAN DEFAULT false;

-- إضافة عمود رموز الاسترداد
ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_backup_codes TEXT;

-- التحقق من الإضافة
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'users' 
AND column_name LIKE 'totp%';
