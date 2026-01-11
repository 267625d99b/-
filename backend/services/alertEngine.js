const { pool } = require('../config/database');

// دالة حساب حالة الصلاحية
function calculateStatus(expiryDate) {
  const today = new Date();
  const expiry = new Date(expiryDate);
  const daysUntilExpiry = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
  
  if (daysUntilExpiry < 0) return 'expired';
  if (daysUntilExpiry <= 7) return 'urgent';
  if (daysUntilExpiry <= 30) return 'warning';
  return 'active';
}

// دالة توليد رسالة التنبيه
function getExpiryMessage(status, expiryDate, daysUntilExpiry) {
  const date = new Date(expiryDate).toLocaleDateString('ar-SA');
  
  if (status === 'expired') {
    return `منتهية منذ ${Math.abs(daysUntilExpiry)} يوم (${date})`;
  } else if (status === 'urgent') {
    return `تنتهي خلال ${daysUntilExpiry} يوم (${date}) - عاجل!`;
  } else if (status === 'warning') {
    return `تنتهي خلال ${daysUntilExpiry} يوم (${date})`;
  }
  return `سارية حتى ${date}`;
}

// دالة إنشاء إشعار
async function createNotification(notificationData) {
  try {
    // التحقق من عدم وجود إشعار مماثل
    const [existing] = await pool.query(`
      SELECT id FROM notifications 
      WHERE title = ? AND message = ? AND created_at > DATE_SUB(NOW(), INTERVAL 1 DAY)
    `, [notificationData.title, notificationData.message]);
    
    if (existing.length > 0) {
      // الإشعار موجود بالفعل، لا داعي لإنشاء آخر
      return null;
    }

    // إنشاء الإشعار
    const [result] = await pool.query(`
      INSERT INTO notifications (title, message, type, is_read)
      VALUES (?, ?, ?, FALSE)
    `, [
      notificationData.title,
      notificationData.message,
      notificationData.type || 'warning'
    ]);

    return result.insertId;
  } catch (error) {
    console.error('Error creating notification:', error);
    return null;
  }
}

// دالة فحص التأمينات القريبة من الانتهاء
async function checkExpiringInsurances() {
  try {
    const [insurances] = await pool.query(`
      SELECT 
        i.*,
        v.plate_number,
        v.make,
        v.model,
        DATEDIFF(i.expiry_date, CURDATE()) as days_until_expiry
      FROM vehicle_insurance i
      INNER JOIN vehicles v ON i.vehicle_id = v.id
      WHERE i.status = 'active'
        AND i.expiry_date <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)
    `);

    let notificationsCreated = 0;

    for (const insurance of insurances) {
      const status = calculateStatus(insurance.expiry_date);
      
      if (status !== 'active') {
        const notificationType = status === 'expired' ? 'error' : status === 'urgent' ? 'error' : 'warning';
        
        const notificationId = await createNotification({
          title: `تأمين المركبة ${insurance.plate_number}`,
          message: getExpiryMessage(status, insurance.expiry_date, insurance.days_until_expiry),
          type: notificationType
        });

        if (notificationId) {
          notificationsCreated++;
        }
      }
    }

    return { checked: insurances.length, created: notificationsCreated };
  } catch (error) {
    console.error('Error checking expiring insurances:', error);
    return { checked: 0, created: 0, error: error.message };
  }
}

// دالة فحص رخص القيادة القريبة من الانتهاء
async function checkExpiringDriverLicenses() {
  try {
    const [licenses] = await pool.query(`
      SELECT 
        dl.*,
        d.name as driver_name,
        d.phone as driver_phone,
        DATEDIFF(dl.expiry_date, CURDATE()) as days_until_expiry
      FROM driver_licenses dl
      INNER JOIN drivers d ON dl.driver_id = d.id
      WHERE dl.status = 'active'
        AND dl.expiry_date <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)
    `);

    let notificationsCreated = 0;

    for (const license of licenses) {
      const status = calculateStatus(license.expiry_date);
      
      if (status !== 'active') {
        const notificationType = status === 'expired' ? 'error' : status === 'urgent' ? 'error' : 'warning';
        
        const notificationId = await createNotification({
          title: `رخصة السائق ${license.driver_name}`,
          message: getExpiryMessage(status, license.expiry_date, license.days_until_expiry),
          type: notificationType
        });

        if (notificationId) {
          notificationsCreated++;
        }
      }
    }

    return { checked: licenses.length, created: notificationsCreated };
  } catch (error) {
    console.error('Error checking expiring driver licenses:', error);
    return { checked: 0, created: 0, error: error.message };
  }
}

