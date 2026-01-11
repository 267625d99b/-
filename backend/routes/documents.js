/**
 * Documents Routes - مسارات المستندات
 * رفع وإدارة مستندات السائقين والمركبات
 */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { query } = require('../config/database-pg');
// Auth middleware
const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-here';

const auth = (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: 'غير مصرح' });
    }
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ message: 'جلسة غير صالحة' });
  }
};

// إعداد مجلد التخزين
const uploadDir = path.join(__dirname, '../../uploads/documents');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// إعداد Multer للرفع
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const entityDir = path.join(uploadDir, req.params.entityType, req.params.entityId);
    if (!fs.existsSync(entityDir)) {
      fs.mkdirSync(entityDir, { recursive: true });
    }
    cb(null, entityDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `${req.body.document_type || 'doc'}-${uniqueSuffix}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    'application/pdf',
    'image/jpeg', 'image/jpg', 'image/png', 'image/gif',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('نوع الملف غير مدعوم'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});


// جلب مستندات كيان معين
router.get('/:entityType/:entityId', auth, async (req, res) => {
  try {
    const { entityType, entityId } = req.params;
    
    const result = await query(`
      SELECT * FROM documents 
      WHERE entity_type = $1 AND entity_id = $2
      ORDER BY created_at DESC
    `, [entityType, entityId]);
    
    res.json(result.rows);
  } catch (error) {
    console.error('خطأ في جلب المستندات:', error);
    res.status(500).json({ message: 'خطأ في جلب المستندات', error: error.message });
  }
});

// رفع مستند جديد
router.post('/:entityType/:entityId/upload', auth, upload.single('file'), async (req, res) => {
  try {
    const { entityType, entityId } = req.params;
    const { document_type, document_name, document_number, issue_date, expiry_date, issuing_authority, notes } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ message: 'لم يتم رفع ملف' });
    }

    const fileUrl = `/uploads/documents/${entityType}/${entityId}/${req.file.filename}`;
    
    const result = await query(`
      INSERT INTO documents (
        entity_type, entity_id, document_type, document_name, document_number,
        issue_date, expiry_date, issuing_authority, notes,
        file_url, file_name, file_type, file_size, uploaded_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      RETURNING *
    `, [
      entityType, entityId, document_type, document_name || document_type, document_number,
      issue_date || null, expiry_date || null, issuing_authority, notes,
      fileUrl, req.file.originalname, req.file.mimetype, req.file.size, req.user.id
    ]);

    res.status(201).json({ message: 'تم رفع المستند بنجاح', document: result.rows[0] });
  } catch (error) {
    console.error('خطأ في رفع المستند:', error);
    res.status(500).json({ message: 'خطأ في رفع المستند', error: error.message });
  }
});

// حذف مستند
router.delete('/:entityType/:docId', auth, async (req, res) => {
  try {
    const { entityType, docId } = req.params;
    
    // جلب معلومات المستند
    const doc = await query('SELECT * FROM documents WHERE id = $1', [docId]);
    if (doc.rows.length === 0) {
      return res.status(404).json({ message: 'المستند غير موجود' });
    }

    // حذف الملف من القرص
    const filePath = path.join(__dirname, '../..', doc.rows[0].file_url);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // حذف من قاعدة البيانات
    await query('DELETE FROM documents WHERE id = $1', [docId]);

    res.json({ message: 'تم حذف المستند بنجاح' });
  } catch (error) {
    console.error('خطأ في حذف المستند:', error);
    res.status(500).json({ message: 'خطأ في حذف المستند', error: error.message });
  }
});

// تحديث مستند
router.put('/:entityType/:docId', auth, async (req, res) => {
  try {
    const { docId } = req.params;
    const { document_name, document_number, issue_date, expiry_date, issuing_authority, notes } = req.body;

    await query(`
      UPDATE documents SET
        document_name = COALESCE($1, document_name),
        document_number = COALESCE($2, document_number),
        issue_date = COALESCE($3, issue_date),
        expiry_date = COALESCE($4, expiry_date),
        issuing_authority = COALESCE($5, issuing_authority),
        notes = COALESCE($6, notes),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $7
    `, [document_name, document_number, issue_date, expiry_date, issuing_authority, notes, docId]);

    res.json({ message: 'تم تحديث المستند بنجاح' });
  } catch (error) {
    console.error('خطأ في تحديث المستند:', error);
    res.status(500).json({ message: 'خطأ في تحديث المستند', error: error.message });
  }
});

module.exports = router;
