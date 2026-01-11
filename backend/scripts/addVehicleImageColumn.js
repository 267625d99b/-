const mysql = require('mysql2/promise');
require('dotenv').config();

(async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'driver_management'
  });
  
  console.log('🔄 جاري إضافة حقول إضافية...');
  
  try {
    await connection.query(`ALTER TABLE vehicles ADD COLUMN color VARCHAR(50)`);
    console.log('✅ تم إضافة حقل color');
  } catch (e) {
    if (e.code === 'ER_DUP_FIELDNAME') console.log('⏭️ حقل color موجود');
    else console.log('⚠️', e.message);
  }
  
  try {
    await connection.query(`ALTER TABLE vehicles ADD COLUMN image MEDIUMTEXT`);
    console.log('✅ تم إضافة حقل image');
  } catch (e) {
    if (e.code === 'ER_DUP_FIELDNAME') console.log('⏭️ حقل image موجود');
    else console.log('⚠️', e.message);
  }
  
  await connection.end();
  console.log('🎉 تم!');
})();
