const mysql = require('mysql2/promise');
require('dotenv').config();

const checkData = async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: 'taxi_system',
    port: process.env.DB_PORT || 3306
  });

  const tables = ['drivers', 'vehicles', 'payments', 'debts', 'expenses', 'maintenance', 'ownership_vehicles', 'vehicle_insurance', 'driver_licenses', 'vehicle_licenses'];
  
  console.log('📊 إحصائيات قاعدة البيانات (taxi_system):');
  console.log('='.repeat(40));
  
  for (const table of tables) {
    try {
      const [rows] = await connection.query(`SELECT COUNT(*) as count FROM ${table}`);
      console.log(`   ${table}: ${rows[0].count}`);
    } catch (e) {
      console.log(`   ${table}: غير موجود`);
    }
  }
  
  await connection.end();
};

checkData();
