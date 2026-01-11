/**
 * نظام توليد الإشعارات التلقائية
 * يفحص التأمينات والرخص والمدفوعات والصيانة وينشئ إشعارات تلقائية
 */

const cron = require('node-cron');
const { query } = require('../config/database-pg');

class NotificationGenerator {
  constructor() {
    // أيام التنبيه لكل نوع
    this.alertDays = {
      insurance: [30, 15, 7, 3, 1, 0],
      license: [30, 15, 7, 3, 1, 0],
      maintenance: [7, 3, 1, 0],
      payment: [7, 3, 1, 0],
      contract: [30, 15, 7, 3, 1, 0]
    };
  }

  /**
   * توليد إشعارات التأمين المنتهي قريباً
   */
  async generateInsuranceAlerts() {
    console.log('🔍 فحص تأمينات المركبات...');
    
    for (const days of this.alertDays.insurance) {
      try {
        const result = await query(`
          SELECT i.*, v.plate_number, v.brand, v.model
          FROM insurance i
          JOIN vehicles v ON i.vehicle_id = v.id
          WHERE i.end_date = CURRENT_DATE + INTERVAL '${days} days'
            AND i.status = 'active'
            AND NOT EXISTS (
              SELECT 1 FROM notifications n 
              WHERE n.entity_type = 'insurance' 
                AND n.entity_id = i.id 
                AND DATE(n.created_at) = CURRENT_DATE
                AND n.category = 'insurance'
            )
        `);

        for (const insurance of result.rows) {
          const priority = days <= 3 ? 2 : (days <= 7 ? 1 : 0);
          const type = days === 0 ? 'error' : (days <= 7 ? 'warning' : 'info');
          
          let title, message;
          if (days === 0) {
            title = '⚠️ تأمين منتهي اليوم!';
            message = `تأمين المركبة ${insurance.plate_number} (${insurance.brand} ${insurance.model}) ينتهي اليوم!`;
          } else {
            title = `تنبيه: تأمين ينتهي خلال ${days} يوم`;
            message = `تأمين المركبة ${insurance.plate_number} (${insurance.brand} ${insurance.model}) ينتهي في ${insurance.end_date}`;
          }

          await this.createNotification({
            title,
            message,
            type,
            category: 'insurance',
            entity_type: 'insurance',
            entity_id: insurance.id,
            priority
          });
        }
      } catch (error) {
        console.error(`خطأ في فحص تأمينات ${days} يوم:`, error.message);
      }
    }
  }

  /**
   * توليد إشعارات الرخص المنتهية قريباً (سائقين ومركبات)
   */
  async generateLicenseAlerts() {
    console.log('🔍 فحص رخص السائقين والمركبات...');
    
    for (const days of this.alertDays.license) {
      try {
        // رخص السائقين
        const driverLicenses = await query(`
          SELECT d.id, d.name, d.phone, d.license_number, d.license_expiry
          FROM drivers d
          WHERE d.license_expiry = CURRENT_DATE + INTERVAL '${days} days'
            AND d.status = 'active'
            AND d.license_expiry IS NOT NULL
            AND NOT EXISTS (
              SELECT 1 FROM notifications n 
              WHERE n.entity_type = 'driver_license' 
                AND n.entity_id = d.id 
                AND DATE(n.created_at) = CURRENT_DATE
            )
        `);

        for (const driver of driverLicenses.rows) {
          const priority = days <= 3 ? 2 : (days <= 7 ? 1 : 0);
          const type = days === 0 ? 'error' : (days <= 7 ? 'warning' : 'info');
          
          let title, message;
          if (days === 0) {
            title = '⚠️ رخصة سائق منتهية اليوم!';
            message = `رخصة السائق ${driver.name} (${driver.license_number}) تنتهي اليوم!`;
          } else {
            title = `تنبيه: رخصة سائق تنتهي خلال ${days} يوم`;
            message = `رخصة السائق ${driver.name} (${driver.license_number}) تنتهي في ${driver.license_expiry}`;
          }

          await this.createNotification({
            title,
            message,
            type,
            category: 'license',
            entity_type: 'driver_license',
            entity_id: driver.id,
            priority
          });
        }

        // رخص المركبات
        const vehicleLicenses = await query(`
          SELECT l.*, v.plate_number, v.brand, v.model
          FROM licenses l
          JOIN vehicles v ON l.vehicle_id = v.id
          WHERE l.expiry_date = CURRENT_DATE + INTERVAL '${days} days'
            AND l.status = 'active'
            AND NOT EXISTS (
              SELECT 1 FROM notifications n 
              WHERE n.entity_type = 'vehicle_license' 
                AND n.entity_id = l.id 
                AND DATE(n.created_at) = CURRENT_DATE
            )
        `);

        for (const license of vehicleLicenses.rows) {
          const priority = days <= 3 ? 2 : (days <= 7 ? 1 : 0);
          const type = days === 0 ? 'error' : (days <= 7 ? 'warning' : 'info');
          
          let title, message;
          if (days === 0) {
            title = '⚠️ رخصة مركبة منتهية اليوم!';
            message = `رخصة المركبة ${license.plate_number} (${license.brand} ${license.model}) تنتهي اليوم!`;
          } else {
            title = `تنبيه: رخصة مركبة تنتهي خلال ${days} يوم`;
            message = `رخصة المركبة ${license.plate_number} (${license.brand} ${license.model}) تنتهي في ${license.expiry_date}`;
          }

          await this.createNotification({
            title,
            message,
            type,
            category: 'license',
            entity_type: 'vehicle_license',
            entity_id: license.id,
            priority
          });
        }
      } catch (error) {
        console.error(`خطأ في فحص رخص ${days} يوم:`, error.message);
      }
    }
  }

