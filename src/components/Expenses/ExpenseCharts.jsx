import { useMemo } from 'react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const ExpenseCharts = ({ expenses }) => {
  const categoryLabels = {
    fuel: 'وقود',
    maintenance: 'صيانة',
    insurance: 'تأمين',
    license: 'رخص',
    fine: 'غرامات',
    salary: 'رواتب',
    rent: 'إيجار',
    other: 'أخرى'
  };

  const categoryColors = {
    fuel: '#f59e0b',
    maintenance: '#3b82f6',
    insurance: '#8b5cf6',
    license: '#10b981',
    fine: '#ef4444',
    salary: '#06b6d4',
    rent: '#ec4899',
    other: '#6b7280'
  };

  // بيانات حسب الفئة
  const categoryData = useMemo(() => {
    const grouped = expenses.reduce((acc, exp) => {
      const cat = exp.category || 'other';
      if (!acc[cat]) acc[cat] = 0;
      acc[cat] += parseFloat(exp.amount || 0);
      return acc;
    }, {});

    return Object.entries(grouped)
      .map(([key, value]) => ({
        name: categoryLabels[key] || key,
        value: value,
        color: categoryColors[key] || '#6b7280'
      }))
      .filter(item => item.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [expenses]);

  // بيانات شهرية
  const monthlyData = useMemo(() => {
    const grouped = expenses.reduce((acc, exp) => {
      const date = new Date(exp.expense_date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const monthName = date.toLocaleDateString('ar-SA', { month: 'short', year: 'numeric' });
      
      if (!acc[monthKey]) {
        acc[monthKey] = { month: monthName, total: 0 };
      }
      acc[monthKey].total += parseFloat(exp.amount || 0);
      return acc;
    }, {});

    return Object.values(grouped)
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6); // آخر 6 أشهر
  }, [expenses]);

  const totalExpenses = expenses.reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
      {/* رسم بياني دائري - حسب الفئة */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4">المصروفات حسب الفئة</h3>
        {categoryData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={categoryData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                dataKey="value"
              >
                {categoryData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => `${value.toLocaleString()} ر.س`} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-64 flex items-center justify-center text-gray-500">
            لا توجد بيانات
          </div>
        )}
        <div className="mt-4 text-center">
          <p className="text-sm text-gray-600">إجمالي المصروفات</p>
          <p className="text-2xl font-bold text-red-600">{totalExpenses.toLocaleString()} ر.س</p>
        </div>
      </div>

      {/* رسم بياني شريطي - شهري */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4">المصروفات الشهرية</h3>
        {monthlyData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={(value) => `${value.toLocaleString()} ر.س`} />
              <Bar dataKey="total" fill="#ef4444" radius={[8, 8, 0, 0]} name="المصروفات" />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-64 flex items-center justify-center text-gray-500">
            لا توجد بيانات
          </div>
        )}
      </div>

      {/* قائمة أعلى الفئات */}
      <div className="bg-white rounded-xl shadow-lg p-6 lg:col-span-2">
        <h3 className="text-lg font-bold text-gray-800 mb-4">توزيع المصروفات</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {categoryData.slice(0, 8).map((cat, index) => (
            <div key={index} className="p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <div 
                  className="w-4 h-4 rounded-full" 
                  style={{ backgroundColor: cat.color }}
                />
                <span className="font-medium text-gray-700">{cat.name}</span>
              </div>
              <p className="text-xl font-bold text-gray-800">{cat.value.toLocaleString()} ر.س</p>
              <p className="text-sm text-gray-500">
                {((cat.value / totalExpenses) * 100).toFixed(1)}% من الإجمالي
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ExpenseCharts;
