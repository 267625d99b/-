/**
 * سكربت إضافة جدول اشتراكات Push Notifications
 */

const { pool } = require('../config/database');

const addPushSubscriptionsTable = async () => {
  try {
    console.log('🔄 جاري إنشاء جدول اشتراكات Push...');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS push_subscriptions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL UNIQUE,
        subscription JSON NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    console.log('✅ تم إنشاء جدول push_subscriptions');

    // إضافة جدول سجل الإشعارات المرسلة
    await pool.query(`
      CREATE TABLE IF NOT EXISTS notification_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        notification_id INT,
        channel ENUM('email', 'sms', 'push') NOT NULL,
        recipient VARCHAR(255) NOT NULL,
        template VARCHAR(100),
        status ENUM('sent', 'failed', 'pending') DEFAULT 'pending',
        response TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (notification_id) REFERENCES notifications(id) ON DELETE SET NULL
      )
    `);

    console.log('✅ تم إنشاء جدول notification_logs');

    // إضافة جدول إعدادات الإشعارات للمستخدمين
    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_notification_settings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL UNIQUE,
        email_enabled BOOLEAN DEFAULT TRUE,
        sms_enabled BOOLEAN DEFAULT TRUE,
        push_enabled BOOLEAN DEFAULT TRUE,
        payment_reminders BOOLEAN DEFAULT TRUE,
        overdue_alerts BOOLEAN DEFAULT TRUE,
        insurance_alerts BOOLEAN DEFAULT TRUE,
        license_alerts BOOLEAN DEFAULT TRUE,
        maintenance_alerts BOOLEAN DEFAULT TRUE,
        daily_report BOOLEAN DEFAULT FALSE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    console.log('✅ تم إنشاء جدول user_notification_settings');

    // إضافة إعدادات افتراضية للمستخدمين الموجودين
    await pool.query(`
      INSERT IGNORE INTO user_notification_settings (user_id)
      SELECT id FROM users
    `);

    console.log('✅ تم إضافة الإعدادات الافتراضية للمستخدمين');

    console.log('\n🎉 تم إنشاء جميع الجداول بنجاح!');
    process.exit(0);

  } catch (error) {
    console.error('❌ خطأ:', error.message);
    process.exit(1);
  }
};

addPushSubscriptionsTable();
