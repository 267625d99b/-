/**
 * Licenses Routes - مسارات الرخص
 * يدعم PostgreSQL مع جميع الوظائف المطلوبة
 */

const express = require('express');
const router = express.Router();
const { query } = require('../config/database-pg');
const { auth } = require('../middleware/auth');
const { success, error, paginated, created, updated, deleted, notFound, serverError } = require('../utils/responseHelper');
const { asyncHandler } = require('../middleware/errorHandler');

// ==================== Helper Functions ====================

// حساب حالة الصلاحية
function calculateStatus(expiryDate) {
  const today = new Date();
  const expiry = new Date(expiryDate);
  const daysUntilExpiry = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
  
  if (daysUntilExpiry < 0) return 'expired';
  if (daysUntilExpiry <= 7) return 'urgent';
  if (daysUntilExpiry <= 30) return 'warning';
  return 'active';
}

// ==================== الحصول على جميع الرخص ====================
router.get('/', auth, asyncHandler(async (req, res) => {
  const { type } = req.query;

  let driverLicenses = [];
  let vehicleLicenses = [];

  // رخص القيادة (من جدول السائقين)
  if (!type || type === 'all' || type === 'driver') {
    const result = await query(`
      SELECT 
        d.id,
        d.id as driver_id,
        d.name as driver_name,
        d.phone as driver_phone,
        d.email as driver_email,
        d.license_number,
        d.license_expiry as expiry_date,
        d.national_id,
        d.national_id_expiry,
        d.created_at,
        d.updated_at,
        'driver' as license_category,
        'قيادة' as license_type,
        (d.license_expiry - CURRENT_DATE)::INTEGER as days_until_expiry
      FROM drivers d 
      WHERE d.license_number IS NOT NULL AND d.license_number != ''
      ORDER BY d.license_expiry ASC
    `);
    
    driverLicenses = result.rows.map(license => ({
      ...license,
      computed_status: calculateStatus(license.expiry_date)
    }));
  }

  // رخص المركبات (استمارات)
  if (!type || type === 'all' || type === 'vehicle') {
    const result = await query(`
      SELECT 
        l.id,
        l.vehicle_id,
        l.license_number,
        l.license_type,
        l.issue_date,
        l.expiry_date,
        l.issuing_authority,
        l.cost,
        l.document_url,
        l.notes,
        l.status,
        l.created_at,
        l.updated_at,
        v.plate_number,
        v.brand as make,
        v.model,
        v.year,
        'vehicle' as license_category,
        (l.expiry_date - CURRENT_DATE)::INTEGER as days_until_expiry
      FROM licenses l 
      LEFT JOIN vehicles v ON l.vehicle_id = v.id 
      ORDER BY l.expiry_date ASC
    `);
    
    vehicleLicenses = result.rows.map(license => ({
      ...license,
      computed_status: calculateStatus(license.expiry_date)
    }));
  }

  return success(res, { driverLicenses, vehicleLicenses });
}));

// ==================== الحصول على رخصة واحدة ====================
router.get('/:id', auth, asyncHandler(async (req, res) => {
  const { category } = req.query;

  if (!category) {
    return error(res, 'يجب تحديد نوع الرخصة (category)', 400);
  }

  if (category === 'driver') {
    const result = await query(`
      SELECT 
        d.id,
        d.id as driver_id,
        d.name as driver_name,
        d.phone as driver_phone,
        d.email as driver_email,
        d.license_number,
        d.license_expiry as expiry_date,
        d.national_id,
        d.national_id_expiry,
        d.created_at,
        d.updated_at,
        'driver' as license_category,
        'قيادة' as license_type,
        (d.license_expiry - CURRENT_DATE)::INTEGER as days_until_expiry
      FROM drivers d 
      WHERE d.id = $1
    `, [req.params.id]);
    
    if (result.rows.length === 0) {
      return notFound(res, 'الرخصة غير موجودة');
    }
    
    const license = {
      ...result.rows[0],
      computed_status: calculateStatus(result.rows[0].expiry_date)
    };
    
    return success(res, license);
  } else if (category === 'vehicle') {
    const result = await query(`
      SELECT 
        l.*,
        v.plate_number,
        v.brand as make,
        v.model,
        v.year,
        'vehicle' as license_category,
        (l.expiry_date - CURRENT_DATE)::INTEGER as days_until_expiry
      FROM licenses l 
      LEFT JOIN vehicles v ON l.vehicle_id = v.id 
      WHERE l.id = $1
    `, [req.params.id]);
    
    if (result.rows.length === 0) {
      return notFound(res, 'الرخصة غير موجودة');
    }
    
    const license = {
      ...result.rows[0],
      computed_status: calculateStatus(result.rows[0].expiry_date)
    };
    
    return success(res, license);
  }

  return error(res, 'نوع رخصة غير صحيح', 400);
}));