  /**
   * توليد إشعارات المدفوعات المتأخرة
   */
  async generatePaymentAlerts() {
    console.log('🔍 فحص المدفوعات المتأخرة...');
    
    try {
      // تحديث حالة المدفوعات المتأخرة
      await query(`
        UPDATE payments 
        SET status = 'overdue' 
        WHERE status = 'pending' 
          AND payment_date < CURRENT_DATE
      `);

      // المدفوعات المتأخرة
      const overduePayments = await query(`
        SELECT p.*, d.name as driver_name, v.plate_number
        FROM payments p
        LEFT JOIN drivers d ON p.driver_id = d.id
        LEFT JOIN vehicles v ON p.vehicle_id = v.id
        WHERE p.status = 'overdue'
          AND NOT EXISTS (
            SELECT 1 FROM notifications n 
            WHERE n.entity_type = 'payment' 
              AND n.entity_id = p.id 
              AND DATE(n.created_at) = CURRENT_DATE
              AND n.category = 'payment'
          )
      `);

      for (const payment of overduePayments.rows) {
        const daysOverdue = Math.floor((new Date() - new Date(payment.payment_date)) / (1000 * 60 * 60 * 24));
        
        await this.createNotification({
          title: '⚠️ دفعة متأخرة!',
          message: `دفعة بقيمة ${payment.amount} ر.س متأخرة ${daysOverdue} يوم - السائق: ${payment.driver_name || 'غير محدد'}`,
          type: 'error',
          category: 'payment',
          entity_type: 'payment',
          entity_id: payment.id,
          priority: 2
        });
      }

      // المدفوعات القادمة
      for (const days of this.alertDays.payment) {
        const upcomingPayments = await query(`
          SELECT p.*, d.name as driver_name, v.plate_number
          FROM payments p
          LEFT JOIN drivers d ON p.driver_id = d.id
          LEFT JOIN vehicles v ON p.vehicle_id = v.id
          WHERE p.status = 'pending'
            AND p.payment_date = CURRENT_DATE + INTERVAL '${days} days'
            AND NOT EXISTS (
              SELECT 1 FROM notifications n 
              WHERE n.entity_type = 'payment' 
                AND n.entity_id = p.id 
                AND DATE(n.created_at) = CURRENT_DATE
            )
        `);

        for (const payment of upcomingPayments.rows) {
          const priority = days <= 1 ? 2 : (days <= 3 ? 1 : 0);
          const type = days <= 1 ? 'warning' : 'info';
          
          let title;
          if (days === 0) {
            title = '💰 دفعة مستحقة اليوم';
          } else {
            title = `تذكير: دفعة مستحقة خلال ${days} يوم`;
          }

          await this.createNotification({
            title,
            message: `دفعة بقيمة ${payment.amount} ر.س مستحقة - السائق: ${payment.driver_name || 'غير محدد'}`,
            type,
            category: 'payment',
            entity_type: 'payment',
            entity_id: payment.id,
            priority
          });
        }
      }
    } catch (error) {
      console.error('خطأ في فحص المدفوعات:', error.message);
    }
  }

