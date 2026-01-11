/**
 * إضافة جدول المستندات
 */
require('dotenv').config();
const { pool } = require('../config/database-pg');

async function addDocumentsTable() {
  const client = await pool.connect();
  
  try {
    console.log('🚀 إضافة جدول المستندات...');
    
    await client.query(`
      -- جدول المستندات
      CREATE TABLE IF NOT EXISTS documents (
        id SERIAL PRIMARY KEY,
        entity_type VARCHAR(50) NOT NULL, -- 'driver' أو 'vehicle'
        entity_id INTEGER NOT NULL,
        document_type VARCHAR(100) NOT NULL,
        document_name VARCHAR(255) NOT NULL,
        document_number VARCHAR(100),
        issue_date DATE,
        expiry_date DATE,
        issuing_authority VARCHAR(255),
        notes TEXT,
        file_url TEXT NOT NULL,
        file_name VARCHAR(255),
        file_type VARCHAR(100),
        file_size INTEGER,
        uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      
      -- فهارس للبحث السريع
      CREATE INDEX IF NOT EXISTS idx_documents_entity 
        ON documents(entity_type, entity_id);
      
      CREATE INDEX IF NOT EXISTS idx_documents_type 
        ON documents(document_type);
      
      CREATE INDEX IF NOT EXISTS idx_documents_expiry 
        ON documents(expiry_date);
    `);
    
    console.log('✅ تم إنشاء جدول documents بنجاح');
    
  } catch (error) {
    console.error('❌ خطأ:', error.message);
  } finally {
    client.release();
    await pool.end();
  }
}

addDocumentsTable();
