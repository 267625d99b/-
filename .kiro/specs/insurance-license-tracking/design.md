# وثيقة تصميم نظام التأمين والرخص

## نظرة عامة

نظام متكامل لإدارة التأمين والرخص يتكون من ثلاثة أنظمة فرعية رئيسية:
1. **نظام تأمين المركبات**: إدارة بوالص التأمين
2. **نظام رخص القيادة**: إدارة رخص السائقين
3. **نظام رخص المركبات**: إدارة استمارات المركبات

يتكامل النظام مع محرك التنبيهات الموجود ونظام الإشعارات لتوفير تنبيهات استباقية قبل انتهاء الصلاحيات.

## البنية المعمارية

### 1. طبقة قاعدة البيانات (Database Layer)

#### جدول vehicle_insurance
```sql
CREATE TABLE vehicle_insurance (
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
);
```

#### جدول driver_licenses
```sql
CREATE TABLE driver_licenses (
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
);
```

#### جدول vehicle_licenses
```sql
CREATE TABLE vehicle_licenses (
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
);
```

#### جدول renewal_history
```sql
CREATE TABLE renewal_history (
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
);
```

### 2. طبقة الخادم (Backend Layer)

#### مسارات API

**Insurance Routes** (`/api/insurance`)
- `GET /api/insurance` - جلب جميع بوالص التأمين
- `GET /api/insurance/:id` - جلب بوليصة محددة
- `GET /api/insurance/vehicle/:vehicleId` - جلب تأمينات مركبة محددة
- `POST /api/insurance` - إضافة بوليصة جديدة
- `PUT /api/insurance/:id` - تحديث بوليصة
- `DELETE /api/insurance/:id` - حذف بوليصة
- `POST /api/insurance/:id/renew` - تجديد بوليصة
- `GET /api/insurance/alerts/expiring` - جلب التأمينات القريبة من الانتهاء
- `GET /api/insurance/stats/summary` - إحصائيات التأمين

**License Routes** (`/api/licenses`)
- `GET /api/licenses` - جلب جميع الرخص
- `GET /api/licenses/:id` - جلب رخصة محددة
- `GET /api/licenses/driver/:driverId` - جلب رخص سائق محدد
- `GET /api/licenses/vehicle/:vehicleId` - جلب رخص مركبة محددة
- `POST /api/licenses` - إضافة رخصة جديدة
- `PUT /api/licenses/:id` - تحديث رخصة
- `DELETE /api/licenses/:id` - حذف رخصة
- `POST /api/licenses/:id/renew` - تجديد رخصة
- `GET /api/licenses/alerts/expiring` - جلب الرخص القريبة من الانتهاء
- `GET /api/licenses/stats/summary` - إحصائيات الرخص

#### منطق الأعمال (Business Logic)

**حساب حالة الصلاحية:**
```javascript
function calculateStatus(expiryDate) {
  const today = new Date();
  const expiry = new Date(expiryDate);
  const daysUntilExpiry = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
  
  if (daysUntilExpiry < 0) return 'expired';
  if (daysUntilExpiry <= 7) return 'urgent';
  if (daysUntilExpiry <= 30) return 'warning';
  return 'active';
}
```

**توليد التنبيهات:**
```javascript
async function generateExpiryAlerts() {
  // فحص التأمينات
  const insurances = await getExpiringInsurances(30);
  for (const insurance of insurances) {
    const status = calculateStatus(insurance.expiry_date);
    if (status !== 'active') {
      await createNotification({
        type: 'insurance_expiry',
        priority: status === 'expired' ? 'high' : status === 'urgent' ? 'high' : 'medium',
        title: `تأمين المركبة ${insurance.plate_number}`,
        message: getExpiryMessage(status, insurance.expiry_date),
        related_id: insurance.id,
        related_type: 'insurance'
      });
    }
  }
  
  // فحص رخص القيادة
  const driverLicenses = await getExpiringDriverLicenses(30);
  for (const license of driverLicenses) {
    const status = calculateStatus(license.expiry_date);
    if (status !== 'active') {
      await createNotification({
        type: 'license_expiry',
        priority: status === 'expired' ? 'high' : status === 'urgent' ? 'high' : 'medium',
        title: `رخصة السائق ${license.driver_name}`,
        message: getExpiryMessage(status, license.expiry_date),
        related_id: license.id,
        related_type: 'driver_license'
      });
    }
  }
  
  // فحص رخص المركبات
  const vehicleLicenses = await getExpiringVehicleLicenses(30);
  for (const license of vehicleLicenses) {
    const status = calculateStatus(license.expiry_date);
    if (status !== 'active') {
      await createNotification({
        type: 'license_expiry',
        priority: status === 'expired' ? 'high' : status === 'urgent' ? 'high' : 'medium',
        title: `رخصة المركبة ${license.plate_number}`,
        message: getExpiryMessage(status, license.expiry_date),
        related_id: license.id,
        related_type: 'vehicle_license'
      });
    }
  }
}
```

