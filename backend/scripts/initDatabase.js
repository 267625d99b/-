const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const initDatabase = async () => {
  let connection;
  
  try {
    // الاتصال بـ MySQL بدون تحديد قاعدة بيانات
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      port: process.env.DB_PORT || 3306
    });

    const dbName = process.env.DB_NAME || 'driver_management';
    console.log('🔄 جاري إنشاء قاعدة البيانات...');

    // إنشاء قاعدة البيانات
    await connection.query(`CREATE DATABASE IF NOT EXISTS ${dbName} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    console.log('✅ تم إنشاء قاعدة البيانات');

    // استخدام قاعدة البيانات
    await connection.query(`USE ${dbName}`);

    // ========== جدول الأدوار ==========
    await connection.query(`
      CREATE TABLE IF NOT EXISTS roles (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(50) UNIQUE NOT NULL,
        name_ar VARCHAR(100) NOT NULL,
        description TEXT,
        is_system BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ تم إنشاء جدول الأدوار');

    // ========== جدول الصلاحيات ==========
    await connection.query(`
      CREATE TABLE IF NOT EXISTS permissions (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(100) UNIQUE NOT NULL,
        name_ar VARCHAR(200) NOT NULL,
        module VARCHAR(50) NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ تم إنشاء جدول الصلاحيات');

    // ========== جدول ربط الأدوار بالصلاحيات ==========
    await connection.query(`
      CREATE TABLE IF NOT EXISTS role_permissions (
        id INT PRIMARY KEY AUTO_INCREMENT,
        role_id INT NOT NULL,
        permission_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
        FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE,
        UNIQUE KEY unique_role_permission (role_id, permission_id)
      )
    `);
    console.log('✅ تم إنشاء جدول ربط الأدوار بالصلاحيات');

    // ========== جدول المستخدمين (محدث) ==========
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT PRIMARY KEY AUTO_INCREMENT,
        username VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        phone VARCHAR(20),
        name VARCHAR(100),
        role ENUM('admin', 'manager', 'user') DEFAULT 'user',
        role_id INT,
        status ENUM('active', 'inactive', 'suspended') DEFAULT 'active',
        avatar TEXT,
        last_login TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE SET NULL,
        INDEX idx_status (status),
        INDEX idx_role (role)
      )
    `);
    console.log('✅ تم إنشاء جدول المستخدمين');

    // ========== جدول السائقين ==========
    await connection.query(`
      CREATE TABLE IF NOT EXISTS drivers (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(100) NOT NULL,
        phone VARCHAR(20) NOT NULL,
        email VARCHAR(100),
        license_number VARCHAR(50),
        license_expiry DATE,
        status ENUM('active', 'inactive', 'suspended') DEFAULT 'active',
        rating DECIMAL(3,2) DEFAULT 0,
        vehicle VARCHAR(100),
        join_date DATE,
        national_id VARCHAR(20),
        birth_date DATE,
        address TEXT,
        city VARCHAR(100),
        avatar TEXT,
        nationality VARCHAR(50),
        blood_type VARCHAR(10),
        notes TEXT,
        emergency_contact_name VARCHAR(100),
        emergency_contact_phone VARCHAR(20),
        emergency_contact_relation VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_status (status),
        INDEX idx_name (name)
      )
    `);
    console.log('✅ تم إنشاء جدول السائقين');

    // ========== جدول المركبات ==========
    await connection.query(`
      CREATE TABLE IF NOT EXISTS vehicles (
        id INT PRIMARY KEY AUTO_INCREMENT,
        plate_number VARCHAR(20) UNIQUE NOT NULL,
        make VARCHAR(50) NOT NULL,
        model VARCHAR(50) NOT NULL,
        year INT NOT NULL,
        status ENUM('active', 'maintenance', 'inactive') DEFAULT 'active',
        assigned_driver INT,
        mileage INT DEFAULT 0,
        color VARCHAR(30),
        vin VARCHAR(50),
        fuel_type VARCHAR(30),
        engine_size VARCHAR(20),
        transmission VARCHAR(30),
        seats INT,
        purchase_date DATE,
        purchase_price DECIMAL(12,2),
        notes TEXT,
        image TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (assigned_driver) REFERENCES drivers(id) ON DELETE SET NULL,
        INDEX idx_status (status),
        INDEX idx_plate (plate_number)
      )
    `);
    console.log('✅ تم إنشاء جدول المركبات');

    // ========== جدول المدفوعات ==========
    await connection.query(`
      CREATE TABLE IF NOT EXISTS payments (
        id INT PRIMARY KEY AUTO_INCREMENT,
        driver_id INT NOT NULL,
        driver_name VARCHAR(100) NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        plan ENUM('daily', 'weekly', 'monthly', 'yearly') NOT NULL,
        status ENUM('completed', 'pending', 'failed', 'paid', 'overdue') DEFAULT 'pending',
        due_date DATE NOT NULL,
        paid_date DATE,
        vehicle_id INT,
        payment_method VARCHAR(50),
        notes TEXT,
        contract_id INT,
        contract_type VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE CASCADE,
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL,
        INDEX idx_status (status),
        INDEX idx_driver (driver_id),
        INDEX idx_due_date (due_date)
      )
    `);
    console.log('✅ تم إنشاء جدول المدفوعات');

    // ========== جدول سجل المدفوعات ==========
    await connection.query(`
      CREATE TABLE IF NOT EXISTS payment_history (
        id INT PRIMARY KEY AUTO_INCREMENT,
        payment_id INT NOT NULL,
        driver_id INT,
        amount DECIMAL(10,2) NOT NULL,
        paid_date DATE NOT NULL,
        payment_method VARCHAR(50),
        notes TEXT,
        created_by INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE,
        FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE SET NULL,
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
        INDEX idx_payment (payment_id),
        INDEX idx_driver (driver_id)
      )
    `);
    console.log('✅ تم إنشاء جدول سجل المدفوعات');

    // ========== جدول الديون ==========
    await connection.query(`
      CREATE TABLE IF NOT EXISTS debts (
        id INT PRIMARY KEY AUTO_INCREMENT,
        driver_id INT NOT NULL,
        driver_name VARCHAR(100) NOT NULL,
        debt_type ENUM('advance', 'loan', 'violation', 'maintenance', 'insurance', 'fuel', 'ownership', 'other') DEFAULT 'other',
        vehicle_id INT NULL,
        vehicle_plate VARCHAR(50) NULL,
        total_debt DECIMAL(10,2) NOT NULL,
        down_payment DECIMAL(10,2) DEFAULT 0,
        paid_amount DECIMAL(10,2) DEFAULT 0,
        remaining_amount DECIMAL(10,2) NOT NULL,
        monthly_installment DECIMAL(10,2),
        status ENUM('active', 'partial', 'paid', 'overdue') DEFAULT 'active',
        due_date DATE NOT NULL,
        created_date DATE NOT NULL,
        notes TEXT,
        source_type VARCHAR(50),
        source_id INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE CASCADE,
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL,
        INDEX idx_status (status),
        INDEX idx_driver (driver_id),
        INDEX idx_vehicle (vehicle_id),
        INDEX idx_debt_type (debt_type)
      )
    `);
    console.log('✅ تم إنشاء جدول الديون');

    // ========== جدول أقساط الديون ==========
    await connection.query(`
      CREATE TABLE IF NOT EXISTS debt_installments (
        id INT PRIMARY KEY AUTO_INCREMENT,
        debt_id INT NOT NULL,
        month VARCHAR(50) NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        due_date DATE NOT NULL,
        status ENUM('pending', 'paid', 'overdue') DEFAULT 'pending',
        paid_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (debt_id) REFERENCES debts(id) ON DELETE CASCADE,
        INDEX idx_debt (debt_id),
        INDEX idx_status (status)
      )
    `);
    console.log('✅ تم إنشاء جدول أقساط الديون');

    // ========== جدول سجل مدفوعات الديون ==========
    await connection.query(`
      CREATE TABLE IF NOT EXISTS debt_payment_history (
        id INT PRIMARY KEY AUTO_INCREMENT,
        debt_id INT NOT NULL,
        installment_id INT,
        amount DECIMAL(10,2) NOT NULL,
        payment_date DATE NOT NULL,
        payment_method VARCHAR(50) DEFAULT 'cash',
        reference_number VARCHAR(100),
        notes TEXT,
        created_by INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (debt_id) REFERENCES debts(id) ON DELETE CASCADE,
        FOREIGN KEY (installment_id) REFERENCES debt_installments(id) ON DELETE SET NULL,
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
        INDEX idx_debt (debt_id),
        INDEX idx_date (payment_date)
      )
    `);
    console.log('✅ تم إنشاء جدول سجل مدفوعات الديون');

    // ========== جدول عقود التمليك ==========
    await connection.query(`
      CREATE TABLE IF NOT EXISTS ownership_vehicles (
        id INT PRIMARY KEY AUTO_INCREMENT,
        contract_number VARCHAR(50) UNIQUE NOT NULL,
        vehicle_id INT NOT NULL,
        vehicle_plate VARCHAR(20) NOT NULL,
        vehicle_type VARCHAR(100) NOT NULL,
        driver_id INT NOT NULL,
        driver_name VARCHAR(100) NOT NULL,
        total_price DECIMAL(12,2) NOT NULL,
        down_payment DECIMAL(12,2) NOT NULL,
        paid_amount DECIMAL(12,2) DEFAULT 0,
        remaining_amount DECIMAL(12,2) NOT NULL,
        monthly_installment DECIMAL(10,2) NOT NULL,
        installment_period INT NOT NULL,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        status ENUM('active', 'completed', 'defaulted') DEFAULT 'active',
        completion_percentage INT DEFAULT 0,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
        FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE CASCADE,
        INDEX idx_status (status),
        INDEX idx_contract (contract_number)
      )
    `);
    console.log('✅ تم إنشاء جدول عقود التمليك');

    // ========== جدول أقساط التمليك ==========
    await connection.query(`
      CREATE TABLE IF NOT EXISTS ownership_installments (
        id INT PRIMARY KEY AUTO_INCREMENT,
        ownership_id INT NOT NULL,
        month VARCHAR(50) NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        due_date DATE NOT NULL,
        status ENUM('pending', 'paid', 'overdue') DEFAULT 'pending',
        paid_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (ownership_id) REFERENCES ownership_vehicles(id) ON DELETE CASCADE,
        INDEX idx_ownership (ownership_id),
        INDEX idx_status (status)
      )
    `);
    console.log('✅ تم إنشاء جدول أقساط التمليك');

    // ========== جدول المصروفات ==========
    await connection.query(`
      CREATE TABLE IF NOT EXISTS expenses (
        id INT PRIMARY KEY AUTO_INCREMENT,
        expense_number VARCHAR(50) UNIQUE NOT NULL,
        category ENUM('fuel', 'maintenance', 'insurance', 'license', 'fine', 'salary', 'rent', 'other') NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        expense_date DATE NOT NULL,
        vehicle_id INT,
        driver_id INT,
        description TEXT,
        receipt_image VARCHAR(255),
        payment_method ENUM('cash', 'bank_transfer', 'credit_card', 'check') DEFAULT 'cash',
        paid_to VARCHAR(100),
        notes TEXT,
        created_by INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL,
        FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE SET NULL,
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
        INDEX idx_category (category),
        INDEX idx_date (expense_date)
      )
    `);
    console.log('✅ تم إنشاء جدول المصروفات');

    // ========== جدول الصيانة ==========
    await connection.query(`
      CREATE TABLE IF NOT EXISTS maintenance (
        id INT PRIMARY KEY AUTO_INCREMENT,
        maintenance_number VARCHAR(50) UNIQUE NOT NULL,
        vehicle_id INT NOT NULL,
        maintenance_type ENUM('oil_change', 'tire_change', 'brake_service', 'engine_repair', 'transmission', 'electrical', 'ac_service', 'general_checkup', 'other') NOT NULL,
        description TEXT NOT NULL,
        cost DECIMAL(10,2) NOT NULL,
        maintenance_date DATE NOT NULL,
        next_maintenance_date DATE,
        mileage INT,
        next_maintenance_mileage INT,
        service_provider VARCHAR(100),
        warranty_until DATE,
        parts_replaced TEXT,
        status ENUM('completed', 'pending', 'in_progress') DEFAULT 'completed',
        priority ENUM('low', 'medium', 'high', 'urgent') DEFAULT 'medium',
        notes TEXT,
        receipt_image VARCHAR(255),
        created_by INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
        INDEX idx_vehicle (vehicle_id),
        INDEX idx_type (maintenance_type),
        INDEX idx_status (status)
      )
    `);
    console.log('✅ تم إنشاء جدول الصيانة');

    // ========== جدول الإشعارات ==========
    await connection.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT,
        title VARCHAR(200) NOT NULL,
        message TEXT NOT NULL,
        type ENUM('info', 'warning', 'error', 'success') DEFAULT 'info',
        is_read BOOLEAN DEFAULT FALSE,
        link VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_user (user_id),
        INDEX idx_read (is_read)
      )
    `);
    console.log('✅ تم إنشاء جدول الإشعارات');

    // ========== جدول تأمين المركبات ==========
    await connection.query(`
      CREATE TABLE IF NOT EXISTS vehicle_insurance (
        id INT PRIMARY KEY AUTO_INCREMENT,
        vehicle_id INT NOT NULL,
        insurance_type ENUM('comprehensive', 'third_party') NOT NULL,
        policy_number VARCHAR(100) NOT NULL,
        insurance_company VARCHAR(200) NOT NULL,
        start_date DATE NOT NULL,
        expiry_date DATE NOT NULL,
        premium_amount DECIMAL(10, 2) NOT NULL,
        coverage_details TEXT,
        document_url VARCHAR(500),
        status ENUM('active', 'expired', 'cancelled') DEFAULT 'active',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
        INDEX idx_vehicle_id (vehicle_id),
        INDEX idx_expiry_date (expiry_date),
        INDEX idx_status (status)
      )
    `);
    console.log('✅ تم إنشاء جدول تأمين المركبات');

    // ========== جدول رخص القيادة ==========
    await connection.query(`
      CREATE TABLE IF NOT EXISTS driver_licenses (
        id INT PRIMARY KEY AUTO_INCREMENT,
        driver_id INT NOT NULL,
        license_number VARCHAR(100) NOT NULL UNIQUE,
        license_type ENUM('private', 'public', 'heavy', 'motorcycle') NOT NULL,
        issue_date DATE NOT NULL,
        expiry_date DATE NOT NULL,
        issuing_authority VARCHAR(200),
        document_url VARCHAR(500),
        status ENUM('active', 'expired', 'suspended', 'cancelled') DEFAULT 'active',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE CASCADE,
        INDEX idx_driver_id (driver_id),
        INDEX idx_expiry_date (expiry_date),
        INDEX idx_status (status)
      )
    `);
    console.log('✅ تم إنشاء جدول رخص القيادة');

    // ========== جدول رخص المركبات ==========
    await connection.query(`
      CREATE TABLE IF NOT EXISTS vehicle_licenses (
        id INT PRIMARY KEY AUTO_INCREMENT,
        vehicle_id INT NOT NULL,
        license_number VARCHAR(100) NOT NULL UNIQUE,
        issue_date DATE NOT NULL,
        expiry_date DATE NOT NULL,
        issuing_authority VARCHAR(200),
        document_url VARCHAR(500),
        status ENUM('active', 'expired', 'cancelled') DEFAULT 'active',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
        INDEX idx_vehicle_id (vehicle_id),
        INDEX idx_expiry_date (expiry_date),
        INDEX idx_status (status)
      )
    `);
    console.log('✅ تم إنشاء جدول رخص المركبات');

    // ========== جدول سجل التجديدات ==========
    await connection.query(`
      CREATE TABLE IF NOT EXISTS renewal_history (
        id INT PRIMARY KEY AUTO_INCREMENT,
        record_type ENUM('insurance', 'driver_license', 'vehicle_license') NOT NULL,
        record_id INT NOT NULL,
        old_expiry_date DATE NOT NULL,
        new_expiry_date DATE NOT NULL,
        renewal_date DATE NOT NULL,
        renewal_cost DECIMAL(10, 2),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_record (record_type, record_id),
        INDEX idx_renewal_date (renewal_date)
      )
    `);
    console.log('✅ تم إنشاء جدول سجل التجديدات');

    // ========== جدول الرحلات ==========
    await connection.query(`
      CREATE TABLE IF NOT EXISTS trips (
        id INT PRIMARY KEY AUTO_INCREMENT,
        driver_id INT NOT NULL,
        vehicle_id INT,
        from_location VARCHAR(255) NOT NULL,
        to_location VARCHAR(255) NOT NULL,
        trip_date DATE NOT NULL,
        trip_time TIME,
        distance DECIMAL(10, 2),
        fare DECIMAL(10, 2) NOT NULL,
        status ENUM('pending', 'in-progress', 'completed', 'cancelled') DEFAULT 'pending',
        customer_name VARCHAR(100),
        customer_phone VARCHAR(20),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE CASCADE,
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL,
        INDEX idx_driver (driver_id),
        INDEX idx_status (status),
        INDEX idx_date (trip_date)
      )
    `);
    console.log('✅ تم إنشاء جدول الرحلات');

    // ========== جدول إعدادات النظام ==========
    await connection.query(`
      CREATE TABLE IF NOT EXISTS system_settings (
        id INT PRIMARY KEY AUTO_INCREMENT,
        setting_key VARCHAR(100) UNIQUE NOT NULL,
        setting_value TEXT,
        setting_type VARCHAR(50) DEFAULT 'string',
        category VARCHAR(50) DEFAULT 'general',
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ تم إنشاء جدول إعدادات النظام');

    // ========== جدول الهوية البصرية ==========
    await connection.query(`
      CREATE TABLE IF NOT EXISTS branding (
        id INT PRIMARY KEY AUTO_INCREMENT,
        company_name VARCHAR(200),
        company_name_en VARCHAR(200),
        logo_url TEXT,
        favicon_url TEXT,
        primary_color VARCHAR(20) DEFAULT '#0ea5e9',
        secondary_color VARCHAR(20) DEFAULT '#64748b',
        accent_color VARCHAR(20) DEFAULT '#f59e0b',
        font_family VARCHAR(100) DEFAULT 'Cairo',
        contact_email VARCHAR(100),
        contact_phone VARCHAR(20),
        address TEXT,
        website VARCHAR(255),
        footer_text TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ تم إنشاء جدول الهوية البصرية');

    // ========== جدول سجل العمليات (Audit Log) ==========
    await connection.query(`
      CREATE TABLE IF NOT EXISTS audit_log (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT,
        username VARCHAR(100),
        action ENUM('create', 'update', 'delete', 'login', 'logout', 'view', 'export') NOT NULL,
        module VARCHAR(50) NOT NULL,
        record_id INT,
        record_type VARCHAR(50),
        old_data JSON,
        new_data JSON,
        description TEXT,
        ip_address VARCHAR(50),
        user_agent TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
        INDEX idx_user (user_id),
        INDEX idx_action (action),
        INDEX idx_module (module),
        INDEX idx_created (created_at)
      )
    `);
    console.log('✅ تم إنشاء جدول سجل العمليات');

    // ========== جدول سجل النشاطات ==========
    await connection.query(`
      CREATE TABLE IF NOT EXISTS activity_log (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT,
        action VARCHAR(100) NOT NULL,
        description TEXT,
        ip_address VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
        INDEX idx_user (user_id),
        INDEX idx_created (created_at)
      )
    `);
    console.log('✅ تم إنشاء جدول سجل النشاطات');

    // ========== إضافة البيانات الافتراضية ==========
    
    // إضافة الأدوار الافتراضية
    await connection.query(`
      INSERT IGNORE INTO roles (name, name_ar, description, is_system) VALUES
      ('admin', 'مدير النظام', 'صلاحيات كاملة على النظام', TRUE),
      ('manager', 'مدير', 'صلاحيات إدارية محدودة', TRUE),
      ('user', 'مستخدم', 'صلاحيات عرض فقط', TRUE)
    `);
    console.log('✅ تم إضافة الأدوار الافتراضية');

    // إضافة الصلاحيات الافتراضية
    await connection.query(`
      INSERT IGNORE INTO permissions (name, name_ar, module) VALUES
      ('drivers.view', 'عرض السائقين', 'drivers'),
      ('drivers.create', 'إضافة سائق', 'drivers'),
      ('drivers.edit', 'تعديل سائق', 'drivers'),
      ('drivers.delete', 'حذف سائق', 'drivers'),
      ('vehicles.view', 'عرض المركبات', 'vehicles'),
      ('vehicles.create', 'إضافة مركبة', 'vehicles'),
      ('vehicles.edit', 'تعديل مركبة', 'vehicles'),
      ('vehicles.delete', 'حذف مركبة', 'vehicles'),
      ('payments.view', 'عرض المدفوعات', 'payments'),
      ('payments.create', 'إضافة مدفوعة', 'payments'),
      ('payments.edit', 'تعديل مدفوعة', 'payments'),
      ('payments.delete', 'حذف مدفوعة', 'payments'),
      ('debts.view', 'عرض الديون', 'debts'),
      ('debts.create', 'إضافة دين', 'debts'),
      ('debts.edit', 'تعديل دين', 'debts'),
      ('debts.delete', 'حذف دين', 'debts'),
      ('reports.view', 'عرض التقارير', 'reports'),
      ('reports.export', 'تصدير التقارير', 'reports'),
      ('settings.view', 'عرض الإعدادات', 'settings'),
      ('settings.edit', 'تعديل الإعدادات', 'settings'),
      ('users.view', 'عرض المستخدمين', 'users'),
      ('users.create', 'إضافة مستخدم', 'users'),
      ('users.edit', 'تعديل مستخدم', 'users'),
      ('users.delete', 'حذف مستخدم', 'users')
    `);
    console.log('✅ تم إضافة الصلاحيات الافتراضية');

    // ربط صلاحيات المدير
    await connection.query(`
      INSERT IGNORE INTO role_permissions (role_id, permission_id)
      SELECT r.id, p.id FROM roles r, permissions p WHERE r.name = 'admin'
    `);
    console.log('✅ تم ربط صلاحيات المدير');

    // إضافة مستخدم افتراضي (admin)
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    await connection.query(`
      INSERT IGNORE INTO users (username, email, password, name, role, role_id, status) 
      VALUES ('admin', 'admin@example.com', ?, 'مدير النظام', 'admin', 1, 'active')
    `, [hashedPassword]);
    console.log('✅ تم إضافة المستخدم الافتراضي (admin/admin123)');

    // إضافة إعدادات الهوية البصرية الافتراضية
    await connection.query(`
      INSERT IGNORE INTO branding (id, company_name, company_name_en, primary_color) 
      VALUES (1, 'نظام إدارة السائقين', 'Driver Management System', '#0ea5e9')
    `);
    console.log('✅ تم إضافة إعدادات الهوية البصرية');

    console.log('\n🎉 تم إنشاء قاعدة البيانات بنجاح!');
    console.log('📝 يمكنك الآن تشغيل السيرفر باستخدام: npm run dev');
    console.log('👤 بيانات الدخول: admin / admin123');

  } catch (error) {
    console.error('❌ خطأ في إنشاء قاعدة البيانات:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
};

initDatabase();
