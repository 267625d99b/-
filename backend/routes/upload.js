const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { auth } = require('../middleware/auth');

const router = express.Router();

// إنشاء مجلد uploads إذا لم يكن موجوداً
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// إعداد multer للتخزين
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const type = req.body.type || 'general';
    const typeDir = path.join(uploadsDir, type);
    
    if (!fs.existsSync(typeDir)) {
      fs.mkdirSync(typeDir, { recursive: true });
    }
    
    cb(null, typeDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  }
});

// فلتر أنواع الملفات المسموحة
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|xls|xlsx/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('نوع الملف غير مسموح! الأنواع المسموحة: صور (jpg, png, gif) أو مستندات (pdf, doc, xls)'));
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB
  },
  fileFilter: fileFilter
});

// رفع ملف واحد
router.post('/single', auth, upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'لم يتم رفع أي ملف' });
    }

    const fileUrl = `/uploads/${req.body.type || 'general'}/${req.file.filename}`;
    
    res.json({
      message: 'تم رفع الملف بنجاح',
      file: {
        filename: req.file.filename,
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        url: fileUrl,
        path: req.file.path
      }
    });
  } catch (error) {
    console.error('خطأ في رفع الملف:', error);
    res.status(500).json({ message: 'حدث خطأ في رفع الملف' });
  }
});

// رفع عدة ملفات
router.post('/multiple', auth, upload.array('files', 10), (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'لم يتم رفع أي ملفات' });
    }

    const files = req.files.map(file => ({
      filename: file.filename,
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      url: `/uploads/${req.body.type || 'general'}/${file.filename}`,
      path: file.path
    }));

    res.json({
      message: 'تم رفع الملفات بنجاح',
      files: files,
      count: files.length
    });
  } catch (error) {
    console.error('خطأ في رفع الملفات:', error);
    res.status(500).json({ message: 'حدث خطأ في رفع الملفات' });
  }
});

// حذف ملف
router.delete('/:type/:filename', auth, (req, res) => {
  try {
    const { type, filename } = req.params;
    const filePath = path.join(uploadsDir, type, filename);

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      res.json({ message: 'تم حذف الملف بنجاح' });
    } else {
      res.status(404).json({ message: 'الملف غير موجود' });
    }
  } catch (error) {
    console.error('خطأ في حذف الملف:', error);
    res.status(500).json({ message: 'حدث خطأ في حذف الملف' });
  }
});

// معالجة أخطاء multer
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'حجم الملف كبير جداً! الحد الأقصى 5MB' });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ message: 'عدد الملفات كبير جداً! الحد الأقصى 10 ملفات' });
    }
  }
  
  res.status(400).json({ message: error.message });
});

module.exports = router;
