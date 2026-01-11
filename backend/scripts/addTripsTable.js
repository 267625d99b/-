const mysql = require('mysql2/promise');
require('dotenv').config();

const addTripsTable = async () => {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'driver_management',
      port: process.env.DB_PORT || 3306
    });

    console.log('🔄 جاري إنشاء جدول الرحلات...');

    // جدول الرحلات
    await connection.query(`
      CREATE TABLE IF NOT EXISTS trips (
        id INT PRIMARY KEY AUTO_INCREMENT,
        driver_id INT NOT NULL,
        vehicle_id INT,
        from_location VARCHAR(255) NOT NULL,
        to_location VARCHAR(255) NOT NULL,
        trip_date DATE NOT NULL,
        trip_time TIME,
        distance DECIMAL(10, 2),
        fare DECIMAL(10, 2) NOT NULL,
        status ENUM('pending', 'in-progress', 'completed', 'cancelled') DEFAULT 'pending',
        customer_name VARCHAR(100),
        customer_phone VARCHAR(20),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE CASCADE,
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL,
        INDEX idx_driver (driver_id),
        INDEX idx_vehicle (vehicle_id),
        INDEX idx_status (status),
        INDEX idx_date (trip_date)
      )
    `);
    
    console.log('✅ تم إنشاء جدول الرحلات بنجاح!');

  } catch (error) {
    console.error('❌ خطأ:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
};

addTripsTable();
