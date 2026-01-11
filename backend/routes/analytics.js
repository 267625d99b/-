const express = require('express');
const router = express.Router();

module.exports = (db, auth) => {

  // ==================== Dashboard Overview ====================
  router.get('/dashboard', auth, (req, res) => {
    try {
      const { period = 'month' } = req.query;
      const dateFilter = getDateFilter(period);
      const prevDateFilter = getPreviousPeriodFilter(period);

      // إحصائيات حالية
      const current = {
        drivers: db.prepare(`SELECT COUNT(*) as total, SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active FROM drivers`).get(),
        vehicles: db.prepare(`SELECT COUNT(*) as total, SUM(CASE WHEN status = 'available' OR status = 'assigned' THEN 1 ELSE 0 END) as active FROM vehicles`).get(),
        revenue: db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE status = 'paid' ${dateFilter ? 'AND payment_date ' + dateFilter : ''}`).get(),
        expenses: db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM expenses ${dateFilter ? 'WHERE expense_date ' + dateFilter : ''}`).get(),
        maintenance: db.prepare(`SELECT COALESCE(SUM(cost), 0) as total, COUNT(*) as count FROM maintenance ${dateFilter ? 'WHERE maintenance_date ' + dateFilter : ''}`).get(),
        debts: db.prepare(`SELECT COALESCE(SUM(amount), 0) as total, COALESCE(SUM(paid_amount), 0) as paid FROM debts`).get(),
        ownership: db.prepare(`SELECT COUNT(*) as total, SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed, COALESCE(SUM(total_amount), 0) as value, COALESCE(SUM(paid_amount), 0) as paid FROM ownership_vehicles`).get()
      };

      // إحصائيات الفترة السابقة للمقارنة
      const previous = {
        revenue: db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE status = 'paid' ${prevDateFilter ? 'AND payment_date ' + prevDateFilter : ''}`).get(),
        expenses: db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM expenses ${prevDateFilter ? 'WHERE expense_date ' + prevDateFilter : ''}`).get()
      };

      // حساب النمو
      const revenueGrowth = previous.revenue.total > 0 ? ((current.revenue.total - previous.revenue.total) / previous.revenue.total * 100).toFixed(1) : 0;
      const expensesGrowth = previous.expenses.total > 0 ? ((current.expenses.total - previous.expenses.total) / previous.expenses.total * 100).toFixed(1) : 0;

      const netProfit = current.revenue.total - current.expenses.total - current.maintenance.total;
      const profitMargin = current.revenue.total > 0 ? ((netProfit / current.revenue.total) * 100).toFixed(1) : 0;

      res.json({
        summary: {
          drivers: { total: current.drivers.total, active: current.drivers.active },
          vehicles: { total: current.vehicles.total, active: current.vehicles.active },
          revenue: { total: current.revenue.total, growth: parseFloat(revenueGrowth) },
          expenses: { total: current.expenses.total, growth: parseFloat(expensesGrowth) },
          maintenance: { total: current.maintenance.total, count: current.maintenance.count },
          debts: { total: current.debts.total, paid: current.debts.paid, remaining: current.debts.total - current.debts.paid },
          ownership: { total: current.ownership.total, completed: current.ownership.completed, value: current.ownership.value, paid: current.ownership.paid },
          profit: { net: netProfit, margin: parseFloat(profitMargin) }
        },
        period
      });
    } catch (error) {
      res.status(500).json({ message: 'خطأ في جلب البيانات', error: error.message });
    }
  });

  // ==================== Revenue Analytics ====================
  router.get('/revenue', auth, (req, res) => {
    try {
      const { period = 'month', groupBy = 'day' } = req.query;
      const dateFilter = getDateFilter(period);

      // الإيرادات حسب الفترة
      let groupFormat;
      switch(groupBy) {
        case 'day': groupFormat = '%Y-%m-%d'; break;
        case 'week': groupFormat = '%Y-%W'; break;
        case 'month': groupFormat = '%Y-%m'; break;
        default: groupFormat = '%Y-%m-%d';
      }

      const revenueByPeriod = db.prepare(`
        SELECT strftime('${groupFormat}', payment_date) as period,
               SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END) as revenue,
               SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END) as pending,
               COUNT(*) as count
        FROM payments
        ${dateFilter ? 'WHERE payment_date ' + dateFilter : ''}
        GROUP BY strftime('${groupFormat}', payment_date)
        ORDER BY period
      `).all();

      // الإيرادات حسب نوع الدفع
      const revenueByType = db.prepare(`
        SELECT payment_type as type, SUM(amount) as total, COUNT(*) as count
        FROM payments WHERE status = 'paid' ${dateFilter ? 'AND payment_date ' + dateFilter : ''}
        GROUP BY payment_type
      `).all();

      // أعلى السائقين إيراداً
      const topDrivers = db.prepare(`
        SELECT d.name, d.id, SUM(p.amount) as total, COUNT(p.id) as payments
        FROM payments p
        JOIN drivers d ON p.driver_id = d.id
        WHERE p.status = 'paid' ${dateFilter ? 'AND p.payment_date ' + dateFilter : ''}
        GROUP BY d.id
        ORDER BY total DESC
        LIMIT 10
      `).all();

      res.json({ byPeriod: revenueByPeriod, byType: revenueByType, topDrivers });
    } catch (error) {
      res.status(500).json({ message: 'خطأ', error: error.message });
    }
  });

  // ==================== Expenses Analytics ====================
  router.get('/expenses', auth, (req, res) => {
    try {
      const { period = 'month', groupBy = 'day' } = req.query;
      const dateFilter = getDateFilter(period);

      let groupFormat;
      switch(groupBy) {
        case 'day': groupFormat = '%Y-%m-%d'; break;
        case 'week': groupFormat = '%Y-%W'; break;
        case 'month': groupFormat = '%Y-%m'; break;
        default: groupFormat = '%Y-%m-%d';
      }

      // المصروفات حسب الفترة
      const expensesByPeriod = db.prepare(`
        SELECT strftime('${groupFormat}', expense_date) as period,
               SUM(amount) as total, COUNT(*) as count
        FROM expenses
        ${dateFilter ? 'WHERE expense_date ' + dateFilter : ''}
        GROUP BY strftime('${groupFormat}', expense_date)
        ORDER BY period
      `).all();

      // المصروفات حسب الفئة
      const expensesByCategory = db.prepare(`
        SELECT category, SUM(amount) as total, COUNT(*) as count
        FROM expenses ${dateFilter ? 'WHERE expense_date ' + dateFilter : ''}
        GROUP BY category ORDER BY total DESC
      `).all();

      // تكاليف الصيانة حسب الفترة
      const maintenanceByPeriod = db.prepare(`
        SELECT strftime('${groupFormat}', maintenance_date) as period,
               SUM(cost) as total, COUNT(*) as count
        FROM maintenance
        ${dateFilter ? 'WHERE maintenance_date ' + dateFilter : ''}
        GROUP BY strftime('${groupFormat}', maintenance_date)
        ORDER BY period
      `).all();

      // الصيانة حسب النوع
      const maintenanceByType = db.prepare(`
        SELECT type, SUM(cost) as total, COUNT(*) as count
        FROM maintenance ${dateFilter ? 'WHERE maintenance_date ' + dateFilter : ''}
        GROUP BY type ORDER BY total DESC
      `).all();

      res.json({ expensesByPeriod, expensesByCategory, maintenanceByPeriod, maintenanceByType });
    } catch (error) {
      res.status(500).json({ message: 'خطأ', error: error.message });
    }
  });

  // ==================== Drivers Analytics ====================
  router.get('/drivers', auth, (req, res) => {
    try {
      const { period = 'month' } = req.query;
      const dateFilter = getDateFilter(period);

      // توزيع الحالات
      const statusDistribution = db.prepare(`
        SELECT status, COUNT(*) as count FROM drivers GROUP BY status
      `).all();

      // أداء السائقين
      const driverPerformance = db.prepare(`
        SELECT d.id, d.name, d.status, d.rating,
          (SELECT COUNT(*) FROM payments WHERE driver_id = d.id AND status = 'paid' ${dateFilter ? 'AND payment_date ' + dateFilter : ''}) as paid_count,
          (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE driver_id = d.id AND status = 'paid' ${dateFilter ? 'AND payment_date ' + dateFilter : ''}) as total_paid,
          (SELECT COUNT(*) FROM payments WHERE driver_id = d.id AND status = 'overdue') as overdue_count,
          (SELECT COALESCE(SUM(amount), 0) FROM debts WHERE driver_id = d.id) as total_debt
        FROM drivers d
        ORDER BY total_paid DESC
        LIMIT 20
      `).all();

      // السائقين الجدد حسب الشهر
      const newDriversByMonth = db.prepare(`
        SELECT strftime('%Y-%m', join_date) as month, COUNT(*) as count
        FROM drivers WHERE join_date IS NOT NULL
        GROUP BY strftime('%Y-%m', join_date)
        ORDER BY month DESC LIMIT 12
      `).all();

      // توزيع التقييمات
      const ratingDistribution = db.prepare(`
        SELECT 
          CASE 
            WHEN rating >= 4.5 THEN 'ممتاز'
            WHEN rating >= 3.5 THEN 'جيد جداً'
            WHEN rating >= 2.5 THEN 'جيد'
            WHEN rating >= 1.5 THEN 'مقبول'
            ELSE 'ضعيف'
          END as rating_level,
          COUNT(*) as count
        FROM drivers WHERE rating IS NOT NULL
        GROUP BY rating_level
      `).all();

      res.json({ statusDistribution, driverPerformance, newDriversByMonth, ratingDistribution });
    } catch (error) {
      res.status(500).json({ message: 'خطأ', error: error.message });
    }
  });

  // ==================== Vehicles Analytics ====================
  router.get('/vehicles', auth, (req, res) => {
    try {
      const { period = 'month' } = req.query;
      const dateFilter = getDateFilter(period);

      // توزيع الحالات
      const statusDistribution = db.prepare(`
        SELECT status, COUNT(*) as count FROM vehicles GROUP BY status
      `).all();

      // توزيع حسب الماركة
      const brandDistribution = db.prepare(`
        SELECT brand, COUNT(*) as count FROM vehicles WHERE brand IS NOT NULL GROUP BY brand ORDER BY count DESC
      `).all();

      // توزيع حسب السنة
      const yearDistribution = db.prepare(`
        SELECT year, COUNT(*) as count FROM vehicles WHERE year IS NOT NULL GROUP BY year ORDER BY year DESC
      `).all();

      // تكاليف الصيانة لكل مركبة
      const maintenanceCosts = db.prepare(`
        SELECT v.plate_number, v.brand, v.model,
          COALESCE(SUM(m.cost), 0) as total_maintenance,
          COUNT(m.id) as maintenance_count
        FROM vehicles v
        LEFT JOIN maintenance m ON v.id = m.vehicle_id ${dateFilter ? 'AND m.maintenance_date ' + dateFilter : ''}
        GROUP BY v.id
        ORDER BY total_maintenance DESC
        LIMIT 10
      `).all();

      // المركبات المعينة vs غير المعينة
      const assignmentStatus = db.prepare(`
        SELECT 
          SUM(CASE WHEN driver_id IS NOT NULL THEN 1 ELSE 0 END) as assigned,
          SUM(CASE WHEN driver_id IS NULL THEN 1 ELSE 0 END) as unassigned
        FROM vehicles
      `).get();

      // عمر الأسطول
      const currentYear = new Date().getFullYear();
      const fleetAge = db.prepare(`
        SELECT 
          SUM(CASE WHEN (${currentYear} - year) <= 2 THEN 1 ELSE 0 END) as new_vehicles,
          SUM(CASE WHEN (${currentYear} - year) > 2 AND (${currentYear} - year) <= 5 THEN 1 ELSE 0 END) as medium_vehicles,
          SUM(CASE WHEN (${currentYear} - year) > 5 THEN 1 ELSE 0 END) as old_vehicles
        FROM vehicles WHERE year IS NOT NULL
      `).get();

      res.json({ statusDistribution, brandDistribution, yearDistribution, maintenanceCosts, assignmentStatus, fleetAge });
    } catch (error) {
      res.status(500).json({ message: 'خطأ', error: error.message });
    }
  });

  // ==================== Financial Trends ====================
  router.get('/trends', auth, (req, res) => {
    try {
      const { months = 12 } = req.query;

      // الإيرادات الشهرية
      const monthlyRevenue = db.prepare(`
        SELECT strftime('%Y-%m', payment_date) as month,
               SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END) as revenue,
               COUNT(CASE WHEN status = 'paid' THEN 1 END) as paid_count
        FROM payments
        WHERE payment_date >= date('now', '-${months} months')
        GROUP BY strftime('%Y-%m', payment_date)
        ORDER BY month
      `).all();

      // المصروفات الشهرية
      const monthlyExpenses = db.prepare(`
        SELECT strftime('%Y-%m', expense_date) as month,
               SUM(amount) as expenses, COUNT(*) as count
        FROM expenses
        WHERE expense_date >= date('now', '-${months} months')
        GROUP BY strftime('%Y-%m', expense_date)
        ORDER BY month
      `).all();

      // الصيانة الشهرية
      const monthlyMaintenance = db.prepare(`
        SELECT strftime('%Y-%m', maintenance_date) as month,
               SUM(cost) as maintenance, COUNT(*) as count
        FROM maintenance
        WHERE maintenance_date >= date('now', '-${months} months')
        GROUP BY strftime('%Y-%m', maintenance_date)
        ORDER BY month
      `).all();

      // دمج البيانات
      const allMonths = new Set([
        ...monthlyRevenue.map(r => r.month),
        ...monthlyExpenses.map(e => e.month),
        ...monthlyMaintenance.map(m => m.month)
      ]);

      const trends = Array.from(allMonths).sort().map(month => {
        const rev = monthlyRevenue.find(r => r.month === month) || { revenue: 0 };
        const exp = monthlyExpenses.find(e => e.month === month) || { expenses: 0 };
        const mnt = monthlyMaintenance.find(m => m.month === month) || { maintenance: 0 };
        const profit = rev.revenue - exp.expenses - mnt.maintenance;
        return { month, revenue: rev.revenue, expenses: exp.expenses, maintenance: mnt.maintenance, profit };
      });

      // حساب النمو الشهري
      const growthData = trends.map((item, index) => {
        if (index === 0) return { ...item, revenueGrowth: 0, expensesGrowth: 0 };
        const prev = trends[index - 1];
        const revenueGrowth = prev.revenue > 0 ? ((item.revenue - prev.revenue) / prev.revenue * 100).toFixed(1) : 0;
        const expensesGrowth = prev.expenses > 0 ? ((item.expenses - prev.expenses) / prev.expenses * 100).toFixed(1) : 0;
        return { ...item, revenueGrowth: parseFloat(revenueGrowth), expensesGrowth: parseFloat(expensesGrowth) };
      });

      res.json({ trends: growthData });
    } catch (error) {
      res.status(500).json({ message: 'خطأ', error: error.message });
    }
  });

  // ==================== KPIs ====================
  router.get('/kpis', auth, (req, res) => {
    try {
      const { period = 'month' } = req.query;
      const dateFilter = getDateFilter(period);
      const prevDateFilter = getPreviousPeriodFilter(period);

      // KPIs الحالية
      const driversTotal = db.prepare('SELECT COUNT(*) as total FROM drivers').get().total;
      const driversActive = db.prepare("SELECT COUNT(*) as total FROM drivers WHERE status = 'active'").get().total;
      
      const vehiclesTotal = db.prepare('SELECT COUNT(*) as total FROM vehicles').get().total;
      const vehiclesActive = db.prepare("SELECT COUNT(*) as total FROM vehicles WHERE status IN ('available', 'assigned')").get().total;
      
      const currentRevenue = db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE status = 'paid' ${dateFilter ? 'AND payment_date ' + dateFilter : ''}`).get().total;
      const prevRevenue = db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE status = 'paid' ${prevDateFilter ? 'AND payment_date ' + prevDateFilter : ''}`).get().total;
      
      const currentExpenses = db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM expenses ${dateFilter ? 'WHERE expense_date ' + dateFilter : ''}`).get().total;
      const currentMaintenance = db.prepare(`SELECT COALESCE(SUM(cost), 0) as total FROM maintenance ${dateFilter ? 'WHERE maintenance_date ' + dateFilter : ''}`).get().total;
      
      const totalDebts = db.prepare('SELECT COALESCE(SUM(amount), 0) as total FROM debts').get().total;
      const paidDebts = db.prepare('SELECT COALESCE(SUM(paid_amount), 0) as total FROM debts').get().total;
      
      const overduePayments = db.prepare("SELECT COUNT(*) as total FROM payments WHERE status = 'overdue'").get().total;
      const pendingPayments = db.prepare("SELECT COUNT(*) as total FROM payments WHERE status = 'pending'").get().total;

      const kpis = {
        driverUtilization: driversTotal > 0 ? ((driversActive / driversTotal) * 100).toFixed(1) : 0,
        vehicleUtilization: vehiclesTotal > 0 ? ((vehiclesActive / vehiclesTotal) * 100).toFixed(1) : 0,
        revenueGrowth: prevRevenue > 0 ? (((currentRevenue - prevRevenue) / prevRevenue) * 100).toFixed(1) : 0,
        profitMargin: currentRevenue > 0 ? (((currentRevenue - currentExpenses - currentMaintenance) / currentRevenue) * 100).toFixed(1) : 0,
        debtRecoveryRate: totalDebts > 0 ? ((paidDebts / totalDebts) * 100).toFixed(1) : 0,
        paymentCollectionRate: (overduePayments + pendingPayments) > 0 ? (100 - ((overduePayments / (overduePayments + pendingPayments)) * 100)).toFixed(1) : 100,
        avgRevenuePerDriver: driversActive > 0 ? (currentRevenue / driversActive).toFixed(0) : 0,
        avgMaintenanceCost: vehiclesTotal > 0 ? (currentMaintenance / vehiclesTotal).toFixed(0) : 0
      };

      res.json({ kpis, period });
    } catch (error) {
      res.status(500).json({ message: 'خطأ', error: error.message });
    }
  });

  // ==================== Comparison ====================
  router.get('/comparison', auth, (req, res) => {
    try {
      const { period = 'month' } = req.query;

      // مقارنة الفترة الحالية بالسابقة
      const currentFilter = getDateFilter(period);
      const prevFilter = getPreviousPeriodFilter(period);

      const current = {
        revenue: db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE status = 'paid' ${currentFilter ? 'AND payment_date ' + currentFilter : ''}`).get().total,
        expenses: db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM expenses ${currentFilter ? 'WHERE expense_date ' + currentFilter : ''}`).get().total,
        maintenance: db.prepare(`SELECT COALESCE(SUM(cost), 0) as total FROM maintenance ${currentFilter ? 'WHERE maintenance_date ' + currentFilter : ''}`).get().total,
        newDrivers: db.prepare(`SELECT COUNT(*) as total FROM drivers ${currentFilter ? 'WHERE join_date ' + currentFilter : ''}`).get().total,
        payments: db.prepare(`SELECT COUNT(*) as total FROM payments ${currentFilter ? 'WHERE payment_date ' + currentFilter : ''}`).get().total
      };

      const previous = {
        revenue: db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE status = 'paid' ${prevFilter ? 'AND payment_date ' + prevFilter : ''}`).get().total,
        expenses: db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM expenses ${prevFilter ? 'WHERE expense_date ' + prevFilter : ''}`).get().total,
        maintenance: db.prepare(`SELECT COALESCE(SUM(cost), 0) as total FROM maintenance ${prevFilter ? 'WHERE maintenance_date ' + prevFilter : ''}`).get().total,
        newDrivers: db.prepare(`SELECT COUNT(*) as total FROM drivers ${prevFilter ? 'WHERE join_date ' + prevFilter : ''}`).get().total,
        payments: db.prepare(`SELECT COUNT(*) as total FROM payments ${prevFilter ? 'WHERE payment_date ' + prevFilter : ''}`).get().total
      };

      const comparison = {
        revenue: { current: current.revenue, previous: previous.revenue, change: calcChange(current.revenue, previous.revenue) },
        expenses: { current: current.expenses, previous: previous.expenses, change: calcChange(current.expenses, previous.expenses) },
        maintenance: { current: current.maintenance, previous: previous.maintenance, change: calcChange(current.maintenance, previous.maintenance) },
        newDrivers: { current: current.newDrivers, previous: previous.newDrivers, change: calcChange(current.newDrivers, previous.newDrivers) },
        payments: { current: current.payments, previous: previous.payments, change: calcChange(current.payments, previous.payments) },
        profit: {
          current: current.revenue - current.expenses - current.maintenance,
          previous: previous.revenue - previous.expenses - previous.maintenance,
          change: calcChange(current.revenue - current.expenses - current.maintenance, previous.revenue - previous.expenses - previous.maintenance)
        }
      };

      res.json({ comparison, period });
    } catch (error) {
      res.status(500).json({ message: 'خطأ', error: error.message });
    }
  });

  // ==================== Helper Functions ====================
  function getDateFilter(period) {
    switch(period) {
      case 'week': return ">= date('now', '-7 days')";
      case 'month': return ">= date('now', '-1 month')";
      case 'quarter': return ">= date('now', '-3 months')";
      case 'year': return ">= date('now', '-1 year')";
      default: return ">= date('now', '-1 month')";
    }
  }

  function getPreviousPeriodFilter(period) {
    switch(period) {
      case 'week': return "BETWEEN date('now', '-14 days') AND date('now', '-7 days')";
      case 'month': return "BETWEEN date('now', '-2 months') AND date('now', '-1 month')";
      case 'quarter': return "BETWEEN date('now', '-6 months') AND date('now', '-3 months')";
      case 'year': return "BETWEEN date('now', '-2 years') AND date('now', '-1 year')";
      default: return "BETWEEN date('now', '-2 months') AND date('now', '-1 month')";
    }
  }

  function calcChange(current, previous) {
    if (previous === 0) return current > 0 ? 100 : 0;
    return parseFloat(((current - previous) / previous * 100).toFixed(1));
  }

  return router;
};