### 3. طبقة العميل (Frontend Layer)

#### هيكل المكونات

```
src/
├── pages/
│   ├── Insurance.jsx              # صفحة إدارة التأمين
│   └── Licenses.jsx                # صفحة إدارة الرخص
├── components/
│   ├── Insurance/
│   │   ├── InsuranceModal.jsx     # نموذج إضافة/تعديل تأمين
│   │   ├── InsuranceDetailsModal.jsx  # تفاصيل التأمين
│   │   ├── RenewInsuranceModal.jsx    # نموذج تجديد التأمين
│   │   └── InsuranceCard.jsx      # بطاقة عرض التأمين
│   └── Licenses/
│       ├── LicenseModal.jsx       # نموذج إضافة/تعديل رخصة
│       ├── LicenseDetailsModal.jsx    # تفاصيل الرخصة
│       ├── RenewLicenseModal.jsx      # نموذج تجديد الرخصة
│       └── LicenseCard.jsx        # بطاقة عرض الرخصة
└── store/
    └── slices/
        ├── insuranceSlice.js      # Redux slice للتأمين
        └── licensesSlice.js       # Redux slice للرخص
```

#### تصميم واجهة المستخدم

**صفحة التأمين:**
- شريط بحث وفلاتر (نوع التأمين، الحالة، الشركة)
- بطاقات إحصائية (إجمالي، سارية، قريبة من الانتهاء، منتهية)
- جدول التأمينات مع مؤشرات الحالة الملونة
- أزرار الإجراءات (عرض، تعديل، تجديد، حذف)

**صفحة الرخص:**
- تبويبات (رخص القيادة، رخص المركبات)
- شريط بحث وفلاتر (نوع الرخصة، الحالة)
- بطاقات إحصائية لكل نوع
- جدول الرخص مع مؤشرات الحالة
- أزرار الإجراءات

**مؤشرات الحالة:**
```javascript
const statusConfig = {
  active: {
    color: 'green',
    icon: 'CheckCircle',
    label: 'سارية',
    bgColor: 'bg-green-100',
    textColor: 'text-green-800'
  },
  warning: {
    color: 'yellow',
    icon: 'AlertTriangle',
    label: 'قريبة من الانتهاء',
    bgColor: 'bg-yellow-100',
    textColor: 'text-yellow-800'
  },
  urgent: {
    color: 'orange',
    icon: 'AlertCircle',
    label: 'عاجل',
    bgColor: 'bg-orange-100',
    textColor: 'text-orange-800'
  },
  expired: {
    color: 'red',
    icon: 'XCircle',
    label: 'منتهية',
    bgColor: 'bg-red-100',
    textColor: 'text-red-800'
  }
};
```

### 4. إدارة الحالة (State Management)

#### Insurance Slice
```javascript
const insuranceSlice = createSlice({
  name: 'insurance',
  initialState: {
    insurances: [],
    currentInsurance: null,
    stats: {
      total: 0,
      active: 0,
      warning: 0,
      urgent: 0,
      expired: 0
    },
    filters: {
      search: '',
      type: 'all',
      status: 'all',
      company: 'all'
    },
    loading: false,
    error: null
  },
  reducers: {
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearFilters: (state) => {
      state.filters = {
        search: '',
        type: 'all',
        status: 'all',
        company: 'all'
      };
    }
  },
  extraReducers: (builder) => {
    // fetchInsurances, createInsurance, updateInsurance, etc.
  }
});
```

