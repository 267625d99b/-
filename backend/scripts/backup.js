const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const createBackup = async () => {
  let connection;
  
  try {
    console.log('🔄 جاري إنشاء نسخة احتياطية...');
    
    // الاتصال بقاعدة البيانات
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'driver_management',
      port: process.env.DB_PORT || 3306
    });

    // إنشاء مجلد النسخ الاحتياطية إذا لم يكن موجوداً
    const backupDir = path.join(__dirname, '../backups');
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    // اسم الملف مع التاريخ والوقت
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    const backupFile = path.join(backupDir, `backup_${timestamp}.sql`);
    
    let sqlDump = `-- نسخة احتياطية لقاعدة البيانات\n`;
    sqlDump += `-- التاريخ: ${new Date().toLocaleString('ar-SA')}\n`;
    sqlDump += `-- قاعدة البيانات: ${process.env.DB_NAME || 'driver_management'}\n\n`;
    sqlDump += `SET FOREIGN_KEY_CHECKS=0;\n\n`;

    // قائمة الجداول
    const tables = [
      'users',
      'drivers', 
      'vehicles',
      'payments',
      'debts',
      'debt_installments',
      'ownership_vehicles',
      'ownership_installments',
      'notifications'
    ];

    // نسخ كل جدول
    for (const table of tables) {
      console.log(`📋 نسخ جدول: ${table}`);
      
      // الحصول على بنية الجدول
      const [createTable] = await connection.query(`SHOW CREATE TABLE ${table}`);
      sqlDump += `-- جدول: ${table}\n`;
      sqlDump += `DROP TABLE IF EXISTS \`${table}\`;\n`;
      sqlDump += `${createTable[0]['Create Table']};\n\n`;
      
      // الحصول على البيانات
      const [rows] = await connection.query(`SELECT * FROM ${table}`);
      
      if (rows.length > 0) {
        sqlDump += `-- بيانات جدول: ${table}\n`;
        sqlDump += `INSERT INTO \`${table}\` VALUES\n`;
        
        const values = rows.map(row => {
          const rowValues = Object.values(row).map(val => {
            if (val === null) return 'NULL';
            if (typeof val === 'string') return `'${val.replace(/'/g, "''")}'`;
            if (val instanceof Date) return `'${val.toISOString().slice(0, 19).replace('T', ' ')}'`;
            return val;
          });
          return `(${rowValues.join(', ')})`;
        });
        
        sqlDump += values.join(',\n');
        sqlDump += ';\n\n';
      }
    }

    sqlDump += `SET FOREIGN_KEY_CHECKS=1;\n`;

    // حفظ الملف
    fs.writeFileSync(backupFile, sqlDump, 'utf8');
    
    // حساب حجم الملف
    const stats = fs.statSync(backupFile);
    const fileSizeInMB = (stats.size / (1024 * 1024)).toFixed(2);
    
    console.log('✅ تم إنشاء النسخة الاحتياطية بنجاح!');
    console.log(`📁 الملف: ${backupFile}`);
    console.log(`📊 الحجم: ${fileSizeInMB} MB`);
    console.log(`📅 التاريخ: ${new Date().toLocaleString('ar-SA')}`);
    
    // حذف النسخ القديمة (الاحتفاظ بآخر 10 نسخ)
    const files = fs.readdirSync(backupDir)
      .filter(f => f.startsWith('backup_') && f.endsWith('.sql'))
      .map(f => ({
        name: f,
        path: path.join(backupDir, f),
        time: fs.statSync(path.join(backupDir, f)).mtime.getTime()
      }))
      .sort((a, b) => b.time - a.time);
    
    if (files.length > 10) {
      console.log('\n🗑️  حذف النسخ القديمة...');
      files.slice(10).forEach(file => {
        fs.unlinkSync(file.path);
        console.log(`   حذف: ${file.name}`);
      });
    }
    
    return backupFile;
    
  } catch (error) {
    console.error('❌ خطأ في إنشاء النسخة الاحتياطية:', error.message);
    throw error;
  } finally {
    if (connection) {
      await connection.end();
    }
  }
};

// تشغيل النسخ الاحتياطي
if (require.main === module) {
  createBackup()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { createBackup };
