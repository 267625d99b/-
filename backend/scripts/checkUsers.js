const { pool } = require('../config/database');

async function checkUsers() {
  try {
    const [users] = await pool.query('SELECT username, email, role FROM users');
    
    console.log('📋 المستخدمين في قاعدة البيانات:');
    console.log('');
    
    users.forEach(user => {
      console.log(`✅ اسم المستخدم: ${user.username}`);
      console.log(`   البريد: ${user.email}`);
      console.log(`   الدور: ${user.role}`);
      console.log('');
    });
    
    process.exit(0);
  } catch (error) {
    console.error('❌ خطأ:', error);
    process.exit(1);
  }
}

checkUsers();
