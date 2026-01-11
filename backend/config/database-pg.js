const { Pool } = require('pg');

// إعدادات الاتصال بـ PostgreSQL
// يدعم DATABASE_URL للخدمات السحابية مثل Neon, Railway, Render
const poolConfig = process.env.DATABASE_URL 
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    }
  : {
      host: process.env.PG_HOST || 'localhost',
      port: process.env.PG_PORT || 5432,
      database: process.env.PG_DATABASE || 'fleet_management',
      user: process.env.PG_USER || 'postgres',
      password: process.env.PG_PASSWORD || 'Aa123456',
      max: 30,
      idleTimeoutMillis: 60000,
      connectionTimeoutMillis: 10000,
      allowExitOnIdle: false,
      client_encoding: 'UTF8'
    };

const pool = new Pool(poolConfig);

// اختبار الاتصال
pool.on('connect', () => {
  console.log('✅ تم الاتصال بقاعدة بيانات PostgreSQL');
});

pool.on('error', (err) => {
  console.error('❌ خطأ في اتصال PostgreSQL:', err);
});

// دالة مساعدة للاستعلامات مع retry
const query = async (text, params, retries = 3) => {
  const start = Date.now();
  for (let i = 0; i < retries; i++) {
    try {
      const res = await pool.query(text, params);
      const duration = Date.now() - start;
      if (process.env.NODE_ENV === 'development') {
        console.log('Executed query', { text: text.substring(0, 50), duration, rows: res.rowCount });
      }
      return res;
    } catch (error) {
      if (i === retries - 1) {
        console.error('Query error:', error);
        throw error;
      }
      // انتظر قبل إعادة المحاولة
      await new Promise(resolve => setTimeout(resolve, 500 * (i + 1)));
    }
  }
};

// دالة للحصول على اتصال من الـ pool
const getClient = async () => {
  const client = await pool.connect();
  return client;
};

module.exports = {
  pool,
  query,
  getClient
};
