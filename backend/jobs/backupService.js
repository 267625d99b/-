/**
 * Backup Service - خدمة النسخ الاحتياطي
 * إنشاء واستعادة وإدارة النسخ الاحتياطية
 */

const fs = require('fs');
const path = require('path');
const { pool, query } = require('../config/database-pg');

// مجلد النسخ الاحتياطية
const BACKUP_DIR = path.join(__dirname, '../backups');
const MAX_BACKUPS = 30; // الاحتفاظ بآخر 30 نسخة

// التأكد من وجود مجلد النسخ الاحتياطية
if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  console.log('📁 تم إنشاء مجلد النسخ الاحتياطية:', BACKUP_DIR);
}

/**
 * الجداول المطلوب نسخها احتياطياً
 */
const TABLES_TO_BACKUP = [
  'users',
  'drivers',
  'vehicles',
  'payments',
  'debts',
  'ownership_vehicles',
  'ownership_payments',
  'maintenance',
  'insurance',
  'licenses',
  'expenses',
  'contracts',
  'notifications',
  'accidents',
  'violations',
  'settings',
  'branding_settings',
  'system_settings',
  'report_templates',
  'scheduled_reports'
];

/**
 * إنشاء نسخة احتياطية
 */
async function createBackup(options = {}) {
  const {
    type = 'manual', // manual | auto | scheduled
    description = '',
    tables = TABLES_TO_BACKUP,
    createdBy = null
  } = options;

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupId = `backup_${timestamp}_${type}`;
  const backupPath = path.join(BACKUP_DIR, `${backupId}.json`);

  console.log(`📦 بدء إنشاء نسخة احتياطية: ${backupId}`);

  try {
    const backupData = {
      id: backupId,
      type,
      description,
      createdAt: new Date().toISOString(),
      createdBy,
      version: '1.0',
      database: 'postgresql',
      tables: {}
    };

    // نسخ كل جدول
    for (const table of tables) {
      try {
        const result = await query(`SELECT * FROM ${table}`);
        backupData.tables[table] = {
          count: result.rows.length,
          data: result.rows
        };
        console.log(`  ✓ ${table}: ${result.rows.length} سجل`);
      } catch (error) {
        console.log(`  ⚠ ${table}: الجدول غير موجود أو خطأ`);
        backupData.tables[table] = { count: 0, data: [], error: error.message };
      }
    }

    // حساب الإحصائيات
    backupData.stats = {
      totalTables: Object.keys(backupData.tables).length,
      totalRecords: Object.values(backupData.tables).reduce((sum, t) => sum + t.count, 0),
      successfulTables: Object.values(backupData.tables).filter(t => !t.error).length
    };

    // حفظ الملف
    fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2), 'utf8');

    // حساب حجم الملف
    const stats = fs.statSync(backupPath);
    backupData.fileSize = stats.size;
    backupData.fileSizeFormatted = formatFileSize(stats.size);

    console.log(`✅ تم إنشاء النسخة الاحتياطية: ${backupPath}`);
    console.log(`   الحجم: ${backupData.fileSizeFormatted}`);
    console.log(`   السجلات: ${backupData.stats.totalRecords}`);

    // تنظيف النسخ القديمة
    await cleanOldBackups();

    return {
      success: true,
      backup: {
        id: backupId,
        path: backupPath,
        ...backupData.stats,
        fileSize: backupData.fileSizeFormatted,
        createdAt: backupData.createdAt
      }
    };

  } catch (error) {
    console.error('❌ خطأ في إنشاء النسخة الاحتياطية:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * استعادة نسخة احتياطية
 */
async function restoreBackup(backupId, options = {}) {
  const {
    tables = null, // null = جميع الجداول
    clearExisting = true, // مسح البيانات الحالية قبل الاستعادة
    skipErrors = false
  } = options;

  const backupPath = path.join(BACKUP_DIR, `${backupId}.json`);

  if (!fs.existsSync(backupPath)) {
    return { success: false, error: 'النسخة الاحتياطية غير موجودة' };
  }

  console.log(`🔄 بدء استعادة النسخة الاحتياطية: ${backupId}`);

  try {
    const backupData = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
    const tablesToRestore = tables || Object.keys(backupData.tables);
    const results = { restored: [], failed: [], skipped: [] };

    for (const table of tablesToRestore) {
      if (!backupData.tables[table]) {
        results.skipped.push({ table, reason: 'غير موجود في النسخة' });
        continue;
      }

      const tableData = backupData.tables[table];
      if (tableData.error || tableData.count === 0) {
        results.skipped.push({ table, reason: 'لا توجد بيانات' });
        continue;
      }

      try {
        // مسح البيانات الحالية
        if (clearExisting) {
          await query(`DELETE FROM ${table}`);
        }

        // إدراج البيانات
        let insertedCount = 0;
        for (const row of tableData.data) {
          try {
            const columns = Object.keys(row);
            const values = Object.values(row);
            const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');
            
            await query(
              `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders}) ON CONFLICT DO NOTHING`,
              values
            );
            insertedCount++;
          } catch (rowError) {
            if (!skipErrors) throw rowError;
          }
        }

        results.restored.push({ table, count: insertedCount });
        console.log(`  ✓ ${table}: ${insertedCount} سجل`);

      } catch (tableError) {
        results.failed.push({ table, error: tableError.message });
        console.log(`  ✗ ${table}: ${tableError.message}`);
        if (!skipErrors) throw tableError;
      }
    }

    console.log(`✅ تمت الاستعادة: ${results.restored.length} جدول`);

    return {
      success: true,
      results,
      backupInfo: {
        id: backupData.id,
        createdAt: backupData.createdAt,
        type: backupData.type
      }
    };

  } catch (error) {
    console.error('❌ خطأ في استعادة النسخة الاحتياطية:', error);
    return { success: false, error: error.message };
  }
}

/**
 * جلب قائمة النسخ الاحتياطية
 */
function listBackups() {
  try {
    const files = fs.readdirSync(BACKUP_DIR)
      .filter(f => f.endsWith('.json'))
      .map(filename => {
        const filePath = path.join(BACKUP_DIR, filename);
        const stats = fs.statSync(filePath);
        
        // استخراج ID من اسم الملف
        const backupId = filename.replace('.json', '');
        
        // قراءة معلومات النسخة
        let backupInfo = { id: backupId };
        try {
          const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
          backupInfo = {
            id: data.id || backupId,
            type: data.type || 'manual',
            description: data.description || '',
            createdAt: data.createdAt || data.created_at || stats.mtime,
            createdBy: data.createdBy || data.created_by,
            stats: data.stats || {
              totalTables: data.tables ? Object.keys(data.tables).length : 0,
              totalRecords: data.tables ? Object.values(data.tables).reduce((sum, t) => sum + (Array.isArray(t) ? t.length : (t.count || 0)), 0) : 0
            }
          };
        } catch (e) {
          backupInfo = { id: backupId };
        }

        return {
          ...backupInfo,
          filename,
          fileSize: stats.size,
          fileSizeFormatted: formatFileSize(stats.size),
          modifiedAt: stats.mtime
        };
      })
      .sort((a, b) => new Date(b.createdAt || b.modifiedAt) - new Date(a.createdAt || a.modifiedAt));

    return { success: true, backups: files, total: files.length };

  } catch (error) {
    console.error('خطأ في جلب النسخ الاحتياطية:', error);
    return { success: false, error: error.message, backups: [] };
  }
}

/**
 * حذف نسخة احتياطية
 */
function deleteBackup(backupId) {
  const backupPath = path.join(BACKUP_DIR, `${backupId}.json`);

  if (!fs.existsSync(backupPath)) {
    return { success: false, error: 'النسخة الاحتياطية غير موجودة' };
  }

  try {
    fs.unlinkSync(backupPath);
    console.log(`🗑️ تم حذف النسخة الاحتياطية: ${backupId}`);
    return { success: true, message: 'تم حذف النسخة الاحتياطية' };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * تنظيف النسخ القديمة
 */
async function cleanOldBackups() {
  try {
    const { backups } = listBackups();
    
    if (backups.length > MAX_BACKUPS) {
      const toDelete = backups.slice(MAX_BACKUPS);
      
      for (const backup of toDelete) {
        // لا تحذف النسخ اليدوية
        if (backup.type !== 'manual') {
          deleteBackup(backup.id);
        }
      }
      
      console.log(`🧹 تم حذف ${toDelete.length} نسخة قديمة`);
    }
  } catch (error) {
    console.error('خطأ في تنظيف النسخ القديمة:', error);
  }
}

/**
 * تحميل نسخة احتياطية (للتصدير)
 */
function getBackupFile(backupId) {
  const backupPath = path.join(BACKUP_DIR, `${backupId}.json`);

  if (!fs.existsSync(backupPath)) {
    return null;
  }

  return {
    path: backupPath,
    filename: `${backupId}.json`,
    content: fs.readFileSync(backupPath, 'utf8')
  };
}

/**
 * رفع واستيراد نسخة احتياطية
 */
async function importBackup(backupContent, filename) {
  try {
    const backupData = JSON.parse(backupContent);
    
    // التحقق من صحة البيانات
    if (!backupData.tables || !backupData.id) {
      return { success: false, error: 'ملف النسخة الاحتياطية غير صالح' };
    }

    // حفظ الملف
    const newId = `imported_${Date.now()}`;
    const backupPath = path.join(BACKUP_DIR, `${newId}.json`);
    
    backupData.id = newId;
    backupData.importedAt = new Date().toISOString();
    backupData.originalFilename = filename;
    
    fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2), 'utf8');

    return {
      success: true,
      backupId: newId,
      message: 'تم استيراد النسخة الاحتياطية بنجاح'
    };

  } catch (error) {
    return { success: false, error: 'خطأ في قراءة ملف النسخة الاحتياطية' };
  }
}

/**
 * جدولة النسخ الاحتياطي التلقائي
 */
let autoBackupInterval = null;

function startAutoBackup(intervalHours = 24) {
  if (autoBackupInterval) {
    clearInterval(autoBackupInterval);
  }

  const intervalMs = intervalHours * 60 * 60 * 1000;

  autoBackupInterval = setInterval(async () => {
    console.log('⏰ بدء النسخ الاحتياطي التلقائي...');
    await createBackup({ type: 'auto', description: 'نسخة احتياطية تلقائية' });
  }, intervalMs);

  console.log(`🔄 تم تفعيل النسخ الاحتياطي التلقائي كل ${intervalHours} ساعة`);
}

function stopAutoBackup() {
  if (autoBackupInterval) {
    clearInterval(autoBackupInterval);
    autoBackupInterval = null;
    console.log('⏹️ تم إيقاف النسخ الاحتياطي التلقائي');
  }
}

/**
 * تنسيق حجم الملف
 */
function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * الحصول على إحصائيات النسخ الاحتياطي
 */
function getBackupStats() {
  const { backups } = listBackups();
  
  const totalSize = backups.reduce((sum, b) => sum + b.fileSize, 0);
  const autoBackups = backups.filter(b => b.type === 'auto').length;
  const manualBackups = backups.filter(b => b.type === 'manual').length;
  const lastBackup = backups[0];

  return {
    totalBackups: backups.length,
    autoBackups,
    manualBackups,
    totalSize: formatFileSize(totalSize),
    lastBackup: lastBackup ? {
      id: lastBackup.id,
      createdAt: lastBackup.createdAt,
      type: lastBackup.type
    } : null,
    autoBackupEnabled: autoBackupInterval !== null
  };
}

module.exports = {
  createBackup,
  restoreBackup,
  listBackups,
  deleteBackup,
  cleanOldBackups,
  getBackupFile,
  importBackup,
  startAutoBackup,
  stopAutoBackup,
  getBackupStats,
  BACKUP_DIR
};
