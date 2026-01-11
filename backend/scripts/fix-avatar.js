/**
 * إصلاح صور السائقين - إضافة data: في البداية
 */
require('dotenv').config();
const { pool } = require('../config/database-pg');

async function fixAvatars() {
  const client = await pool.connect();
  
  try {
    console.log('🔧 إصلاح صور السائقين...');
    
    const result = await client.query(`
      UPDATE drivers 
      SET avatar = 'data:' || avatar 
      WHERE avatar IS NOT NULL 
        AND avatar NOT LIKE 'data:%' 
        AND avatar LIKE 'image/%'
    `);
    
    console.log(`✅ تم تحديث ${result.rowCount} صورة`);
    
  } catch (error) {
    console.error('❌ خطأ:', error.message);
  } finally {
    client.release();
    await pool.end();
  }
}

fixAvatars();
