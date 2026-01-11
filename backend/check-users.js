const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'fleet_management',
  user: 'postgres',
  password: 'Aa123456'
});

async function checkUsers() {
  try {
    const result = await pool.query('SELECT id, username, name, role FROM users');
    console.log('المستخدمين الموجودين:');
    console.table(result.rows);
  } catch (error) {
    console.error('خطأ:', error.message);
  } finally {
    pool.end();
  }
}

checkUsers();
