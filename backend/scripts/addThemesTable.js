/**
 * سكريبت إنشاء جدول الثيمات
 * يقوم بإنشاء جدول لحفظ ثيمات المستخدمين
 */

const { pool } = require('../config/database');

async function addThemesTable() {
  try {
    console.log('🎨 جاري إنشاء جدول الثيمات...\n');

    // إنشاء جدول ثيمات المستخدمين
    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_themes (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT NOT NULL,
        theme_data JSON,
        custom_themes JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY unique_user_theme (user_id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    console.log('✅ تم إنشاء جدول user_themes');

    // إضافة أعمدة إضافية لجدول branding_settings إذا لم تكن موجودة
    const columnsToAdd = [
      { name: 'success_color', type: "VARCHAR(20) DEFAULT '#22c55e'" },
      { name: 'warning_color', type: "VARCHAR(20) DEFAULT '#f59e0b'" },
      { name: 'danger_color', type: "VARCHAR(20) DEFAULT '#ef4444'" },
      { name: 'info_color', type: "VARCHAR(20) DEFAULT '#3b82f6'" },
      { name: 'bg_primary', type: "VARCHAR(20) DEFAULT '#ffffff'" },
      { name: 'bg_secondary', type: "VARCHAR(20) DEFAULT '#f8fafc'" },
      { name: 'text_primary', type: "VARCHAR(20) DEFAULT '#1f2937'" },
      { name: 'text_secondary', type: "VARCHAR(20) DEFAULT '#4b5563'" },
      { name: 'sidebar_bg', type: "VARCHAR(20) DEFAULT '#1e293b'" },
      { name: 'sidebar_text', type: "VARCHAR(20) DEFAULT '#e2e8f0'" },
      { name: 'sidebar_active', type: "VARCHAR(20) DEFAULT '#3b82f6'" },
    ];

    for (const col of columnsToAdd) {
      try {
        await pool.query(`ALTER TABLE branding_settings ADD COLUMN ${col.name} ${col.type}`);
        console.log(`✅ تم إضافة عمود ${col.name}`);
      } catch (e) {
        if (e.code === 'ER_DUP_FIELDNAME') {
          console.log(`⏭️ العمود ${col.name} موجود مسبقاً`);
        } else {
          console.log(`⚠️ خطأ في إضافة ${col.name}:`, e.message);
        }
      }
    }

    console.log('\n✅ تم إنشاء جدول الثيمات بنجاح!');
    console.log('\n📋 الجداول المُنشأة:');
    console.log('   - user_themes: لحفظ ثيمات كل مستخدم');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ خطأ:', error);
    process.exit(1);
  }
}

addThemesTable();
