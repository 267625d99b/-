import { useState, useEffect } from 'react';
import { FiDollarSign, FiTrendingUp, FiTrendingDown, FiCreditCard, FiTruck, FiActivity, FiRefreshCw } from 'react-icons/fi';
import api from '../../services/api';
import { toast } from 'react-toastify';

const DriverFinancialSummary = ({ driverId }) => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchSummary = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/drivers/${driverId}/financial-summary`);
      setSummary(response.data);
    } catch (error) {
      console.error('خطأ في جلب الملخص المالي:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (driverId) {
      fetchSummary();
    }
  }, [driverId]);

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-1/3"></div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!summary) return null;

  const isPositiveBalance = summary.netBalance >= 0;

  return (
    <div className="bg-white rounded-lg shadow-sm p-6 space-y-6">
      {/* العنوان */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
          <FiActivity className="text-blue-600" />
          الملخص المالي
        </h3>
        <button
          onClick={fetchSummary}
          className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
          title="تحديث"
        >
          <FiRefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* البطاقات الرئيسية */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* المدفوعات */}
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4 border border-green-200">
          <div className="flex items-center gap-2 text-green-600 mb-2">
            <FiDollarSign className="w-5 h-5" />
            <span className="text-sm font-medium">المدفوعات</span>
          </div>
          <p className="text-2xl font-bold text-green-700">
            {summary.payments?.total?.toLocaleString() || 0}
          </p>
          <p className="text-xs text-green-600 mt-1">
            {summary.payments?.count || 0} عملية
          </p>
        </div>

        {/* الديون */}
        <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-lg p-4 border border-red-200">
          <div className="flex items-center gap-2 text-red-600 mb-2">
            <FiCreditCard className="w-5 h-5" />
            <span className="text-sm font-medium">الديون</span>
          </div>
          <p className="text-2xl font-bold text-red-700">
            {summary.debts?.remaining?.toLocaleString() || 0}
          </p>
          <p className="text-xs text-red-600 mt-1">
            من {summary.debts?.total?.toLocaleString() || 0} إجمالي
          </p>
        </div>

        {/* التمليك */}
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200">
          <div className="flex items-center gap-2 text-blue-600 mb-2">
            <FiTruck className="w-5 h-5" />
            <span className="text-sm font-medium">التمليك</span>
          </div>
          <p className="text-2xl font-bold text-blue-700">
            {summary.ownership?.remaining?.toLocaleString() || 0}
          </p>
          <p className="text-xs text-blue-600 mt-1">
            {summary.ownership?.count || 0} عقد
          </p>
        </div>

        {/* صافي الرصيد */}
        <div className={`bg-gradient-to-br ${isPositiveBalance ? 'from-emerald-50 to-emerald-100 border-emerald-200' : 'from-orange-50 to-orange-100 border-orange-200'} rounded-lg p-4 border`}>
          <div className={`flex items-center gap-2 ${isPositiveBalance ? 'text-emerald-600' : 'text-orange-600'} mb-2`}>
            {isPositiveBalance ? <FiTrendingUp className="w-5 h-5" /> : <FiTrendingDown className="w-5 h-5" />}
            <span className="text-sm font-medium">صافي الرصيد</span>
          </div>
          <p className={`text-2xl font-bold ${isPositiveBalance ? 'text-emerald-700' : 'text-orange-700'}`}>
            {Math.abs(summary.netBalance || 0).toLocaleString()}
          </p>
          <p className={`text-xs ${isPositiveBalance ? 'text-emerald-600' : 'text-orange-600'} mt-1`}>
            {isPositiveBalance ? 'رصيد إيجابي ✓' : 'مستحقات عليه'}
          </p>
        </div>
      </div>

      {/* شريط التقدم */}
      {summary.debts?.total > 0 && (
        <div className="bg-gray-50 rounded-lg p-4">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-gray-600">نسبة سداد الديون</span>
            <span className="font-medium text-gray-800">
              {Math.round((summary.debts.paid / summary.debts.total) * 100)}%
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className="bg-gradient-to-r from-green-500 to-green-600 h-3 rounded-full transition-all duration-500"
              style={{ width: `${(summary.debts.paid / summary.debts.total) * 100}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>مسدد: {summary.debts.paid?.toLocaleString()}</span>
            <span>متبقي: {summary.debts.remaining?.toLocaleString()}</span>
          </div>
        </div>
      )}

      {/* آخر العمليات */}
      {summary.recentTransactions?.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-gray-700 mb-3">آخر العمليات المالية</h4>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {summary.recentTransactions.slice(0, 5).map((tx, idx) => (
              <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg text-sm">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${
                    tx.transaction_type === 'payment' ? 'bg-green-500' : 
                    tx.transaction_type === 'debt_created' ? 'bg-red-500' : 'bg-blue-500'
                  }`}></span>
                  <span className="text-gray-700">{tx.description || tx.transaction_type}</span>
                </div>
                <div className="text-left">
                  <span className={`font-medium ${
                    tx.transaction_type === 'payment' ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {tx.transaction_type === 'payment' ? '+' : '-'}{tx.amount?.toLocaleString()}
                  </span>
                  <p className="text-xs text-gray-400">
                    {new Date(tx.created_at).toLocaleDateString('ar-SA')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default DriverFinancialSummary;
