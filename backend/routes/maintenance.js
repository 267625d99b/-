const express = require('express');
const router = express.Router();
const { query } = require('../config/database-pg');
const { auth } = require('../middleware/auth');
const { success, error, created, updated, deleted, notFound } = require('../utils/responseHelper');
const { validateId } = require('../middleware/validation');
const { asyncHandler } = require('../middleware/errorHandler');

// الحصول على جميع سجلات الصيانة
router.get('/', auth, asyncHandler(async (req, res) => {
  const result = await query(`
    SELECT 
      m.*,
      v.plate_number,
      v.brand as make,
      v.model,
      v.year,
      u.username as created_by_name
    FROM maintenance m
    INNER JOIN vehicles v ON m.vehicle_id = v.id
    LEFT JOIN users u ON m.created_by = u.id
    ORDER BY m.maintenance_date DESC, m.created_at DESC
  `);
  
  return success(res, result.rows);
}));

// الحصول على سجل صيانة واحد
router.get('/:id', auth, validateId(), asyncHandler(async (req, res) => {
  const result = await query(`
    SELECT 
      m.*,
      v.plate_number,
      v.brand as make,
      v.model,
      v.year,
      u.username as created_by_name
    FROM maintenance m
    INNER JOIN vehicles v ON m.vehicle_id = v.id
    LEFT JOIN users u ON m.created_by = u.id
    WHERE m.id = $1
  `, [req.params.id]);
  
  if (result.rows.length === 0) {
    return notFound(res, 'سجل الصيانة غير موجود');
  }
  
  return success(res, result.rows[0]);
}));

// الحصول على سجلات صيانة مركبة معينة
router.get('/vehicle/:vehicleId', auth, asyncHandler(async (req, res) => {
  const result = await query(`
    SELECT 
      m.*,
      u.username as created_by_name
    FROM maintenance m
    LEFT JOIN users u ON m.created_by = u.id
    WHERE m.vehicle_id = $1
    ORDER BY m.maintenance_date DESC
  `, [req.params.vehicleId]);
  
  return success(res, result.rows);
}));

