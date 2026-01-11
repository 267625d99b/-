require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { Pool } = require('pg');

const pool = new Pool({
    host: process.env.PG_HOST || 'localhost',
    port: process.env.PG_PORT || 5432,
    database: process.env.PG_DATABASE || 'fleet_management',
    user: process.env.PG_USER || 'postgres',
    password: process.env.PG_PASSWORD || 'Aa123456'
});

async function addTotpColumns() {
    const client = await pool.connect();

    try {
        console.log('🔐 إضافة أعمدة المصادقة الثنائية...');
        console.log('📦 الاتصال بقاعدة البيانات:', process.env.PG_DATABASE || 'fleet_management');

        // إضافة الأعمدة واحد واحد
        const columns = [
            { name: 'totp_secret', type: 'VARCHAR(255)' },
            { name: 'totp_temp_secret', type: 'VARCHAR(255)' },
            { name: 'totp_enabled', type: 'BOOLEAN DEFAULT false' },
            { name: 'totp_backup_codes', type: 'TEXT' }
        ];

        for (const col of columns) {
            try {
                await client.query(`ALTER TABLE users ADD COLUMN ${col.name} ${col.type}`);
                console.log(`✅ تم إضافة عمود: ${col.name}`);
            } catch (err) {
                if (err.code === '42701') {
                    console.log(`⏭️ العمود موجود مسبقاً: ${col.name}`);
                } else {
                    throw err;
                }
            }
        }

        console.log('');
        console.log('🎉 تم إعداد أعمدة TOTP بنجاح!');
        console.log('');

    } catch (error) {
        console.error('❌ خطأ:', error.message);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

addTotpColumns()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