  /**
   * توليد إشعارات الصيانة القادمة
   */
  async generateMaintenanceAlerts() {
    console.log('🔍 فحص مواعيد الصيانة...');
    
    for (const days of this.alertDays.maintenance) {
      try {
        const result = await query(`
          SELECT m.*, v.plate_number, v.brand, v.model
          FROM maintenance m
          JOIN vehicles v ON m.vehicle_id = v.id
          WHERE m.next_maintenance_date = CURRENT_DATE + INTERVAL '${days} days'
            AND m.next_maintenance_date IS NOT NULL
            AND NOT EXISTS (
              SELECT 1 FROM notifications n 
              WHERE n.entity_type = 'maintenance' 
                AND n.entity_id = m.id 
                AND DATE(n.created_at) = CURRENT_DATE
            )
        `);

        for (const maintenance of result.rows) {
          const priority = days <= 1 ? 2 : (days <= 3 ? 1 : 0);
          const type = days === 0 ? 'warning' : 'info';
          
          let title;
          if (days === 0) {
            title = '🔧 موعد صيانة اليوم';
          } else {
            title = `تذكير: موعد صيانة خلال ${days} يوم`;
          }

          await this.createNotification({
            title,
            message: `صيانة ${maintenance.type} للمركبة ${maintenance.plate_number} (${maintenance.brand} ${maintenance.model})`,
            type,
            category: 'maintenance',
            entity_type: 'maintenance',
            entity_id: maintenance.id,
            priority
          });
        }
      } catch (error) {
        console.error(`خطأ في فحص صيانة ${days} يوم:`, error.message);
      }
    }
  }

  /**
   * توليد إشعارات العقود المنتهية قريباً
   */
  async generateContractAlerts() {
    console.log('🔍 فحص العقود...');
    
    for (const days of this.alertDays.contract) {
      try {
        const result = await query(`
          SELECT c.*, d.name as driver_name, v.plate_number
          FROM contracts c
          LEFT JOIN drivers d ON c.driver_id = d.id
          LEFT JOIN vehicles v ON c.vehicle_id = v.id
          WHERE c.end_date = CURRENT_DATE + INTERVAL '${days} days'
            AND c.status = 'active'
            AND NOT EXISTS (
              SELECT 1 FROM notifications n 
              WHERE n.entity_type = 'contract' 
                AND n.entity_id = c.id 
                AND DATE(n.created_at) = CURRENT_DATE
            )
        `);

        for (const contract of result.rows) {
          const priority = days <= 3 ? 2 : (days <= 7 ? 1 : 0);
          const type = days === 0 ? 'error' : (days <= 7 ? 'warning' : 'info');
          
          let title, message;
          if (days === 0) {
            title = '⚠️ عقد ينتهي اليوم!';
            message = `عقد السائق ${contract.driver_name} ينتهي اليوم!`;
          } else {
            title = `تنبيه: عقد ينتهي خلال ${days} يوم`;
            message = `عقد السائق ${contract.driver_name} ينتهي في ${contract.end_date}`;
          }

          await this.createNotification({
            title,
            message,
            type,
            category: 'contract',
            entity_type: 'contract',
            entity_id: contract.id,
            priority
          });
        }
      } catch (error) {
        console.error(`خطأ في فحص عقود ${days} يوم:`, error.message);
      }
    }
  }

