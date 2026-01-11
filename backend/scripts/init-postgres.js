require('dotenv').config();
const { pool } = require('../config/database-pg');

async function initDatabase() {
    const client = await pool.connect();

    try {
        console.log('🚀 بدء إنشاء جداول PostgreSQL...');

        // إنشاء الجداول
        await client.query(`
      -- جدول المستخدمين
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        email VARCHAR(255),
        role VARCHAR(50) DEFAULT 'user',
        name VARCHAR(255),
        phone VARCHAR(50),
        avatar TEXT,
        is_active BOOLEAN DEFAULT true,
        totp_secret VARCHAR(255),
        totp_temp_secret VARCHAR(255),
        totp_enabled BOOLEAN DEFAULT false,
        totp_backup_codes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول السائقين
      CREATE TABLE IF NOT EXISTS drivers (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        phone VARCHAR(50),
        email VARCHAR(255),
        license_number VARCHAR(100),
        license_expiry DATE,
        national_id VARCHAR(50),
        national_id_expiry DATE,
        birth_date DATE,
        address TEXT,
        city VARCHAR(100),
        nationality VARCHAR(100) DEFAULT 'سعودي',
        blood_type VARCHAR(10),
        status VARCHAR(50) DEFAULT 'active',
        join_date DATE,
        avatar TEXT,
        notes TEXT,
        emergency_contact_name VARCHAR(255),
        emergency_contact_phone VARCHAR(50),
        emergency_contact_relation VARCHAR(100),
        vehicle TEXT,
        vehicle_id INTEGER,
        rating DECIMAL(3,2) DEFAULT 5.0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول المركبات
      CREATE TABLE IF NOT EXISTS vehicles (
        id SERIAL PRIMARY KEY,
        plate_number VARCHAR(50) UNIQUE NOT NULL,
        brand VARCHAR(100),
        model VARCHAR(100),
        year INTEGER,
        color VARCHAR(50),
        type VARCHAR(50),
        status VARCHAR(50) DEFAULT 'active',
        driver_id INTEGER REFERENCES drivers(id) ON DELETE SET NULL,
        assigned_driver INTEGER REFERENCES drivers(id) ON DELETE SET NULL,
        mileage INTEGER DEFAULT 0,
        vin VARCHAR(100),
        fuel_type VARCHAR(50) DEFAULT 'petrol',
        engine_size VARCHAR(50),
        transmission VARCHAR(50) DEFAULT 'automatic',
        seats INTEGER DEFAULT 5,
        purchase_date DATE,
        purchase_price DECIMAL(12,2),
        image TEXT,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول التأمين
      CREATE TABLE IF NOT EXISTS insurance (
        id SERIAL PRIMARY KEY,
        vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE CASCADE,
        company VARCHAR(255),
        policy_number VARCHAR(100),
        insurance_type VARCHAR(50) DEFAULT 'comprehensive',
        start_date DATE,
        end_date DATE,
        amount DECIMAL(12,2),
        coverage_details TEXT,
        notes TEXT,
        status VARCHAR(50) DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول الرخص (رخص المركبات/الاستمارات)
      CREATE TABLE IF NOT EXISTS licenses (
        id SERIAL PRIMARY KEY,
        vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE CASCADE,
        license_type VARCHAR(100) DEFAULT 'استمارة',
        license_number VARCHAR(100),
        issue_date DATE,
        expiry_date DATE,
        issuing_authority VARCHAR(255),
        document_url TEXT,
        cost DECIMAL(12,2),
        notes TEXT,
        status VARCHAR(50) DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول سجل التجديدات (للرخص والتأمين وغيرها)
      CREATE TABLE IF NOT EXISTS renewal_history (
        id SERIAL PRIMARY KEY,
        record_type VARCHAR(50) NOT NULL,
        record_id INTEGER NOT NULL,
        old_expiry_date DATE,
        new_expiry_date DATE NOT NULL,
        renewal_date DATE DEFAULT CURRENT_DATE,
        renewal_cost DECIMAL(12,2),
        document_url TEXT,
        notes TEXT,
        created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول الصيانة
      CREATE TABLE IF NOT EXISTS maintenance (
        id SERIAL PRIMARY KEY,
        vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE CASCADE,
        type VARCHAR(100),
        description TEXT,
        cost DECIMAL(12,2),
        date DATE,
        next_maintenance_date DATE,
        mileage INTEGER,
        service_provider VARCHAR(255),
        status VARCHAR(50) DEFAULT 'completed',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول المصروفات
      CREATE TABLE IF NOT EXISTS expenses (
        id SERIAL PRIMARY KEY,
        vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE SET NULL,
        driver_id INTEGER REFERENCES drivers(id) ON DELETE SET NULL,
        category VARCHAR(100),
        description TEXT,
        amount DECIMAL(12,2),
        expense_date DATE,
        receipt_number VARCHAR(100),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول المدفوعات
      CREATE TABLE IF NOT EXISTS payments (
        id SERIAL PRIMARY KEY,
        driver_id INTEGER REFERENCES drivers(id) ON DELETE SET NULL,
        vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE SET NULL,
        debt_id INTEGER,
        ownership_id INTEGER,
        amount DECIMAL(12,2),
        payment_date DATE,
        payment_type VARCHAR(50),
        status VARCHAR(50) DEFAULT 'paid',
        source_type VARCHAR(50),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول الديون
      CREATE TABLE IF NOT EXISTS debts (
        id SERIAL PRIMARY KEY,
        driver_id INTEGER REFERENCES drivers(id) ON DELETE CASCADE,
        vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE SET NULL,
        debt_type VARCHAR(100),
        description TEXT,
        total_amount DECIMAL(12,2),
        paid_amount DECIMAL(12,2) DEFAULT 0,
        remaining_amount DECIMAL(12,2),
        due_date DATE,
        status VARCHAR(50) DEFAULT 'pending',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول أقساط الديون
      CREATE TABLE IF NOT EXISTS debt_installments (
        id SERIAL PRIMARY KEY,
        debt_id INTEGER REFERENCES debts(id) ON DELETE CASCADE,
        installment_number INTEGER,
        amount DECIMAL(12,2),
        due_date DATE,
        paid_date DATE,
        status VARCHAR(50) DEFAULT 'pending',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول الإشعارات
      CREATE TABLE IF NOT EXISTS notifications (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(255),
        message TEXT,
        type VARCHAR(50) DEFAULT 'info',
        category VARCHAR(50),
        entity_type VARCHAR(50),
        entity_id INTEGER,
        is_read BOOLEAN DEFAULT false,
        priority INTEGER DEFAULT 0,
        read_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول الحوادث
      CREATE TABLE IF NOT EXISTS accidents (
        id SERIAL PRIMARY KEY,
        vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE SET NULL,
        driver_id INTEGER REFERENCES drivers(id) ON DELETE SET NULL,
        accident_date DATE,
        accident_time TIME,
        location TEXT,
        description TEXT,
        damage_description TEXT,
        estimated_cost DECIMAL(12,2),
        actual_cost DECIMAL(12,2),
        insurance_claim_number VARCHAR(100),
        insurance_status VARCHAR(50),
        police_report_number VARCHAR(100),
        fault_party VARCHAR(100),
        injuries TEXT,
        witnesses TEXT,
        status VARCHAR(50) DEFAULT 'reported',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول المخالفات
      CREATE TABLE IF NOT EXISTS violations (
        id SERIAL PRIMARY KEY,
        vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE SET NULL,
        driver_id INTEGER REFERENCES drivers(id) ON DELETE SET NULL,
        violation_type VARCHAR(100),
        violation_date DATE,
        location TEXT,
        fine_amount DECIMAL(12,2),
        paid_amount DECIMAL(12,2) DEFAULT 0,
        due_date DATE,
        status VARCHAR(50) DEFAULT 'pending',
        reference_number VARCHAR(100),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول التمليك
      CREATE TABLE IF NOT EXISTS ownership_vehicles (
        id SERIAL PRIMARY KEY,
        driver_id INTEGER REFERENCES drivers(id) ON DELETE CASCADE,
        vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE SET NULL,
        total_price DECIMAL(12,2),
        down_payment DECIMAL(12,2) DEFAULT 0,
        monthly_payment DECIMAL(12,2),
        paid_amount DECIMAL(12,2) DEFAULT 0,
        remaining_amount DECIMAL(12,2),
        start_date DATE,
        end_date DATE,
        contract_number VARCHAR(100),
        installment_period INTEGER DEFAULT 12,
        installments JSONB,
        status VARCHAR(50) DEFAULT 'active',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول العقود
      CREATE TABLE IF NOT EXISTS contracts (
        id SERIAL PRIMARY KEY,
        driver_id INTEGER REFERENCES drivers(id) ON DELETE CASCADE,
        vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE SET NULL,
        contract_type VARCHAR(100),
        contract_number VARCHAR(100),
        start_date DATE,
        end_date DATE,
        monthly_rent DECIMAL(12,2),
        deposit DECIMAL(12,2),
        terms TEXT,
        status VARCHAR(50) DEFAULT 'active',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول الإعدادات
      CREATE TABLE IF NOT EXISTS settings (
        id SERIAL PRIMARY KEY,
        key VARCHAR(100) UNIQUE NOT NULL,
        value TEXT,
        category VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول وثائق السائقين
      CREATE TABLE IF NOT EXISTS driver_documents (
        id SERIAL PRIMARY KEY,
        driver_id INTEGER REFERENCES drivers(id) ON DELETE CASCADE,
        document_type VARCHAR(100),
        document_number VARCHAR(100),
        issue_date DATE,
        expiry_date DATE,
        file_path TEXT,
        status VARCHAR(50) DEFAULT 'valid',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول وثائق المركبات
      CREATE TABLE IF NOT EXISTS vehicle_documents (
        id SERIAL PRIMARY KEY,
        vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE CASCADE,
        document_type VARCHAR(100),
        document_number VARCHAR(100),
        issue_date DATE,
        expiry_date DATE,
        file_path TEXT,
        status VARCHAR(50) DEFAULT 'valid',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول سجل النشاطات
      CREATE TABLE IF NOT EXISTS activity_log (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        action VARCHAR(100),
        entity_type VARCHAR(100),
        entity_id INTEGER,
        details JSONB,
        ip_address VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول الأدوار
      CREATE TABLE IF NOT EXISTS roles (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) UNIQUE NOT NULL,
        name_ar VARCHAR(100),
        description TEXT,
        is_system BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول صلاحيات الأدوار
      CREATE TABLE IF NOT EXISTS role_permissions (
        id SERIAL PRIMARY KEY,
        role_id INTEGER REFERENCES roles(id) ON DELETE CASCADE,
        permission_id VARCHAR(100) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(role_id, permission_id)
      );

      -- جدول قوالب التقارير
      CREATE TABLE IF NOT EXISTS report_templates (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        report_type VARCHAR(100) NOT NULL,
        filters JSONB,
        columns JSONB,
        sort_by VARCHAR(100),
        sort_order VARCHAR(10) DEFAULT 'DESC',
        created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        is_public BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول التقارير المجدولة
      CREATE TABLE IF NOT EXISTS scheduled_reports (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        report_type VARCHAR(100) NOT NULL,
        template_id INTEGER REFERENCES report_templates(id) ON DELETE SET NULL,
        schedule_type VARCHAR(50) NOT NULL,
        schedule_time TIME,
        schedule_day INTEGER,
        schedule_date INTEGER,
        recipients JSONB,
        send_email BOOLEAN DEFAULT true,
        send_whatsapp BOOLEAN DEFAULT false,
        export_format VARCHAR(20) DEFAULT 'pdf',
        filters JSONB,
        is_active BOOLEAN DEFAULT true,
        last_run TIMESTAMP,
        next_run TIMESTAMP,
        created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول سجل التقارير المُنشأة
      CREATE TABLE IF NOT EXISTS report_history (
        id SERIAL PRIMARY KEY,
        report_type VARCHAR(100) NOT NULL,
        report_name VARCHAR(255),
        filters JSONB,
        record_count INTEGER,
        export_format VARCHAR(20),
        file_path TEXT,
        generated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        scheduled_report_id INTEGER REFERENCES scheduled_reports(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول إعدادات الهوية البصرية (Branding)
      CREATE TABLE IF NOT EXISTS branding_settings (
        id SERIAL PRIMARY KEY,
        company_name VARCHAR(255) DEFAULT 'نظام إدارة السائقين',
        company_name_en VARCHAR(255) DEFAULT 'Driver Management System',
        company_slogan VARCHAR(255),
        logo TEXT,
        logo_dark TEXT,
        favicon TEXT,
        stamp TEXT,
        watermark TEXT,
        primary_color VARCHAR(20) DEFAULT '#2563eb',
        secondary_color VARCHAR(20) DEFAULT '#7c3aed',
        accent_color VARCHAR(20) DEFAULT '#10b981',
        print_header TEXT,
        print_footer TEXT,
        show_watermark BOOLEAN DEFAULT false,
        show_stamp BOOLEAN DEFAULT true,
        watermark_opacity DECIMAL(3,2) DEFAULT 0.1,
        dark_mode BOOLEAN DEFAULT false,
        font_size VARCHAR(20) DEFAULT 'medium',
        sidebar_style VARCHAR(20) DEFAULT 'default',
        report_template VARCHAR(50) DEFAULT 'default',
        receipt_template VARCHAR(50) DEFAULT 'default',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول إعدادات النظام
      CREATE TABLE IF NOT EXISTS system_settings (
        id SERIAL PRIMARY KEY,
        company_name VARCHAR(255) DEFAULT 'نظام إدارة السائقين',
        company_logo TEXT,
        company_address TEXT,
        commercial_register VARCHAR(100),
        tax_number VARCHAR(100),
        company_phone VARCHAR(50),
        company_email VARCHAR(255),
        currency VARCHAR(10) DEFAULT 'SAR',
        date_format VARCHAR(20) DEFAULT 'ar-SA',
        timezone VARCHAR(50) DEFAULT 'Asia/Riyadh',
        language VARCHAR(10) DEFAULT 'ar',
        fiscal_year_start VARCHAR(10) DEFAULT '01-01',
        working_days JSONB DEFAULT '["sunday","monday","tuesday","wednesday","thursday"]',
        working_hours JSONB DEFAULT '{"start":"08:00","end":"17:00"}',
        auto_backup BOOLEAN DEFAULT true,
        backup_frequency VARCHAR(20) DEFAULT 'daily',
        session_timeout INTEGER DEFAULT 30,
        max_login_attempts INTEGER DEFAULT 5,
        password_expiry_days INTEGER DEFAULT 90,
        require_2fa BOOLEAN DEFAULT false,
        insurance_alert_days INTEGER DEFAULT 30,
        license_alert_days INTEGER DEFAULT 30,
        contract_alert_days INTEGER DEFAULT 30,
        maintenance_alert_days INTEGER DEFAULT 7,
        payment_methods JSONB,
        bank_name VARCHAR(255),
        bank_account VARCHAR(100),
        iban VARCHAR(100),
        invoice_header TEXT,
        invoice_footer TEXT,
        invoice_template VARCHAR(50) DEFAULT 'default',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول ثيمات المستخدمين
      CREATE TABLE IF NOT EXISTS user_themes (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE UNIQUE,
        theme_data JSONB,
        custom_themes JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول إعدادات التنبيهات
      CREATE TABLE IF NOT EXISTS alert_settings (
        id SERIAL PRIMARY KEY,
        alert_type VARCHAR(50) NOT NULL,
        days_before INTEGER DEFAULT 30,
        is_enabled BOOLEAN DEFAULT true,
        send_email BOOLEAN DEFAULT false,
        send_sms BOOLEAN DEFAULT false,
        send_push BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول النسخ الاحتياطية
      CREATE TABLE IF NOT EXISTS backups (
        id SERIAL PRIMARY KEY,
        filename VARCHAR(255) NOT NULL,
        file_size BIGINT,
        backup_type VARCHAR(20) DEFAULT 'manual',
        status VARCHAR(20) DEFAULT 'completed',
        created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول اشتراكات Push Notifications
      CREATE TABLE IF NOT EXISTS push_subscriptions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        subscription JSONB NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id)
      );

      -- ==================== الجداول الجديدة ====================

      -- جدول الفروع
      CREATE TABLE IF NOT EXISTS branches (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        name_en VARCHAR(255),
        address TEXT,
        city VARCHAR(100),
        phone VARCHAR(50),
        email VARCHAR(255),
        manager_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        manager_name VARCHAR(255),
        is_main BOOLEAN DEFAULT false,
        is_active BOOLEAN DEFAULT true,
        working_hours JSONB,
        location JSONB,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول ساعات العمل
      CREATE TABLE IF NOT EXISTS working_hours (
        id SERIAL PRIMARY KEY,
        branch_id INTEGER REFERENCES branches(id) ON DELETE CASCADE,
        day_of_week INTEGER NOT NULL,
        start_time TIME,
        end_time TIME,
        is_working_day BOOLEAN DEFAULT true,
        break_start TIME,
        break_end TIME,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(branch_id, day_of_week)
      );

      -- جدول الإجازات والعطل
      CREATE TABLE IF NOT EXISTS holidays (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        name_en VARCHAR(255),
        date DATE NOT NULL,
        end_date DATE,
        type VARCHAR(50) DEFAULT 'national',
        is_recurring BOOLEAN DEFAULT false,
        applies_to_all BOOLEAN DEFAULT true,
        branch_ids JSONB,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول مستندات الشركة
      CREATE TABLE IF NOT EXISTS company_documents (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        document_type VARCHAR(100),
        file_path VARCHAR(500),
        file_name VARCHAR(255),
        file_size INTEGER,
        file_type VARCHAR(50),
        issue_date DATE,
        expiry_date DATE,
        issuing_authority VARCHAR(255),
        document_number VARCHAR(100),
        category VARCHAR(100),
        is_active BOOLEAN DEFAULT true,
        uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول إعدادات الطباعة
      CREATE TABLE IF NOT EXISTS print_settings (
        id SERIAL PRIMARY KEY,
        paper_size VARCHAR(20) DEFAULT 'A4',
        orientation VARCHAR(20) DEFAULT 'portrait',
        margins JSONB DEFAULT '{"top": 20, "right": 20, "bottom": 20, "left": 20}',
        header_enabled BOOLEAN DEFAULT true,
        footer_enabled BOOLEAN DEFAULT true,
        header_content TEXT,
        footer_content TEXT,
        show_logo BOOLEAN DEFAULT true,
        show_watermark BOOLEAN DEFAULT false,
        watermark_text VARCHAR(255),
        watermark_opacity DECIMAL(3,2) DEFAULT 0.1,
        font_family VARCHAR(100) DEFAULT 'Arial',
        font_size INTEGER DEFAULT 12,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول قوالب الطباعة
      CREATE TABLE IF NOT EXISTS print_templates (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        type VARCHAR(100) NOT NULL,
        content TEXT,
        styles TEXT,
        variables JSONB,
        is_default BOOLEAN DEFAULT false,
        is_active BOOLEAN DEFAULT true,
        created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول قوالب التنبيهات
      CREATE TABLE IF NOT EXISTS alert_templates (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        type VARCHAR(100) NOT NULL,
        channel VARCHAR(50) NOT NULL,
        subject VARCHAR(255),
        content TEXT NOT NULL,
        variables JSONB,
        is_active BOOLEAN DEFAULT true,
        send_before_days INTEGER DEFAULT 7,
        created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- جدول سجل المدفوعات
      CREATE TABLE IF NOT EXISTS payment_history (
        id SERIAL PRIMARY KEY,
        payment_id INTEGER REFERENCES payments(id) ON DELETE CASCADE,
        driver_id INTEGER REFERENCES drivers(id) ON DELETE SET NULL,
        amount DECIMAL(12,2) NOT NULL,
        paid_date DATE NOT NULL,
        payment_method VARCHAR(50),
        reference_number VARCHAR(100),
        receipt_number VARCHAR(100),
        notes TEXT,
        created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

        // إنشاء الفهارس
        await client.query(`
      CREATE INDEX IF NOT EXISTS idx_drivers_status ON drivers(status);
      CREATE INDEX IF NOT EXISTS idx_drivers_license_expiry ON drivers(license_expiry);
      CREATE INDEX IF NOT EXISTS idx_vehicles_status ON vehicles(status);
      CREATE INDEX IF NOT EXISTS idx_vehicles_plate ON vehicles(plate_number);
      CREATE INDEX IF NOT EXISTS idx_insurance_end_date ON insurance(end_date);
      CREATE INDEX IF NOT EXISTS idx_insurance_vehicle ON insurance(vehicle_id);
      CREATE INDEX IF NOT EXISTS idx_licenses_expiry ON licenses(expiry_date);
      CREATE INDEX IF NOT EXISTS idx_licenses_vehicle ON licenses(vehicle_id);
      CREATE INDEX IF NOT EXISTS idx_renewal_history_type ON renewal_history(record_type);
      CREATE INDEX IF NOT EXISTS idx_renewal_history_record ON renewal_history(record_id);
      CREATE INDEX IF NOT EXISTS idx_maintenance_vehicle ON maintenance(vehicle_id);
      CREATE INDEX IF NOT EXISTS idx_maintenance_date ON maintenance(date);
      CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expense_date);
      CREATE INDEX IF NOT EXISTS idx_payments_date ON payments(payment_date);
      CREATE INDEX IF NOT EXISTS idx_debts_driver ON debts(driver_id);
      CREATE INDEX IF NOT EXISTS idx_debts_status ON debts(status);
      CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
      CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(is_read);
      CREATE INDEX IF NOT EXISTS idx_activity_log_user ON activity_log(user_id);
      CREATE INDEX IF NOT EXISTS idx_activity_log_date ON activity_log(created_at);
      CREATE INDEX IF NOT EXISTS idx_contracts_driver ON contracts(driver_id);
      CREATE INDEX IF NOT EXISTS idx_contracts_status ON contracts(status);
      CREATE INDEX IF NOT EXISTS idx_contracts_end_date ON contracts(end_date);
      
      -- فهارس الجداول الجديدة
      CREATE INDEX IF NOT EXISTS idx_branches_active ON branches(is_active);
      CREATE INDEX IF NOT EXISTS idx_branches_city ON branches(city);
      CREATE INDEX IF NOT EXISTS idx_working_hours_branch ON working_hours(branch_id);
      CREATE INDEX IF NOT EXISTS idx_holidays_date ON holidays(date);
      CREATE INDEX IF NOT EXISTS idx_holidays_type ON holidays(type);
      CREATE INDEX IF NOT EXISTS idx_company_documents_type ON company_documents(document_type);
      CREATE INDEX IF NOT EXISTS idx_company_documents_expiry ON company_documents(expiry_date);
      CREATE INDEX IF NOT EXISTS idx_print_templates_type ON print_templates(type);
      CREATE INDEX IF NOT EXISTS idx_alert_templates_type ON alert_templates(type);
      CREATE INDEX IF NOT EXISTS idx_alert_templates_channel ON alert_templates(channel);
      CREATE INDEX IF NOT EXISTS idx_payment_history_payment ON payment_history(payment_id);
      CREATE INDEX IF NOT EXISTS idx_payment_history_driver ON payment_history(driver_id);
      CREATE INDEX IF NOT EXISTS idx_payment_history_date ON payment_history(paid_date);
    `);

        // تحديث جدول الإشعارات بالأعمدة الجديدة
        try {
            await client.query(`
              ALTER TABLE notifications 
              ADD COLUMN IF NOT EXISTS category VARCHAR(50),
              ADD COLUMN IF NOT EXISTS entity_type VARCHAR(50),
              ADD COLUMN IF NOT EXISTS entity_id INTEGER,
              ADD COLUMN IF NOT EXISTS priority INTEGER DEFAULT 0,
              ADD COLUMN IF NOT EXISTS read_at TIMESTAMP
            `);
            console.log('✅ تم تحديث جدول الإشعارات');
        } catch (e) {
            // الأعمدة موجودة بالفعل
        }

        // إنشاء فهارس الإشعارات الجديدة
        try {
            await client.query(`
              CREATE INDEX IF NOT EXISTS idx_notifications_category ON notifications(category);
              CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);
            `);
        } catch (e) {
            // الفهارس موجودة بالفعل
        }

        // إنشاء مستخدم افتراضي
        const adminExists = await client.query(
            "SELECT id FROM users WHERE username = 'admin'"
        );

        if (adminExists.rows.length === 0) {
            const bcrypt = require('bcryptjs');
            const hashedPassword = await bcrypt.hash('admin123', 10);
            await client.query(
                `INSERT INTO users (username, password, role, name) VALUES ($1, $2, $3, $4)`,
                ['admin', hashedPassword, 'admin', 'مدير النظام']
            );
            console.log('✅ تم إنشاء المستخدم الافتراضي (admin/admin123)');
        }

        console.log('✅ تم إنشاء جميع الجداول بنجاح!');

    } catch (error) {
        console.error('❌ خطأ في إنشاء الجداول:', error);
        throw error;
    } finally {
        client.release();
    }
}

// تشغيل السكربت
if (require.main === module) {
    initDatabase()
        .then(() => {
            console.log('✅ اكتمل إعداد قاعدة البيانات');
            process.exit(0);
        })
        .catch((err) => {
            console.error('❌ فشل إعداد قاعدة البيانات:', err);
            process.exit(1);
        });
}

module.exports = { initDatabase };
