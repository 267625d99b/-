import { useState, useEffect } from 'react';
import { FiDollarSign, FiTrendingUp, FiTrendingDown, FiPieChart, FiBarChart2, FiCalendar, FiRefreshCw, FiDownload } from 'react-icons/fi';
import api from '../../services/api';
import { toast } from 'react-toastify';

const FinancialOverview = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({ start: '', end: '' });

  const fetchData = async () => {
    try {
      setLoading(true);
      let url = '/reports/financial-overview';
      if (dateRange.start && dateRange.end) {
        url += `?start_date=${dateRange.start}&end_date=${dateRange.end}`;
      }
      const response = await api.get(url);
      setData(response.data);
    } catch (error) {
      console.error('خطأ في جلب التقرير المالي:', error);
      toast.error('حدث خطأ في جلب البيانات');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-32 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const profitPercentage = data.revenue > 0 ? ((data.netProfit / data.revenue) * 100).toFixed(1) : 0;

  return (
    <div className="space-y-6">
      {/* العنوان والفلاتر */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <FiPieChart className="text-blue-600" />
            التقرير المالي الشامل
          </h2>
          <p className="text-gray-500 text-sm mt-1">نظرة عامة على الوضع المالي</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-white rounded-lg border p-2">
            <FiCalendar className="text-gray-400" />
            <input
              type="date"
              value={dateRange.start}
              onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
              className="border-none text-sm focus:ring-0"
            />
            <span className="text-gray-400">-</span>
            <input
              type="date"
              value={dateRange.end}
              onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
              className="border-none text-sm focus:ring-0"
            />
          </div>
          <button
            onClick={fetchData}
            className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <FiRefreshCw className="w-5 h-5" />
          </button>
        </div>
      </div>


      {/* البطاقات الرئيسية */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* الإيرادات */}
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-white/20 rounded-lg">
              <FiDollarSign className="w-6 h-6" />
            </div>
            <FiTrendingUp className="w-8 h-8 opacity-50" />
          </div>
          <p className="text-green-100 text-sm">إجمالي الإيرادات</p>
          <p className="text-3xl font-bold mt-1">{data.revenue?.toLocaleString()} ر.س</p>
        </div>

        {/* المصروفات */}
        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-white/20 rounded-lg">
              <FiTrendingDown className="w-6 h-6" />
            </div>
            <FiBarChart2 className="w-8 h-8 opacity-50" />
          </div>
          <p className="text-red-100 text-sm">إجمالي المصروفات</p>
          <p className="text-3xl font-bold mt-1">{data.expenses?.toLocaleString()} ر.س</p>
        </div>

        {/* صافي الربح */}
        <div className={`bg-gradient-to-br ${data.netProfit >= 0 ? 'from-emerald-500 to-emerald-600' : 'from-orange-500 to-orange-600'} rounded-xl p-6 text-white shadow-lg`}>
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-white/20 rounded-lg">
              <FiPieChart className="w-6 h-6" />
            </div>
            <span className="text-2xl font-bold opacity-50">{profitPercentage}%</span>
          </div>
          <p className="text-white/80 text-sm">صافي الربح</p>
          <p className="text-3xl font-bold mt-1">{data.netProfit?.toLocaleString()} ر.س</p>
        </div>

        {/* المستحقات */}
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-white/20 rounded-lg">
              <FiDollarSign className="w-6 h-6" />
            </div>
          </div>
          <p className="text-blue-100 text-sm">إجمالي المستحقات</p>
          <p className="text-3xl font-bold mt-1">{data.totalOutstanding?.toLocaleString()} ر.س</p>
        </div>
      </div>

      {/* تفاصيل المستحقات */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* الديون المستحقة */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <span className="w-3 h-3 bg-red-500 rounded-full"></span>
            الديون المستحقة
          </h3>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-3xl font-bold text-red-600">{data.debtsOutstanding?.toLocaleString()}</p>
              <p className="text-sm text-gray-500">ريال سعودي</p>
            </div>
            <div className="w-20 h-20 relative">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="40" cy="40" r="35" stroke="#fee2e2" strokeWidth="8" fill="none" />
                <circle
                  cx="40" cy="40" r="35"
                  stroke="#ef4444"
                  strokeWidth="8"
                  fill="none"
                  strokeDasharray={`${(data.debtsOutstanding / data.totalOutstanding) * 220} 220`}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-red-600">
                {data.totalOutstanding > 0 ? Math.round((data.debtsOutstanding / data.totalOutstanding) * 100) : 0}%
              </span>
            </div>
          </div>
        </div>

        {/* أقساط التمليك */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <span className="w-3 h-3 bg-blue-500 rounded-full"></span>
            أقساط التمليك المستحقة
          </h3>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-3xl font-bold text-blue-600">{data.ownershipOutstanding?.toLocaleString()}</p>
              <p className="text-sm text-gray-500">ريال سعودي</p>
            </div>
            <div className="w-20 h-20 relative">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="40" cy="40" r="35" stroke="#dbeafe" strokeWidth="8" fill="none" />
                <circle
                  cx="40" cy="40" r="35"
                  stroke="#3b82f6"
                  strokeWidth="8"
                  fill="none"
                  strokeDasharray={`${(data.ownershipOutstanding / data.totalOutstanding) * 220} 220`}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-blue-600">
                {data.totalOutstanding > 0 ? Math.round((data.ownershipOutstanding / data.totalOutstanding) * 100) : 0}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* الإحصائيات الشهرية */}
      {data.monthlyStats?.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <FiBarChart2 className="text-blue-600" />
            الإيرادات الشهرية
          </h3>
          <div className="space-y-3">
            {data.monthlyStats.slice(0, 6).map((stat, idx) => {
              const maxRevenue = Math.max(...data.monthlyStats.map(s => s.revenue || 0));
              const percentage = maxRevenue > 0 ? (stat.revenue / maxRevenue) * 100 : 0;
              return (
                <div key={idx} className="flex items-center gap-4">
                  <span className="text-sm text-gray-600 w-20">{stat.month}</span>
                  <div className="flex-1 bg-gray-100 rounded-full h-6 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-blue-500 to-blue-600 h-full rounded-full flex items-center justify-end pr-2 transition-all duration-500"
                      style={{ width: `${percentage}%` }}
                    >
                      {percentage > 20 && (
                        <span className="text-xs text-white font-medium">
                          {stat.revenue?.toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>
                  {percentage <= 20 && (
                    <span className="text-sm text-gray-600 w-24 text-left">
                      {stat.revenue?.toLocaleString()}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default FinancialOverview;
