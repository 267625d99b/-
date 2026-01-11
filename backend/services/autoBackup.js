/**
 * نظام النسخ الاحتياطي التلقائي
 * يحمي بياناتك من الضياع بشكل كامل
 */

const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'data', 'database.sqlite');
const BACKUP_DIR = path.join(__dirname, '..', 'backups');
const MAX_BACKUPS = 50; // الاحتفاظ بآخر 50 نسخة

// إنشاء مجلد النسخ الاحتياطية
if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

// إنشاء نسخة احتياطية
const createBackup = (type = 'auto') => {
  try {
    if (!fs.existsSync(DB_PATH)) {
      console.log('⚠️ قاعدة البيانات غير موجودة بعد');
      return null;
    }

    const now = new Date();
    const timestamp = now.toISOString().replace(/[:.]/g, '-');
    const backupName = `backup_${type}_${timestamp}.sqlite`;
    const backupPath = path.join(BACKUP_DIR, backupName);

    // نسخ الملف
    fs.copyFileSync(DB_PATH, backupPath);
    
    console.log(`✅ تم إنشاء نسخة احتياطية: ${backupName}`);
    
    // حذف النسخ القديمة
    cleanOldBackups();
    
    return backupPath;
  } catch (error) {
    console.error('❌ خطأ في النسخ الاحتياطي:', error.message);
    return null;
  }
};

// حذف النسخ القديمة
const cleanOldBackups = () => {
  try {
    const files = fs.readdirSync(BACKUP_DIR)
      .filter(f => f.endsWith('.sqlite'))
      .map(f => ({
        name: f,
        path: path.join(BACKUP_DIR, f),
        time: fs.statSync(path.join(BACKUP_DIR, f)).mtime.getTime()
      }))
      .sort((a, b) => b.time - a.time);

    // حذف النسخ الزائدة
    if (files.length > MAX_BACKUPS) {
      files.slice(MAX_BACKUPS).forEach(f => {
        fs.unlinkSync(f.path);
        console.log(`🗑️ تم حذف نسخة قديمة: ${f.name}`);
      });
    }
  } catch (error) {
    console.error('خطأ في تنظيف النسخ:', error.message);
  }
};

// استعادة من نسخة احتياطية
const restoreBackup = (backupName) => {
  try {
    const backupPath = path.join(BACKUP_DIR, backupName);
    
    if (!fs.existsSync(backupPath)) {
      throw new Error('النسخة الاحتياطية غير موجودة');
    }

    // إنشاء نسخة من الحالي قبل الاستعادة
    createBackup('before_restore');
    
    // استعادة
    fs.copyFileSync(backupPath, DB_PATH);
    
    console.log(`✅ تم استعادة النسخة: ${backupName}`);
    return true;
  } catch (error) {
    console.error('❌ خطأ في الاستعادة:', error.message);
    return false;
  }
};

// قائمة النسخ الاحتياطية
const listBackups = () => {
  try {
    if (!fs.existsSync(BACKUP_DIR)) return [];
    
    return fs.readdirSync(BACKUP_DIR)
      .filter(f => f.endsWith('.sqlite'))
      .map(f => {
        const stats = fs.statSync(path.join(BACKUP_DIR, f));
        return {
          name: f,
          size: (stats.size / 1024 / 1024).toFixed(2) + ' MB',
          date: stats.mtime.toLocaleString('ar-SA')
        };
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  } catch (error) {
    return [];
  }
};

module.exports = { createBackup, restoreBackup, listBackups, cleanOldBackups };
