/**
 * Drivers Routes - مسارات السائقين
 * يوفر جميع endpoints السائقين مع PostgreSQL
 */

const express = require('express');
const router = express.Router();
const { query } = require('../config/database-pg');
const { auth } = require('../middleware/auth');
const { success, error, paginated, created, updated, deleted, notFound } = require('../utils/responseHelper');
const { validateId } = require('../middleware/validation');
const { asyncHandler } = require('../middleware/errorHandler');

// جلب جميع السائقين مع دعم pagination
router.get('/', auth, asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 100;
  const offset = (page - 1) * limit;
  const search = req.query.search || '';
  const status = req.query.status || '';
  
  let queryStr = `
    SELECT d.*, v.plate_number as assigned_vehicle_plate, v.brand as assigned_vehicle_brand, v.model as assigned_vehicle_model
    FROM drivers d
    LEFT JOIN vehicles v ON d.vehicle_id = v.id
  `;
  let countQuery = 'SELECT COUNT(*) as total FROM drivers';
  const params = [];
  const conditions = [];
  let paramIndex = 1;
  
  if (search) {
    conditions.push(`(d.name ILIKE $${paramIndex} OR d.phone ILIKE $${paramIndex})`);
    params.push(`%${search}%`);
    paramIndex++;
  }
  
  if (status) {
    conditions.push(`d.status = $${paramIndex}`);
    params.push(status);
    paramIndex++;
  }
  
  if (conditions.length > 0) {
    const whereClause = ' WHERE ' + conditions.join(' AND ');
    queryStr += whereClause;
    countQuery += whereClause.replace(/d\./g, '');
  }
  
  queryStr += ` ORDER BY d.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
  params.push(limit, offset);
  
  const drivers = await query(queryStr, params);
  const countResult = await query(countQuery, params.slice(0, -2));
  
  return paginated(res, drivers.rows, {
    page,
    limit,
    total: parseInt(countResult.rows[0].total)
  });
}));

// جلب سائق واحد
router.get('/:id', auth, validateId(), asyncHandler(async (req, res) => {
  const result = await query(`
    SELECT d.*, v.plate_number as assigned_vehicle_plate, v.brand as assigned_vehicle_brand, v.model as assigned_vehicle_model
    FROM drivers d
    LEFT JOIN vehicles v ON d.vehicle_id = v.id
    WHERE d.id = $1
  `, [req.params.id]);
  
  if (result.rows.length === 0) {
    return notFound(res, 'السائق غير موجود');
  }
  
  return success(res, result.rows[0]);
}));

// إضافة سائق جديد
router.post('/', auth, asyncHandler(async (req, res) => {
  const { 
    name, phone, email, license_number, license_expiry, status, rating, vehicle, join_date,
    national_id, national_id_expiry, birth_date, address, city, avatar, nationality, blood_type, notes,
    emergency_contact_name, emergency_contact_phone, emergency_contact_relation
  } = req.body;
  
  const result = await query(`
    INSERT INTO drivers (
      name, phone, email, license_number, license_expiry, status, rating, vehicle, join_date,
      national_id, national_id_expiry, birth_date, address, city, avatar, nationality, blood_type, notes,
      emergency_contact_name, emergency_contact_phone, emergency_contact_relation
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21)
    RETURNING id
  `, [
    name, phone, email, license_number, license_expiry || null, status || 'active', rating || 5.0, vehicle, join_date || null,
    national_id, national_id_expiry || null, birth_date || null, address, city, avatar, nationality || 'سعودي', blood_type, notes,
    emergency_contact_name, emergency_contact_phone, emergency_contact_relation
  ]);
  
  return created(res, { id: result.rows[0].id }, 'تم إضافة السائق بنجاح');
}));

// تحديث سائق
router.put('/:id', auth, validateId(), asyncHandler(async (req, res) => {
  const { 
    name, phone, email, license_number, license_expiry, status, rating, vehicle, join_date,
    national_id, national_id_expiry, birth_date, address, city, avatar, nationality, blood_type, notes,
    emergency_contact_name, emergency_contact_phone, emergency_contact_relation
  } = req.body;
  
  await query(`
    UPDATE drivers SET 
      name = $1, phone = $2, email = $3, license_number = $4, license_expiry = $5, 
      status = $6, rating = $7, vehicle = $8, join_date = $9,
      national_id = $10, national_id_expiry = $11, birth_date = $12, address = $13, city = $14, avatar = $15, 
      nationality = $16, blood_type = $17, notes = $18,
      emergency_contact_name = $19, emergency_contact_phone = $20, emergency_contact_relation = $21,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = $22
  `, [
    name, phone, email, license_number, license_expiry || null, status, rating, vehicle, join_date || null,
    national_id, national_id_expiry || null, birth_date || null, address, city, avatar, nationality, blood_type, notes,
    emergency_contact_name, emergency_contact_phone, emergency_contact_relation,
    req.params.id
  ]);
  
  return updated(res, null, 'تم تحديث السائق بنجاح');
}));

// حذف سائق
router.delete('/:id', auth, validateId(), asyncHandler(async (req, res) => {
  await query('DELETE FROM drivers WHERE id = $1', [req.params.id]);
  return deleted(res, 'تم حذف السائق بنجاح');
}));

// جلب الملخص المالي للسائق
router.get('/:id/financial-summary', auth, validateId(), asyncHandler(async (req, res) => {
  const driverId = req.params.id;
  
  // جلب بيانات السائق
  const drivers = await query('SELECT * FROM drivers WHERE id = $1', [driverId]);
  if (drivers.rows.length === 0) {
    return notFound(res, 'السائق غير موجود');
  }
  
  // إجمالي المدفوعات
  const payments = await query(`
    SELECT 
      COALESCE(SUM(amount), 0) as total, 
      COALESCE(SUM(CASE WHEN status IN ('paid', 'completed') THEN amount ELSE 0 END), 0) as paid 
    FROM payments WHERE driver_id = $1
  `, [driverId]);
  
  const totalPayments = parseFloat(payments.rows[0]?.total || 0);
  const paidPayments = parseFloat(payments.rows[0]?.paid || 0);
  const pendingPayments = totalPayments - paidPayments;
  
  // إجمالي الديون
  const debts = await query(`
    SELECT 
      COALESCE(SUM(total_amount), 0) as total, 
      COALESCE(SUM(paid_amount), 0) as paid, 
      COALESCE(SUM(remaining_amount), 0) as remaining 
    FROM debts WHERE driver_id = $1
  `, [driverId]);
  
  const totalDebts = parseFloat(debts.rows[0]?.total || 0);
  const paidDebts = parseFloat(debts.rows[0]?.paid || 0);
  const remainingDebts = parseFloat(debts.rows[0]?.remaining || 0);
  
  // عقود التمليك
  const ownership = await query(`
    SELECT 
      COALESCE(SUM(total_price), 0) as total, 
      COALESCE(SUM(paid_amount), 0) as paid 
    FROM ownership_vehicles WHERE driver_id = $1
  `, [driverId]);
  
  const totalOwnership = parseFloat(ownership.rows[0]?.total || 0);
  const paidOwnership = parseFloat(ownership.rows[0]?.paid || 0);
  const remainingOwnership = totalOwnership - paidOwnership;
  
  // آخر المدفوعات
  const recentPayments = await query(`
    SELECT * FROM payments WHERE driver_id = $1 ORDER BY created_at DESC LIMIT 5
  `, [driverId]);
  
  return success(res, {
    driver: drivers.rows[0],
    payments: {
      total: totalPayments,
      paid: paidPayments,
      pending: pendingPayments
    },
    debts: {
      total: totalDebts,
      paid: paidDebts,
      remaining: remainingDebts
    },
    ownership: {
      total: totalOwnership,
      paid: paidOwnership,
      remaining: remainingOwnership
    },
    recentPayments: recentPayments.rows,
    summary: {
      totalDue: pendingPayments + remainingDebts + remainingOwnership,
      totalPaid: paidPayments + paidDebts + paidOwnership
    }
  });
}));

// إحصائيات السائقين
router.get('/stats/summary', auth, asyncHandler(async (req, res) => {
  const stats = await query(`
    SELECT 
      COUNT(*) as total,
      COUNT(CASE WHEN status = 'active' THEN 1 END) as active,
      COUNT(CASE WHEN status = 'inactive' THEN 1 END) as inactive,
      COUNT(CASE WHEN status = 'suspended' THEN 1 END) as suspended,
      COUNT(CASE WHEN license_expiry < CURRENT_DATE THEN 1 END) as expired_license,
      COUNT(CASE WHEN license_expiry BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days' THEN 1 END) as expiring_license
    FROM drivers
  `);
  
  return success(res, stats.rows[0]);
}));

// السائقين الذين تنتهي رخصهم قريباً
router.get('/expiring-licenses', auth, asyncHandler(async (req, res) => {
  const { days = 30 } = req.query;
  
  const result = await query(`
    SELECT d.*, 
           (d.license_expiry - CURRENT_DATE) as days_until_expiry,
           v.plate_number as assigned_vehicle_plate
    FROM drivers d
    LEFT JOIN vehicles v ON d.vehicle_id = v.id
    WHERE d.license_expiry IS NOT NULL 
      AND d.license_expiry <= CURRENT_DATE + $1 * INTERVAL '1 day'
    ORDER BY d.license_expiry ASC
  `, [parseInt(days)]);
  
  return success(res, result.rows);
}));

// تعيين مركبة لسائق
router.post('/:id/assign-vehicle', auth, validateId(), asyncHandler(async (req, res) => {
  const { vehicle_id } = req.body;
  const driverId = req.params.id;
  
  // إلغاء تعيين المركبة من السائق السابق
  await query('UPDATE drivers SET vehicle_id = NULL WHERE vehicle_id = $1', [vehicle_id]);
  
  // تعيين المركبة للسائق الجديد
  await query('UPDATE drivers SET vehicle_id = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [vehicle_id, driverId]);
  await query('UPDATE vehicles SET assigned_driver = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [driverId, vehicle_id]);
  
  return updated(res, null, 'تم تعيين المركبة بنجاح');
}));

// إلغاء تعيين مركبة من سائق
router.post('/:id/unassign-vehicle', auth, validateId(), asyncHandler(async (req, res) => {
  const driverId = req.params.id;
  
  const driver = await query('SELECT vehicle_id FROM drivers WHERE id = $1', [driverId]);
  if (driver.rows.length > 0 && driver.rows[0].vehicle_id) {
    await query('UPDATE vehicles SET assigned_driver = NULL WHERE id = $1', [driver.rows[0].vehicle_id]);
  }
  
  await query('UPDATE drivers SET vehicle_id = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = $1', [driverId]);
  
  return updated(res, null, 'تم إلغاء تعيين المركبة بنجاح');
}));

module.exports = router;
