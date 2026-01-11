const mysql = require('mysql2/promise');
require('dotenv').config();

const clearAllData = async () => {
  let connection;
  
  try {
    console.log('🔄 جاري الاتصال بقاعدة البيانات...');
    
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'taxi_system',
      port: process.env.DB_PORT || 3306
    });

    console.log('✅ تم الاتصال بقاعدة البيانات\n');

    // حذف جميع البيانات من الجداول
    console.log('🗑️  جاري حذف جميع البيانات...\n');

    // حذف البيانات بالترتيب الصحيح (بسبب Foreign Keys)
    const tables = [
      'debt_installments',
      'ownership_installments',
      'trips',
      'notifications',
      'ownership_vehicles',
      'debts',
      'payments',
      'vehicles',
      'drivers'
    ];

    for (const table of tables) {
      try {
        await connection.query(`DELETE FROM ${table}`);
        console.log(`✅ تم حذف البيانات من جدول: ${table}`);
      } catch (error) {
        console.log(`⚠️  تخطي جدول: ${table} (${error.message})`);
      }
    }

    // إعادة تعيين AUTO_INCREMENT
    console.log('\n🔄 جاري إعادة تعيين AUTO_INCREMENT...\n');
    
    for (const table of tables) {
      try {
        await connection.query(`ALTER TABLE ${table} AUTO_INCREMENT = 1`);
        console.log(`✅ تم إعادة تعيين AUTO_INCREMENT لجدول: ${table}`);
      } catch (error) {
        console.log(`⚠️  تخطي جدول: ${table}`);
      }
    }

    console.log('\n✅ تم حذف جميع البيانات التجريبية بنجاح!');
    console.log('📝 ملاحظة: تم الاحتفاظ بالمستخدم الافتراضي (admin)');
    console.log('\n🎉 النظام الآن جديد وجاهز للاستخدام!\n');

  } catch (error) {
    console.error('❌ خطأ:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
};

// تشغيل السكريبت
clearAllData();
