/**
 * Settings Routes - مسارات الإعدادات
 * يوفر جميع endpoints الإعدادات مع PostgreSQL
 */

const express = require('express');
const router = express.Router();
const { query } = require('../config/database-pg');
const { auth } = require('../middleware/auth');
const { success, error, paginated, created, updated, deleted, notFound, serverError } = require('../utils/responseHelper');
const { validate, validateId } = require('../middleware/validation');
const { asyncHandler } = require('../middleware/errorHandler');

// ==================== إعدادات النظام العامة ====================

// جلب إعدادات النظام
router.get('/', auth, asyncHandler(async (req, res) => {
  const result = await query('SELECT * FROM system_settings LIMIT 1');
  if (result.rows.length === 0) {
    // إنشاء إعدادات افتراضية
    await query(`
      INSERT INTO system_settings (company_name, currency, date_format) 
      VALUES ('شركتي', 'SAR', 'ar-SA')
    `);
    const newResult = await query('SELECT * FROM system_settings LIMIT 1');
    return success(res, newResult.rows[0]);
  }
  return success(res, result.rows[0]);
}));

// جلب إعدادات النظام
router.get('/system', auth, asyncHandler(async (req, res) => {
  const result = await query('SELECT * FROM system_settings LIMIT 1');
  if (result.rows.length === 0) {
    return success(res, {
      company_name: 'نظام إدارة السائقين',
      currency: 'SAR',
      date_format: 'ar-SA',
      timezone: 'Asia/Riyadh',
      language: 'ar',
      fiscal_year_start: '01-01',
      working_days: ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday'],
      working_hours: { start: '08:00', end: '17:00' },
      auto_backup: true,
      backup_frequency: 'daily',
      session_timeout: 30,
      max_login_attempts: 5,
      password_expiry_days: 90,
      require_2fa: false
    });
  }
  return success(res, result.rows[0]);
}));

// تحديث إعدادات النظام
router.put('/system', auth, asyncHandler(async (req, res) => {
  const {
    company_name, currency, date_format, timezone, language,
    fiscal_year_start, working_days, working_hours,
    auto_backup, backup_frequency, session_timeout,
    max_login_attempts, password_expiry_days, require_2fa
  } = req.body;

  const existing = await query('SELECT id FROM system_settings LIMIT 1');
  
  if (existing.rows.length === 0) {
    await query(`
      INSERT INTO system_settings (
        company_name, currency, date_format, timezone, language,
        fiscal_year_start, working_days, working_hours,
        auto_backup, backup_frequency, session_timeout,
        max_login_attempts, password_expiry_days, require_2fa
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
    `, [
      company_name, currency, date_format, timezone, language,
      fiscal_year_start, JSON.stringify(working_days), JSON.stringify(working_hours),
      auto_backup, backup_frequency, session_timeout,
      max_login_attempts, password_expiry_days, require_2fa
    ]);
  } else {
    await query(`
      UPDATE system_settings SET
        company_name = $1, currency = $2, date_format = $3, timezone = $4, language = $5,
        fiscal_year_start = $6, working_days = $7, working_hours = $8,
        auto_backup = $9, backup_frequency = $10, session_timeout = $11,
        max_login_attempts = $12, password_expiry_days = $13, require_2fa = $14,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $15
    `, [
      company_name, currency, date_format, timezone, language,
      fiscal_year_start, JSON.stringify(working_days), JSON.stringify(working_hours),
      auto_backup, backup_frequency, session_timeout,
      max_login_attempts, password_expiry_days, require_2fa,
      existing.rows[0].id
    ]);
  }

  return updated(res, null, 'تم حفظ إعدادات النظام بنجاح');
}));

// تحديث إعدادات الشركة
router.put('/company', auth, asyncHandler(async (req, res) => {
  const { company_name, company_logo, company_address, commercial_register, tax_number, phone, email } = req.body;
  
  await query(`
    UPDATE system_settings SET 
      company_name = $1, company_logo = $2, company_address = $3, 
      commercial_register = $4, tax_number = $5, company_phone = $6, company_email = $7,
      updated_at = CURRENT_TIMESTAMP
  `, [company_name, company_logo, company_address, commercial_register, tax_number, phone, email]);
  
  return updated(res, null, 'تم تحديث إعدادات الشركة بنجاح');
}));

// جلب إعدادات المدفوعات
router.get('/payments', auth, asyncHandler(async (req, res) => {
  const result = await query('SELECT currency, payment_methods, bank_name, bank_account, iban FROM system_settings LIMIT 1');
  if (result.rows.length === 0) {
    return success(res, {
      currency: 'SAR',
      payment_methods: ['cash', 'bank_transfer'],
      bank_name: '',
      bank_account: '',
      iban: ''
    });
  }
  const row = result.rows[0];
  return success(res, {
    currency: row.currency || 'SAR',
    payment_methods: row.payment_methods || ['cash', 'bank_transfer'],
    bank_name: row.bank_name || '',
    bank_account: row.bank_account || '',
    iban: row.iban || ''
  });
}));

