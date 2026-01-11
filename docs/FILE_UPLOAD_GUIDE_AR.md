# 📤 دليل نظام رفع المستندات والصور

## ✅ تم إضافة نظام رفع الملفات!

---

## 🎯 المميزات:

### Backend:
- ✅ رفع ملف واحد
- ✅ رفع عدة ملفات (حتى 10)
- ✅ حذف الملفات
- ✅ فلترة أنواع الملفات
- ✅ حد أقصى للحجم (5MB)
- ✅ تنظيم الملفات حسب النوع

### Frontend:
- ✅ مكون FileUpload قابل لإعادة الاستخدام
- ✅ واجهة سحب وإفلات
- ✅ معاينة الملفات
- ✅ عرض حجم الملف
- ✅ إزالة الملفات قبل الرفع

---

## 📋 الأنواع المسموحة:

### الصور:
- ✅ JPG / JPEG
- ✅ PNG
- ✅ GIF

### المستندات:
- ✅ PDF
- ✅ DOC / DOCX
- ✅ XLS / XLSX

---

## 🚀 كيفية الاستخدام:

### 1. في أي صفحة، استورد المكون:
```javascript
import FileUpload from '../components/common/FileUpload';
```

### 2. استخدم المكون:
```javascript
<FileUpload
  type="drivers"  // نوع الملف: drivers, vehicles, documents, etc.
  multiple={false}  // رفع ملف واحد أو عدة ملفات
  onUploadSuccess={(file) => {
    console.log('تم رفع الملف:', file);
    // احفظ رابط الملف في قاعدة البيانات
  }}
/>
```

---

## 📡 API Endpoints:

### 1. رفع ملف واحد:
```http
POST /api/upload/single
Content-Type: multipart/form-data
Authorization: Bearer {token}

Body:
- file: (file)
- type: "drivers" (optional)
```

**Response:**
```json
{
  "message": "تم رفع الملف بنجاح",
  "file": {
    "filename": "file-1234567890.jpg",
    "originalname": "photo.jpg",
    "mimetype": "image/jpeg",
    "size": 123456,
    "url": "/uploads/drivers/file-1234567890.jpg",
    "path": "uploads/drivers/file-1234567890.jpg"
  }
}
```

### 2. رفع عدة ملفات:
```http
POST /api/upload/multiple
Content-Type: multipart/form-data
Authorization: Bearer {token}

Body:
- files: (files array)
- type: "documents" (optional)
```

**Response:**
```json
{
  "message": "تم رفع الملفات بنجاح",
  "files": [...],
  "count": 3
}
```

### 3. حذف ملف:
```http
DELETE /api/upload/{type}/{filename}
Authorization: Bearer {token}
```

---

## 💡 أمثلة الاستخدام:

### مثال 1: رفع صورة السائق
```javascript
<FileUpload
  type="drivers"
  accept="image/*"
  onUploadSuccess={(file) => {
    // احفظ رابط الصورة مع بيانات السائق
    setDriverData({
      ...driverData,
      photo: file.url
    });
  }}
/>
```

### مثال 2: رفع مستندات المركبة
```javascript
<FileUpload
  type="vehicles"
  multiple={true}
  accept=".pdf,.doc,.docx"
  onUploadSuccess={(files) => {
    // احفظ روابط المستندات
    setVehicleDocuments(files.map(f => f.url));
  }}
/>
```

### مثال 3: رفع رخصة القيادة
```javascript
<FileUpload
  type="licenses"
  accept="image/*,.pdf"
  maxSize={2 * 1024 * 1024}  // 2MB
  onUploadSuccess={(file) => {
    setLicenseUrl(file.url);
  }}
/>
```

---

## 📁 هيكل المجلدات:

```
backend/
  uploads/
    drivers/        # صور السائقين
    vehicles/       # صور ومستندات المركبات
    licenses/       # رخص القيادة
    documents/      # مستندات عامة
    general/        # ملفات عامة
```

---

## 🔒 الأمان:

### ✅ موجود:
- ✅ التحقق من Token
- ✅ فلترة أنواع الملفات
- ✅ حد أقصى للحجم
- ✅ حد أقصى لعدد الملفات
- ✅ أسماء ملفات فريدة

### ⚠️ يمكن تحسينه:
- ⚠️ فحص الفيروسات
- ⚠️ ضغط الصور تلقائياً
- ⚠️ تحويل الصور لـ WebP
- ⚠️ إنشاء thumbnails

---

## 🎨 تخصيص المكون:

### Props المتاحة:
```javascript
<FileUpload
  type="drivers"              // نوع الملف (اختياري)
  multiple={false}            // رفع عدة ملفات (افتراضي: false)
  accept="image/*"            // أنواع الملفات المسموحة
  maxSize={5 * 1024 * 1024}  // الحد الأقصى للحجم (افتراضي: 5MB)
  onUploadSuccess={(file) => {}}  // دالة عند النجاح
/>
```

---

## 🐛 حل المشاكل:

### خطأ: "حجم الملف كبير جداً"
**الحل:** قلل حجم الملف أو غير `maxSize`

### خطأ: "نوع الملف غير مسموح"
**الحل:** تأكد من نوع الملف ضمن الأنواع المسموحة

### خطأ: "لم يتم رفع أي ملف"
**الحل:** تأكد من اختيار ملف قبل الضغط على "رفع"

---

## 📝 إضافة حقل صورة للسائق:

### 1. عدل DriverModal.jsx:
```javascript
import FileUpload from '../common/FileUpload';

// في النموذج:
<div>
  <label>صورة السائق</label>
  <FileUpload
    type="drivers"
    accept="image/*"
    onUploadSuccess={(file) => {
      setFormData({
        ...formData,
        photo: file.url
      });
    }}
  />
</div>
```

### 2. عدل قاعدة البيانات:
```sql
ALTER TABLE drivers ADD COLUMN photo VARCHAR(255);
```

### 3. عدل Backend route:
```javascript
const { name, phone, email, photo, ... } = req.body;
// أضف photo في INSERT query
```

---

## ✅ الخلاصة:

تم إضافة نظام رفع ملفات كامل:
- ✅ Backend API جاهز
- ✅ Frontend Component جاهز
- ✅ آمن ومحمي
- ✅ سهل الاستخدام
- ✅ قابل للتخصيص

**جاهز للاستخدام! 🎉**

---

*آخر تحديث: الآن*
*الحالة: جاهز ✅*
