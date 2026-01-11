const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const addCustomUser = async () => {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'driver_management',
      port: process.env.DB_PORT || 3306
    });

    const username = '2414239299';
    const password = 'Aa123456@';
    const hashedPassword = await bcrypt.hash(password, 10);

    // حذف المستخدم إذا كان موجوداً
    await connection.query('DELETE FROM users WHERE username = ?', [username]);

    // إضافة المستخدم الجديد
    await connection.query(
      'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
      [username, `${username}@admin.com`, hashedPassword, 'admin']
    );

    console.log('✅ تم إضافة المستخدم بنجاح!');
    console.log(`   اسم المستخدم: ${username}`);
    console.log(`   كلمة المرور: ${password}`);

  } catch (error) {
    console.error('❌ خطأ:', error.message);
  } finally {
    if (connection) await connection.end();
  }
};

addCustomUser();
