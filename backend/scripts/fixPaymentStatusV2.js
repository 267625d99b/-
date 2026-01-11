const mysql = require('mysql2/promise');
require('dotenv').config();

(async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'driver_management'
  });
  
  console.log('🔄 جاري إصلاح جدول المدفوعات...');
  
  // أولاً: تغيير نوع الحقل ليشمل paid
  try {
    await connection.query("ALTER TABLE payments MODIFY COLUMN status ENUM('completed', 'pending', 'failed', 'paid', 'overdue') DEFAULT 'pending'");
    console.log('✅ تم تحديث نوع حقل status');
  } catch (e) {
    console.log('⚠️ تحذير:', e.message);
  }
  
  // ثانياً: تحديث المدفوعات ذات الحالة الفارغة
  const [result] = await connection.query("UPDATE payments SET status = 'paid' WHERE status = '' OR status IS NULL OR status = 'completed'");
  console.log(`✅ تم تحديث ${result.affectedRows} مدفوعة`);
  
  // التحقق من النتيجة
  const [check] = await connection.query('SELECT status, COUNT(*) as count, SUM(amount) as total FROM payments GROUP BY status');
  console.log('\nحالات المدفوعات بعد التحديث:');
  check.forEach(row => {
    console.log(`  ${row.status || '(فارغ)'}: ${row.count} مدفوعة - ${row.total} ر.س`);
  });
  
  await connection.end();
  console.log('\n🎉 تم!');
})();
