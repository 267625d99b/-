const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const restoreBackup = async (backupFile) => {
  let connection;
  
  try {
    console.log('🔄 جاري استعادة النسخة الاحتياطية...');
    
    // التحقق من وجود الملف
    if (!fs.existsSync(backupFile)) {
      throw new Error(`الملف غير موجود: ${backupFile}`);
    }
    
    // قراءة محتوى الملف
    const sqlContent = fs.readFileSync(backupFile, 'utf8');
    
    // الاتصال بقاعدة البيانات
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'driver_management',
      port: process.env.DB_PORT || 3306,
      multipleStatements: true
    });

    console.log('📋 تنفيذ استعلامات SQL...');
    
    // تنفيذ الاستعلامات
    await connection.query(sqlContent);
    
    console.log('✅ تم استعادة النسخة الاحتياطية بنجاح!');
    console.log(`📁 الملف: ${backupFile}`);
    console.log(`📅 التاريخ: ${new Date().toLocaleString('ar-SA')}`);
    
  } catch (error) {
    console.error('❌ خطأ في استعادة النسخة الاحتياطية:', error.message);
    throw error;
  } finally {
    if (connection) {
      await connection.end();
    }
  }
};

// قائمة النسخ الاحتياطية المتاحة
const listBackups = () => {
  const backupDir = path.join(__dirname, '../backups');
  
  if (!fs.existsSync(backupDir)) {
    console.log('⚠️  لا توجد نسخ احتياطية');
    return [];
  }
  
  const files = fs.readdirSync(backupDir)
    .filter(f => f.startsWith('backup_') && f.endsWith('.sql'))
    .map(f => {
      const filePath = path.join(backupDir, f);
      const stats = fs.statSync(filePath);
      return {
        name: f,
        path: filePath,
        size: (stats.size / (1024 * 1024)).toFixed(2) + ' MB',
        date: stats.mtime.toLocaleString('ar-SA')
      };
    })
    .sort((a, b) => fs.statSync(b.path).mtime - fs.statSync(a.path).mtime);
  
  return files;
};

// عرض قائمة النسخ الاحتياطية
const showBackups = () => {
  console.log('\n📋 النسخ الاحتياطية المتاحة:\n');
  const backups = listBackups();
  
  if (backups.length === 0) {
    console.log('⚠️  لا توجد نسخ احتياطية');
    return;
  }
  
  backups.forEach((backup, index) => {
    console.log(`${index + 1}. ${backup.name}`);
    console.log(`   الحجم: ${backup.size}`);
    console.log(`   التاريخ: ${backup.date}\n`);
  });
};

// تشغيل الاستعادة
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args[0] === 'list') {
    showBackups();
    process.exit(0);
  }
  
  if (!args[0]) {
    console.log('❌ الرجاء تحديد ملف النسخة الاحتياطية');
    console.log('\nالاستخدام:');
    console.log('  npm run restore <backup-file>');
    console.log('  npm run restore list  (لعرض النسخ المتاحة)');
    console.log('\nمثال:');
    console.log('  npm run restore backups/backup_2024-01-15T10-30-00.sql');
    process.exit(1);
  }
  
  const backupFile = path.isAbsolute(args[0]) 
    ? args[0] 
    : path.join(__dirname, '..', args[0]);
  
  restoreBackup(backupFile)
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { restoreBackup, listBackups };
