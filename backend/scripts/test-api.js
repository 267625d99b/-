const http = require('http');

const BASE_URL = 'http://localhost:5000';
let TOKEN = '';

const request = (method, path, data = null) => {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(TOKEN && { 'Authorization': `Bearer ${TOKEN}` })
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
};

async function testAPIs() {
  console.log('🔍 فحص وظائف API...\n');
  const results = [];

  // 1. تسجيل الدخول
  console.log('1️⃣ تسجيل الدخول...');
  try {
    const login = await request('POST', '/api/auth/login', { username: 'admin', password: 'admin123' });
    if (login.status === 200 && login.data.token) {
      TOKEN = login.data.token;
      results.push({ api: 'POST /api/auth/login', status: '✅' });
    } else {
      results.push({ api: 'POST /api/auth/login', status: '❌', error: login.data.message });
    }
  } catch (e) {
    results.push({ api: 'POST /api/auth/login', status: '❌', error: e.message });
  }

  // 2. جلب المستخدم الحالي
  console.log('2️⃣ جلب المستخدم الحالي...');
  try {
    const me = await request('GET', '/api/auth/me');
    results.push({ api: 'GET /api/auth/me', status: me.status === 200 ? '✅' : '❌' });
  } catch (e) {
    results.push({ api: 'GET /api/auth/me', status: '❌', error: e.message });
  }

  // 3. السائقين
  console.log('3️⃣ جلب السائقين...');
  try {
    const drivers = await request('GET', '/api/drivers');
    results.push({ api: 'GET /api/drivers', status: drivers.status === 200 ? '✅' : '❌', count: drivers.data?.length || drivers.data?.data?.length || 0 });
  } catch (e) {
    results.push({ api: 'GET /api/drivers', status: '❌', error: e.message });
  }

  // 4. المركبات
  console.log('4️⃣ جلب المركبات...');
  try {
    const vehicles = await request('GET', '/api/vehicles');
    results.push({ api: 'GET /api/vehicles', status: vehicles.status === 200 ? '✅' : '❌', count: vehicles.data?.length || vehicles.data?.data?.length || 0 });
  } catch (e) {
    results.push({ api: 'GET /api/vehicles', status: '❌', error: e.message });
  }

  // 5. المدفوعات
  console.log('5️⃣ جلب المدفوعات...');
  try {
    const payments = await request('GET', '/api/payments');
    results.push({ api: 'GET /api/payments', status: payments.status === 200 ? '✅' : '❌', count: payments.data?.length || 0 });
  } catch (e) {
    results.push({ api: 'GET /api/payments', status: '❌', error: e.message });
  }

  // 6. الديون
  console.log('6️⃣ جلب الديون...');
  try {
    const debts = await request('GET', '/api/debts');
    results.push({ api: 'GET /api/debts', status: debts.status === 200 ? '✅' : '❌', count: debts.data?.length || 0 });
  } catch (e) {
    results.push({ api: 'GET /api/debts', status: '❌', error: e.message });
  }

  // 7. التأمين
  console.log('7️⃣ جلب التأمين...');
  try {
    const insurance = await request('GET', '/api/insurance');
    results.push({ api: 'GET /api/insurance', status: insurance.status === 200 ? '✅' : '❌', count: insurance.data?.length || 0 });
  } catch (e) {
    results.push({ api: 'GET /api/insurance', status: '❌', error: e.message });
  }

  // 8. الرخص
  console.log('8️⃣ جلب الرخص...');
  try {
    const licenses = await request('GET', '/api/licenses');
    results.push({ api: 'GET /api/licenses', status: licenses.status === 200 ? '✅' : '❌', count: licenses.data?.length || 0 });
  } catch (e) {
    results.push({ api: 'GET /api/licenses', status: '❌', error: e.message });
  }

  // 9. الصيانة
  console.log('9️⃣ جلب الصيانة...');
  try {
    const maintenance = await request('GET', '/api/maintenance');
    results.push({ api: 'GET /api/maintenance', status: maintenance.status === 200 ? '✅' : '❌', count: maintenance.data?.length || 0 });
  } catch (e) {
    results.push({ api: 'GET /api/maintenance', status: '❌', error: e.message });
  }

  // 10. المصروفات
  console.log('🔟 جلب المصروفات...');
  try {
    const expenses = await request('GET', '/api/expenses');
    results.push({ api: 'GET /api/expenses', status: expenses.status === 200 ? '✅' : '❌', count: expenses.data?.length || 0 });
  } catch (e) {
    results.push({ api: 'GET /api/expenses', status: '❌', error: e.message });
  }

  // 11. الإشعارات
  console.log('1️⃣1️⃣ جلب الإشعارات...');
  try {
    const notifications = await request('GET', '/api/notifications');
    results.push({ api: 'GET /api/notifications', status: notifications.status === 200 ? '✅' : '❌', count: notifications.data?.length || 0 });
  } catch (e) {
    results.push({ api: 'GET /api/notifications', status: '❌', error: e.message });
  }

  // 12. لوحة التحكم
  console.log('1️⃣2️⃣ جلب إحصائيات لوحة التحكم...');
  try {
    const dashboard = await request('GET', '/api/dashboard/stats');
    results.push({ api: 'GET /api/dashboard/stats', status: dashboard.status === 200 ? '✅' : '❌' });
  } catch (e) {
    results.push({ api: 'GET /api/dashboard/stats', status: '❌', error: e.message });
  }

  // 13. الإعدادات
  console.log('1️⃣3️⃣ جلب الإعدادات...');
  try {
    const settings = await request('GET', '/api/settings/branding');
    results.push({ api: 'GET /api/settings/branding', status: settings.status === 200 ? '✅' : '❌' });
  } catch (e) {
    results.push({ api: 'GET /api/settings/branding', status: '❌', error: e.message });
  }

  // 14. العقود
  console.log('1️⃣4️⃣ جلب العقود...');
  try {
    const contracts = await request('GET', '/api/contracts');
    results.push({ api: 'GET /api/contracts', status: contracts.status === 200 ? '✅' : '❌', count: contracts.data?.length || 0 });
  } catch (e) {
    results.push({ api: 'GET /api/contracts', status: '❌', error: e.message });
  }

  // 15. التمليك
  console.log('1️⃣5️⃣ جلب التمليك...');
  try {
    const ownership = await request('GET', '/api/ownership');
    results.push({ api: 'GET /api/ownership', status: ownership.status === 200 ? '✅' : '❌', count: ownership.data?.length || 0 });
  } catch (e) {
    results.push({ api: 'GET /api/ownership', status: '❌', error: e.message });
  }

  // طباعة النتائج
  console.log('\n' + '='.repeat(60));
  console.log('📊 نتائج فحص الوظائف:');
  console.log('='.repeat(60));
  
  let passed = 0, failed = 0;
  results.forEach(r => {
    const countStr = r.count !== undefined ? ` (${r.count} سجل)` : '';
    const errorStr = r.error ? ` - ${r.error}` : '';
    console.log(`${r.status} ${r.api}${countStr}${errorStr}`);
    if (r.status === '✅') passed++; else failed++;
  });

  console.log('\n' + '='.repeat(60));
  console.log(`✅ نجح: ${passed} | ❌ فشل: ${failed} | 📊 الإجمالي: ${results.length}`);
  console.log('='.repeat(60));
}

testAPIs().catch(console.error);
