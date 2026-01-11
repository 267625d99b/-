const mysql = require('mysql2/promise');
require('dotenv').config();

(async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'driver_management'
  });
  
  const [result] = await connection.query('SELECT status, COUNT(*) as count, SUM(amount) as total FROM payments GROUP BY status');
  console.log('حالات المدفوعات:');
  console.log(JSON.stringify(result, null, 2));
  
  await connection.end();
})();