#### Licenses Slice
```javascript
const licensesSlice = createSlice({
  name: 'licenses',
  initialState: {
    driverLicenses: [],
    vehicleLicenses: [],
    currentLicense: null,
    stats: {
      driver: { total: 0, active: 0, warning: 0, urgent: 0, expired: 0 },
      vehicle: { total: 0, active: 0, warning: 0, urgent: 0, expired: 0 }
    },
    filters: {
      search: '',
      type: 'all',
      status: 'all',
      licenseType: 'all'
    },
    activeTab: 'driver', // 'driver' or 'vehicle'
    loading: false,
    error: null
  },
  reducers: {
    setActiveTab: (state, action) => {
      state.activeTab = action.payload;
    },
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    }
  }
});
```

## المكونات والواجهات

### 1. مكون InsuranceModal

**الخصائص (Props):**
- `isOpen`: boolean
- `onClose`: function
- `insurance`: object | null (للتعديل)
- `onSubmit`: function

**الحقول:**
- اختيار المركبة (dropdown مع بحث)
- نوع التأمين (شامل / ضد الغير)
- رقم البوليصة
- شركة التأمين
- تاريخ البدء
- تاريخ الانتهاء
- قيمة القسط
- تفاصيل التغطية (textarea)
- رفع المستند
- ملاحظات

**التحقق:**
- جميع الحقول الأساسية مطلوبة
- تاريخ الانتهاء يجب أن يكون بعد تاريخ البدء
- رقم البوليصة فريد
- قيمة القسط رقم موجب

### 2. مكون LicenseModal

**الخصائص (Props):**
- `isOpen`: boolean
- `onClose`: function
- `license`: object | null
- `licenseCategory`: 'driver' | 'vehicle'
- `onSubmit`: function

**الحقول (رخصة قيادة):**
- اختيار السائق
- رقم الرخصة
- نوع الرخصة
- تاريخ الإصدار
- تاريخ الانتهاء
- الجهة المصدرة
- رفع المستند
- ملاحظات

**الحقول (رخصة مركبة):**
- اختيار المركبة
- رقم الرخصة
- تاريخ الإصدار
- تاريخ الانتهاء
- الجهة المصدرة
- رفع المستند
- ملاحظات

### 3. مكون RenewModal

**الخصائص:**
- `isOpen`: boolean
- `onClose`: function
- `record`: object (التأمين أو الرخصة)
- `recordType`: 'insurance' | 'driver_license' | 'vehicle_license'
- `onSubmit`: function

**الحقول:**
- عرض البيانات الحالية (للقراءة فقط)
- تاريخ الانتهاء الجديد
- تكلفة التجديد
- رفع المستند الجديد
- ملاحظات

**المنطق:**
- حفظ السجل القديم في جدول renewal_history
- تحديث تاريخ الانتهاء في السجل الأصلي
- إزالة التنبيهات المرتبطة

## نماذج البيانات

### Insurance Model
```typescript
interface Insurance {
  id: number;
  vehicle_id: number;
  vehicle_plate: string;
  insurance_type: 'comprehensive' | 'third_party';
  policy_number: string;
  insurance_company: string;
  start_date: string;
  expiry_date: string;
  premium_amount: number;
  coverage_details?: string;
  document_url?: string;
  status: 'active' | 'expired' | 'cancelled';
  computed_status: 'active' | 'warning' | 'urgent' | 'expired';
  days_until_expiry: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}
```

### License Model
```typescript
interface DriverLicense {
  id: number;
  driver_id: number;
  driver_name: string;
  license_number: string;
  license_type: 'private' | 'public' | 'heavy' | 'motorcycle';
  issue_date: string;
  expiry_date: string;
  issuing_authority?: string;
  document_url?: string;
  status: 'active' | 'expired' | 'suspended' | 'cancelled';
  computed_status: 'active' | 'warning' | 'urgent' | 'expired';
  days_until_expiry: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

interface VehicleLicense {
  id: number;
  vehicle_id: number;
  vehicle_plate: string;
  license_number: string;
  issue_date: string;
  expiry_date: string;
  issuing_authority?: string;
  document_url?: string;
  status: 'active' | 'expired' | 'cancelled';
  computed_status: 'active' | 'warning' | 'urgent' | 'expired';
  days_until_expiry: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}
```

## معالجة الأخطاء

