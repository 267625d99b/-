const express = require('express');
const router = express.Router();

module.exports = (db, auth) => {

  // ==================== جداول التقارير ====================
  const initReportsTables = () => {
    db.exec(`
      -- جدول قوالب التقارير المحفوظة
      CREATE TABLE IF NOT EXISTS report_templates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        report_type TEXT NOT NULL,
        filters TEXT,
        columns TEXT,
        sort_by TEXT,
        sort_order TEXT DEFAULT 'DESC',
        created_by INTEGER,
        is_public INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول التقارير المجدولة
      CREATE TABLE IF NOT EXISTS scheduled_reports (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        report_type TEXT NOT NULL,
        template_id INTEGER,
        schedule_type TEXT NOT NULL,
        schedule_time TEXT,
        schedule_day INTEGER,
        schedule_date INTEGER,
        recipients TEXT,
        send_email INTEGER DEFAULT 1,
        send_whatsapp INTEGER DEFAULT 0,
        export_format TEXT DEFAULT 'pdf',
        filters TEXT,
        is_active INTEGER DEFAULT 1,
        last_run DATETIME,
        next_run DATETIME,
        created_by INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول سجل التقارير المُنشأة
      CREATE TABLE IF NOT EXISTS report_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        report_type TEXT NOT NULL,
        report_name TEXT,
        filters TEXT,
        record_count INTEGER,
        export_format TEXT,
        file_path TEXT,
        generated_by INTEGER,
        scheduled_report_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ تم إنشاء جداول التقارير');
  };

  initReportsTables();

  // ==================== APIs التقارير الشاملة ====================

  // تقرير السائقين مع إحصائيات
  router.get('/drivers', auth, (req, res) => {
    try {
      const { status, from_date, to_date, include_stats } = req.query;

      let whereClause = '1=1';
      const params = [];

      if (status && status !== 'all') {
        whereClause += ' AND d.status = ?';
        params.push(status);
      }
      if (from_date) {
        whereClause += ' AND d.join_date >= ?';
        params.push(from_date);
      }
      if (to_date) {
        whereClause += ' AND d.join_date <= ?';
        params.push(to_date);
      }

      // البيانات التفصيلية
      const drivers = db.prepare(`
        SELECT 
          d.*,
          v.plate_number as vehicle_plate,
          v.brand as vehicle_brand,
          v.model as vehicle_model,
          (SELECT COUNT(*) FROM payments WHERE driver_id = d.id) as total_payments,
          (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE driver_id = d.id AND status = 'paid') as paid_amount,
          (SELECT COALESCE(SUM(amount), 0) FROM debts WHERE driver_id = d.id) as total_debt,
          (SELECT COALESCE(SUM(paid_amount), 0) FROM debts WHERE driver_id = d.id) as debt_paid
        FROM drivers d
        LEFT JOIN vehicles v ON d.vehicle_id = v.id
        WHERE ${whereClause}
        ORDER BY d.created_at DESC
      `).all(...params);

      // الإحصائيات
      let stats = null;
      if (include_stats === 'true') {
        stats = db.prepare(`
          SELECT 
            COUNT(*) as total,
            SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
            SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END) as inactive,
            SUM(CASE WHEN status = 'suspended' THEN 1 ELSE 0 END) as suspended,
            AVG(rating) as avg_rating
          FROM drivers d
          WHERE ${whereClause}
        `).get(...params);
      }

      res.json({ data: drivers, stats, count: drivers.length });
    } catch (error) {
      res.status(500).json({ message: 'خطأ في جلب تقرير السائقين', error: error.message });
    }
  });

  // تقرير المركبات مع إحصائيات
  router.get('/vehicles', auth, (req, res) => {
    try {
      const { status, brand, from_date, to_date, include_stats } = req.query;

      let whereClause = '1=1';
      const params = [];

      if (status && status !== 'all') {
        whereClause += ' AND v.status = ?';
        params.push(status);
      }
      if (brand) {
        whereClause += ' AND v.brand = ?';
        params.push(brand);
      }

      const vehicles = db.prepare(`
        SELECT 
          v.*,
          d.name as driver_name,
          d.phone as driver_phone,
          (SELECT COUNT(*) FROM maintenance WHERE vehicle_id = v.id) as maintenance_count,
          (SELECT COALESCE(SUM(cost), 0) FROM maintenance WHERE vehicle_id = v.id) as total_maintenance_cost,
          (SELECT COUNT(*) FROM insurance WHERE vehicle_id = v.id AND end_date >= date('now', 'localtime')) as active_insurance,
          (SELECT end_date FROM insurance WHERE vehicle_id = v.id ORDER BY end_date DESC LIMIT 1) as insurance_expiry
        FROM vehicles v
        LEFT JOIN drivers d ON v.driver_id = d.id
        WHERE ${whereClause}
        ORDER BY v.created_at DESC
      `).all(...params);

      let stats = null;
      if (include_stats === 'true') {
        stats = db.prepare(`
          SELECT 
            COUNT(*) as total,
            SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) as available,
            SUM(CASE WHEN status = 'assigned' THEN 1 ELSE 0 END) as assigned,
            SUM(CASE WHEN status = 'maintenance' THEN 1 ELSE 0 END) as in_maintenance,
            SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END) as inactive,
            AVG(mileage) as avg_mileage
          FROM vehicles v
          WHERE ${whereClause}
        `).get(...params);
      }

      res.json({ data: vehicles, stats, count: vehicles.length });
    } catch (error) {
      res.status(500).json({ message: 'خطأ في جلب تقرير المركبات', error: error.message });
    }
  });

  // تقرير المدفوعات المالي
  router.get('/payments', auth, (req, res) => {
    try {
      const { status, driver_id, from_date, to_date, payment_type, include_stats } = req.query;

      let whereClause = '1=1';
      const params = [];

      if (status && status !== 'all') {
        whereClause += ' AND p.status = ?';
        params.push(status);
      }
      if (driver_id) {
        whereClause += ' AND p.driver_id = ?';
        params.push(driver_id);
      }
      if (from_date) {
        whereClause += ' AND p.payment_date >= ?';
        params.push(from_date);
      }
      if (to_date) {
        whereClause += ' AND p.payment_date <= ?';
        params.push(to_date);
      }
      if (payment_type) {
        whereClause += ' AND p.payment_type = ?';
        params.push(payment_type);
      }

      const payments = db.prepare(`
        SELECT 
          p.*,
          d.name as driver_name,
          d.phone as driver_phone,
          v.plate_number as vehicle_plate
        FROM payments p
        LEFT JOIN drivers d ON p.driver_id = d.id
        LEFT JOIN vehicles v ON p.vehicle_id = v.id
        WHERE ${whereClause}
        ORDER BY p.payment_date DESC
      `).all(...params);

      let stats = null;
      if (include_stats === 'true') {
        stats = db.prepare(`
          SELECT 
            COUNT(*) as total_count,
            COALESCE(SUM(amount), 0) as total_amount,
            COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END), 0) as paid_amount,
            COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0) as pending_amount,
            COALESCE(SUM(CASE WHEN status = 'overdue' THEN amount ELSE 0 END), 0) as overdue_amount,
            COUNT(CASE WHEN status = 'paid' THEN 1 END) as paid_count,
            COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_count,
            COUNT(CASE WHEN status = 'overdue' THEN 1 END) as overdue_count
          FROM payments p
          WHERE ${whereClause}
        `).get(...params);
      }

      res.json({ data: payments, stats, count: payments.length });
    } catch (error) {
      res.status(500).json({ message: 'خطأ في جلب تقرير المدفوعات', error: error.message });
    }
  });

  // تقرير الديون
  router.get('/debts', auth, (req, res) => {
    try {
      const { status, driver_id, from_date, to_date, include_stats } = req.query;

      let whereClause = '1=1';
      const params = [];

      if (status && status !== 'all') {
        whereClause += ' AND d.status = ?';
        params.push(status);
      }
      if (driver_id) {
        whereClause += ' AND d.driver_id = ?';
        params.push(driver_id);
      }
      if (from_date) {
        whereClause += ' AND d.created_at >= ?';
        params.push(from_date);
      }
      if (to_date) {
        whereClause += ' AND d.created_at <= ?';
        params.push(to_date);
      }

      const debts = db.prepare(`
        SELECT 
          d.*,
          dr.name as driver_name,
          dr.phone as driver_phone,
          (d.amount - COALESCE(d.paid_amount, 0)) as remaining_amount
        FROM debts d
        LEFT JOIN drivers dr ON d.driver_id = dr.id
        WHERE ${whereClause}
        ORDER BY d.created_at DESC
      `).all(...params);

      let stats = null;
      if (include_stats === 'true') {
        stats = db.prepare(`
          SELECT 
            COUNT(*) as total_count,
            COALESCE(SUM(amount), 0) as total_debt,
            COALESCE(SUM(paid_amount), 0) as total_paid,
            COALESCE(SUM(amount - COALESCE(paid_amount, 0)), 0) as total_remaining,
            COUNT(CASE WHEN status = 'paid' THEN 1 END) as paid_count,
            COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_count,
            COUNT(CASE WHEN status = 'overdue' THEN 1 END) as overdue_count
          FROM debts d
          WHERE ${whereClause}
        `).get(...params);
      }

      res.json({ data: debts, stats, count: debts.length });
    } catch (error) {
      res.status(500).json({ message: 'خطأ في جلب تقرير الديون', error: error.message });
    }
  });

  // تقرير التمليك
  router.get('/ownership', auth, (req, res) => {
    try {
      const { status, driver_id, include_stats } = req.query;

      let whereClause = '1=1';
      const params = [];

      if (status && status !== 'all') {
        whereClause += ' AND o.status = ?';
        params.push(status);
      }
      if (driver_id) {
        whereClause += ' AND o.driver_id = ?';
        params.push(driver_id);
      }

      const ownership = db.prepare(`
        SELECT 
          o.*,
          d.name as driver_name,
          d.phone as driver_phone,
          v.plate_number as vehicle_plate,
          v.brand as vehicle_brand,
          v.model as vehicle_model,
          (o.total_amount - COALESCE(o.paid_amount, 0)) as remaining_amount,
          ROUND((COALESCE(o.paid_amount, 0) * 100.0 / o.total_amount), 2) as completion_percentage
        FROM ownership_vehicles o
        LEFT JOIN drivers d ON o.driver_id = d.id
        LEFT JOIN vehicles v ON o.vehicle_id = v.id
        WHERE ${whereClause}
        ORDER BY o.created_at DESC
      `).all(...params);

      let stats = null;
      if (include_stats === 'true') {
        stats = db.prepare(`
          SELECT 
            COUNT(*) as total_contracts,
            COALESCE(SUM(total_amount), 0) as total_value,
            COALESCE(SUM(paid_amount), 0) as total_paid,
            COALESCE(SUM(total_amount - COALESCE(paid_amount, 0)), 0) as total_remaining,
            COUNT(CASE WHEN status = 'active' THEN 1 END) as active_count,
            COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_count,
            COUNT(CASE WHEN status = 'defaulted' THEN 1 END) as defaulted_count,
            AVG(monthly_installment) as avg_installment
          FROM ownership_vehicles o
          WHERE ${whereClause}
        `).get(...params);
      }

      res.json({ data: ownership, stats, count: ownership.length });
    } catch (error) {
      res.status(500).json({ message: 'خطأ في جلب تقرير التمليك', error: error.message });
    }
  });

  // تقرير الصيانة
  router.get('/maintenance', auth, (req, res) => {
    try {
      const { status, vehicle_id, type, from_date, to_date, include_stats } = req.query;

      let whereClause = '1=1';
      const params = [];

      if (status && status !== 'all') {
        whereClause += ' AND m.status = ?';
        params.push(status);
      }
      if (vehicle_id) {
        whereClause += ' AND m.vehicle_id = ?';
        params.push(vehicle_id);
      }
      if (type) {
        whereClause += ' AND m.type = ?';
        params.push(type);
      }
      if (from_date) {
        whereClause += ' AND m.maintenance_date >= ?';
        params.push(from_date);
      }
      if (to_date) {
        whereClause += ' AND m.maintenance_date <= ?';
        params.push(to_date);
      }

      const maintenance = db.prepare(`
        SELECT 
          m.*,
          v.plate_number as vehicle_plate,
          v.brand as vehicle_brand,
          v.model as vehicle_model
        FROM maintenance m
        LEFT JOIN vehicles v ON m.vehicle_id = v.id
        WHERE ${whereClause}
        ORDER BY m.maintenance_date DESC
      `).all(...params);

      let stats = null;
      if (include_stats === 'true') {
        stats = db.prepare(`
          SELECT 
            COUNT(*) as total_count,
            COALESCE(SUM(cost), 0) as total_cost,
            AVG(cost) as avg_cost,
            COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_count,
            COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_count,
            COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as in_progress_count
          FROM maintenance m
          WHERE ${whereClause}
        `).get(...params);

        // أكثر أنواع الصيانة
        const topTypes = db.prepare(`
          SELECT type, COUNT(*) as count, SUM(cost) as total_cost
          FROM maintenance m
          WHERE ${whereClause}
          GROUP BY type
          ORDER BY count DESC
          LIMIT 5
        `).all(...params);
        stats.top_types = topTypes;
      }

      res.json({ data: maintenance, stats, count: maintenance.length });
    } catch (error) {
      res.status(500).json({ message: 'خطأ في جلب تقرير الصيانة', error: error.message });
    }
  });

  // تقرير التأمين
  router.get('/insurance', auth, (req, res) => {
    try {
      const { status, vehicle_id, company, include_stats } = req.query;

      let whereClause = '1=1';
      const params = [];

      if (status === 'active') {
        whereClause += ' AND i.end_date >= date("now")';
      } else if (status === 'expired') {
        whereClause += ' AND i.end_date < date("now")';
      }
      if (vehicle_id) {
        whereClause += ' AND i.vehicle_id = ?';
        params.push(vehicle_id);
      }
      if (company) {
        whereClause += ' AND i.company = ?';
        params.push(company);
      }

      const insurance = db.prepare(`
        SELECT 
          i.*,
          v.plate_number as vehicle_plate,
          v.brand as vehicle_brand,
          v.model as vehicle_model,
          CASE WHEN i.end_date >= date('now', 'localtime') THEN 'ساري' ELSE 'منتهي' END as status_text,
          CAST(julianday(i.end_date) - julianday(date('now', 'localtime')) AS INTEGER) as days_remaining
        FROM insurance i
        LEFT JOIN vehicles v ON i.vehicle_id = v.id
        WHERE ${whereClause}
        ORDER BY i.end_date ASC
      `).all(...params);

      let stats = null;
      if (include_stats === 'true') {
        stats = db.prepare(`
          SELECT 
            COUNT(*) as total_count,
            COALESCE(SUM(amount), 0) as total_amount,
            COUNT(CASE WHEN end_date >= date('now', 'localtime') THEN 1 END) as active_count,
            COUNT(CASE WHEN end_date < date('now', 'localtime') THEN 1 END) as expired_count,
            COUNT(CASE WHEN end_date BETWEEN date('now', 'localtime') AND date('now', 'localtime', '+30 days') THEN 1 END) as expiring_soon
          FROM insurance i
          WHERE ${whereClause}
        `).get(...params);
      }

      res.json({ data: insurance, stats, count: insurance.length });
    } catch (error) {
      res.status(500).json({ message: 'خطأ في جلب تقرير التأمين', error: error.message });
    }
  });

  // تقرير الرخص
  router.get('/licenses', auth, (req, res) => {
    try {
      const { status, type, include_stats } = req.query;

      let whereClause = '1=1';
      const params = [];

      if (status === 'active') {
        whereClause += ' AND l.expiry_date >= date("now", "localtime")';
      } else if (status === 'expired') {
        whereClause += ' AND l.expiry_date < date("now", "localtime")';
      }
      if (type) {
        whereClause += ' AND l.license_type = ?';
        params.push(type);
      }

      const licenses = db.prepare(`
        SELECT 
          l.*,
          v.plate_number as vehicle_plate,
          CASE WHEN l.expiry_date >= date('now', 'localtime') THEN 'سارية' ELSE 'منتهية' END as status_text,
          CAST(julianday(l.expiry_date) - julianday(date('now', 'localtime')) AS INTEGER) as days_remaining
        FROM licenses l
        LEFT JOIN vehicles v ON l.vehicle_id = v.id
        WHERE ${whereClause}
        ORDER BY l.expiry_date ASC
      `).all(...params);

      let stats = null;
      if (include_stats === 'true') {
        stats = db.prepare(`
          SELECT 
            COUNT(*) as total_count,
            COUNT(CASE WHEN expiry_date >= date('now', 'localtime') THEN 1 END) as active_count,
            COUNT(CASE WHEN expiry_date < date('now', 'localtime') THEN 1 END) as expired_count,
            COUNT(CASE WHEN expiry_date BETWEEN date('now', 'localtime') AND date('now', 'localtime', '+30 days') THEN 1 END) as expiring_soon
          FROM licenses l
          WHERE ${whereClause}
        `).get(...params);
      }

      res.json({ data: licenses, stats, count: licenses.length });
    } catch (error) {
      res.status(500).json({ message: 'خطأ في جلب تقرير الرخص', error: error.message });
    }
  });

  // تقرير المصروفات
  router.get('/expenses', auth, (req, res) => {
    try {
      const { category, vehicle_id, from_date, to_date, include_stats } = req.query;

      let whereClause = '1=1';
      const params = [];

      if (category) {
        whereClause += ' AND e.category = ?';
        params.push(category);
      }
      if (vehicle_id) {
        whereClause += ' AND e.vehicle_id = ?';
        params.push(vehicle_id);
      }
      if (from_date) {
        whereClause += ' AND e.expense_date >= ?';
        params.push(from_date);
      }
      if (to_date) {
        whereClause += ' AND e.expense_date <= ?';
        params.push(to_date);
      }

      const expenses = db.prepare(`
        SELECT 
          e.*,
          v.plate_number as vehicle_plate
        FROM expenses e
        LEFT JOIN vehicles v ON e.vehicle_id = v.id
        WHERE ${whereClause}
        ORDER BY e.expense_date DESC
      `).all(...params);

      let stats = null;
      if (include_stats === 'true') {
        stats = db.prepare(`
          SELECT 
            COUNT(*) as total_count,
            COALESCE(SUM(amount), 0) as total_amount,
            AVG(amount) as avg_amount
          FROM expenses e
          WHERE ${whereClause}
        `).get(...params);

        // تصنيف المصروفات
        const byCategory = db.prepare(`
          SELECT category, COUNT(*) as count, SUM(amount) as total
          FROM expenses e
          WHERE ${whereClause}
          GROUP BY category
          ORDER BY total DESC
        `).all(...params);
        stats.by_category = byCategory;
      }

      res.json({ data: expenses, stats, count: expenses.length });
    } catch (error) {
      res.status(500).json({ message: 'خطأ في جلب تقرير المصروفات', error: error.message });
    }
  });

  // التقرير الشامل (Dashboard)
  router.get('/summary', auth, (req, res) => {
    try {
      const { from_date, to_date } = req.query;

      let dateFilter = '';
      const params = [];
      if (from_date && to_date) {
        dateFilter = ' AND created_at BETWEEN ? AND ?';
        params.push(from_date, to_date);
      }

      const summary = {
        drivers: db.prepare(`
          SELECT 
            COUNT(*) as total,
            SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
            SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END) as inactive
          FROM drivers
        `).get(),

        vehicles: db.prepare(`
          SELECT 
            COUNT(*) as total,
            SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) as available,
            SUM(CASE WHEN status = 'assigned' THEN 1 ELSE 0 END) as assigned,
            SUM(CASE WHEN status = 'maintenance' THEN 1 ELSE 0 END) as maintenance
          FROM vehicles
        `).get(),

        payments: db.prepare(`
          SELECT 
            COUNT(*) as total,
            COALESCE(SUM(amount), 0) as total_amount,
            COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END), 0) as paid,
            COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0) as pending,
            COALESCE(SUM(CASE WHEN status = 'overdue' THEN amount ELSE 0 END), 0) as overdue
          FROM payments
        `).get(),

        debts: db.prepare(`
          SELECT 
            COUNT(*) as total,
            COALESCE(SUM(amount), 0) as total_debt,
            COALESCE(SUM(paid_amount), 0) as paid,
            COALESCE(SUM(amount - COALESCE(paid_amount, 0)), 0) as remaining
          FROM debts
        `).get(),

        ownership: db.prepare(`
          SELECT 
            COUNT(*) as total,
            COALESCE(SUM(total_amount), 0) as total_value,
            COALESCE(SUM(paid_amount), 0) as paid,
            COALESCE(SUM(total_amount - COALESCE(paid_amount, 0)), 0) as remaining
          FROM ownership_vehicles
        `).get(),

        maintenance: db.prepare(`
          SELECT 
            COUNT(*) as total,
            COALESCE(SUM(cost), 0) as total_cost
          FROM maintenance
        `).get(),

        insurance: db.prepare(`
          SELECT 
            COUNT(*) as total,
            COUNT(CASE WHEN end_date >= date('now', 'localtime') THEN 1 END) as active,
            COUNT(CASE WHEN end_date < date('now', 'localtime') THEN 1 END) as expired,
            COUNT(CASE WHEN end_date BETWEEN date('now', 'localtime') AND date('now', 'localtime', '+30 days') THEN 1 END) as expiring_soon
          FROM insurance
        `).get(),

        expenses: db.prepare(`
          SELECT 
            COUNT(*) as total,
            COALESCE(SUM(amount), 0) as total_amount
          FROM expenses
        `).get()
      };

      // الإيرادات والمصروفات الشهرية (آخر 12 شهر)
      const monthlyData = db.prepare(`
        SELECT 
          strftime('%Y-%m', payment_date) as month,
          SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END) as revenue
        FROM payments
        WHERE payment_date >= date('now', '-12 months')
        GROUP BY strftime('%Y-%m', payment_date)
        ORDER BY month
      `).all();

      const monthlyExpenses = db.prepare(`
        SELECT 
          strftime('%Y-%m', expense_date) as month,
          SUM(amount) as expenses
        FROM expenses
        WHERE expense_date >= date('now', '-12 months')
        GROUP BY strftime('%Y-%m', expense_date)
        ORDER BY month
      `).all();

      summary.monthly_revenue = monthlyData;
      summary.monthly_expenses = monthlyExpenses;

      res.json(summary);
    } catch (error) {
      res.status(500).json({ message: 'خطأ في جلب التقرير الشامل', error: error.message });
    }
  });


  // ==================== قوالب التقارير ====================

  // جلب قوالب التقارير
  router.get('/templates', auth, (req, res) => {
    try {
      const templates = db.prepare(`
        SELECT rt.*, u.name as created_by_name
        FROM report_templates rt
        LEFT JOIN users u ON rt.created_by = u.id
        WHERE rt.is_public = 1 OR rt.created_by = ?
        ORDER BY rt.created_at DESC
      `).all(req.user.id);
      res.json(templates);
    } catch (error) {
      res.status(500).json({ message: 'خطأ في جلب القوالب', error: error.message });
    }
  });

  // إنشاء قالب تقرير
  router.post('/templates', auth, (req, res) => {
    try {
      const { name, description, report_type, filters, columns, sort_by, sort_order, is_public } = req.body;
      const result = db.prepare(`
        INSERT INTO report_templates (name, description, report_type, filters, columns, sort_by, sort_order, is_public, created_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        name, description, report_type,
        JSON.stringify(filters || {}),
        JSON.stringify(columns || []),
        sort_by, sort_order || 'DESC',
        is_public ? 1 : 0, req.user.id
      );
      res.json({ id: result.lastInsertRowid, message: 'تم حفظ القالب بنجاح' });
    } catch (error) {
      res.status(500).json({ message: 'خطأ في حفظ القالب', error: error.message });
    }
  });

  // تحديث قالب
  router.put('/templates/:id', auth, (req, res) => {
    try {
      const { name, description, filters, columns, sort_by, sort_order, is_public } = req.body;
      db.prepare(`
        UPDATE report_templates SET 
          name = ?, description = ?, filters = ?, columns = ?, 
          sort_by = ?, sort_order = ?, is_public = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND created_by = ?
      `).run(
        name, description,
        JSON.stringify(filters || {}),
        JSON.stringify(columns || []),
        sort_by, sort_order, is_public ? 1 : 0,
        req.params.id, req.user.id
      );
      res.json({ message: 'تم تحديث القالب' });
    } catch (error) {
      res.status(500).json({ message: 'خطأ في تحديث القالب', error: error.message });
    }
  });

  // حذف قالب
  router.delete('/templates/:id', auth, (req, res) => {
    try {
      db.prepare('DELETE FROM report_templates WHERE id = ? AND created_by = ?').run(req.params.id, req.user.id);
      res.json({ message: 'تم حذف القالب' });
    } catch (error) {
      res.status(500).json({ message: 'خطأ في حذف القالب', error: error.message });
    }
  });

  // ==================== التقارير المجدولة ====================

  // جلب التقارير المجدولة
  router.get('/scheduled', auth, (req, res) => {
    try {
      const scheduled = db.prepare(`
        SELECT sr.*, u.name as created_by_name, rt.name as template_name
        FROM scheduled_reports sr
        LEFT JOIN users u ON sr.created_by = u.id
        LEFT JOIN report_templates rt ON sr.template_id = rt.id
        ORDER BY sr.created_at DESC
      `).all();

      // تحويل recipients من JSON
      const result = scheduled.map(s => ({
        ...s,
        recipients: s.recipients ? JSON.parse(s.recipients) : [],
        filters: s.filters ? JSON.parse(s.filters) : {}
      }));

      res.json(result);
    } catch (error) {
      res.status(500).json({ message: 'خطأ في جلب التقارير المجدولة', error: error.message });
    }
  });

  // إنشاء تقرير مجدول
  router.post('/scheduled', auth, (req, res) => {
    try {
      const {
        name, report_type, template_id, schedule_type, schedule_time,
        schedule_day, schedule_date, recipients, send_email, send_whatsapp,
        export_format, filters, is_active
      } = req.body;

      // حساب next_run
      const nextRun = calculateNextRun(schedule_type, schedule_time, schedule_day, schedule_date);

      const result = db.prepare(`
        INSERT INTO scheduled_reports (
          name, report_type, template_id, schedule_type, schedule_time,
          schedule_day, schedule_date, recipients, send_email, send_whatsapp,
          export_format, filters, is_active, next_run, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        name, report_type, template_id, schedule_type, schedule_time,
        schedule_day, schedule_date, JSON.stringify(recipients || []),
        send_email ? 1 : 0, send_whatsapp ? 1 : 0,
        export_format || 'pdf', JSON.stringify(filters || {}),
        is_active !== false ? 1 : 0, nextRun, req.user.id
      );

      res.json({ id: result.lastInsertRowid, message: 'تم إنشاء التقرير المجدول', next_run: nextRun });
    } catch (error) {
      res.status(500).json({ message: 'خطأ في إنشاء التقرير المجدول', error: error.message });
    }
  });

  // تحديث تقرير مجدول
  router.put('/scheduled/:id', auth, (req, res) => {
    try {
      const {
        name, report_type, template_id, schedule_type, schedule_time,
        schedule_day, schedule_date, recipients, send_email, send_whatsapp,
        export_format, filters, is_active
      } = req.body;

      const nextRun = calculateNextRun(schedule_type, schedule_time, schedule_day, schedule_date);

      db.prepare(`
        UPDATE scheduled_reports SET 
          name = ?, report_type = ?, template_id = ?, schedule_type = ?,
          schedule_time = ?, schedule_day = ?, schedule_date = ?,
          recipients = ?, send_email = ?, send_whatsapp = ?,
          export_format = ?, filters = ?, is_active = ?, next_run = ?
        WHERE id = ?
      `).run(
        name, report_type, template_id, schedule_type, schedule_time,
        schedule_day, schedule_date, JSON.stringify(recipients || []),
        send_email ? 1 : 0, send_whatsapp ? 1 : 0,
        export_format, JSON.stringify(filters || {}),
        is_active ? 1 : 0, nextRun, req.params.id
      );

      res.json({ message: 'تم تحديث التقرير المجدول', next_run: nextRun });
    } catch (error) {
      res.status(500).json({ message: 'خطأ في تحديث التقرير المجدول', error: error.message });
    }
  });

  // حذف تقرير مجدول
  router.delete('/scheduled/:id', auth, (req, res) => {
    try {
      db.prepare('DELETE FROM scheduled_reports WHERE id = ?').run(req.params.id);
      res.json({ message: 'تم حذف التقرير المجدول' });
    } catch (error) {
      res.status(500).json({ message: 'خطأ في حذف التقرير المجدول', error: error.message });
    }
  });

  // تشغيل تقرير مجدول يدوياً
  router.post('/scheduled/:id/run', auth, async (req, res) => {
    try {
      const scheduled = db.prepare('SELECT * FROM scheduled_reports WHERE id = ?').get(req.params.id);
      if (!scheduled) {
        return res.status(404).json({ message: 'التقرير غير موجود' });
      }

      // تنفيذ التقرير
      const result = await executeScheduledReport(scheduled, db);

      // تحديث last_run و next_run
      const nextRun = calculateNextRun(
        scheduled.schedule_type, scheduled.schedule_time,
        scheduled.schedule_day, scheduled.schedule_date
      );

      db.prepare(`
        UPDATE scheduled_reports SET last_run = CURRENT_TIMESTAMP, next_run = ? WHERE id = ?
      `).run(nextRun, req.params.id);

      res.json({ message: 'تم تنفيذ التقرير بنجاح', result });
    } catch (error) {
      res.status(500).json({ message: 'خطأ في تنفيذ التقرير', error: error.message });
    }
  });

  // ==================== سجل التقارير ====================

  // جلب سجل التقارير
  router.get('/history', auth, (req, res) => {
    try {
      const { limit = 50, report_type } = req.query;

      let whereClause = '1=1';
      const params = [];

      if (report_type) {
        whereClause += ' AND rh.report_type = ?';
        params.push(report_type);
      }

      const history = db.prepare(`
        SELECT rh.*, u.name as generated_by_name, sr.name as scheduled_name
        FROM report_history rh
        LEFT JOIN users u ON rh.generated_by = u.id
        LEFT JOIN scheduled_reports sr ON rh.scheduled_report_id = sr.id
        WHERE ${whereClause}
        ORDER BY rh.created_at DESC
        LIMIT ?
      `).all(...params, parseInt(limit));

      res.json(history);
    } catch (error) {
      res.status(500).json({ message: 'خطأ في جلب سجل التقارير', error: error.message });
    }
  });

  // حفظ تقرير في السجل
  router.post('/history', auth, (req, res) => {
    try {
      const { report_type, report_name, filters, record_count, export_format, file_path, scheduled_report_id } = req.body;

      const result = db.prepare(`
        INSERT INTO report_history (report_type, report_name, filters, record_count, export_format, file_path, generated_by, scheduled_report_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        report_type, report_name, JSON.stringify(filters || {}),
        record_count, export_format, file_path, req.user.id, scheduled_report_id
      );

      res.json({ id: result.lastInsertRowid, message: 'تم حفظ التقرير في السجل' });
    } catch (error) {
      res.status(500).json({ message: 'خطأ في حفظ التقرير', error: error.message });
    }
  });

  // ==================== دوال مساعدة ====================

  // حساب موعد التشغيل التالي
  function calculateNextRun(scheduleType, scheduleTime, scheduleDay, scheduleDate) {
    const now = new Date();
    let nextRun = new Date();

    const [hours, minutes] = (scheduleTime || '08:00').split(':').map(Number);
    nextRun.setHours(hours, minutes, 0, 0);

    switch (scheduleType) {
      case 'daily':
        if (nextRun <= now) {
          nextRun.setDate(nextRun.getDate() + 1);
        }
        break;

      case 'weekly':
        const targetDay = scheduleDay || 0; // 0 = Sunday
        const currentDay = nextRun.getDay();
        let daysUntil = targetDay - currentDay;
        if (daysUntil < 0 || (daysUntil === 0 && nextRun <= now)) {
          daysUntil += 7;
        }
        nextRun.setDate(nextRun.getDate() + daysUntil);
        break;

      case 'monthly':
        const targetDate = scheduleDate || 1;
        nextRun.setDate(targetDate);
        if (nextRun <= now) {
          nextRun.setMonth(nextRun.getMonth() + 1);
        }
        break;

      default:
        break;
    }

    return nextRun.toISOString();
  }

  // تنفيذ تقرير مجدول
  async function executeScheduledReport(scheduled, db) {
    const filters = scheduled.filters ? JSON.parse(scheduled.filters) : {};
    const recipients = scheduled.recipients ? JSON.parse(scheduled.recipients) : [];

    // جلب بيانات التقرير حسب النوع
    let reportData = [];
    let reportTitle = scheduled.name;

    switch (scheduled.report_type) {
      case 'drivers':
        reportData = db.prepare('SELECT * FROM drivers').all();
        break;
      case 'vehicles':
        reportData = db.prepare('SELECT * FROM vehicles').all();
        break;
      case 'payments':
        reportData = db.prepare('SELECT p.*, d.name as driver_name FROM payments p LEFT JOIN drivers d ON p.driver_id = d.id').all();
        break;
      case 'debts':
        reportData = db.prepare('SELECT d.*, dr.name as driver_name FROM debts d LEFT JOIN drivers dr ON d.driver_id = dr.id').all();
        break;
      case 'maintenance':
        reportData = db.prepare('SELECT m.*, v.plate_number FROM maintenance m LEFT JOIN vehicles v ON m.vehicle_id = v.id').all();
        break;
      case 'expenses':
        reportData = db.prepare('SELECT * FROM expenses').all();
        break;
      default:
        reportData = [];
    }

    // حفظ في السجل
    db.prepare(`
      INSERT INTO report_history (report_type, report_name, filters, record_count, export_format, generated_by, scheduled_report_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      scheduled.report_type, reportTitle, scheduled.filters,
      reportData.length, scheduled.export_format, scheduled.created_by, scheduled.id
    );

    // إرسال للمستلمين (يمكن إضافة منطق الإرسال هنا)
    console.log(`📊 تم تنفيذ التقرير المجدول: ${reportTitle}`);
    console.log(`📧 المستلمين: ${recipients.join(', ')}`);
    console.log(`📝 عدد السجلات: ${reportData.length}`);

    return {
      report_type: scheduled.report_type,
      record_count: reportData.length,
      recipients_count: recipients.length,
      executed_at: new Date().toISOString()
    };
  }

  // ==================== تصدير التقارير من السيرفر ====================

  // تصدير CSV من السيرفر
  router.get('/export/csv/:reportType', auth, (req, res) => {
    try {
      const { reportType } = req.params;
      const { status, from_date, to_date } = req.query;

      const data = getReportDataForExport(reportType, { status, from_date, to_date }, db);

      if (data.length === 0) {
        return res.status(404).json({ message: 'لا توجد بيانات للتصدير' });
      }

      const headers = Object.keys(data[0]);
      let csvContent = '\ufeff' + headers.join(',') + '\n';

      data.forEach(row => {
        const values = headers.map(h => {
          let v = row[h];
          if (v === null || v === undefined) v = '';
          if (typeof v === 'string' && (v.includes(',') || v.includes('"') || v.includes('\n'))) {
            v = `"${v.replace(/"/g, '""')}"`;
          }
          return v;
        });
        csvContent += values.join(',') + '\n';
      });

      const filename = `${reportType}_${new Date().toISOString().split('T')[0]}.csv`;

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(csvContent);

      // حفظ في السجل
      saveExportHistory(db, req.user.id, reportType, data.length, 'csv');
    } catch (error) {
      res.status(500).json({ message: 'خطأ في تصدير CSV', error: error.message });
    }
  });

  // تصدير JSON من السيرفر
  router.get('/export/json/:reportType', auth, (req, res) => {
    try {
      const { reportType } = req.params;
      const { status, from_date, to_date } = req.query;

      const data = getReportDataForExport(reportType, { status, from_date, to_date }, db);

      if (data.length === 0) {
        return res.status(404).json({ message: 'لا توجد بيانات للتصدير' });
      }

      const filename = `${reportType}_${new Date().toISOString().split('T')[0]}.json`;

      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.json({
        report_type: reportType,
        generated_at: new Date().toISOString(),
        record_count: data.length,
        data: data
      });

      // حفظ في السجل
      saveExportHistory(db, req.user.id, reportType, data.length, 'json');
    } catch (error) {
      res.status(500).json({ message: 'خطأ في تصدير JSON', error: error.message });
    }
  });

  // تصدير Excel من السيرفر (HTML format)
  router.get('/export/excel/:reportType', auth, (req, res) => {
    try {
      const { reportType } = req.params;
      const { status, from_date, to_date } = req.query;

      const data = getReportDataForExport(reportType, { status, from_date, to_date }, db);

      if (data.length === 0) {
        return res.status(404).json({ message: 'لا توجد بيانات للتصدير' });
      }

      const headers = Object.keys(data[0]);
      const reportTitles = {
        drivers: 'تقرير السائقين',
        vehicles: 'تقرير المركبات',
        payments: 'تقرير المدفوعات',
        debts: 'تقرير الديون',
        ownership: 'تقرير التمليك',
        maintenance: 'تقرير الصيانة',
        insurance: 'تقرير التأمين',
        licenses: 'تقرير الرخص',
        expenses: 'تقرير المصروفات'
      };

      let html = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
        <head>
          <meta charset="utf-8">
          <style>
            table { border-collapse: collapse; direction: rtl; width: 100%; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: right; }
            th { background: #0ea5e9; color: white; font-weight: bold; }
            tr:nth-child(even) { background: #f8fafc; }
            .header { text-align: center; font-size: 18px; font-weight: bold; margin-bottom: 20px; }
            .info { text-align: center; color: #666; margin-bottom: 10px; }
          </style>
        </head>
        <body>
          <div class="header">${reportTitles[reportType] || reportType}</div>
          <div class="info">تاريخ التصدير: ${new Date().toLocaleDateString('ar-SA')} | عدد السجلات: ${data.length}</div>
          <table>
            <thead>
              <tr>${headers.map(h => `<th>${h.replace(/_/g, ' ')}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${data.map(row => `<tr>${headers.map(h => `<td>${row[h] ?? '-'}</td>`).join('')}</tr>`).join('')}
            </tbody>
          </table>
        </body>
        </html>
      `;

      const filename = `${reportType}_${new Date().toISOString().split('T')[0]}.xls`;

      res.setHeader('Content-Type', 'application/vnd.ms-excel; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send('\ufeff' + html);

      // حفظ في السجل
      saveExportHistory(db, req.user.id, reportType, data.length, 'excel');
    } catch (error) {
      res.status(500).json({ message: 'خطأ في تصدير Excel', error: error.message });
    }
  });

  // تصدير PDF من السيرفر (HTML for print)
  router.get('/export/pdf/:reportType', auth, (req, res) => {
    try {
      const { reportType } = req.params;
      const { status, from_date, to_date } = req.query;

      const data = getReportDataForExport(reportType, { status, from_date, to_date }, db);

      if (data.length === 0) {
        return res.status(404).json({ message: 'لا توجد بيانات للتصدير' });
      }

      const headers = Object.keys(data[0]);
      const reportTitles = {
        drivers: 'تقرير السائقين',
        vehicles: 'تقرير المركبات',
        payments: 'تقرير المدفوعات',
        debts: 'تقرير الديون',
        ownership: 'تقرير التمليك',
        maintenance: 'تقرير الصيانة',
        insurance: 'تقرير التأمين',
        licenses: 'تقرير الرخص',
        expenses: 'تقرير المصروفات'
      };

      const html = `
        <!DOCTYPE html>
        <html dir="rtl">
        <head>
          <meta charset="utf-8">
          <title>${reportTitles[reportType] || reportType}</title>
          <style>
            @page { size: A4 landscape; margin: 10mm; }
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body { font-family: 'Segoe UI', Tahoma, Arial, sans-serif; direction: rtl; padding: 15px; color: #333; font-size: 11px; }
            .header { text-align: center; margin-bottom: 20px; padding: 15px; background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%); border-radius: 8px; border-bottom: 3px solid #0ea5e9; }
            .header h1 { color: #0369a1; font-size: 22px; margin-bottom: 5px; }
            .header .date { color: #94a3b8; font-size: 10px; margin-top: 5px; }
            table { width: 100%; border-collapse: collapse; font-size: 10px; margin-top: 15px; }
            th, td { border: 1px solid #e2e8f0; padding: 6px 8px; text-align: right; }
            th { background: #0ea5e9; color: white; font-weight: 600; }
            tr:nth-child(even) { background: #f8fafc; }
            .footer { margin-top: 20px; text-align: center; color: #94a3b8; font-size: 9px; border-top: 1px solid #e2e8f0; padding-top: 10px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>${reportTitles[reportType] || reportType}</h1>
            <p class="date">تاريخ التقرير: ${new Date().toLocaleDateString('ar-SA')} - ${new Date().toLocaleTimeString('ar-SA')}</p>
          </div>
          <table>
            <thead>
              <tr>${headers.map(h => `<th>${h.replace(/_/g, ' ')}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${data.map(row => `<tr>${headers.map(h => `<td>${row[h] ?? '-'}</td>`).join('')}</tr>`).join('')}
            </tbody>
          </table>
          <div class="footer">
            <p>نظام إدارة السائقين - جميع الحقوق محفوظة ${new Date().getFullYear()}</p>
            <p>إجمالي السجلات: ${data.length}</p>
          </div>
          <script>window.onload = function() { window.print(); }</script>
        </body>
        </html>
      `;

      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.send(html);

      // حفظ في السجل
      saveExportHistory(db, req.user.id, reportType, data.length, 'pdf');
    } catch (error) {
      res.status(500).json({ message: 'خطأ في تصدير PDF', error: error.message });
    }
  });

  // دالة جلب بيانات التقرير للتصدير
  function getReportDataForExport(reportType, filters, db) {
    const { status, from_date, to_date } = filters;
    let data = [];

    switch (reportType) {
      case 'drivers':
        let driverWhere = '1=1';
        const driverParams = [];
        if (status && status !== 'all') { driverWhere += ' AND status = ?'; driverParams.push(status); }
        data = db.prepare(`
          SELECT id as الرقم, name as الاسم, phone as الهاتف, email as البريد,
            CASE WHEN status = 'active' THEN 'نشط' WHEN status = 'inactive' THEN 'غير نشط' ELSE 'موقوف' END as الحالة,
            license_number as رقم_الرخصة, join_date as تاريخ_الانضمام, rating as التقييم
          FROM drivers WHERE ${driverWhere} ORDER BY created_at DESC
        `).all(...driverParams);
        break;

      case 'vehicles':
        let vehicleWhere = '1=1';
        const vehicleParams = [];
        if (status && status !== 'all') { vehicleWhere += ' AND v.status = ?'; vehicleParams.push(status); }
        data = db.prepare(`
          SELECT v.plate_number as رقم_اللوحة, v.brand as الماركة, v.model as الموديل, v.year as السنة,
            CASE WHEN v.status = 'available' THEN 'متاح' WHEN v.status = 'assigned' THEN 'مخصص' WHEN v.status = 'maintenance' THEN 'صيانة' ELSE 'غير نشط' END as الحالة,
            d.name as السائق, v.mileage as الكيلومترات
          FROM vehicles v LEFT JOIN drivers d ON v.driver_id = d.id WHERE ${vehicleWhere} ORDER BY v.created_at DESC
        `).all(...vehicleParams);
        break;

      case 'payments':
        let paymentWhere = '1=1';
        const paymentParams = [];
        if (status && status !== 'all') { paymentWhere += ' AND p.status = ?'; paymentParams.push(status); }
        if (from_date) { paymentWhere += ' AND p.payment_date >= ?'; paymentParams.push(from_date); }
        if (to_date) { paymentWhere += ' AND p.payment_date <= ?'; paymentParams.push(to_date); }
        data = db.prepare(`
          SELECT p.id as الرقم, d.name as السائق, p.amount as المبلغ,
            CASE WHEN p.status = 'paid' THEN 'مدفوع' WHEN p.status = 'pending' THEN 'معلق' ELSE 'متأخر' END as الحالة,
            p.payment_date as تاريخ_الدفع, p.payment_type as نوع_الدفع
          FROM payments p LEFT JOIN drivers d ON p.driver_id = d.id WHERE ${paymentWhere} ORDER BY p.payment_date DESC
        `).all(...paymentParams);
        break;

      case 'debts':
        let debtWhere = '1=1';
        const debtParams = [];
        if (status && status !== 'all') { debtWhere += ' AND d.status = ?'; debtParams.push(status); }
        data = db.prepare(`
          SELECT d.id as الرقم, dr.name as السائق, d.amount as المبلغ_الكلي, d.paid_amount as المسدد,
            (d.amount - COALESCE(d.paid_amount, 0)) as المتبقي,
            CASE WHEN d.status = 'paid' THEN 'مسدد' WHEN d.status = 'pending' THEN 'معلق' ELSE 'متأخر' END as الحالة,
            d.due_date as تاريخ_الاستحقاق
          FROM debts d LEFT JOIN drivers dr ON d.driver_id = dr.id WHERE ${debtWhere} ORDER BY d.created_at DESC
        `).all(...debtParams);
        break;

      case 'ownership':
        let ownerWhere = '1=1';
        const ownerParams = [];
        if (status && status !== 'all') { ownerWhere += ' AND o.status = ?'; ownerParams.push(status); }
        data = db.prepare(`
          SELECT o.id as الرقم, d.name as السائق, v.plate_number as المركبة, o.total_amount as القيمة_الكلية,
            o.paid_amount as المسدد, (o.total_amount - COALESCE(o.paid_amount, 0)) as المتبقي,
            o.monthly_installment as القسط_الشهري,
            CASE WHEN o.status = 'active' THEN 'نشط' WHEN o.status = 'completed' THEN 'مكتمل' ELSE 'متعثر' END as الحالة
          FROM ownership_vehicles o LEFT JOIN drivers d ON o.driver_id = d.id LEFT JOIN vehicles v ON o.vehicle_id = v.id WHERE ${ownerWhere}
        `).all(...ownerParams);
        break;

      case 'maintenance':
        let maintWhere = '1=1';
        const maintParams = [];
        if (status && status !== 'all') { maintWhere += ' AND m.status = ?'; maintParams.push(status); }
        if (from_date) { maintWhere += ' AND m.maintenance_date >= ?'; maintParams.push(from_date); }
        if (to_date) { maintWhere += ' AND m.maintenance_date <= ?'; maintParams.push(to_date); }
        data = db.prepare(`
          SELECT m.id as الرقم, v.plate_number as المركبة, m.type as النوع, m.description as الوصف,
            m.cost as التكلفة, m.maintenance_date as التاريخ,
            CASE WHEN m.status = 'completed' THEN 'مكتملة' WHEN m.status = 'pending' THEN 'معلقة' ELSE 'قيد التنفيذ' END as الحالة
          FROM maintenance m LEFT JOIN vehicles v ON m.vehicle_id = v.id WHERE ${maintWhere} ORDER BY m.maintenance_date DESC
        `).all(...maintParams);
        break;

      case 'insurance':
        let insWhere = '1=1';
        const insParams = [];
        if (status === 'active') { insWhere += ' AND i.end_date >= date("now", "localtime")'; }
        else if (status === 'expired') { insWhere += ' AND i.end_date < date("now", "localtime")'; }
        data = db.prepare(`
          SELECT i.id as الرقم, v.plate_number as المركبة, i.company as الشركة, i.policy_number as رقم_الوثيقة,
            i.start_date as تاريخ_البداية, i.end_date as تاريخ_الانتهاء, i.amount as المبلغ,
            CASE WHEN i.end_date >= date('now', 'localtime') THEN 'ساري' ELSE 'منتهي' END as الحالة
          FROM insurance i LEFT JOIN vehicles v ON i.vehicle_id = v.id WHERE ${insWhere} ORDER BY i.end_date
        `).all(...insParams);
        break;

      case 'licenses':
        let licWhere = '1=1';
        const licParams = [];
        if (status === 'active') { licWhere += ' AND l.expiry_date >= date("now", "localtime")'; }
        else if (status === 'expired') { licWhere += ' AND l.expiry_date < date("now", "localtime")'; }
        data = db.prepare(`
          SELECT l.id as الرقم, l.license_type as النوع, l.license_number as رقم_الرخصة,
            l.issue_date as تاريخ_الإصدار, l.expiry_date as تاريخ_الانتهاء,
            CASE WHEN l.expiry_date >= date('now', 'localtime') THEN 'سارية' ELSE 'منتهية' END as الحالة
          FROM licenses l WHERE ${licWhere} ORDER BY l.expiry_date
        `).all(...licParams);
        break;

      case 'expenses':
        let expWhere = '1=1';
        const expParams = [];
        if (from_date) { expWhere += ' AND e.expense_date >= ?'; expParams.push(from_date); }
        if (to_date) { expWhere += ' AND e.expense_date <= ?'; expParams.push(to_date); }
        data = db.prepare(`
          SELECT e.id as الرقم, e.category as الفئة, e.description as الوصف, e.amount as المبلغ,
            e.expense_date as التاريخ, v.plate_number as المركبة
          FROM expenses e LEFT JOIN vehicles v ON e.vehicle_id = v.id WHERE ${expWhere} ORDER BY e.expense_date DESC
        `).all(...expParams);
        break;

      default:
        data = [];
    }

    return data;
  }

  // حفظ سجل التصدير
  function saveExportHistory(db, userId, reportType, recordCount, format) {
    try {
      db.prepare(`
        INSERT INTO report_history (report_type, report_name, record_count, export_format, generated_by)
        VALUES (?, ?, ?, ?, ?)
      `).run(reportType, `تصدير ${reportType}`, recordCount, format, userId);
    } catch (e) {
      console.error('خطأ في حفظ سجل التصدير:', e);
    }
  }

  return router;
};
