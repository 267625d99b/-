const mysql = require('mysql2/promise');
require('dotenv').config();

(async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'driver_management'
  });
  
  console.log('🔍 فحص جدول users...\n');
  
  const [columns] = await connection.query('DESCRIBE users');
  console.log('الأعمدة الموجودة:');
  columns.forEach(col => console.log(`  - ${col.Field} (${col.Type})`));
  
  // التحقق من وجود عمود avatar
  const hasAvatar = columns.some(col => col.Field === 'avatar');
  if (!hasAvatar) {
    console.log('\n⚠️ عمود avatar غير موجود! جاري إضافته...');
    await connection.query('ALTER TABLE users ADD COLUMN avatar LONGTEXT');
    console.log('✅ تم إضافة عمود avatar');
  } else {
    console.log('\n✅ عمود avatar موجود');
  }
  
  await connection.end();
})();