### أخطاء قاعدة البيانات
- التعامل مع القيود الفريدة (رقم البوليصة، رقم الرخصة)
- التعامل مع القيود الأجنبية (حذف مركبة أو سائق)
- معالجة أخطاء الاتصال

### أخطاء التحقق
- التحقق من صحة التواريخ
- التحقق من القيم الرقمية
- التحقق من الحقول المطلوبة

### أخطاء رفع الملفات
- التحقق من نوع الملف (صور و PDF فقط)
- التحقق من حجم الملف (أقل من 5MB)
- معالجة فشل الرفع

## استراتيجية الاختبار

### اختبارات الوحدة (Unit Tests)
- اختبار دوال حساب الحالة
- اختبار دوال التحقق من البيانات
- اختبار منطق توليد التنبيهات

### اختبارات التكامل (Integration Tests)
- اختبار مسارات API
- اختبار التكامل مع قاعدة البيانات
- اختبار التكامل مع نظام الإشعارات

### اختبارات المكونات (Component Tests)
- اختبار نماذج الإدخال
- اختبار الفلاتر والبحث
- اختبار عرض البيانات

## التكامل مع الأنظمة الموجودة

### 1. تحديث صفحة المركبات
- إضافة قسم "التأمين والرخصة" في تفاصيل المركبة
- عرض حالة التأمين الحالي
- عرض حالة رخصة المركبة
- أزرار سريعة للتجديد

### 2. تحديث صفحة السائقين
- إضافة قسم "رخصة القيادة" في تفاصيل السائق
- عرض حالة الرخصة
- زر سريع للتجديد

### 3. تحديث Dashboard
- إضافة بطاقات إحصائية للتأمين والرخص
- عرض قائمة بأقرب 5 تأمينات/رخص للانتهاء
- مؤشرات بصرية للحالات

### 4. تحديث نظام الإشعارات
- إضافة أنواع جديدة من الإشعارات
- ربط الإشعارات بالسجلات المرتبطة
- إضافة أيقونات مخصصة للتأمين والرخص

### 5. تحديث صفحة التقارير
- إضافة تقرير التأمينات المنتهية
- إضافة تقرير الرخص المنتهية
- إضافة تقرير تكاليف التأمين

## الأمان والصلاحيات

### المصادقة والتفويض
- جميع المسارات تتطلب مصادقة (JWT)
- التحقق من صلاحيات المستخدم
- تسجيل جميع العمليات

### حماية البيانات
- تشفير المستندات المرفوعة
- التحقق من نوع وحجم الملفات
- منع SQL Injection
- منع XSS Attacks

## الأداء والتحسين

### تحسين قاعدة البيانات
- إضافة فهارس على الحقول المستخدمة في البحث
- استخدام JOIN بدلاً من استعلامات متعددة
- تخزين الحالة المحسوبة مؤقتاً

### تحسين الواجهة
- Lazy Loading للمكونات
- Pagination للقوائم الطويلة
- Debouncing للبحث
- Caching للبيانات المتكررة

### جدولة المهام
- تشغيل توليد التنبيهات يومياً في الساعة 8 صباحاً
- تحديث الحالات تلقائياً
- تنظيف الإشعارات القديمة

## خطة النشر

### المرحلة 1: البنية التحتية
- إنشاء جداول قاعدة البيانات
- إعداد مسارات API الأساسية
- إعداد Redux slices

### المرحلة 2: الوظائف الأساسية
- تطوير صفحة التأمين
- تطوير صفحة الرخص
- تطوير النماذج والمكونات

### المرحلة 3: التنبيهات والتكامل
- تطوير محرك التنبيهات
- التكامل مع نظام الإشعارات
- تحديث Dashboard

### المرحلة 4: التحسينات والتقارير
- إضافة التقارير
- تحسين الأداء
- الاختبار الشامل

## الصيانة والتطوير المستقبلي

### ميزات مستقبلية محتملة
- إرسال تنبيهات عبر البريد الإلكتروني أو SMS
- تكامل مع شركات التأمين للتجديد الإلكتروني
- تحليلات متقدمة لتكاليف التأمين
- مقارنة أسعار شركات التأمين
- تذكيرات متعددة قابلة للتخصيص
- تصدير التقارير بصيغ متعددة
