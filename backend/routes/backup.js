const express = require('express');
const { createBackup } = require('../scripts/backup');
const { listBackups } = require('../scripts/restore');
const { auth } = require('../middleware/auth');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// إنشاء نسخة احتياطية
router.post('/create', auth, async (req, res) => {
  try {
    // التحقق من صلاحيات المستخدم (admin فقط)
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'غير مصرح لك بهذه العملية' });
    }
    
    const backupFile = await createBackup();
    const fileName = path.basename(backupFile);
    const stats = fs.statSync(backupFile);
    
    res.json({
      message: 'تم إنشاء النسخة الاحتياطية بنجاح',
      file: fileName,
      size: (stats.size / (1024 * 1024)).toFixed(2) + ' MB',
      date: new Date().toISOString()
    });
  } catch (error) {
    console.error('خطأ في إنشاء النسخة الاحتياطية:', error);
    res.status(500).json({ message: 'حدث خطأ في إنشاء النسخة الاحتياطية' });
  }
});

// قائمة النسخ الاحتياطية
router.get('/list', auth, async (req, res) => {
  try {
    // التحقق من صلاحيات المستخدم (admin فقط)
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'غير مصرح لك بهذه العملية' });
    }
    
    const backups = listBackups();
    res.json(backups);
  } catch (error) {
    console.error('خطأ في جلب النسخ الاحتياطية:', error);
    res.status(500).json({ message: 'حدث خطأ في جلب النسخ الاحتياطية' });
  }
});

// تحميل نسخة احتياطية
router.get('/download/:filename', auth, async (req, res) => {
  try {
    // التحقق من صلاحيات المستخدم (admin فقط)
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'غير مصرح لك بهذه العملية' });
    }
    
    const { filename } = req.params;
    const backupFile = path.join(__dirname, '../backups', filename);
    
    // التحقق من وجود الملف
    if (!fs.existsSync(backupFile)) {
      return res.status(404).json({ message: 'الملف غير موجود' });
    }
    
    // التحقق من أن الملف نسخة احتياطية صحيحة
    if (!filename.startsWith('backup_') || !filename.endsWith('.sql')) {
      return res.status(400).json({ message: 'ملف غير صالح' });
    }
    
    res.download(backupFile);
  } catch (error) {
    console.error('خطأ في تحميل النسخة الاحتياطية:', error);
    res.status(500).json({ message: 'حدث خطأ في تحميل النسخة الاحتياطية' });
  }
});

// حذف نسخة احتياطية
router.delete('/:filename', auth, async (req, res) => {
  try {
    // التحقق من صلاحيات المستخدم (admin فقط)
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'غير مصرح لك بهذه العملية' });
    }
    
    const { filename } = req.params;
    const backupFile = path.join(__dirname, '../backups', filename);
    
    // التحقق من وجود الملف
    if (!fs.existsSync(backupFile)) {
      return res.status(404).json({ message: 'الملف غير موجود' });
    }
    
    // التحقق من أن الملف نسخة احتياطية صحيحة
    if (!filename.startsWith('backup_') || !filename.endsWith('.sql')) {
      return res.status(400).json({ message: 'ملف غير صالح' });
    }
    
    fs.unlinkSync(backupFile);
    res.json({ message: 'تم حذف النسخة الاحتياطية بنجاح' });
  } catch (error) {
    console.error('خطأ في حذف النسخة الاحتياطية:', error);
    res.status(500).json({ message: 'حدث خطأ في حذف النسخة الاحتياطية' });
  }
});

module.exports = router;