// تحديث إعدادات المدفوعات
router.put('/payments', auth, asyncHandler(async (req, res) => {
  const { currency, payment_methods, bank_name, bank_account, iban } = req.body;
  
  await query(`
    UPDATE system_settings SET 
      currency = $1, payment_methods = $2, bank_name = $3, bank_account = $4, iban = $5,
      updated_at = CURRENT_TIMESTAMP
  `, [currency, JSON.stringify(payment_methods), bank_name, bank_account, iban]);
  
  return updated(res, null, 'تم تحديث إعدادات المدفوعات بنجاح');
}));

// تحديث إعدادات التنبيهات
router.put('/alerts', auth, asyncHandler(async (req, res) => {
  const { insurance_alert_days, license_alert_days, contract_alert_days, maintenance_alert_days } = req.body;
  
  await query(`
    UPDATE system_settings SET 
      insurance_alert_days = $1, license_alert_days = $2, 
      contract_alert_days = $3, maintenance_alert_days = $4,
      updated_at = CURRENT_TIMESTAMP
  `, [insurance_alert_days, license_alert_days, contract_alert_days, maintenance_alert_days]);
  
  return updated(res, null, 'تم تحديث إعدادات التنبيهات بنجاح');
}));

// ==================== إعدادات الهوية البصرية ====================

// جلب إعدادات الهوية البصرية
router.get('/branding', asyncHandler(async (req, res) => {
  const result = await query('SELECT * FROM branding_settings LIMIT 1');
  if (result.rows.length === 0) {
    await query(`
      INSERT INTO branding_settings (company_name, primary_color, secondary_color) 
      VALUES ('نظام إدارة السائقين', '#2563eb', '#7c3aed')
    `);
    const newResult = await query('SELECT * FROM branding_settings LIMIT 1');
    return success(res, newResult.rows[0]);
  }
  return success(res, result.rows[0]);
}));

// تحديث إعدادات الهوية البصرية
router.put('/branding', auth, asyncHandler(async (req, res) => {
  const {
    company_name, company_name_en, company_slogan,
    logo, logo_dark, favicon, stamp, watermark,
    primary_color, secondary_color, accent_color,
    print_header, print_footer, show_watermark, show_stamp, watermark_opacity,
    dark_mode, font_size, sidebar_style,
    report_template, receipt_template
  } = req.body;

  const existing = await query('SELECT id FROM branding_settings LIMIT 1');
  
  if (existing.rows.length === 0) {
    await query(`
      INSERT INTO branding_settings (
        company_name, company_name_en, company_slogan,
        logo, logo_dark, favicon, stamp, watermark,
        primary_color, secondary_color, accent_color,
        print_header, print_footer, show_watermark, show_stamp, watermark_opacity,
        dark_mode, font_size, sidebar_style,
        report_template, receipt_template
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21)
    `, [
      company_name, company_name_en, company_slogan,
      logo, logo_dark, favicon, stamp, watermark,
      primary_color, secondary_color, accent_color,
      print_header, print_footer, show_watermark, show_stamp, watermark_opacity,
      dark_mode, font_size, sidebar_style,
      report_template, receipt_template
    ]);
  } else {
    await query(`
      UPDATE branding_settings SET
        company_name = $1, company_name_en = $2, company_slogan = $3,
        logo = $4, logo_dark = $5, favicon = $6, stamp = $7, watermark = $8,
        primary_color = $9, secondary_color = $10, accent_color = $11,
        print_header = $12, print_footer = $13, show_watermark = $14, show_stamp = $15, watermark_opacity = $16,
        dark_mode = $17, font_size = $18, sidebar_style = $19,
        report_template = $20, receipt_template = $21,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $22
    `, [
      company_name, company_name_en, company_slogan,
      logo, logo_dark, favicon, stamp, watermark,
      primary_color, secondary_color, accent_color,
      print_header, print_footer, show_watermark, show_stamp, watermark_opacity,
      dark_mode, font_size, sidebar_style,
      report_template, receipt_template,
      existing.rows[0].id
    ]);
  }

  return updated(res, null, 'تم حفظ إعدادات الهوية البصرية بنجاح');
}));

// ==================== إعدادات الثيمات ====================

