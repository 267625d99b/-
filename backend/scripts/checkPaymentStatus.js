const mysql = require('mysql2/promise');

async function checkPayments() {
  const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'driver_management'
  });

  try {
    const [rows] = await pool.query('SELECT status, COUNT(*) as count, SUM(amount) as total FROM payments GROUP BY status');
    console.log('Payment Status Summary:');
    console.log(JSON.stringify(rows, null, 2));
  } catch (e) {
    console.error('Error:', e.message);
  } finally {
    await pool.end();
  }
}

checkPayments();
