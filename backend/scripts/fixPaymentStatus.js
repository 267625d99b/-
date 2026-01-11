const mysql = require('mysql2/promise');

async function fixPayments() {
  const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'driver_management'
  });

  try {
    // تحديث المدفوعات ذات الحالة الفارغة إلى paid
    const [result] = await pool.query(`
      UPDATE payments 
      SET status = 'paid' 
      WHERE status = '' OR status IS NULL
    `);
    
    console.log('Updated rows:', result.affectedRows);
    
    // عرض الإحصائيات الجديدة
    const [rows] = await pool.query('SELECT status, COUNT(*) as count, SUM(amount) as total FROM payments GROUP BY status');
    console.log('\nNew Payment Status Summary:');
    console.log(JSON.stringify(rows, null, 2));
  } catch (e) {
    console.error('Error:', e.message);
  } finally {
    await pool.end();
  }
}

fixPayments();
