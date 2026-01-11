import { useState, useEffect } from 'react';
import { FiX, FiClock, FiCalendar, FiDollarSign, FiUser, FiFileText, FiRefreshCw } from 'react-icons/fi';
import api from '../../services/api';
import { toast } from 'react-toastify';

const RenewalHistoryModal = ({ isOpen, onClose, license }) => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen && license) {
      fetchHistory();
    }
  }, [isOpen, license]);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/licenses/${license.id}/renewals?category=${license.license_category}`);
      setHistory(response.data || []);
    } catch (error) {
      console.error('Error fetching renewal history:', error);
      toast.error('فشل في جلب سجل التجديدات');
      setHistory([]);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !license) return null;

  const isDriverLicense = license.license_category === 'driver';

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-purple-700 p-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="bg-white p-3 rounded-lg">
                <FiClock className="text-purple-600 text-2xl" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">سجل التجديدات</h2>
                <p className="text-purple-100 text-sm mt-1">
                  {isDriverLicense ? license.driver_name : license.plate_number} - {license.license_number}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:bg-purple-800 p-2 rounded-lg transition-colors"
            >
              <FiX size={24} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[60vh]">
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <FiRefreshCw className="animate-spin text-purple-600 text-3xl" />
            </div>
          ) : history.length === 0 ? (
            <div className="text-center py-12">
              <FiFileText className="mx-auto text-gray-300 text-5xl mb-4" />
              <p className="text-gray-500 text-lg">لا يوجد سجل تجديدات</p>
              <p className="text-gray-400 text-sm mt-2">سيظهر هنا سجل التجديدات عند تجديد الرخصة</p>
            </div>
          ) : (
            <div className="space-y-4">
              {history.map((renewal, index) => (
                <div
                  key={renewal.id}
                  className="bg-gray-50 rounded-xl p-5 border border-gray-200 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                        <span className="text-purple-600 font-bold">{history.length - index}</span>
                      </div>
                      <div>
                        <p className="font-bold text-gray-800">تجديد #{history.length - index}</p>
                        <p className="text-sm text-gray-500">
                          {new Date(renewal.created_at).toLocaleDateString('ar-SA', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                    </div>
                    {renewal.renewal_cost > 0 && (
                      <div className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1">
                        <FiDollarSign size={14} />
                        {renewal.renewal_cost} ر.س
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white rounded-lg p-3 border">
                      <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
                        <FiCalendar size={14} />
                        <span>التاريخ السابق</span>
                      </div>
                      <p className="font-medium text-gray-800">
                        {renewal.old_expiry_date 
                          ? new Date(renewal.old_expiry_date).toLocaleDateString('ar-SA')
                          : '-'
                        }
                      </p>
                    </div>
                    <div className="bg-white rounded-lg p-3 border">
                      <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
                        <FiCalendar size={14} />
                        <span>التاريخ الجديد</span>
                      </div>
                      <p className="font-medium text-green-600">
                        {new Date(renewal.new_expiry_date).toLocaleDateString('ar-SA')}
                      </p>
                    </div>
                  </div>

                  {renewal.renewed_by_name && (
                    <div className="mt-3 flex items-center gap-2 text-sm text-gray-500">
                      <FiUser size={14} />
                      <span>بواسطة: {renewal.renewed_by_name}</span>
                    </div>
                  )}

                  {renewal.notes && (
                    <div className="mt-3 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                      <p className="text-sm text-yellow-800">
                        <strong>ملاحظات:</strong> {renewal.notes}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 bg-gray-50 border-t">
          <button
            onClick={onClose}
            className="w-full px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};

export default RenewalHistoryModal;