// دالة فحص رخص المركبات القريبة من الانتهاء
async function checkExpiringVehicleLicenses() {
  try {
    const [licenses] = await pool.query(`
      SELECT 
        vl.*,
        v.plate_number,
        v.make,
        v.model,
        DATEDIFF(vl.expiry_date, CURDATE()) as days_until_expiry
      FROM vehicle_licenses vl
      INNER JOIN vehicles v ON vl.vehicle_id = v.id
      WHERE vl.status = 'active'
        AND vl.expiry_date <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)
    `);

    let notificationsCreated = 0;

    for (const license of licenses) {
      const status = calculateStatus(license.expiry_date);
      
      if (status !== 'active') {
        const notificationType = status === 'expired' ? 'error' : status === 'urgent' ? 'error' : 'warning';
        
        const notificationId = await createNotification({
          title: `رخصة المركبة ${license.plate_number}`,
          message: getExpiryMessage(status, license.expiry_date, license.days_until_expiry),
          type: notificationType
        });

        if (notificationId) {
          notificationsCreated++;
        }
      }
    }

    return { checked: licenses.length, created: notificationsCreated };
  } catch (error) {
    console.error('Error checking expiring vehicle licenses:', error);
    return { checked: 0, created: 0, error: error.message };
  }
}

// أنواع الديون بالعربي
const DEBT_TYPES = {
  advance: 'سلفة',
  loan: 'قرض',
  violation: 'مخالفات',
  maintenance: 'صيانة',
  insurance: 'تأمين',
  fuel: 'وقود',
  other: 'أخرى'
};

// دالة فحص أقساط الديون المستحقة
async function checkUpcomingDebtInstallments() {
  try {
    const [installments] = await pool.query(`
      SELECT 
        di.*,
        d.driver_name,
        d.debt_type,
        d.vehicle_plate,
        d.total_debt,
        d.remaining_amount,
        DATEDIFF(di.due_date, CURDATE()) as days_until_due
      FROM debt_installments di
      INNER JOIN debts d ON di.debt_id = d.id
      WHERE di.status = 'pending'
        AND di.due_date <= DATE_ADD(CURDATE(), INTERVAL 7 DAY)
      ORDER BY di.due_date ASC
    `);

    let notificationsCreated = 0;

    for (const installment of installments) {
      const daysUntilDue = installment.days_until_due;
      const debtTypeName = DEBT_TYPES[installment.debt_type] || 'دين';
      
      let notificationType = 'info';
      let message = '';
      
      if (daysUntilDue < 0) {
        // متأخر
        notificationType = 'error';
        message = `قسط متأخر منذ ${Math.abs(daysUntilDue)} يوم - المبلغ: ${parseFloat(installment.amount).toLocaleString()} ر.س`;
        
        // تحديث حالة القسط إلى متأخر
        await pool.query(
          'UPDATE debt_installments SET status = ? WHERE id = ?',
          ['overdue', installment.id]
        );
      } else if (daysUntilDue === 0) {
        // اليوم
        notificationType = 'error';
        message = `قسط مستحق اليوم - المبلغ: ${parseFloat(installment.amount).toLocaleString()} ر.س`;
      } else if (daysUntilDue <= 3) {
        // خلال 3 أيام
        notificationType = 'warning';
        message = `قسط مستحق خلال ${daysUntilDue} يوم - المبلغ: ${parseFloat(installment.amount).toLocaleString()} ر.س`;
      } else {
        // خلال أسبوع
        notificationType = 'info';
        message = `قسط قادم خلال ${daysUntilDue} أيام - المبلغ: ${parseFloat(installment.amount).toLocaleString()} ر.س`;
      }

      const title = `${debtTypeName} - ${installment.driver_name}${installment.vehicle_plate ? ` (${installment.vehicle_plate})` : ''}`;

      const notificationId = await createNotification({
        title: title,
        message: message,
        type: notificationType
      });

      if (notificationId) {
        notificationsCreated++;
      }
    }

    return { checked: installments.length, created: notificationsCreated };
  } catch (error) {
    console.error('Error checking upcoming debt installments:', error);
    return { checked: 0, created: 0, error: error.message };
  }
}

