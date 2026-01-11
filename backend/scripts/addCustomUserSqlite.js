const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'data', 'database.sqlite');
const db = new Database(dbPath);

// بيانات المستخدم الجديد
const username = '2414239299';
const password = 'Aa123456@';
const hashedPassword = bcrypt.hashSync(password, 10);

try {
  // حذف المستخدم إذا كان موجود
  db.prepare('DELETE FROM users WHERE username = ?').run(username);
  
  // إضافة المستخدم الجديد
  db.prepare('INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)').run(
    username,
    'admin@company.com',
    hashedPassword,
    'admin'
  );
  
  console.log('✅ تم إضافة المستخدم بنجاح!');
  console.log('📝 بيانات الدخول:');
  console.log('   المستخدم: ' + username);
  console.log('   كلمة المرور: ' + password);
} catch (error) {
  console.error('❌ خطأ:', error.message);
}

db.close();
