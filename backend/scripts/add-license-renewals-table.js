/**
 * إضافة جدول سجل تجديدات الرخص
 */
require('dotenv').config();
const { pool } = require('../config/database-pg');

async function addLicenseRenewalsTable() {
  const client = await pool.connect();
  
  try {
    console.log('🚀 إضافة جدول سجل تجديدات الرخص...');
    
    await client.query(`
      -- جدول سجل تجديدات الرخص
      CREATE TABLE IF NOT EXISTS license_renewals (
        id SERIAL PRIMARY KEY,
        license_type VARCHAR(50) NOT NULL, -- 'driver' أو 'vehicle'
        reference_id INTEGER NOT NULL, -- معرف السائق أو الرخصة
        old_expiry_date DATE,
        new_expiry_date DATE NOT NULL,
        renewal_cost DECIMAL(12,2) DEFAULT 0,
        document_url TEXT,
        notes TEXT,
        renewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      
      -- فهرس للبحث السريع
      CREATE INDEX IF NOT EXISTS idx_license_renewals_type_ref 
        ON license_renewals(license_type, reference_id);
      
      CREATE INDEX IF NOT EXISTS idx_license_renewals_created 
        ON license_renewals(created_at DESC);
    `);
    
    console.log('✅ تم إنشاء جدول license_renewals بنجاح');
    
  } catch (error) {
    console.error('❌ خطأ:', error.message);
  } finally {
    client.release();
    await pool.end();
  }
}

addLicenseRenewalsTable();
