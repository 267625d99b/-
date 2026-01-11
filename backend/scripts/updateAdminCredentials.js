const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');

async function updateAdminCredentials() {
  try {
    console.log('🔄 جاري تحديث بيانات المستخدم...');
    
    const newUsername = '2414239299';
    const newPassword = 'Aa123456@';
    
    // تشفير كلمة المرور
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    // تحديث المستخدم admin
    const [result] = await pool.query(
      'UPDATE users SET username = ?, password = ? WHERE username = "admin"',
      [newUsername, hashedPassword]
    );
    
    if (result.affectedRows > 0) {
      console.log('✅ تم تحديث بيانات المستخدم بنجاح!');
      console.log('');
      console.log('📝 بيانات الدخول الجديدة:');
      console.log('   اسم المستخدم:', newUsername);
      console.log('   كلمة المرور:', newPassword);
      console.log('');
    } else {
      console.log('⚠️  لم يتم العثور على المستخدم admin');
      console.log('💡 سيتم إنشاء مستخدم جديد...');
      
      // إنشاء مستخدم جديد
      await pool.query(
        'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
        [newUsername, 'admin@example.com', hashedPassword, 'admin']
      );
      
      console.log('✅ تم إنشاء المستخدم الجديد بنجاح!');
      console.log('');
      console.log('📝 بيانات الدخول:');
      console.log('   اسم المستخدم:', newUsername);
      console.log('   كلمة المرور:', newPassword);
      console.log('');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ خطأ في تحديث بيانات المستخدم:', error);
    process.exit(1);
  }
}

updateAdminCredentials();