// جلب الثيم الحالي
router.get('/theme', auth, asyncHandler(async (req, res) => {
  const result = await query(
    'SELECT theme_data, custom_themes FROM user_themes WHERE user_id = $1',
    [req.user.id]
  );
  
  if (result.rows.length === 0) {
    return success(res, { theme: null, customThemes: [] });
  }
  
  return success(res, {
    theme: result.rows[0].theme_data,
    customThemes: result.rows[0].custom_themes || []
  });
}));

// حفظ الثيم الحالي
router.put('/theme', auth, asyncHandler(async (req, res) => {
  const { theme } = req.body;
  
  const existing = await query(
    'SELECT id FROM user_themes WHERE user_id = $1',
    [req.user.id]
  );
  
  if (existing.rows.length === 0) {
    await query(
      'INSERT INTO user_themes (user_id, theme_data) VALUES ($1, $2)',
      [req.user.id, theme]
    );
  } else {
    await query(
      'UPDATE user_themes SET theme_data = $1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $2',
      [theme, req.user.id]
    );
  }
  
  return updated(res, null, 'تم حفظ الثيم بنجاح');
}));

// حفظ الثيمات المخصصة
router.put('/custom-themes', auth, asyncHandler(async (req, res) => {
  const { customThemes } = req.body;
  
  const existing = await query(
    'SELECT id FROM user_themes WHERE user_id = $1',
    [req.user.id]
  );
  
  if (existing.rows.length === 0) {
    await query(
      'INSERT INTO user_themes (user_id, custom_themes) VALUES ($1, $2)',
      [req.user.id, customThemes]
    );
  } else {
    await query(
      'UPDATE user_themes SET custom_themes = $1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $2',
      [customThemes, req.user.id]
    );
  }
  
  return updated(res, null, 'تم حفظ الثيمات المخصصة بنجاح');
}));

// ==================== إدارة المستخدمين ====================

// جلب جميع المستخدمين
router.get('/users', auth, asyncHandler(async (req, res) => {
  const result = await query(
    'SELECT id, username, email, name, phone, role, is_active, created_at FROM users ORDER BY created_at DESC'
  );
  return success(res, result.rows);
}));

// إضافة مستخدم جديد
router.post('/users', auth, asyncHandler(async (req, res) => {
  const { username, email, password, name, phone, role } = req.body;
  const bcrypt = require('bcryptjs');
  
  // التحقق من عدم التكرار
  const existing = await query(
    'SELECT id FROM users WHERE username = $1 OR email = $2', 
    [username, email]
  );
  if (existing.rows.length > 0) {
    return error(res, 'اسم المستخدم أو البريد موجود مسبقاً', 400, 'DUPLICATE_ENTRY');
  }
  
  const hashedPassword = await bcrypt.hash(password, 10);
  const result = await query(
    'INSERT INTO users (username, email, password, name, phone, role) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
    [username, email, hashedPassword, name, phone, role || 'user']
  );
  
  return created(res, { id: result.rows[0].id }, 'تم إضافة المستخدم بنجاح');
}));

// تحديث مستخدم
router.put('/users/:id', auth, validateId(), asyncHandler(async (req, res) => {
  const { username, email, name, phone, role, is_active } = req.body;
  
  await query(
    'UPDATE users SET username = $1, email = $2, name = $3, phone = $4, role = $5, is_active = $6, updated_at = CURRENT_TIMESTAMP WHERE id = $7',
    [username, email, name, phone, role, is_active, req.params.id]
  );
  
  return updated(res, null, 'تم تحديث المستخدم بنجاح');
}));

// حذف مستخدم
router.delete('/users/:id', auth, validateId(), asyncHandler(async (req, res) => {
  if (req.params.id == req.user.id) {
    return error(res, 'لا يمكنك حذف حسابك الخاص', 400, 'CANNOT_DELETE_SELF');
  }
  await query('DELETE FROM users WHERE id = $1', [req.params.id]);
  return deleted(res, 'تم حذف المستخدم بنجاح');
}));

// ==================== سجل النشاطات ====================

// جلب سجل النشاطات
router.get('/activity-log', auth, asyncHandler(async (req, res) => {
  const { limit = 50, offset = 0 } = req.query;
  
  const logs = await query(`
    SELECT al.*, u.username, u.name as user_name 
    FROM activity_log al 
    LEFT JOIN users u ON al.user_id = u.id 
    ORDER BY al.created_at DESC 
    LIMIT $1 OFFSET $2
  `, [parseInt(limit), parseInt(offset)]);
  
  const count = await query('SELECT COUNT(*) as total FROM activity_log');
  
  return paginated(res, logs.rows, {
    page: Math.floor(parseInt(offset) / parseInt(limit)) + 1,
    limit: parseInt(limit),
    total: parseInt(count.rows[0].total)
  });
}));

