const mysql = require('mysql2/promise');
require('dotenv').config();

const addDocumentsTable = async () => {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'driver_management',
      port: process.env.DB_PORT || 3306
    });

    console.log('🔄 جاري إنشاء جدول المستندات...');

    // جدول مستندات السائقين
    await connection.query(`
      CREATE TABLE IF NOT EXISTS driver_documents (
        id INT PRIMARY KEY AUTO_INCREMENT,
        driver_id INT NOT NULL,
        document_type ENUM(
          'national_id', 'passport', 'driving_license', 'residence_permit',
          'work_permit', 'medical_certificate', 'criminal_record',
          'employment_contract', 'vehicle_assignment', 'insurance_card',
          'bank_account', 'photo', 'other'
        ) NOT NULL,
        document_name VARCHAR(200) NOT NULL,
        document_number VARCHAR(100),
        file_url TEXT NOT NULL,
        file_type VARCHAR(50),
        file_size INT,
        issue_date DATE,
        expiry_date DATE,
        issuing_authority VARCHAR(200),
        status ENUM('valid', 'expired', 'pending', 'rejected') DEFAULT 'valid',
        notes TEXT,
        uploaded_by INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE CASCADE,
        FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL,
        INDEX idx_driver (driver_id),
        INDEX idx_type (document_type),
        INDEX idx_expiry (expiry_date),
        INDEX idx_status (status)
      )
    `);
    console.log('✅ تم إنشاء جدول مستندات السائقين');

    // جدول مستندات المركبات
    await connection.query(`
      CREATE TABLE IF NOT EXISTS vehicle_documents (
        id INT PRIMARY KEY AUTO_INCREMENT,
        vehicle_id INT NOT NULL,
        document_type ENUM(
          'registration', 'insurance_policy', 'inspection_certificate',
          'ownership_certificate', 'customs_clearance', 'traffic_license',
          'maintenance_record', 'accident_report', 'photo', 'other'
        ) NOT NULL,
        document_name VARCHAR(200) NOT NULL,
        document_number VARCHAR(100),
        file_url TEXT NOT NULL,
        file_type VARCHAR(50),
        file_size INT,
        issue_date DATE,
        expiry_date DATE,
        issuing_authority VARCHAR(200),
        status ENUM('valid', 'expired', 'pending', 'rejected') DEFAULT 'valid',
        notes TEXT,
        uploaded_by INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
        FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL,
        INDEX idx_vehicle (vehicle_id),
        INDEX idx_type (document_type),
        INDEX idx_expiry (expiry_date),
        INDEX idx_status (status)
      )
    `);
    console.log('✅ تم إنشاء جدول مستندات المركبات');

    console.log('\n🎉 تم إنشاء جداول المستندات بنجاح!');

  } catch (error) {
    console.error('❌ خطأ:', error.message);
  } finally {
    if (connection) await connection.end();
  }
};

addDocumentsTable();
