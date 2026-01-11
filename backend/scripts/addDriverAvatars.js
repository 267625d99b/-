/**
 * سكريبت إضافة صور شخصية تجريبية لجميع السائقين
 * يستخدم خدمات صور عشوائية من الإنترنت
 */

const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'data', 'database.sqlite');
const db = new Database(dbPath);

// مصادر الصور العشوائية
const avatarSources = [
  // UI Avatars - صور بالأحرف الأولى
  (name, id) => `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&color=fff&size=200&bold=true&format=png`,
  
  // DiceBear Avatars - صور كرتونية
  (name, id) => `https://api.dicebear.com/7.x/avataaars/svg?seed=${id}`,
  
  // Pravatar - صور حقيقية عشوائية
  (name, id) => `https://i.pravatar.cc/200?img=${(id % 70) + 1}`,
  
  // RoboHash - صور روبوتات
  (name, id) => `https://robohash.org/${id}?set=set4&size=200x200`,
];

// اختيار نوع الصور
const AVATAR_TYPE = process.argv[2] || 'pravatar'; // ui-avatars, dicebear, pravatar, robohash, mixed

function getAvatarUrl(name, id) {
  switch (AVATAR_TYPE) {
    case 'ui-avatars':
      return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&color=fff&size=200&bold=true`;
    case 'dicebear':
      return `https://api.dicebear.com/7.x/avataaars/svg?seed=${id}`;
    case 'pravatar':
      return `https://i.pravatar.cc/200?img=${(id % 70) + 1}`;
    case 'robohash':
      return `https://robohash.org/${id}?set=set4&size=200x200`;
    case 'mixed':
    default:
      // خلط عشوائي
      const sourceIndex = id % avatarSources.length;
      return avatarSources[sourceIndex](name, id);
  }
}

async function addAvatarsToDrivers() {
  console.log('🖼️ بدء إضافة الصور الشخصية للسائقين...');
  console.log(`📷 نوع الصور: ${AVATAR_TYPE}`);
  
  try {
    // جلب جميع السائقين
    const drivers = db.prepare('SELECT id, name, avatar FROM drivers').all();
    console.log(`📊 عدد السائقين: ${drivers.length}`);
    
    let updated = 0;
    let skipped = 0;
    
    const updateStmt = db.prepare('UPDATE drivers SET avatar = ? WHERE id = ?');
    
    for (const driver of drivers) {
      // تخطي السائقين الذين لديهم صور بالفعل (اختياري)
      // if (driver.avatar) { skipped++; continue; }
      
      const avatarUrl = getAvatarUrl(driver.name, driver.id);
      updateStmt.run(avatarUrl, driver.id);
      updated++;
      
      if (updated % 50 === 0) {
        console.log(`✅ تم تحديث ${updated} سائق...`);
      }
    }
    
    console.log('\n========================================');
    console.log('✅ تم إضافة الصور بنجاح!');
    console.log(`📊 تم تحديث: ${updated} سائق`);
    console.log(`⏭️ تم تخطي: ${skipped} سائق`);
    console.log('========================================');
    
    // عرض أمثلة
    console.log('\n🔗 أمثلة على الصور:');
    const samples = db.prepare('SELECT id, name, avatar FROM drivers LIMIT 5').all();
    samples.forEach(d => {
      console.log(`  - ${d.name}: ${d.avatar}`);
    });
    
  } catch (error) {
    console.error('❌ خطأ:', error.message);
  } finally {
    db.close();
  }
}

// تشغيل السكريبت
addAvatarsToDrivers();

console.log(`
📝 ملاحظة: يمكنك تغيير نوع الصور بتمرير معامل:
   node addDriverAvatars.js ui-avatars   - صور بالأحرف الأولى
   node addDriverAvatars.js dicebear     - صور كرتونية
   node addDriverAvatars.js pravatar     - صور حقيقية عشوائية
   node addDriverAvatars.js robohash     - صور روبوتات
   node addDriverAvatars.js mixed        - خليط من الكل
`);
