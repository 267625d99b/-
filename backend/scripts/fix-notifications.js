/**
 * سكريبت إصلاح الإشعارات المشوهة
 * يحذف جميع الإشعارات القديمة ويعيد توليدها بترميز صحيح
 */

const { query, pool } = require('../config/database-pg');

async function fixNotifications() {
  console.log('🔧 بدء إصلاح الإشعارات...\n');

  try {
    // 1. حذف جميع الإشعارات القديمة
    console.log('🗑️ حذف الإشعارات القديمة...');
    const deleteResult = await query('DELETE FROM notifications');
    console.log(`   تم حذف ${deleteResult.rowCount} إشعار\n`);

    // 2. إعادة توليد إشعارات التأمين
    console.log('🛡️ فحص التأمينات...');
    const insuranceAlerts = await query(`
      SELECT i.*, v.plate_number, v.brand, v.model,
             (i.end_date - CURRENT_DATE)::INTEGER as days_remaining
      FROM insurance i
      JOIN vehicles v ON i.vehicle_id = v.id
      WHERE i.status = 'active'
        AND i.end_date <= CURRENT_DATE + INTERVAL '30 days'
      ORDER BY i.end_date ASC
    `);

    for (const ins of insuranceAlerts.rows) {
      const days = ins.days_remaining;
      let title, message, type, priority;

      if (days <= 0) {
        title = '⚠️ تأمين منتهي!';
        message = `تأمين المركبة ${ins.plate_number} (${ins.brand} ${ins.model}) منتهي الصلاحية`;
        type = 'error';
        priority = 2;
      } else if (days <= 7) {
        title = `🔴 تأمين ينتهي خلال ${days} يوم`;
        message = `تأمين المركبة ${ins.plate_number} (${ins.brand} ${ins.model}) ينتهي قريباً`;
        type = 'warning';
        priority = 2;
      } else {
        title = `⚠️ تأمين ينتهي خلال ${days} يوم`;
        message = `تأمين المركبة ${ins.plate_number} (${ins.brand} ${ins.model}) ينتهي في ${ins.end_date}`;
        type = 'info';
        priority = 1;
      }

      await query(`
        INSERT INTO notifications (title, message, type, category, entity_type, entity_id, priority)
        VALUES ($1, $2, $3, 'insurance', 'insurance', $4, $5)
      `, [title, message, type, ins.id, priority]);
    }
    console.log(`   تم إنشاء ${insuranceAlerts.rows.length} إشعار تأمين\n`);

    // 3. إعادة توليد إشعارات رخص السائقين
    console.log('📄 فحص رخص السائقين...');
    const driverLicenses = await query(`
      SELECT d.id, d.name, d.license_number, d.license_expiry,
             (d.license_expiry - CURRENT_DATE)::INTEGER as days_remaining
      FROM drivers d
      WHERE d.status = 'active'
        AND d.license_expiry IS NOT NULL
        AND d.license_expiry <= CURRENT_DATE + INTERVAL '30 days'
      ORDER BY d.license_expiry ASC
    `);

    for (const driver of driverLicenses.rows) {
      const days = driver.days_remaining;
      let title, message, type, priority;

      if (days <= 0) {
        title = '⚠️ رخصة سائق منتهية!';
        message = `رخصة السائق ${driver.name} (${driver.license_number}) منتهية الصلاحية`;
        type = 'error';
        priority = 2;
      } else if (days <= 7) {
        title = `🔴 رخصة سائق تنتهي خلال ${days} يوم`;
        message = `رخصة السائق ${driver.name} (${driver.license_number}) تنتهي قريباً`;
        type = 'warning';
        priority = 2;
      } else {
        title = `⚠️ رخصة سائق تنتهي خلال ${days} يوم`;
        message = `رخصة السائق ${driver.name} (${driver.license_number}) تنتهي في ${driver.license_expiry}`;
        type = 'info';
        priority = 1;
      }

      await query(`
        INSERT INTO notifications (title, message, type, category, entity_type, entity_id, priority)
        VALUES ($1, $2, $3, 'license', 'driver_license', $4, $5)
      `, [title, message, type, driver.id, priority]);
    }
    console.log(`   تم إنشاء ${driverLicenses.rows.length} إشعار رخصة سائق\n`);

    // 4. إعادة توليد إشعارات رخص المركبات
    console.log('🚗 فحص رخص المركبات...');
    const vehicleLicenses = await query(`
      SELECT l.*, v.plate_number, v.brand, v.model,
             (l.expiry_date - CURRENT_DATE)::INTEGER as days_remaining
      FROM licenses l
      JOIN vehicles v ON l.vehicle_id = v.id
      WHERE l.status = 'active'
        AND l.expiry_date <= CURRENT_DATE + INTERVAL '30 days'
      ORDER BY l.expiry_date ASC
    `);

    for (const license of vehicleLicenses.rows) {
      const days = license.days_remaining;
      let title, message, type, priority;

      if (days <= 0) {
        title = '⚠️ رخصة مركبة منتهية!';
        message = `رخصة المركبة ${license.plate_number} (${license.brand} ${license.model}) منتهية الصلاحية`;
        type = 'error';
        priority = 2;
      } else if (days <= 7) {
        title = `🔴 رخصة مركبة تنتهي خلال ${days} يوم`;
        message = `رخصة المركبة ${license.plate_number} (${license.brand} ${license.model}) تنتهي قريباً`;
        type = 'warning';
        priority = 2;
      } else {
        title = `⚠️ رخصة مركبة تنتهي خلال ${days} يوم`;
        message = `رخصة المركبة ${license.plate_number} (${license.brand} ${license.model}) تنتهي في ${license.expiry_date}`;
        type = 'info';
        priority = 1;
      }

      await query(`
        INSERT INTO notifications (title, message, type, category, entity_type, entity_id, priority)
        VALUES ($1, $2, $3, 'license', 'vehicle_license', $4, $5)
      `, [title, message, type, license.id, priority]);
    }
    console.log(`   تم إنشاء ${vehicleLicenses.rows.length} إشعار رخصة مركبة\n`);

    // 5. إعادة توليد إشعارات المدفوعات
    console.log('💰 فحص المدفوعات...');
    
    // المدفوعات المتأخرة
    const overduePayments = await query(`
      SELECT p.*, d.name as driver_name,
             (CURRENT_DATE - p.payment_date)::INTEGER as days_overdue
      FROM payments p
      LEFT JOIN drivers d ON p.driver_id = d.id
      WHERE p.status IN ('pending', 'overdue')
        AND p.payment_date < CURRENT_DATE
    `);

    for (const payment of overduePayments.rows) {
      await query(`
        INSERT INTO notifications (title, message, type, category, entity_type, entity_id, priority)
        VALUES ($1, $2, 'error', 'payment', 'payment', $3, 2)
      `, [
        '⚠️ دفعة متأخرة!',
        `دفعة بقيمة ${payment.amount} ر.س متأخرة ${payment.days_overdue} يوم - السائق: ${payment.driver_name || 'غير محدد'}`,
        payment.id
      ]);
    }
    console.log(`   تم إنشاء ${overduePayments.rows.length} إشعار دفعة متأخرة\n`);

    // المدفوعات القادمة
    const upcomingPayments = await query(`
      SELECT p.*, d.name as driver_name,
             (p.payment_date - CURRENT_DATE)::INTEGER as days_remaining
      FROM payments p
      LEFT JOIN drivers d ON p.driver_id = d.id
      WHERE p.status = 'pending'
        AND p.payment_date >= CURRENT_DATE
        AND p.payment_date <= CURRENT_DATE + INTERVAL '7 days'
    `);

    for (const payment of upcomingPayments.rows) {
      const days = payment.days_remaining;
      let title = days === 0 ? '💰 دفعة مستحقة اليوم' : `تذكير: دفعة مستحقة خلال ${days} يوم`;
      
      await query(`
        INSERT INTO notifications (title, message, type, category, entity_type, entity_id, priority)
        VALUES ($1, $2, $3, 'payment', 'payment', $4, $5)
      `, [
        title,
        `دفعة بقيمة ${payment.amount} ر.س - السائق: ${payment.driver_name || 'غير محدد'}`,
        days <= 1 ? 'warning' : 'info',
        payment.id,
        days <= 1 ? 2 : 1
      ]);
    }
    console.log(`   تم إنشاء ${upcomingPayments.rows.length} إشعار دفعة قادمة\n`);

    // 6. إعادة توليد إشعارات الصيانة
    console.log('🔧 فحص مواعيد الصيانة...');
    const maintenanceAlerts = await query(`
      SELECT m.*, v.plate_number, v.brand, v.model,
             (m.next_maintenance_date - CURRENT_DATE)::INTEGER as days_remaining
      FROM maintenance m
      JOIN vehicles v ON m.vehicle_id = v.id
      WHERE m.next_maintenance_date IS NOT NULL
        AND m.next_maintenance_date <= CURRENT_DATE + INTERVAL '7 days'
      ORDER BY m.next_maintenance_date ASC
    `);

    for (const maint of maintenanceAlerts.rows) {
      const days = maint.days_remaining;
      let title = days <= 0 ? '🔧 موعد صيانة اليوم' : `تذكير: موعد صيانة خلال ${days} يوم`;
      
      await query(`
        INSERT INTO notifications (title, message, type, category, entity_type, entity_id, priority)
        VALUES ($1, $2, $3, 'maintenance', 'maintenance', $4, $5)
      `, [
        title,
        `صيانة ${maint.type || 'دورية'} للمركبة ${maint.plate_number} (${maint.brand} ${maint.model})`,
        days <= 0 ? 'warning' : 'info',
        maint.id,
        days <= 1 ? 2 : 1
      ]);
    }
    console.log(`   تم إنشاء ${maintenanceAlerts.rows.length} إشعار صيانة\n`);

    // 7. إحصائيات نهائية
    const finalCount = await query('SELECT COUNT(*) as count FROM notifications');
    console.log('✅ تم إصلاح الإشعارات بنجاح!');
    console.log(`📊 إجمالي الإشعارات الجديدة: ${finalCount.rows[0].count}`);

  } catch (error) {
    console.error('❌ خطأ:', error.message);
  } finally {
    await pool.end();
  }
}

fixNotifications();