// ==================== رخص سائق محدد ====================
router.get('/driver/:driverId', auth, asyncHandler(async (req, res) => {
  const result = await query(`
    SELECT 
      d.id,
      d.id as driver_id,
      d.name as driver_name,
      d.phone as driver_phone,
      d.license_number,
      d.license_expiry as expiry_date,
      d.national_id,
      d.national_id_expiry,
      'driver' as license_category,
      (d.license_expiry - CURRENT_DATE)::INTEGER as days_until_expiry
    FROM drivers d 
    WHERE d.id = $1
  `, [req.params.driverId]);
  
  const licenses = result.rows.map(license => ({
    ...license,
    computed_status: calculateStatus(license.expiry_date)
  }));
  
  return success(res, licenses);
}));

// ==================== رخص مركبة محددة ====================
router.get('/vehicle/:vehicleId', auth, asyncHandler(async (req, res) => {
  const result = await query(`
    SELECT 
      l.*,
      v.plate_number,
      v.brand as make,
      v.model,
      'vehicle' as license_category,
      (l.expiry_date - CURRENT_DATE)::INTEGER as days_until_expiry
    FROM licenses l 
    LEFT JOIN vehicles v ON l.vehicle_id = v.id 
    WHERE l.vehicle_id = $1
    ORDER BY l.expiry_date DESC
  `, [req.params.vehicleId]);
  
  const licenses = result.rows.map(license => ({
    ...license,
    computed_status: calculateStatus(license.expiry_date)
  }));
  
  return success(res, licenses);
}));

// ==================== إضافة رخصة جديدة ====================
router.post('/', auth, asyncHandler(async (req, res) => {
  const { category } = req.body;

  if (!category) {
    return error(res, 'يجب تحديد نوع الرخصة (category)', 400);
  }

  if (category === 'driver') {
    const { driver_id, license_number, license_type, issue_date, expiry_date, issuing_authority, notes } = req.body;

    // تحديث بيانات السائق
    await query(`
      UPDATE drivers SET 
        license_number = $1, 
        license_expiry = $2,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $3
    `, [license_number, expiry_date, driver_id]);

    // جلب البيانات المحدثة
    const result = await query(`
      SELECT 
        d.id,
        d.id as driver_id,
        d.name as driver_name,
        d.phone as driver_phone,
        d.license_number,
        d.license_expiry as expiry_date,
        'driver' as license_category,
        'قيادة' as license_type,
        (d.license_expiry - CURRENT_DATE)::INTEGER as days_until_expiry
      FROM drivers d 
      WHERE d.id = $1
    `, [driver_id]);

    const license = {
      ...result.rows[0],
      computed_status: calculateStatus(result.rows[0].expiry_date)
    };

    return created(res, license, 'تم إضافة رخصة القيادة بنجاح');
  } else if (category === 'vehicle') {
    const { vehicle_id, license_number, license_type, issue_date, expiry_date, issuing_authority, cost, document_url, notes } = req.body;

    // التحقق من عدم تكرار رقم الرخصة
    const existing = await query('SELECT id FROM licenses WHERE license_number = $1', [license_number]);
    if (existing.rows.length > 0) {
      return error(res, 'رقم الرخصة موجود مسبقاً', 400);
    }

    const result = await query(`
      INSERT INTO licenses (
        vehicle_id, license_number, license_type, issue_date, expiry_date,
        issuing_authority, cost, document_url, notes, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'active')
      RETURNING id
    `, [vehicle_id, license_number, license_type || 'استمارة', issue_date, expiry_date, issuing_authority, cost || 0, document_url, notes]);

    // جلب الرخصة الجديدة مع بيانات المركبة
    const newLicense = await query(`
      SELECT 
        l.*,
        v.plate_number,
        v.brand as make,
        v.model,
        'vehicle' as license_category,
        (l.expiry_date - CURRENT_DATE)::INTEGER as days_until_expiry
      FROM licenses l 
      LEFT JOIN vehicles v ON l.vehicle_id = v.id 
      WHERE l.id = $1
    `, [result.rows[0].id]);

    const license = {
      ...newLicense.rows[0],
      computed_status: calculateStatus(newLicense.rows[0].expiry_date)
    };

    return created(res, license, 'تم إضافة رخصة المركبة بنجاح');
  }

  return error(res, 'نوع رخصة غير صحيح', 400);
}));

