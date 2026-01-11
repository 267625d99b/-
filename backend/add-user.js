const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'fleet_management',
  user: 'postgres',
  password: 'Aa123456'
});

async function addUser() {
  try {
    const hash = await bcrypt.hash('@Aa123456', 10);
    
    // حذف المستخدم القديم وإضافته من جديد
    await pool.query('DELETE FROM users WHERE username = $1', ['2414239299']);
    
    await pool.query(`
      INSERT INTO users (username, password, role, name) 
      VALUES ($1, $2, $3, $4)
    `, ['2414239299', hash, 'admin', 'مدير النظام']);
    
    console.log('✅ تم إضافة المستخدم بنجاح');
    console.log('اسم المستخدم: 2414239299');
    console.log('كلمة المرور: @Aa123456');
  } catch (error) {
    console.error('خطأ:', error.message);
  } finally {
    pool.end();
  }
}

addUser();
