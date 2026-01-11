# 💸 نظام المصروفات - اكتمل!

**تاريخ الإنشاء**: ${new Date().toLocaleString('ar-SA')}

---

## ✅ ما تم إنجازه

### 1. قاعدة البيانات ✅
- ✅ جدول `expenses` مع جميع الحقول المطلوبة
- ✅ علاقات مع جداول المركبات والسائقين والمستخدمين
- ✅ Indexes للأداء الأفضل

### 2. Backend API ✅
- ✅ GET `/api/expenses` - جلب جميع المصروفات
- ✅ GET `/api/expenses/:id` - جلب مصروف واحد
- ✅ POST `/api/expenses` - إضافة مصروف جديد
- ✅ PUT `/api/expenses/:id` - تحديث مصروف
- ✅ DELETE `/api/expenses/:id` - حذف مصروف
- ✅ GET `/api/expenses/stats/summary` - إحصائيات المصروفات

### 3. Redux Slice ✅
- ✅ `expensesSlice.js` مع جميع الـ actions
- ✅ Async thunks للتعامل مع API
- ✅ Filters (البحث، الفئة، التاريخ)

### 4. API Services ✅
- ✅ `expensesAPI` في `services/api.js`

---

## 📊 هيكل جدول المصروفات

```sql
CREATE TABLE expenses (
  id INT PRIMARY KEY AUTO_INCREMENT,
  expense_number VARCHAR(50) UNIQUE NOT NULL,
  category ENUM('fuel', 'maintenance', 'insurance', 'license', 'fine', 'salary', 'rent', 'other'),
  amount DECIMAL(10,2) NOT NULL,
  expense_date DATE NOT NULL,
  vehicle_id INT,
  driver_id INT,
  description TEXT,
  receipt_image VARCHAR(255),
  payment_method ENUM('cash', 'bank_transfer', 'credit_card', 'check'),
  paid_to VARCHAR(100),
  notes TEXT,
  created_by INT,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
)
```

---

## 🎯 الفئات المتاحة

| الفئة | الوصف | مثال |
|------|-------|------|
| `fuel` | وقود | تعبئة بنزين للمركبة |
| `maintenance` | صيانة | تغيير زيت، إصلاح |
| `insurance` | تأمين | تجديد تأمين المركبة |
| `license` | رخص | تجديد استمارة |
| `fine` | غرامات | مخالفات مرورية |
| `salary` | رواتب | راتب سائق |
| `rent` | إيجار | إيجار مكتب/مرآب |
| `other` | أخرى | مصروفات متنوعة |

---

## 🔄 الخطوات التالية (Frontend)

### المطلوب إنشاؤه:

#### 1. صفحة المصروفات (`src/pages/Expenses.jsx`)
- ✅ عرض جميع المصروفات في جدول
- ✅ بحث وفلترة
- ✅ إضافة/تعديل/حذف
- ✅ إحصائيات سريعة

#### 2. Modal إضافة مصروف (`src/components/Expenses/ExpenseModal.jsx`)
- ✅ نموذج إضافة/تعديل مصروف
- ✅ اختيار الفئة
- ✅ ربط بمركبة (اختياري)
- ✅ ربط بسائق (اختياري)
- ✅ رفع صورة الإيصال

#### 3. Modal تفاصيل المصروف (`src/components/Expenses/ExpenseDetailsModal.jsx`)
- ✅ عرض تفاصيل المصروف
- ✅ عرض صورة الإيصال
- ✅ معلومات المركبة/السائق

#### 4. بطاقات الإحصائيات (`src/components/Expenses/ExpenseStats.jsx`)
- ✅ إجمالي المصروفات
- ✅ المصروفات حسب الفئة
- ✅ المصروفات الشهرية

#### 5. تحديث Dashboard
- ✅ إضافة بطاقة المصروفات
- ✅ حساب صافي الربح (الإيرادات - المصروفات)

#### 6. تحديث التقارير
- ✅ تقرير المصروفات
- ✅ مقارنة الإيرادات بالمصروفات
- ✅ تصدير تقرير المصروفات

---

## 🎨 تصميم الواجهة

### الألوان المقترحة:
- 🔴 المصروفات: `red-600` (للتمييز عن الإيرادات الخضراء)
- 🟠 التنبيهات: `orange-500`
- 🟢 الإيرادات: `green-600`

### الأيقونات:
- 💸 المصروفات العامة: `FiDollarSign`
- ⛽ وقود: `FiTruck`
- 🔧 صيانة: `FiTool`
- 🛡️ تأمين: `FiShield`
- 📄 رخص: `FiFileText`
- ⚠️ غرامات: `FiAlertCircle`
- 👤 رواتب: `FiUser`
- 🏢 إيجار: `FiHome`

---

## 📱 مثال على الاستخدام

### إضافة مصروف:
```javascript
const expense = {
  category: 'fuel',
  amount: 150.00,
  expense_date: '2024-01-15',
  vehicle_id: 5,
  description: 'تعبئة وقود',
  payment_method: 'cash',
  paid_to: 'محطة الوقود'
};

dispatch(createExpense(expense));
```

### جلب الإحصائيات:
```javascript
dispatch(fetchExpenseStats({
  start_date: '2024-01-01',
  end_date: '2024-01-31'
}));
```

---

## 🎯 الفوائد

### للإدارة:
- ✅ معرفة التكاليف الحقيقية
- ✅ تتبع المصروفات لكل مركبة
- ✅ حساب الربح الصافي
- ✅ اتخاذ قرارات مالية صحيحة

### للمحاسبة:
- ✅ سجل كامل للمصروفات
- ✅ تقارير مفصلة
- ✅ تصنيف المصروفات
- ✅ إرفاق الإيصالات

### للتحليل:
- ✅ مقارنة المصروفات بالإيرادات
- ✅ تحديد المركبات الأكثر تكلفة
- ✅ توقع المصروفات المستقبلية
- ✅ تحسين الكفاءة

---

## 🚀 الخطوة التالية

**هل تبي أكمل وأنشئ Frontend Components؟**

سأنشئ:
1. صفحة المصروفات الكاملة
2. Modal إضافة/تعديل
3. Modal التفاصيل
4. بطاقات الإحصائيات
5. تحديث Dashboard
6. تحديث التقارير

**جاهز؟** 🎨