// ==================== تحديث رخصة ====================
router.put('/:id', auth, asyncHandler(async (req, res) => {
  const { category } = req.body;

  if (!category) {
    return error(res, 'يجب تحديد نوع الرخصة (category)', 400);
  }

  if (category === 'driver') {
    const { driver_id, license_number, expiry_date, notes } = req.body;

    await query(`
      UPDATE drivers SET 
        license_number = $1, 
        license_expiry = $2,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $3
    `, [license_number, expiry_date, driver_id || req.params.id]);

    const result = await query(`
      SELECT 
        d.id,
        d.id as driver_id,
        d.name as driver_name,
        d.phone as driver_phone,
        d.license_number,
        d.license_expiry as expiry_date,
        'driver' as license_category,
        (d.license_expiry - CURRENT_DATE)::INTEGER as days_until_expiry
      FROM drivers d 
      WHERE d.id = $1
    `, [driver_id || req.params.id]);

    const license = {
      ...result.rows[0],
      computed_status: calculateStatus(result.rows[0].expiry_date)
    };

    return updated(res, license, 'تم تحديث رخصة القيادة بنجاح');
  } else if (category === 'vehicle') {
    const { vehicle_id, license_number, license_type, issue_date, expiry_date, issuing_authority, cost, document_url, status, notes } = req.body;

    // التحقق من عدم تكرار رقم الرخصة
    const existing = await query('SELECT id FROM licenses WHERE license_number = $1 AND id != $2', [license_number, req.params.id]);
    if (existing.rows.length > 0) {
      return error(res, 'رقم الرخصة موجود مسبقاً', 400);
    }

    await query(`
      UPDATE licenses SET
        vehicle_id = $1,
        license_number = $2,
        license_type = $3,
        issue_date = $4,
        expiry_date = $5,
        issuing_authority = $6,
        cost = $7,
        document_url = $8,
        status = $9,
        notes = $10,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $11
    `, [vehicle_id, license_number, license_type, issue_date, expiry_date, issuing_authority, cost, document_url, status || 'active', notes, req.params.id]);

    const result = await query(`
      SELECT 
        l.*,
        v.plate_number,
        v.brand as make,
        v.model,
        'vehicle' as license_category,
        (l.expiry_date - CURRENT_DATE)::INTEGER as days_until_expiry
      FROM licenses l 
      LEFT JOIN vehicles v ON l.vehicle_id = v.id 
      WHERE l.id = $1
    `, [req.params.id]);

    const license = {
      ...result.rows[0],
      computed_status: calculateStatus(result.rows[0].expiry_date)
    };

    return updated(res, license, 'تم تحديث رخصة المركبة بنجاح');
  }

  return error(res, 'نوع رخصة غير صحيح', 400);
}));

// ==================== حذف رخصة ====================
router.delete('/:id', auth, asyncHandler(async (req, res) => {
  const { category } = req.query;

  if (!category) {
    return error(res, 'يجب تحديد نوع الرخصة (category)', 400);
  }

  if (category === 'driver') {
    // لا نحذف السائق، فقط نمسح بيانات الرخصة
    await query(`
      UPDATE drivers SET 
        license_number = NULL, 
        license_expiry = NULL,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
    `, [req.params.id]);
    
    return deleted(res, 'تم حذف رخصة القيادة بنجاح');
  } else if (category === 'vehicle') {
    await query('DELETE FROM licenses WHERE id = $1', [req.params.id]);
    return deleted(res, 'تم حذف رخصة المركبة بنجاح');
  }

  return error(res, 'نوع رخصة غير صحيح', 400);
}));

