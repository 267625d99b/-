const mysql = require('mysql2/promise');
require('dotenv').config();

(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'driver_management'
  });
  
  const [rows] = await conn.query(`
    SELECT id, name, 
           CASE WHEN avatar IS NOT NULL AND avatar != '' THEN 'نعم' ELSE 'لا' END as has_avatar,
           LENGTH(avatar) as avatar_size
    FROM drivers 
    LIMIT 10
  `);
  
  console.log('فحص صور السائقين:');
  console.log('==================');
  rows.forEach(r => {
    console.log(`${r.id}. ${r.name} - صورة: ${r.has_avatar} - حجم: ${r.avatar_size || 0} bytes`);
  });
  
  await conn.end();
})();
