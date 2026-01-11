const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'fleet_management',
  user: 'postgres',
  password: 'Aa123456'
});

async function checkTOTP() {
  try {
    const result = await pool.query('SELECT id, username, name, totp_enabled, totp_secret IS NOT NULL as has_secret FROM users');
    console.log('حالة المصادقة الثنائية للمستخدمين:');
    console.table(result.rows);
  } catch (error) {
    console.error('خطأ:', error.message);
  } finally {
    pool.end();
  }
}

checkTOTP();