// إضافة سجل صيانة جديد
router.post('/', auth, asyncHandler(async (req, res) => {
  const {
    vehicle_id,
    maintenance_type,
    description,
    cost,
    maintenance_date,
    next_maintenance_date,
    mileage,
    next_maintenance_mileage,
    service_provider,
    warranty_until,
    parts_replaced,
    status,
    priority,
    notes,
    receipt_image,
    created_by
  } = req.body;

  // توليد رقم صيانة تلقائي
  const maintenance_number = `MNT-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;

  const result = await query(`
    INSERT INTO maintenance (
      maintenance_number, vehicle_id, maintenance_type, description, cost,
      maintenance_date, next_maintenance_date, mileage, next_maintenance_mileage,
      service_provider, warranty_until, parts_replaced, status, priority,
      notes, receipt_image, created_by
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
    RETURNING id
  `, [
    maintenance_number, vehicle_id, maintenance_type, description, cost,
    maintenance_date, next_maintenance_date || null, mileage || null, next_maintenance_mileage || null,
    service_provider, warranty_until || null, parts_replaced, status, priority,
    notes, receipt_image || null, created_by || null
  ]);

  const newMaintenance = await query(`
    SELECT 
      m.*,
      v.plate_number,
      v.brand as make,
      v.model
    FROM maintenance m
    INNER JOIN vehicles v ON m.vehicle_id = v.id
    WHERE m.id = $1
  `, [result.rows[0].id]);

  return created(res, newMaintenance.rows[0], 'تم إضافة سجل الصيانة بنجاح');
}));

// تحديث سجل صيانة
router.put('/:id', auth, validateId(), asyncHandler(async (req, res) => {
  const {
    vehicle_id,
    maintenance_type,
    description,
    cost,
    maintenance_date,
    next_maintenance_date,
    mileage,
    next_maintenance_mileage,
    service_provider,
    warranty_until,
    parts_replaced,
    status,
    priority,
    notes,
    receipt_image
  } = req.body;

  await query(`
    UPDATE maintenance SET
      vehicle_id = $1,
      maintenance_type = $2,
      description = $3,
      cost = $4,
      maintenance_date = $5,
      next_maintenance_date = $6,
      mileage = $7,
      next_maintenance_mileage = $8,
      service_provider = $9,
      warranty_until = $10,
      parts_replaced = $11,
      status = $12,
      priority = $13,
      notes = $14,
      receipt_image = $15
    WHERE id = $16
  `, [
    vehicle_id, maintenance_type, description, cost,
    maintenance_date, next_maintenance_date || null, mileage || null, next_maintenance_mileage || null,
    service_provider, warranty_until || null, parts_replaced, status, priority,
    notes, receipt_image, req.params.id
  ]);

  const updatedMaintenance = await query(`
    SELECT 
      m.*,
      v.plate_number,
      v.brand as make,
      v.model
    FROM maintenance m
    INNER JOIN vehicles v ON m.vehicle_id = v.id
    WHERE m.id = $1
  `, [req.params.id]);

  return updated(res, updatedMaintenance.rows[0], 'تم تحديث سجل الصيانة بنجاح');
}));

// حذف سجل صيانة
router.delete('/:id', auth, validateId(), asyncHandler(async (req, res) => {
  await query('DELETE FROM maintenance WHERE id = $1', [req.params.id]);
  return deleted(res, 'تم حذف سجل الصيانة بنجاح');
}));

// الحصول على الصيانات القادمة (التنبيهات)
router.get('/alerts/upcoming', auth, asyncHandler(async (req, res) => {
  const { days = 30 } = req.query;
  
  const result = await query(`
    SELECT 
      m.*,
      v.plate_number,
      v.brand as make,
      v.model,
      v.year,
      (m.next_maintenance_date - CURRENT_DATE) as days_until
    FROM maintenance m
    INNER JOIN vehicles v ON m.vehicle_id = v.id
    WHERE m.next_maintenance_date IS NOT NULL
      AND m.next_maintenance_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + $1 * INTERVAL '1 day')
      AND m.status = 'completed'
    ORDER BY m.next_maintenance_date ASC
  `, [days]);
  
  return success(res, result.rows);
}));

// الحصول على الصيانات المتأخرة
router.get('/alerts/overdue', auth, asyncHandler(async (req, res) => {
  const result = await query(`
    SELECT 
      m.*,
      v.plate_number,
      v.brand as make,
      v.model,
      v.year,
      (CURRENT_DATE - m.next_maintenance_date) as days_overdue
    FROM maintenance m
    INNER JOIN vehicles v ON m.vehicle_id = v.id
    WHERE m.next_maintenance_date IS NOT NULL
      AND m.next_maintenance_date < CURRENT_DATE
      AND m.status = 'completed'
    ORDER BY m.next_maintenance_date ASC
  `);
  
  return success(res, result.rows);
}));

// إحصائيات الصيانة
router.get('/stats/summary', auth, asyncHandler(async (req, res) => {
  const { start_date, end_date, vehicle_id } = req.query;
  
  let dateFilter = '';
  let vehicleFilter = '';
  let paramIndex = 1;
  let params = [];
  
  if (start_date && end_date) {
    dateFilter = `AND maintenance_date BETWEEN $${paramIndex} AND $${paramIndex + 1}`;
    params.push(start_date, end_date);
    paramIndex += 2;
  }
  
  if (vehicle_id) {
    vehicleFilter = `AND vehicle_id = $${paramIndex}`;
    params.push(vehicle_id);
  }

  // إجمالي التكاليف
  const totalCost = await query(`
    SELECT COALESCE(SUM(cost), 0) as total
    FROM maintenance
    WHERE 1=1 ${dateFilter} ${vehicleFilter}
  `, params);

  // عدد الصيانات
  const count = await query(`
    SELECT COUNT(*) as total
    FROM maintenance
    WHERE 1=1 ${dateFilter} ${vehicleFilter}
  `, params);

  // الصيانات حسب النوع
  const byType = await query(`
    SELECT 
      maintenance_type,
      COUNT(*) as count,
      SUM(cost) as total_cost
    FROM maintenance
    WHERE 1=1 ${dateFilter} ${vehicleFilter}
    GROUP BY maintenance_type
    ORDER BY total_cost DESC
  `, params);

  // أكثر المركبات صيانة
  const topVehicles = await query(`
    SELECT 
      v.id,
      v.plate_number,
      v.brand as make,
      v.model,
      COUNT(m.id) as maintenance_count,
      SUM(m.cost) as total_cost
    FROM maintenance m
    INNER JOIN vehicles v ON m.vehicle_id = v.id
    WHERE 1=1 ${dateFilter.replace('AND', 'AND m.')}
    GROUP BY v.id, v.plate_number, v.brand, v.model
    ORDER BY total_cost DESC
    LIMIT 5
  `, params.slice(0, 2));

  // الصيانات القادمة
  const upcoming = await query(`
    SELECT COUNT(*) as count
    FROM maintenance
    WHERE next_maintenance_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '30 days')
      AND status = 'completed'
      ${vehicle_id ? 'AND vehicle_id = $1' : ''}
  `, vehicle_id ? [vehicle_id] : []);

  // الصيانات المتأخرة
  const overdue = await query(`
    SELECT COUNT(*) as count
    FROM maintenance
    WHERE next_maintenance_date < CURRENT_DATE
      AND status = 'completed'
      ${vehicle_id ? 'AND vehicle_id = $1' : ''}
  `, vehicle_id ? [vehicle_id] : []);

  return success(res, {
    totalCost: totalCost.rows[0].total,
    totalCount: count.rows[0].total,
    byType: byType.rows,
    topVehicles: topVehicles.rows,
    upcomingCount: upcoming.rows[0].count,
    overdueCount: overdue.rows[0].count
  });
}));

module.exports = router;