// ==================== تجديد رخصة ====================
router.post('/:id/renew', auth, asyncHandler(async (req, res) => {
  const { category, new_expiry_date, renewal_cost, new_document_url, notes } = req.body;

  if (!category) {
    return error(res, 'يجب تحديد نوع الرخصة (category)', 400);
  }

  if (category === 'driver') {
    // جلب البيانات الحالية
    const current = await query('SELECT license_expiry FROM drivers WHERE id = $1', [req.params.id]);
    if (current.rows.length === 0) {
      return notFound(res, 'السائق غير موجود');
    }

    const oldExpiryDate = current.rows[0].license_expiry;

    // حفظ سجل التجديد
    await query(`
      INSERT INTO license_renewals (
        license_type, reference_id, old_expiry_date, new_expiry_date,
        renewal_cost, notes, renewed_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, ['driver', req.params.id, oldExpiryDate, new_expiry_date, renewal_cost || 0, notes, req.user.id]);

    // تحديث تاريخ الانتهاء
    await query(`
      UPDATE drivers SET 
        license_expiry = $1,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
    `, [new_expiry_date, req.params.id]);

    // جلب البيانات المحدثة
    const result = await query(`
      SELECT 
        d.id,
        d.id as driver_id,
        d.name as driver_name,
        d.phone as driver_phone,
        d.license_number,
        d.license_expiry as expiry_date,
        'driver' as license_category,
        (d.license_expiry - CURRENT_DATE)::INTEGER as days_until_expiry
      FROM drivers d 
      WHERE d.id = $1
    `, [req.params.id]);

    const license = {
      ...result.rows[0],
      computed_status: calculateStatus(result.rows[0].expiry_date)
    };

    return success(res, license, 'تم تجديد رخصة القيادة بنجاح');
  } else if (category === 'vehicle') {
    // جلب البيانات الحالية
    const current = await query('SELECT expiry_date FROM licenses WHERE id = $1', [req.params.id]);
    if (current.rows.length === 0) {
      return notFound(res, 'الرخصة غير موجودة');
    }

    const oldExpiryDate = current.rows[0].expiry_date;

    // حفظ سجل التجديد
    await query(`
      INSERT INTO license_renewals (
        license_type, reference_id, old_expiry_date, new_expiry_date,
        renewal_cost, notes, renewed_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, ['vehicle', req.params.id, oldExpiryDate, new_expiry_date, renewal_cost || 0, notes, req.user.id]);

    // تحديث الرخصة
    await query(`
      UPDATE licenses SET
        expiry_date = $1,
        document_url = COALESCE($2, document_url),
        cost = COALESCE($3, cost),
        status = 'active',
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $4
    `, [new_expiry_date, new_document_url, renewal_cost, req.params.id]);

    // جلب البيانات المحدثة
    const result = await query(`
      SELECT 
        l.*,
        v.plate_number,
        v.brand as make,
        v.model,
        'vehicle' as license_category,
        (l.expiry_date - CURRENT_DATE)::INTEGER as days_until_expiry
      FROM licenses l 
      LEFT JOIN vehicles v ON l.vehicle_id = v.id 
      WHERE l.id = $1
    `, [req.params.id]);

    const license = {
      ...result.rows[0],
      computed_status: calculateStatus(result.rows[0].expiry_date)
    };

    return success(res, license, 'تم تجديد رخصة المركبة بنجاح');
  }

  return error(res, 'نوع رخصة غير صحيح', 400);
}));

// ==================== سجل التجديدات ====================
router.get('/:id/renewals', auth, asyncHandler(async (req, res) => {
  const { category } = req.query;

  if (!category) {
    return error(res, 'يجب تحديد نوع الرخصة (category)', 400);
  }

  const result = await query(`
    SELECT 
      lr.*,
      u.name as renewed_by_name
    FROM license_renewals lr
    LEFT JOIN users u ON lr.renewed_by = u.id
    WHERE lr.license_type = $1 AND lr.reference_id = $2
    ORDER BY lr.created_at DESC
  `, [category, req.params.id]);

  return success(res, result.rows);
}));

// ==================== الرخص القريبة من الانتهاء ====================
router.get('/alerts/expiring', auth, asyncHandler(async (req, res) => {
  const { days = 30, type } = req.query;

  let driverLicenses = [];
  let vehicleLicenses = [];

  if (!type || type === 'all' || type === 'driver') {
    const result = await query(`
      SELECT 
        d.id,
        d.id as driver_id,
        d.name as driver_name,
        d.phone as driver_phone,
        d.license_number,
        d.license_expiry as expiry_date,
        'driver' as license_category,
        (d.license_expiry - CURRENT_DATE)::INTEGER as days_until_expiry
      FROM drivers d 
      WHERE d.license_number IS NOT NULL 
        AND d.license_expiry IS NOT NULL
        AND d.license_expiry <= CURRENT_DATE + $1::INTEGER
      ORDER BY d.license_expiry ASC
    `, [parseInt(days)]);

    driverLicenses = result.rows.map(license => ({
      ...license,
      computed_status: calculateStatus(license.expiry_date)
    }));
  }

  if (!type || type === 'all' || type === 'vehicle') {
    const result = await query(`
      SELECT 
        l.*,
        v.plate_number,
        v.brand as make,
        v.model,
        'vehicle' as license_category,
        (l.expiry_date - CURRENT_DATE)::INTEGER as days_until_expiry
      FROM licenses l 
      LEFT JOIN vehicles v ON l.vehicle_id = v.id 
      WHERE l.status = 'active'
        AND l.expiry_date <= CURRENT_DATE + $1::INTEGER
      ORDER BY l.expiry_date ASC
    `, [parseInt(days)]);

    vehicleLicenses = result.rows.map(license => ({
      ...license,
      computed_status: calculateStatus(license.expiry_date)
    }));
  }

  return success(res, { driverLicenses, vehicleLicenses });
}));

// ==================== إحصائيات الرخص ====================
router.get('/stats/summary', auth, asyncHandler(async (req, res) => {
  // إحصائيات رخص القيادة
  const driverStats = await query(`
    SELECT 
      COUNT(*) FILTER (WHERE license_number IS NOT NULL) as total,
      COUNT(*) FILTER (WHERE license_expiry >= CURRENT_DATE AND license_expiry > CURRENT_DATE + 30) as active,
      COUNT(*) FILTER (WHERE license_expiry >= CURRENT_DATE AND license_expiry <= CURRENT_DATE + 30 AND license_expiry > CURRENT_DATE + 7) as warning,
      COUNT(*) FILTER (WHERE license_expiry >= CURRENT_DATE AND license_expiry <= CURRENT_DATE + 7) as urgent,
      COUNT(*) FILTER (WHERE license_expiry < CURRENT_DATE) as expired
    FROM drivers
    WHERE license_number IS NOT NULL
  `);

  // إحصائيات رخص المركبات
  const vehicleStats = await query(`
    SELECT 
      COUNT(*) as total,
      COUNT(*) FILTER (WHERE expiry_date >= CURRENT_DATE AND expiry_date > CURRENT_DATE + 30) as active,
      COUNT(*) FILTER (WHERE expiry_date >= CURRENT_DATE AND expiry_date <= CURRENT_DATE + 30 AND expiry_date > CURRENT_DATE + 7) as warning,
      COUNT(*) FILTER (WHERE expiry_date >= CURRENT_DATE AND expiry_date <= CURRENT_DATE + 7) as urgent,
      COUNT(*) FILTER (WHERE expiry_date < CURRENT_DATE) as expired
    FROM licenses
    WHERE status = 'active'
  `);

  // توزيع أنواع رخص المركبات
  const vehicleByType = await query(`
    SELECT license_type, COUNT(*) as count
    FROM licenses
    WHERE status = 'active'
    GROUP BY license_type
  `);

  return success(res, {
    driver: {
      total: parseInt(driverStats.rows[0].total) || 0,
      active: parseInt(driverStats.rows[0].active) || 0,
      warning: parseInt(driverStats.rows[0].warning) || 0,
      urgent: parseInt(driverStats.rows[0].urgent) || 0,
      expired: parseInt(driverStats.rows[0].expired) || 0
    },
    vehicle: {
      total: parseInt(vehicleStats.rows[0].total) || 0,
      active: parseInt(vehicleStats.rows[0].active) || 0,
      warning: parseInt(vehicleStats.rows[0].warning) || 0,
      urgent: parseInt(vehicleStats.rows[0].urgent) || 0,
      expired: parseInt(vehicleStats.rows[0].expired) || 0,
      byType: vehicleByType.rows
    }
  });
}));

module.exports = router;
