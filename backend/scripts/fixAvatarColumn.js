const mysql = require('mysql2/promise');
require('dotenv').config();

(async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'driver_management'
  });
  
  console.log('🔧 إصلاح عمود avatar...\n');
  
  // عرض الأعمدة الحالية
  const [columns] = await connection.query('SHOW COLUMNS FROM users');
  console.log('الأعمدة الحالية:');
  columns.forEach(col => console.log(`  - ${col.Field}`));
  
  const hasAvatar = columns.some(col => col.Field === 'avatar');
  
  if (!hasAvatar) {
    console.log('\n⚠️ عمود avatar غير موجود! جاري إضافته...');
    await connection.query('ALTER TABLE users ADD COLUMN avatar LONGTEXT');
    console.log('✅ تم إضافة عمود avatar');
  } else {
    console.log('\n✅ عمود avatar موجود');
  }
  
  // اختبار الاستعلام
  console.log('\n🧪 اختبار الاستعلام...');
  try {
    const [result] = await connection.query('SELECT id, username, avatar FROM users LIMIT 1');
    console.log('✅ الاستعلام يعمل:', result);
  } catch (e) {
    console.log('❌ خطأ في الاستعلام:', e.message);
  }
  
  await connection.end();
})();