  /**
   * إنشاء إشعار جديد
   */
  async createNotification(data) {
    try {
      await query(`
        INSERT INTO notifications (title, message, type, category, entity_type, entity_id, priority)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [data.title, data.message, data.type, data.category, data.entity_type, data.entity_id, data.priority]);
      
      console.log(`✅ تم إنشاء إشعار: ${data.title}`);
    } catch (error) {
      console.error('خطأ في إنشاء الإشعار:', error.message);
    }
  }

  /**
   * تشغيل جميع فحوصات الإشعارات
   */
  async runAllChecks() {
    console.log('🔔 بدء توليد الإشعارات التلقائية...');
    const startTime = Date.now();
    
    await this.generateInsuranceAlerts();
    await this.generateLicenseAlerts();
    await this.generatePaymentAlerts();
    await this.generateMaintenanceAlerts();
    await this.generateContractAlerts();
    
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`✅ اكتمل توليد الإشعارات في ${duration} ثانية`);
  }

  /**
   * إرسال ملخص يومي
   */
  async sendDailySummary() {
    try {
      console.log('📊 إنشاء الملخص اليومي...');
      
      // إحصائيات اليوم
      const stats = await query(`
        SELECT 
          (SELECT COUNT(*) FROM notifications WHERE DATE(created_at) = CURRENT_DATE) as today_notifications,
          (SELECT COUNT(*) FROM notifications WHERE is_read = false) as unread_notifications,
          (SELECT COUNT(*) FROM insurance WHERE end_date <= CURRENT_DATE + INTERVAL '7 days' AND status = 'active') as expiring_insurance,
          (SELECT COUNT(*) FROM drivers WHERE license_expiry <= CURRENT_DATE + INTERVAL '7 days' AND status = 'active') as expiring_licenses,
          (SELECT COUNT(*) FROM payments WHERE status = 'overdue') as overdue_payments,
          (SELECT COUNT(*) FROM contracts WHERE end_date <= CURRENT_DATE + INTERVAL '7 days' AND status = 'active') as expiring_contracts
      `);

      const summary = stats.rows[0];
      
      // إنشاء إشعار الملخص اليومي
      if (summary.expiring_insurance > 0 || summary.expiring_licenses > 0 || 
          summary.overdue_payments > 0 || summary.expiring_contracts > 0) {
        
        let message = '📊 ملخص اليوم:\n';
        if (summary.expiring_insurance > 0) message += `• ${summary.expiring_insurance} تأمين ينتهي قريباً\n`;
        if (summary.expiring_licenses > 0) message += `• ${summary.expiring_licenses} رخصة تنتهي قريباً\n`;
        if (summary.overdue_payments > 0) message += `• ${summary.overdue_payments} دفعة متأخرة\n`;
        if (summary.expiring_contracts > 0) message += `• ${summary.expiring_contracts} عقد ينتهي قريباً`;

        await this.createNotification({
          title: '📊 ملخص التنبيهات اليومي',
          message: message.trim(),
          type: 'info',
          category: 'summary',
          entity_type: 'daily_summary',
          entity_id: null,
          priority: 1
        });
      }
      
      console.log('✅ تم إنشاء الملخص اليومي');
    } catch (error) {
      console.error('خطأ في إنشاء الملخص اليومي:', error.message);
    }
  }

  /**
   * بدء تشغيل Cron Jobs
   */
  start() {
    console.log('🚀 بدء تشغيل نظام الإشعارات التلقائية...');
    
    // فحص كل ساعة
    cron.schedule('0 * * * *', async () => {
      console.log(`⏰ [${new Date().toLocaleString('ar-SA')}] تشغيل فحص الإشعارات...`);
      await this.runAllChecks();
    });

    // ملخص يومي الساعة 8 صباحاً
    cron.schedule('0 8 * * *', async () => {
      console.log(`📊 [${new Date().toLocaleString('ar-SA')}] إنشاء الملخص اليومي...`);
      await this.sendDailySummary();
    });

    // تشغيل فوري عند بدء السيرفر
    setTimeout(async () => {
      console.log('🔄 تشغيل الفحص الأولي...');
      await this.runAllChecks();
    }, 5000);

    console.log('✅ تم تفعيل نظام الإشعارات التلقائية');
    console.log('   - فحص كل ساعة');
    console.log('   - ملخص يومي الساعة 8 صباحاً');
  }
}

module.exports = new NotificationGenerator();