// دالة فحص الديون المتأخرة
async function checkOverdueDebts() {
  try {
    // تحديث حالة الديون التي لديها أقساط متأخرة
    await pool.query(`
      UPDATE debts d
      SET d.status = 'overdue'
      WHERE d.status IN ('active', 'partial')
        AND EXISTS (
          SELECT 1 FROM debt_installments di 
          WHERE di.debt_id = d.id 
            AND di.status = 'overdue'
        )
    `);

    // جلب الديون المتأخرة
    const [overdueDebts] = await pool.query(`
      SELECT 
        d.*,
        COUNT(di.id) as overdue_installments,
        SUM(di.amount) as overdue_amount
      FROM debts d
      INNER JOIN debt_installments di ON di.debt_id = d.id
      WHERE d.status = 'overdue'
        AND di.status = 'overdue'
      GROUP BY d.id
    `);

    let notificationsCreated = 0;

    for (const debt of overdueDebts) {
      const debtTypeName = DEBT_TYPES[debt.debt_type] || 'دين';
      
      const notificationId = await createNotification({
        title: `⚠️ دين متأخر - ${debt.driver_name}`,
        message: `${debtTypeName}: ${debt.overdue_installments} قسط متأخر بإجمالي ${parseFloat(debt.overdue_amount).toLocaleString()} ر.س`,
        type: 'error'
      });

      if (notificationId) {
        notificationsCreated++;
      }
    }

    return { checked: overdueDebts.length, created: notificationsCreated };
  } catch (error) {
    console.error('Error checking overdue debts:', error);
    return { checked: 0, created: 0, error: error.message };
  }
}

// الدالة الرئيسية لتوليد جميع التنبيهات
async function generateExpiryAlerts() {
  console.log('🔔 بدء فحص التأمينات والرخص والديون...');
  
  const results = {
    timestamp: new Date().toISOString(),
    insurances: await checkExpiringInsurances(),
    driverLicenses: await checkExpiringDriverLicenses(),
    vehicleLicenses: await checkExpiringVehicleLicenses(),
    debtInstallments: await checkUpcomingDebtInstallments(),
    overdueDebts: await checkOverdueDebts()
  };

  const totalChecked = results.insurances.checked + results.driverLicenses.checked + 
                       results.vehicleLicenses.checked + results.debtInstallments.checked +
                       results.overdueDebts.checked;
  const totalCreated = results.insurances.created + results.driverLicenses.created + 
                       results.vehicleLicenses.created + results.debtInstallments.created +
                       results.overdueDebts.created;

  console.log(`✅ تم فحص ${totalChecked} سجل`);
  console.log(`📬 تم إنشاء ${totalCreated} إشعار جديد`);
  console.log(`   - تأمينات: ${results.insurances.created}`);
  console.log(`   - رخص قيادة: ${results.driverLicenses.created}`);
  console.log(`   - رخص مركبات: ${results.vehicleLicenses.created}`);
  console.log(`   - أقساط ديون: ${results.debtInstallments.created}`);
  console.log(`   - ديون متأخرة: ${results.overdueDebts.created}`);

  return results;
}

module.exports = {
  generateExpiryAlerts,
  checkExpiringInsurances,
  checkExpiringDriverLicenses,
  checkExpiringVehicleLicenses,
  checkUpcomingDebtInstallments,
  checkOverdueDebts,
  calculateStatus
};
