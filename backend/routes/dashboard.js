const express = require('express');
const { pool } = require('../config/database');
const { auth } = require('../middleware/auth');

const router = express.Router();

// API موحد لإحصائيات Dashboard - يقلل من 12+ طلب إلى طلب واحد
router.get('/stats', auth, async (req, res) => {
  try {
    // تنفيذ جميع الاستعلامات بالتوازي
    const [
      driversStats,
      vehiclesStats,
      paymentsStats,
      debtsStats,
      ownershipStats,
      expensesStats,
      maintenanceStats,
      insuranceStats,
      licensesStats
    ] = await Promise.all([
      // إحصائيات السائقين
      pool.query(`
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
          SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END) as inactive,
          SUM(CASE WHEN status = 'suspended' THEN 1 ELSE 0 END) as suspended
        FROM drivers
      `),
      
      // إحصائيات المركبات
      pool.query(`
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
          SUM(CASE WHEN status = 'maintenance' THEN 1 ELSE 0 END) as maintenance,
          SUM(CASE WHEN assigned_driver IS NOT NULL THEN 1 ELSE 0 END) as assigned
        FROM vehicles
      `),
      
      // إحصائيات المدفوعات
      pool.query(`
        SELECT 
          COUNT(*) as total,
          COALESCE(SUM(amount), 0) as total_amount,
          COALESCE(SUM(CASE WHEN status IN ('paid', 'completed') THEN amount ELSE 0 END), 0) as paid_amount,
          COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0) as pending_amount,
          COALESCE(SUM(CASE WHEN status = 'overdue' THEN amount ELSE 0 END), 0) as overdue_amount,
          SUM(CASE WHEN status IN ('paid', 'completed') THEN 1 ELSE 0 END) as paid_count,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_count,
          SUM(CASE WHEN status = 'overdue' THEN 1 ELSE 0 END) as overdue_count
        FROM payments
      `),
      
      // إحصائيات الديون
      pool.query(`
        SELECT 
          COUNT(*) as total,
          COALESCE(SUM(total_debt), 0) as total_debt,
          COALESCE(SUM(paid_amount), 0) as paid_amount,
          COALESCE(SUM(remaining_amount), 0) as remaining_amount,
          SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_count
        FROM debts
      `),
      
      // إحصائيات التمليك
      pool.query(`
        SELECT 
          COUNT(*) as total,
          COALESCE(SUM(total_price), 0) as total_price,
          COALESCE(SUM(paid_amount + down_payment), 0) as paid_amount,
          SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_count,
          SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_count
        FROM ownership_vehicles
      `),
      
      // إحصائيات المصروفات
      pool.query(`
        SELECT 
          COUNT(*) as total,
          COALESCE(SUM(amount), 0) as total_amount
        FROM expenses
      `),
      
      // إحصائيات الصيانة
      pool.query(`
        SELECT 
          COUNT(*) as total,
          COALESCE(SUM(cost), 0) as total_cost,
          SUM(CASE WHEN next_maintenance_date <= CURDATE() THEN 1 ELSE 0 END) as overdue,
          SUM(CASE WHEN next_maintenance_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY) THEN 1 ELSE 0 END) as upcoming
        FROM maintenance
      `),
      
      // إحصائيات التأمين
      pool.query(`
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN status = 'active' AND expiry_date > DATE_ADD(CURDATE(), INTERVAL 30 DAY) THEN 1 ELSE 0 END) as active,
          SUM(CASE WHEN expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY) THEN 1 ELSE 0 END) as warning,
          SUM(CASE WHEN expiry_date < CURDATE() OR status = 'expired' THEN 1 ELSE 0 END) as expired
        FROM vehicle_insurance
      `),
      
      // إحصائيات الرخص
      pool.query(`
        SELECT 
          'driver' as type,
          COUNT(*) as total,
          SUM(CASE WHEN status = 'active' AND expiry_date > DATE_ADD(CURDATE(), INTERVAL 30 DAY) THEN 1 ELSE 0 END) as active,
          SUM(CASE WHEN expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY) THEN 1 ELSE 0 END) as warning,
          SUM(CASE WHEN expiry_date < CURDATE() OR status = 'expired' THEN 1 ELSE 0 END) as expired
        FROM driver_licenses
        UNION ALL
        SELECT 
          'vehicle' as type,
          COUNT(*) as total,
          SUM(CASE WHEN status = 'active' AND expiry_date > DATE_ADD(CURDATE(), INTERVAL 30 DAY) THEN 1 ELSE 0 END) as active,
          SUM(CASE WHEN expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY) THEN 1 ELSE 0 END) as warning,
          SUM(CASE WHEN expiry_date < CURDATE() OR status = 'expired' THEN 1 ELSE 0 END) as expired
        FROM vehicle_licenses
      `)
    ]);

    // تجميع النتائج
    const driverLicenseStats = licensesStats[0].find(l => l.type === 'driver') || {};
    const vehicleLicenseStats = licensesStats[0].find(l => l.type === 'vehicle') || {};

    res.json({
      drivers: driversStats[0][0],
      vehicles: vehiclesStats[0][0],
      payments: paymentsStats[0][0],
      debts: debtsStats[0][0],
      ownership: ownershipStats[0][0],
      expenses: expensesStats[0][0],
      maintenance: maintenanceStats[0][0],
      insurance: insuranceStats[0][0],
      licenses: {
        driver: driverLicenseStats,
        vehicle: vehicleLicenseStats
      }
    });
  } catch (error) {
    console.error('خطأ في جلب إحصائيات Dashboard:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// بيانات الرسوم البيانية
router.get('/charts', auth, async (req, res) => {
  try {
    const [
      paymentsByPlan,
      monthlyRevenue,
      expensesByCategory,
      maintenanceByType
    ] = await Promise.all([
      // المدفوعات حسب الخطة
      pool.query(`
        SELECT 
          plan,
          COUNT(*) as count,
          COALESCE(SUM(amount), 0) as total
        FROM payments
        GROUP BY plan
      `),
      
      // الإيرادات الشهرية (آخر 6 أشهر)
      pool.query(`
        SELECT 
          DATE_FORMAT(due_date, '%Y-%m') as month,
          COALESCE(SUM(CASE WHEN status IN ('paid', 'completed') THEN amount ELSE 0 END), 0) as revenue,
          COALESCE(SUM(CASE WHEN status IN ('pending', 'overdue') THEN amount ELSE 0 END), 0) as pending
        FROM payments
        WHERE due_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
        GROUP BY DATE_FORMAT(due_date, '%Y-%m')
        ORDER BY month
      `),
      
      // المصروفات حسب الفئة
      pool.query(`
        SELECT 
          category,
          COUNT(*) as count,
          COALESCE(SUM(amount), 0) as total
        FROM expenses
        GROUP BY category
      `),
      
      // الصيانة حسب النوع
      pool.query(`
        SELECT 
          maintenance_type,
          COUNT(*) as count,
          COALESCE(SUM(cost), 0) as total
        FROM maintenance
        GROUP BY maintenance_type
      `)
    ]);

    res.json({
      paymentsByPlan: paymentsByPlan[0],
      monthlyRevenue: monthlyRevenue[0],
      expensesByCategory: expensesByCategory[0],
      maintenanceByType: maintenanceByType[0]
    });
  } catch (error) {
    console.error('خطأ في جلب بيانات الرسوم البيانية:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// أفضل السائقين
router.get('/top-drivers', auth, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 5;
    const [drivers] = await pool.query(`
      SELECT id, name, phone, rating, status
      FROM drivers
      WHERE status = 'active'
      ORDER BY rating DESC
      LIMIT ?
    `, [limit]);
    
    res.json(drivers);
  } catch (error) {
    console.error('خطأ في جلب أفضل السائقين:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// المدفوعات المعلقة
router.get('/pending-payments', auth, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 5;
    const [payments] = await pool.query(`
      SELECT id, driver_name, amount, due_date, status
      FROM payments
      WHERE status IN ('pending', 'overdue')
      ORDER BY due_date ASC
      LIMIT ?
    `, [limit]);
    
    res.json(payments);
  } catch (error) {
    console.error('خطأ في جلب المدفوعات المعلقة:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// التنبيهات العاجلة
router.get('/alerts', auth, async (req, res) => {
  try {
    const [
      overduePayments,
      expiringInsurance,
      expiringLicenses,
      overdueMaintenance
    ] = await Promise.all([
      pool.query(`
        SELECT COUNT(*) as count, COALESCE(SUM(amount), 0) as total
        FROM payments WHERE status = 'overdue'
      `),
      pool.query(`
        SELECT COUNT(*) as count
        FROM vehicle_insurance
        WHERE expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)
      `),
      pool.query(`
        SELECT 
          (SELECT COUNT(*) FROM driver_licenses WHERE expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)) +
          (SELECT COUNT(*) FROM vehicle_licenses WHERE expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)) as count
      `),
      pool.query(`
        SELECT COUNT(*) as count
        FROM maintenance
        WHERE next_maintenance_date < CURDATE()
      `)
    ]);

    res.json({
      overduePayments: overduePayments[0][0],
      expiringInsurance: expiringInsurance[0][0],
      expiringLicenses: expiringLicenses[0][0],
      overdueMaintenance: overdueMaintenance[0][0]
    });
  } catch (error) {
    console.error('خطأ في جلب التنبيهات:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

module.exports = router;
