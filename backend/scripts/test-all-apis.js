/**
 * سكريبت اختبار شامل لجميع APIs
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';
let token = null;

const results = {
  passed: [],
  failed: [],
  warnings: []
};

// ألوان للطباعة
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m'
};

function log(type, message) {
  const color = {
    success: colors.green,
    error: colors.red,
    warning: colors.yellow,
    info: colors.blue
  }[type] || colors.reset;
  
  console.log(`${color}${message}${colors.reset}`);
}

async function testEndpoint(name, method, url, data = null, requiresAuth = true) {
  try {
    const config = {
      method,
      url: `${BASE_URL}${url}`,
      headers: {}
    };
    
    if (requiresAuth && token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    if (data) {
      config.data = data;
    }
    
    const response = await axios(config);
    
    if (response.status >= 200 && response.status < 300) {
      log('success', `✅ ${name}: OK (${response.status})`);
      results.passed.push({ name, status: response.status });
      return response.data;
    }
  } catch (error) {
    const status = error.response?.status || 'Network Error';
    const message = error.response?.data?.message || error.message;
    
    if (status === 401 && !requiresAuth) {
      log('warning', `⚠️ ${name}: يحتاج مصادقة (${status})`);
      results.warnings.push({ name, status, message });
    } else if (status === 404) {
      log('error', `❌ ${name}: غير موجود (${status})`);
      results.failed.push({ name, status, message });
    } else {
      log('error', `❌ ${name}: فشل (${status}) - ${message}`);
      results.failed.push({ name, status, message });
    }
  }
  return null;
}

async function runTests() {
  console.log('\n' + '='.repeat(60));
  log('info', '🔍 بدء اختبار جميع APIs...');
  console.log('='.repeat(60) + '\n');

  // 1. اختبار تسجيل الدخول
  console.log('\n📌 اختبار المصادقة:');
  console.log('-'.repeat(40));
  
  const loginResult = await testEndpoint(
    'تسجيل الدخول',
    'POST',
    '/auth/login',
    { username: 'admin', password: 'admin123' },
    false
  );
  
  if (loginResult?.token) {
    token = loginResult.token;
    log('success', '🔑 تم الحصول على Token');
  } else {
    log('error', '🔑 فشل الحصول على Token - سيتم تخطي الاختبارات المحمية');
  }

  // 2. اختبار السائقين
  console.log('\n📌 اختبار السائقين:');
  console.log('-'.repeat(40));
  
  await testEndpoint('جلب السائقين', 'GET', '/drivers');
  await testEndpoint('جلب سائق واحد', 'GET', '/drivers/1');

  // 3. اختبار المركبات
  console.log('\n📌 اختبار المركبات:');
  console.log('-'.repeat(40));
  
  await testEndpoint('جلب المركبات', 'GET', '/vehicles');
  await testEndpoint('جلب مركبة واحدة', 'GET', '/vehicles/1');

  // 4. اختبار المدفوعات
  console.log('\n📌 اختبار المدفوعات:');
  console.log('-'.repeat(40));
  
  await testEndpoint('جلب المدفوعات', 'GET', '/payments');
  await testEndpoint('إحصائيات المدفوعات', 'GET', '/payments/stats/summary');

  // 5. اختبار التأمين
  console.log('\n📌 اختبار التأمين:');
  console.log('-'.repeat(40));
  
  await testEndpoint('جلب التأمينات', 'GET', '/insurance');
  await testEndpoint('إحصائيات التأمين', 'GET', '/insurance/stats/summary');

  // 6. اختبار الرخص
  console.log('\n📌 اختبار الرخص:');
  console.log('-'.repeat(40));
  
  await testEndpoint('جلب الرخص', 'GET', '/licenses');

  // 7. اختبار الصيانة
  console.log('\n📌 اختبار الصيانة:');
  console.log('-'.repeat(40));
  
  await testEndpoint('جلب الصيانة', 'GET', '/maintenance');

  // 8. اختبار العقود
  console.log('\n📌 اختبار العقود:');
  console.log('-'.repeat(40));
  
  await testEndpoint('جلب العقود', 'GET', '/contracts');

  // 9. اختبار الحوادث
  console.log('\n📌 اختبار الحوادث:');
  console.log('-'.repeat(40));
  
  await testEndpoint('جلب الحوادث', 'GET', '/accidents');

  // 10. اختبار المصروفات
  console.log('\n📌 اختبار المصروفات:');
  console.log('-'.repeat(40));
  
  await testEndpoint('جلب المصروفات', 'GET', '/expenses');

  // 11. اختبار الديون
  console.log('\n📌 اختبار الديون:');
  console.log('-'.repeat(40));
  
  await testEndpoint('جلب الديون', 'GET', '/debts');

  // 12. اختبار الإشعارات
  console.log('\n📌 اختبار الإشعارات:');
  console.log('-'.repeat(40));
  
  await testEndpoint('جلب الإشعارات', 'GET', '/notifications');

  // 13. اختبار التحليلات
  console.log('\n📌 اختبار التحليلات:');
  console.log('-'.repeat(40));
  
  await testEndpoint('إحصائيات لوحة التحكم', 'GET', '/analytics/dashboard');
  await testEndpoint('ملخص الإيرادات', 'GET', '/analytics/revenue/summary');

  // 14. اختبار البحث
  console.log('\n📌 اختبار البحث:');
  console.log('-'.repeat(40));
  
  await testEndpoint('البحث الشامل', 'GET', '/search?q=test');

  // 15. اختبار الإعدادات
  console.log('\n📌 اختبار الإعدادات:');
  console.log('-'.repeat(40));
  
  await testEndpoint('جلب الإعدادات', 'GET', '/settings');

  // 16. اختبار التقارير
  console.log('\n📌 اختبار التقارير:');
  console.log('-'.repeat(40));
  
  await testEndpoint('قوالب التقارير', 'GET', '/reports/templates');

  // طباعة النتائج النهائية
  console.log('\n' + '='.repeat(60));
  log('info', '📊 ملخص النتائج:');
  console.log('='.repeat(60));
  
  console.log(`\n${colors.green}✅ نجح: ${results.passed.length}${colors.reset}`);
  console.log(`${colors.red}❌ فشل: ${results.failed.length}${colors.reset}`);
  console.log(`${colors.yellow}⚠️ تحذيرات: ${results.warnings.length}${colors.reset}`);
  
  if (results.failed.length > 0) {
    console.log(`\n${colors.red}الاختبارات الفاشلة:${colors.reset}`);
    results.failed.forEach(f => {
      console.log(`  - ${f.name}: ${f.message || f.status}`);
    });
  }
  
  const total = results.passed.length + results.failed.length;
  const percentage = total > 0 ? Math.round((results.passed.length / total) * 100) : 0;
  
  console.log(`\n📈 نسبة النجاح: ${percentage}%`);
  
  if (percentage === 100) {
    log('success', '\n🎉 جميع الاختبارات نجحت!');
  } else if (percentage >= 80) {
    log('warning', '\n⚠️ معظم الاختبارات نجحت، لكن هناك بعض المشاكل');
  } else {
    log('error', '\n❌ هناك مشاكل كثيرة تحتاج إصلاح');
  }
  
  console.log('\n');
}

runTests().catch(console.error);