// تسجيل نشاط جديد
router.post('/activity-log', auth, asyncHandler(async (req, res) => {
  const { action, entity_type, entity_id, details } = req.body;
  
  await query(
    'INSERT INTO activity_log (user_id, action, entity_type, entity_id, details, ip_address) VALUES ($1, $2, $3, $4, $5, $6)',
    [req.user.id, action, entity_type, entity_id, details, req.ip]
  );
  
  return created(res, null, 'تم تسجيل النشاط');
}));

// ==================== تصدير/استيراد الإعدادات ====================

// تصدير الإعدادات
router.get('/export', auth, asyncHandler(async (req, res) => {
  const settings = await query('SELECT * FROM system_settings LIMIT 1');
  return success(res, {
    exportDate: new Date().toISOString(),
    settings: settings.rows[0] || {}
  });
}));

// استيراد الإعدادات
router.post('/import', auth, asyncHandler(async (req, res) => {
  const { settings } = req.body;
  if (!settings) {
    return error(res, 'لا توجد إعدادات للاستيراد', 400, 'NO_SETTINGS');
  }
  
  const fields = Object.keys(settings).filter(k => k !== 'id' && k !== 'created_at' && k !== 'updated_at');
  
  if (fields.length > 0) {
    const setClause = fields.map((f, i) => `${f} = $${i + 1}`).join(', ');
    const values = fields.map(f => settings[f]);
    await query(`UPDATE system_settings SET ${setClause}`, values);
  }
  
  return updated(res, null, 'تم استيراد الإعدادات بنجاح');
}));

// إعادة تعيين النظام
router.post('/reset-system', auth, asyncHandler(async (req, res) => {
  const { confirmText } = req.body;
  
  if (confirmText !== 'RESET_ALL_DATA') {
    return error(res, 'نص التأكيد غير صحيح', 400, 'INVALID_CONFIRMATION');
  }
  
  const tables = [
    'payments', 'debts', 'debt_installments', 'ownership_vehicles',
    'maintenance', 'expenses', 'insurance', 'licenses', 'notifications', 'activity_log'
  ];
  
  for (const table of tables) {
    try {
      await query(`DELETE FROM ${table}`);
    } catch (e) {
      console.log(`Table ${table} might not exist`);
    }
  }
  
  await query(
    'INSERT INTO activity_log (user_id, action, entity_type, details) VALUES ($1, $2, $3, $4)',
    [req.user.id, 'SYSTEM_RESET', 'system', JSON.stringify({ resetAt: new Date() })]
  );
  
  return success(res, null, 'تم إعادة تعيين النظام بنجاح');
}));

// ==================== إدارة الفروع ====================

// جلب جميع الفروع
router.get('/branches', auth, asyncHandler(async (req, res) => {
  const result = await query(`
    SELECT b.*, u.name as manager_display_name
    FROM branches b
    LEFT JOIN users u ON b.manager_id = u.id
    ORDER BY b.is_main DESC, b.name ASC
  `);
  return success(res, result.rows);
}));

// جلب فرع واحد
router.get('/branches/:id', auth, validateId(), asyncHandler(async (req, res) => {
  const result = await query(`
    SELECT b.*, u.name as manager_display_name
    FROM branches b
    LEFT JOIN users u ON b.manager_id = u.id
    WHERE b.id = $1
  `, [req.params.id]);
  
  if (result.rows.length === 0) {
    return notFound(res, 'الفرع غير موجود');
  }
  return success(res, result.rows[0]);
}));

// إضافة فرع جديد
router.post('/branches', auth, asyncHandler(async (req, res) => {
  const { name, name_en, address, city, phone, email, manager_id, manager_name, is_main, working_hours, location, notes } = req.body;
  
  // إذا كان الفرع الرئيسي، إلغاء الفرع الرئيسي السابق
  if (is_main) {
    await query('UPDATE branches SET is_main = false WHERE is_main = true');
  }
  
  const result = await query(`
    INSERT INTO branches (name, name_en, address, city, phone, email, manager_id, manager_name, is_main, working_hours, location, notes)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
    RETURNING id
  `, [name, name_en, address, city, phone, email, manager_id, manager_name, is_main || false, working_hours, location, notes]);
  
  return created(res, { id: result.rows[0].id }, 'تم إضافة الفرع بنجاح');
}));

// تحديث فرع
router.put('/branches/:id', auth, validateId(), asyncHandler(async (req, res) => {
  const { name, name_en, address, city, phone, email, manager_id, manager_name, is_main, is_active, working_hours, location, notes } = req.body;
  
  // إذا كان الفرع الرئيسي، إلغاء الفرع الرئيسي السابق
  if (is_main) {
    await query('UPDATE branches SET is_main = false WHERE is_main = true AND id != $1', [req.params.id]);
  }
  
  await query(`
    UPDATE branches SET 
      name = $1, name_en = $2, address = $3, city = $4, phone = $5, email = $6,
      manager_id = $7, manager_name = $8, is_main = $9, is_active = $10,
      working_hours = $11, location = $12, notes = $13, updated_at = CURRENT_TIMESTAMP
    WHERE id = $14
  `, [name, name_en, address, city, phone, email, manager_id, manager_name, is_main, is_active, working_hours, location, notes, req.params.id]);
  
  return updated(res, null, 'تم تحديث الفرع بنجاح');
}));

