const mysql = require('mysql2/promise');
require('dotenv').config();

(async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'driver_management'
  });
  
  console.log('🔧 إضافة عمود avatar لجدول users...');
  
  try {
    await connection.query('ALTER TABLE users ADD COLUMN avatar LONGTEXT');
    console.log('✅ تم إضافة عمود avatar بنجاح');
  } catch (e) {
    if (e.code === 'ER_DUP_FIELDNAME') {
      console.log('⏭️ العمود موجود مسبقاً');
    } else {
      console.log('❌ خطأ:', e.message);
    }
  }
  
  await connection.end();
})();