// حذف فرع
router.delete('/branches/:id', auth, validateId(), asyncHandler(async (req, res) => {
  // التحقق من أنه ليس الفرع الرئيسي
  const branch = await query('SELECT is_main FROM branches WHERE id = $1', [req.params.id]);
  if (branch.rows.length > 0 && branch.rows[0].is_main) {
    return error(res, 'لا يمكن حذف الفرع الرئيسي', 400, 'CANNOT_DELETE_MAIN_BRANCH');
  }
  
  await query('DELETE FROM branches WHERE id = $1', [req.params.id]);
  return deleted(res, 'تم حذف الفرع بنجاح');
}));

// ==================== ساعات العمل ====================

// جلب ساعات العمل
router.get('/working-hours', auth, asyncHandler(async (req, res) => {
  const { branch_id } = req.query;
  
  let result;
  if (branch_id) {
    result = await query('SELECT * FROM working_hours WHERE branch_id = $1 ORDER BY day_of_week', [branch_id]);
  } else {
    result = await query('SELECT * FROM working_hours ORDER BY branch_id, day_of_week');
  }
  
  return success(res, result.rows);
}));

// تحديث ساعات العمل
router.put('/working-hours', auth, asyncHandler(async (req, res) => {
  const { branch_id, hours } = req.body;
  
  // حذف الساعات القديمة
  await query('DELETE FROM working_hours WHERE branch_id = $1', [branch_id]);
  
  // إضافة الساعات الجديدة
  for (const hour of hours) {
    await query(`
      INSERT INTO working_hours (branch_id, day_of_week, start_time, end_time, is_working_day, break_start, break_end)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, [branch_id, hour.day_of_week, hour.start_time, hour.end_time, hour.is_working_day, hour.break_start, hour.break_end]);
  }
  
  return updated(res, null, 'تم تحديث ساعات العمل بنجاح');
}));

// ==================== الإجازات والعطل ====================

// جلب جميع الإجازات
router.get('/holidays', auth, asyncHandler(async (req, res) => {
  const { year } = req.query;
  
  let result;
  if (year) {
    result = await query(`
      SELECT * FROM holidays 
      WHERE EXTRACT(YEAR FROM date) = $1 OR is_recurring = true
      ORDER BY date ASC
    `, [year]);
  } else {
    result = await query('SELECT * FROM holidays ORDER BY date ASC');
  }
  
  return success(res, result.rows);
}));

// إضافة إجازة
router.post('/holidays', auth, asyncHandler(async (req, res) => {
  const { name, name_en, date, end_date, type, is_recurring, applies_to_all, branch_ids, notes } = req.body;
  
  const result = await query(`
    INSERT INTO holidays (name, name_en, date, end_date, type, is_recurring, applies_to_all, branch_ids, notes)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING id
  `, [name, name_en, date, end_date, type || 'national', is_recurring || false, applies_to_all !== false, branch_ids, notes]);
  
  return created(res, { id: result.rows[0].id }, 'تم إضافة الإجازة بنجاح');
}));

// تحديث إجازة
router.put('/holidays/:id', auth, validateId(), asyncHandler(async (req, res) => {
  const { name, name_en, date, end_date, type, is_recurring, applies_to_all, branch_ids, notes } = req.body;
  
  await query(`
    UPDATE holidays SET 
      name = $1, name_en = $2, date = $3, end_date = $4, type = $5,
      is_recurring = $6, applies_to_all = $7, branch_ids = $8, notes = $9,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = $10
  `, [name, name_en, date, end_date, type, is_recurring, applies_to_all, branch_ids, notes, req.params.id]);
  
  return updated(res, null, 'تم تحديث الإجازة بنجاح');
}));

// حذف إجازة
router.delete('/holidays/:id', auth, validateId(), asyncHandler(async (req, res) => {
  await query('DELETE FROM holidays WHERE id = $1', [req.params.id]);
  return deleted(res, 'تم حذف الإجازة بنجاح');
}));

// ==================== مستندات الشركة ====================

// جلب جميع المستندات
router.get('/company-documents', auth, asyncHandler(async (req, res) => {
  const { category, type } = req.query;
  
  let queryStr = 'SELECT * FROM company_documents WHERE 1=1';
  const params = [];
  let paramIndex = 1;
  
  if (category) {
    queryStr += ` AND category = $${paramIndex++}`;
    params.push(category);
  }
  if (type) {
    queryStr += ` AND document_type = $${paramIndex++}`;
    params.push(type);
  }
  
  queryStr += ' ORDER BY created_at DESC';
  
  const result = await query(queryStr, params);
  return success(res, result.rows);
}));

// إضافة مستند
router.post('/company-documents', auth, asyncHandler(async (req, res) => {
  const { name, document_type, file_path, file_name, file_size, file_type, issue_date, expiry_date, issuing_authority, document_number, category, notes } = req.body;
  
  const result = await query(`
    INSERT INTO company_documents (name, document_type, file_path, file_name, file_size, file_type, issue_date, expiry_date, issuing_authority, document_number, category, uploaded_by, notes)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
    RETURNING id
  `, [name, document_type, file_path, file_name, file_size, file_type, issue_date, expiry_date, issuing_authority, document_number, category, req.user.id, notes]);
  
  return created(res, { id: result.rows[0].id }, 'تم إضافة المستند بنجاح');
}));

// تحديث مستند
router.put('/company-documents/:id', auth, validateId(), asyncHandler(async (req, res) => {
  const { name, document_type, file_path, file_name, issue_date, expiry_date, issuing_authority, document_number, category, is_active, notes } = req.body;
  
  await query(`
    UPDATE company_documents SET 
      name = $1, document_type = $2, file_path = $3, file_name = $4,
      issue_date = $5, expiry_date = $6, issuing_authority = $7, document_number = $8,
      category = $9, is_active = $10, notes = $11, updated_at = CURRENT_TIMESTAMP
    WHERE id = $12
  `, [name, document_type, file_path, file_name, issue_date, expiry_date, issuing_authority, document_number, category, is_active, notes, req.params.id]);
  
  return updated(res, null, 'تم تحديث المستند بنجاح');
}));

// حذف مستند
router.delete('/company-documents/:id', auth, validateId(), asyncHandler(async (req, res) => {
  await query('DELETE FROM company_documents WHERE id = $1', [req.params.id]);
  return deleted(res, 'تم حذف المستند بنجاح');
}));

// ==================== إعدادات الطباعة ====================

// جلب إعدادات الطباعة
router.get('/print', auth, asyncHandler(async (req, res) => {
  const result = await query('SELECT * FROM print_settings LIMIT 1');
  if (result.rows.length === 0) {
    // إنشاء إعدادات افتراضية
    await query(`
      INSERT INTO print_settings (paper_size, orientation, font_family, font_size)
      VALUES ('A4', 'portrait', 'Arial', 12)
    `);
    const newResult = await query('SELECT * FROM print_settings LIMIT 1');
    return success(res, newResult.rows[0]);
  }
  return success(res, result.rows[0]);
}));

// تحديث إعدادات الطباعة
router.put('/print', auth, asyncHandler(async (req, res) => {
  const { paper_size, orientation, margins, header_enabled, footer_enabled, header_content, footer_content, show_logo, show_watermark, watermark_text, watermark_opacity, font_family, font_size } = req.body;
  
  const existing = await query('SELECT id FROM print_settings LIMIT 1');
  
  if (existing.rows.length === 0) {
    await query(`
      INSERT INTO print_settings (paper_size, orientation, margins, header_enabled, footer_enabled, header_content, footer_content, show_logo, show_watermark, watermark_text, watermark_opacity, font_family, font_size)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
    `, [paper_size, orientation, margins, header_enabled, footer_enabled, header_content, footer_content, show_logo, show_watermark, watermark_text, watermark_opacity, font_family, font_size]);
  } else {
    await query(`
      UPDATE print_settings SET 
        paper_size = $1, orientation = $2, margins = $3, header_enabled = $4, footer_enabled = $5,
        header_content = $6, footer_content = $7, show_logo = $8, show_watermark = $9,
        watermark_text = $10, watermark_opacity = $11, font_family = $12, font_size = $13,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $14
    `, [paper_size, orientation, margins, header_enabled, footer_enabled, header_content, footer_content, show_logo, show_watermark, watermark_text, watermark_opacity, font_family, font_size, existing.rows[0].id]);
  }
  
  return updated(res, null, 'تم تحديث إعدادات الطباعة بنجاح');
}));

// جلب قوالب الطباعة
router.get('/print-templates', auth, asyncHandler(async (req, res) => {
  const { type } = req.query;
  
  let result;
  if (type) {
    result = await query('SELECT * FROM print_templates WHERE type = $1 ORDER BY name', [type]);
  } else {
    result = await query('SELECT * FROM print_templates ORDER BY type, name');
  }
  
  return success(res, result.rows);
}));

// إضافة قالب طباعة
router.post('/print-templates', auth, asyncHandler(async (req, res) => {
  const { name, type, content, styles, variables, is_default } = req.body;
  
  // إذا كان القالب الافتراضي، إلغاء القالب الافتراضي السابق
  if (is_default) {
    await query('UPDATE print_templates SET is_default = false WHERE type = $1 AND is_default = true', [type]);
  }
  
  const result = await query(`
    INSERT INTO print_templates (name, type, content, styles, variables, is_default, created_by)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING id
  `, [name, type, content, styles, variables, is_default || false, req.user.id]);
  
  return created(res, { id: result.rows[0].id }, 'تم إضافة القالب بنجاح');
}));

// تحديث قالب طباعة
router.put('/print-templates/:id', auth, validateId(), asyncHandler(async (req, res) => {
  const { name, type, content, styles, variables, is_default, is_active } = req.body;
  
  if (is_default) {
    await query('UPDATE print_templates SET is_default = false WHERE type = $1 AND is_default = true AND id != $2', [type, req.params.id]);
  }
  
  await query(`
    UPDATE print_templates SET 
      name = $1, type = $2, content = $3, styles = $4, variables = $5,
      is_default = $6, is_active = $7, updated_at = CURRENT_TIMESTAMP
    WHERE id = $8
  `, [name, type, content, styles, variables, is_default, is_active, req.params.id]);
  
  return updated(res, null, 'تم تحديث القالب بنجاح');
}));

// حذف قالب طباعة
router.delete('/print-templates/:id', auth, validateId(), asyncHandler(async (req, res) => {
  await query('DELETE FROM print_templates WHERE id = $1', [req.params.id]);
  return deleted(res, 'تم حذف القالب بنجاح');
}));

// ==================== قوالب التنبيهات ====================

// جلب قوالب التنبيهات
router.get('/alert-templates', auth, asyncHandler(async (req, res) => {
  const { type, channel } = req.query;
  
  let queryStr = 'SELECT * FROM alert_templates WHERE 1=1';
  const params = [];
  let paramIndex = 1;
  
  if (type) {
    queryStr += ` AND type = $${paramIndex++}`;
    params.push(type);
  }
  if (channel) {
    queryStr += ` AND channel = $${paramIndex++}`;
    params.push(channel);
  }
  
  queryStr += ' ORDER BY type, name';
  
  const result = await query(queryStr, params);
  return success(res, result.rows);
}));

// إضافة قالب تنبيه
router.post('/alert-templates', auth, asyncHandler(async (req, res) => {
  const { name, type, channel, subject, content, variables, send_before_days } = req.body;
  
  const result = await query(`
    INSERT INTO alert_templates (name, type, channel, subject, content, variables, send_before_days, created_by)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING id
  `, [name, type, channel, subject, content, variables, send_before_days || 7, req.user.id]);
  
  return created(res, { id: result.rows[0].id }, 'تم إضافة قالب التنبيه بنجاح');
}));

// تحديث قالب تنبيه
router.put('/alert-templates/:id', auth, validateId(), asyncHandler(async (req, res) => {
  const { name, type, channel, subject, content, variables, is_active, send_before_days } = req.body;
  
  await query(`
    UPDATE alert_templates SET 
      name = $1, type = $2, channel = $3, subject = $4, content = $5,
      variables = $6, is_active = $7, send_before_days = $8, updated_at = CURRENT_TIMESTAMP
    WHERE id = $9
  `, [name, type, channel, subject, content, variables, is_active, send_before_days, req.params.id]);
  
  return updated(res, null, 'تم تحديث قالب التنبيه بنجاح');
}));

// حذف قالب تنبيه
router.delete('/alert-templates/:id', auth, validateId(), asyncHandler(async (req, res) => {
  await query('DELETE FROM alert_templates WHERE id = $1', [req.params.id]);
  return deleted(res, 'تم حذف قالب التنبيه بنجاح');
}));

// ==================== الأدوار والصلاحيات ====================

// جلب جميع الأدوار
router.get('/roles', auth, asyncHandler(async (req, res) => {
  const result = await query('SELECT * FROM roles ORDER BY is_system DESC, name ASC');
  return success(res, result.rows);
}));

// جلب دور مع صلاحياته
router.get('/roles/:id', auth, validateId(), asyncHandler(async (req, res) => {
  const role = await query('SELECT * FROM roles WHERE id = $1', [req.params.id]);
  if (role.rows.length === 0) {
    return notFound(res, 'الدور غير موجود');
  }
  
  const permissions = await query('SELECT permission_id FROM role_permissions WHERE role_id = $1', [req.params.id]);
  
  return success(res, {
    ...role.rows[0],
    permissions: permissions.rows.map(p => p.permission_id)
  });
}));

// إضافة دور جديد
router.post('/roles', auth, asyncHandler(async (req, res) => {
  const { name, name_ar, description, permissions } = req.body;
  
  const result = await query(`
    INSERT INTO roles (name, name_ar, description)
    VALUES ($1, $2, $3)
    RETURNING id
  `, [name, name_ar, description]);
  
  const roleId = result.rows[0].id;
  
  // إضافة الصلاحيات
  if (permissions && permissions.length > 0) {
    for (const permission of permissions) {
      await query('INSERT INTO role_permissions (role_id, permission_id) VALUES ($1, $2)', [roleId, permission]);
    }
  }
  
  return created(res, { id: roleId }, 'تم إضافة الدور بنجاح');
}));

// تحديث دور
router.put('/roles/:id', auth, validateId(), asyncHandler(async (req, res) => {
  const { name, name_ar, description, permissions } = req.body;
  
  // التحقق من أنه ليس دور نظام
  const role = await query('SELECT is_system FROM roles WHERE id = $1', [req.params.id]);
  if (role.rows.length > 0 && role.rows[0].is_system) {
    return error(res, 'لا يمكن تعديل أدوار النظام', 400, 'CANNOT_MODIFY_SYSTEM_ROLE');
  }
  
  await query(`
    UPDATE roles SET name = $1, name_ar = $2, description = $3, updated_at = CURRENT_TIMESTAMP
    WHERE id = $4
  `, [name, name_ar, description, req.params.id]);
  
  // تحديث الصلاحيات
  await query('DELETE FROM role_permissions WHERE role_id = $1', [req.params.id]);
  if (permissions && permissions.length > 0) {
    for (const permission of permissions) {
      await query('INSERT INTO role_permissions (role_id, permission_id) VALUES ($1, $2)', [req.params.id, permission]);
    }
  }
  
  return updated(res, null, 'تم تحديث الدور بنجاح');
}));

// حذف دور
router.delete('/roles/:id', auth, validateId(), asyncHandler(async (req, res) => {
  // التحقق من أنه ليس دور نظام
  const role = await query('SELECT is_system FROM roles WHERE id = $1', [req.params.id]);
  if (role.rows.length > 0 && role.rows[0].is_system) {
    return error(res, 'لا يمكن حذف أدوار النظام', 400, 'CANNOT_DELETE_SYSTEM_ROLE');
  }
  
  await query('DELETE FROM role_permissions WHERE role_id = $1', [req.params.id]);
  await query('DELETE FROM roles WHERE id = $1', [req.params.id]);
  return deleted(res, 'تم حذف الدور بنجاح');
}));

router.get('/permissions', auth, asyncHandler(async (req, res) => {
  const permissions = [
    { id: 'drivers.view', name: 'عرض السائقين', category: 'السائقين' },
    { id: 'drivers.create', name: 'إضافة سائق', category: 'السائقين' },
    { id: 'drivers.edit', name: 'تعديل سائق', category: 'السائقين' },
    { id: 'drivers.delete', name: 'حذف سائق', category: 'السائقين' },
    { id: 'vehicles.view', name: 'عرض المركبات', category: 'المركبات' },
    { id: 'vehicles.create', name: 'إضافة مركبة', category: 'المركبات' },
    { id: 'vehicles.edit', name: 'تعديل مركبة', category: 'المركبات' },
    { id: 'vehicles.delete', name: 'حذف مركبة', category: 'المركبات' },
    { id: 'payments.view', name: 'عرض المدفوعات', category: 'المدفوعات' },
    { id: 'payments.create', name: 'إضافة مدفوعة', category: 'المدفوعات' },
    { id: 'payments.edit', name: 'تعديل مدفوعة', category: 'المدفوعات' },
    { id: 'payments.delete', name: 'حذف مدفوعة', category: 'المدفوعات' },
    { id: 'reports.view', name: 'عرض التقارير', category: 'التقارير' },
    { id: 'reports.export', name: 'تصدير التقارير', category: 'التقارير' },
    { id: 'settings.view', name: 'عرض الإعدادات', category: 'الإعدادات' },
    { id: 'settings.edit', name: 'تعديل الإعدادات', category: 'الإعدادات' },
    { id: 'users.view', name: 'عرض المستخدمين', category: 'المستخدمين' },
    { id: 'users.create', name: 'إضافة مستخدم', category: 'المستخدمين' },
    { id: 'users.edit', name: 'تعديل مستخدم', category: 'المستخدمين' },
    { id: 'users.delete', name: 'حذف مستخدم', category: 'المستخدمين' }
  ];
  return success(res, permissions);
}));

module.exports = router;
