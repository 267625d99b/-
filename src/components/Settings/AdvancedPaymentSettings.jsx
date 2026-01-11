import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiDollarSign, FiCreditCard, FiPlus, FiEdit2, FiTrash2, FiSave,
  FiCopy, FiCheck, FiX, FiRefreshCw, FiPercent,
  FiFileText, FiAlertCircle
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import api from '../../services/api';
import ConfirmModal from '../common/ConfirmModal';

const AdvancedPaymentSettings = () => {
  const [activeTab, setActiveTab] = useState('banks');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [bankAccounts, setBankAccounts] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [currencies, setCurrencies] = useState([]);
  const [invoiceSettings, setInvoiceSettings] = useState({
    prefix: 'INV',
    next_number: 1,
    date_format: 'ar-SA',
    payment_terms: 30,
    default_notes: '',
    vat_rate: 15,
    vat_included: true,
    default_discount: 0,
    show_qr: true
  });

  const [showBankModal, setShowBankModal] = useState(false);
  const [editingBank, setEditingBank] = useState(null);
  const [showMethodModal, setShowMethodModal] = useState(false);
  const [editingMethod, setEditingMethod] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/settings/payments');
      if (res.data) {
        if (res.data.bank_accounts) setBankAccounts(res.data.bank_accounts);
        if (res.data.payment_methods) {
          setPaymentMethods(res.data.payment_methods.map(m => ({
            ...m,
            enabled: !!m.enabled,
            min: m.min_amount,
            max: m.max_amount,
            order: m.sort_order
          })));
        }
        if (res.data.currencies) {
          setCurrencies(res.data.currencies.map(c => ({
            ...c,
            is_default: !!c.is_default
          })));
        }
        if (res.data.invoice_settings) {
          setInvoiceSettings(prev => ({
            ...prev,
            ...res.data.invoice_settings,
            vat_included: !!res.data.invoice_settings.vat_included,
            show_qr: !!res.data.invoice_settings.show_qr
          }));
        }
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put('/settings/payments', {
        bank_accounts: bankAccounts,
        payment_methods: paymentMethods,
        currencies,
        invoice_settings: invoiceSettings
      });
      toast.success('تم حفظ إعدادات المدفوعات');
    } catch (error) {
      toast.error('خطأ في الحفظ');
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: 'banks', label: 'الحسابات البنكية', icon: FiCreditCard },
    { id: 'methods', label: 'طرق الدفع', icon: FiDollarSign },
    { id: 'currencies', label: 'العملات', icon: FiRefreshCw },
    { id: 'invoices', label: 'الفواتير', icon: FiFileText }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <FiDollarSign className="text-green-600" />
            إعدادات المدفوعات المتقدمة
          </h2>
          <p className="text-gray-600 mt-1">إدارة الحسابات البنكية وطرق الدفع والفواتير</p>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2 disabled:bg-gray-300"
        >
          {saving ? <FiRefreshCw className="animate-spin" /> : <FiSave />}
          حفظ التغييرات
        </button>
      </div>

      <div className="flex gap-2 p-1 bg-gray-100 rounded-xl overflow-x-auto">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-3 rounded-lg transition-all whitespace-nowrap ${activeTab === tab.id
                ? 'bg-white shadow-md text-green-600 font-bold'
                : 'text-gray-600 hover:bg-gray-200'
              }`}
          >
            <tab.icon className="w-5 h-5" />
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'banks' && (
        <BankAccountsTab
          accounts={bankAccounts}
          setAccounts={setBankAccounts}
          showModal={showBankModal}
          setShowModal={setShowBankModal}
          editingBank={editingBank}
          setEditingBank={setEditingBank}
        />
      )}

      {activeTab === 'methods' && (
        <PaymentMethodsTab
          methods={paymentMethods}
          setMethods={setPaymentMethods}
          showModal={showMethodModal}
          setShowModal={setShowMethodModal}
          editingMethod={editingMethod}
          setEditingMethod={setEditingMethod}
        />
      )}

      {activeTab === 'currencies' && (
        <CurrenciesTab
          currencies={currencies}
          setCurrencies={setCurrencies}
        />
      )}

      {activeTab === 'invoices' && (
        <InvoiceSettingsTab
          settings={invoiceSettings}
          setSettings={setInvoiceSettings}
        />
      )}
    </div>
  );
};


// Bank Accounts Tab
const BankAccountsTab = ({ accounts, setAccounts, showModal, setShowModal, editingBank, setEditingBank }) => {
  const [bankForm, setBankForm] = useState({
    bank_name: '',
    bank_code: '',
    account_type: 'current',
    account_number: '',
    iban: '',
    swift: '',
    holder_name: '',
    is_default: false
  });
  const [deleteConfirm, setDeleteConfirm] = useState({ isOpen: false, id: null });

  const banks = [
    { code: 'SNB', name: 'البنك الأهلي السعودي', logo: '🏦' },
    { code: 'RJHI', name: 'مصرف الراجحي', logo: '🏛️' },
    { code: 'SABB', name: 'البنك السعودي البريطاني', logo: '🏦' },
    { code: 'RIBL', name: 'بنك الرياض', logo: '🏛️' },
    { code: 'BSFR', name: 'البنك السعودي الفرنسي', logo: '🏦' },
    { code: 'ARNB', name: 'البنك العربي الوطني', logo: '🏛️' },
    { code: 'ALBI', name: 'بنك البلاد', logo: '🏦' },
    { code: 'INMA', name: 'بنك الإنماء', logo: '🏛️' },
    { code: 'AAAL', name: 'بنك الجزيرة', logo: '🏦' },
    { code: 'OTHER', name: 'بنك آخر', logo: '🏦' }
  ];

  useEffect(() => {
    if (editingBank) {
      setBankForm(editingBank);
    } else {
      setBankForm({
        bank_name: '',
        bank_code: '',
        account_type: 'current',
        account_number: '',
        iban: '',
        swift: '',
        holder_name: '',
        is_default: false
      });
    }
  }, [editingBank]);

  const validateIBAN = (iban) => {
    const cleanIban = iban.replace(/\s/g, '').toUpperCase();
    if (cleanIban.length !== 24) return false;
    if (!cleanIban.startsWith('SA')) return false;
    return /^SA\d{22}$/.test(cleanIban);
  };

  const handleSaveBank = () => {
    if (!bankForm.bank_name || !bankForm.account_number) {
      toast.error('أدخل اسم البنك ورقم الحساب');
      return;
    }

    if (bankForm.iban && !validateIBAN(bankForm.iban)) {
      toast.error('رقم IBAN غير صحيح');
      return;
    }

    if (editingBank) {
      setAccounts(prev => prev.map(a => a.id === editingBank.id ? { ...bankForm, id: editingBank.id } : a));
      toast.success('تم تحديث الحساب');
    } else {
      setAccounts(prev => [...prev, { ...bankForm, id: Date.now() }]);
      toast.success('تم إضافة الحساب');
    }

    setShowModal(false);
    setEditingBank(null);
  };

  const handleDeleteBank = (id) => {
    setDeleteConfirm({ isOpen: true, id });
  };

  const confirmDeleteBank = () => {
    const id = deleteConfirm.id;
    setDeleteConfirm({ isOpen: false, id: null });
    setAccounts(prev => prev.filter(a => a.id !== id));
    toast.success('تم حذف الحساب');
  };

  const setAsDefault = (id) => {
    setAccounts(prev => prev.map(a => ({ ...a, is_default: a.id === id })));
    toast.success('تم تعيين الحساب الافتراضي');
  };

  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text);
    toast.success(`تم نسخ ${label}`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-bold text-gray-800">الحسابات البنكية</h3>
        <button
          onClick={() => { setEditingBank(null); setShowModal(true); }}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
        >
          <FiPlus /> إضافة حساب
        </button>
      </div>

      {accounts.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <FiCreditCard className="w-12 h-12 mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500">لا توجد حسابات بنكية</p>
          <button
            onClick={() => setShowModal(true)}
            className="mt-4 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            إضافة أول حساب
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {accounts.map(account => {
            const bankInfo = banks.find(b => b.code === account.bank_code);
            return (
              <div
                key={account.id}
                className={`bg-white rounded-xl border p-5 ${account.is_default ? 'ring-2 ring-green-500' : ''}`}
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{bankInfo?.logo || '🏦'}</span>
                    <div>
                      <h4 className="font-bold text-gray-800 flex items-center gap-2">
                        {account.bank_name}
                        {account.is_default && (
                          <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full">افتراضي</span>
                        )}
                      </h4>
                      <p className="text-sm text-gray-500">
                        {account.account_type === 'current' ? 'حساب جاري' : 'حساب توفير'}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => { setEditingBank(account); setShowModal(true); }}
                      className="p-2 hover:bg-gray-100 rounded-lg"
                    >
                      <FiEdit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteBank(account.id)}
                      className="p-2 hover:bg-red-100 text-red-500 rounded-lg"
                    >
                      <FiTrash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-600">رقم الحساب:</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-gray-800">{account.account_number}</span>
                      <button
                        onClick={() => copyToClipboard(account.account_number, 'رقم الحساب')}
                        className="p-1 hover:bg-gray-200 rounded"
                      >
                        <FiCopy className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {account.iban && (
                    <div className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                      <span className="text-sm text-gray-600">IBAN:</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-gray-800 text-sm">{account.iban}</span>
                        <button
                          onClick={() => copyToClipboard(account.iban, 'IBAN')}
                          className="p-1 hover:bg-gray-200 rounded"
                        >
                          <FiCopy className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  )}

                  {account.swift && (
                    <div className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                      <span className="text-sm text-gray-600">SWIFT:</span>
                      <span className="font-mono text-gray-800">{account.swift}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-600">صاحب الحساب:</span>
                    <span className="text-gray-800">{account.holder_name}</span>
                  </div>
                </div>

                {!account.is_default && (
                  <button
                    onClick={() => setAsDefault(account.id)}
                    className="mt-4 text-sm text-green-600 hover:text-green-800"
                  >
                    تعيين كحساب افتراضي
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-6 border-b">
                <h3 className="text-lg font-bold text-gray-800">
                  {editingBank ? 'تعديل الحساب' : 'إضافة حساب بنكي'}
                </h3>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">البنك *</label>
                  <select
                    value={bankForm.bank_code}
                    onChange={(e) => {
                      const bank = banks.find(b => b.code === e.target.value);
                      setBankForm(prev => ({
                        ...prev,
                        bank_code: e.target.value,
                        bank_name: bank?.name || ''
                      }));
                    }}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                  >
                    <option value="">اختر البنك</option>
                    {banks.map(bank => (
                      <option key={bank.code} value={bank.code}>
                        {bank.logo} {bank.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">نوع الحساب</label>
                  <select
                    value={bankForm.account_type}
                    onChange={(e) => setBankForm(prev => ({ ...prev, account_type: e.target.value }))}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                  >
                    <option value="current">حساب جاري</option>
                    <option value="savings">حساب توفير</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">رقم الحساب *</label>
                  <input
                    type="text"
                    value={bankForm.account_number}
                    onChange={(e) => setBankForm(prev => ({ ...prev, account_number: e.target.value }))}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">IBAN</label>
                  <input
                    type="text"
                    value={bankForm.iban}
                    onChange={(e) => setBankForm(prev => ({ ...prev, iban: e.target.value.toUpperCase() }))}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                    dir="ltr"
                    placeholder="SA0000000000000000000000"
                  />
                  {bankForm.iban && !validateIBAN(bankForm.iban) && (
                    <p className="text-sm text-red-500 mt-1 flex items-center gap-1">
                      <FiAlertCircle /> رقم IBAN غير صحيح
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">SWIFT Code</label>
                  <input
                    type="text"
                    value={bankForm.swift}
                    onChange={(e) => setBankForm(prev => ({ ...prev, swift: e.target.value.toUpperCase() }))}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">اسم صاحب الحساب *</label>
                  <input
                    type="text"
                    value={bankForm.holder_name}
                    onChange={(e) => setBankForm(prev => ({ ...prev, holder_name: e.target.value }))}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                </div>

                <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bankForm.is_default}
                    onChange={(e) => setBankForm(prev => ({ ...prev, is_default: e.target.checked }))}
                    className="w-5 h-5 text-green-600 rounded"
                  />
                  <span>تعيين كحساب افتراضي</span>
                </label>
              </div>

              <div className="p-6 border-t flex gap-3 justify-end">
                <button
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleSaveBank}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
                >
                  <FiSave /> حفظ
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmModal
        isOpen={deleteConfirm.isOpen}
        onClose={() => setDeleteConfirm({ isOpen: false, id: null })}
        onConfirm={confirmDeleteBank}
        title="حذف الحساب البنكي"
        message="هل أنت متأكد من حذف هذا الحساب البنكي؟"
        confirmText="حذف"
        type="danger"
      />
    </motion.div>
  );
};


// Payment Methods Tab
const PaymentMethodsTab = ({ methods, setMethods, showModal, setShowModal, editingMethod, setEditingMethod }) => {
  const [methodForm, setMethodForm] = useState({
    name: '',
    name_en: '',
    icon: '💰',
    enabled: true,
    fee_type: 'none',
    fee: 0,
    min: 0,
    max: 0,
    instructions: '',
    order: methods.length + 1
  });
  const [deleteConfirm, setDeleteConfirm] = useState({ isOpen: false, id: null });

  const icons = ['💵', '🏦', '💳', '📝', '💰', '🪙', '💎', '📱', '🔗', '✅'];

  useEffect(() => {
    if (editingMethod) {
      setMethodForm(editingMethod);
    } else {
      setMethodForm({
        name: '',
        name_en: '',
        icon: '💰',
        enabled: true,
        fee_type: 'none',
        fee: 0,
        min: 0,
        max: 0,
        instructions: '',
        order: methods.length + 1
      });
    }
  }, [editingMethod, methods.length]);

  const handleSaveMethod = () => {
    if (!methodForm.name) {
      toast.error('أدخل اسم طريقة الدفع');
      return;
    }

    if (editingMethod) {
      setMethods(prev => prev.map(m => m.id === editingMethod.id ? { ...methodForm, id: editingMethod.id } : m));
      toast.success('تم تحديث طريقة الدفع');
    } else {
      setMethods(prev => [...prev, { ...methodForm, id: Date.now() }]);
      toast.success('تم إضافة طريقة الدفع');
    }

    setShowModal(false);
    setEditingMethod(null);
  };

  const handleDeleteMethod = (id) => {
    setDeleteConfirm({ isOpen: true, id });
  };

  const confirmDeleteMethod = () => {
    const id = deleteConfirm.id;
    setDeleteConfirm({ isOpen: false, id: null });
    setMethods(prev => prev.filter(m => m.id !== id));
    toast.success('تم حذف طريقة الدفع');
  };

  const toggleMethod = (id) => {
    setMethods(prev => prev.map(m => m.id === id ? { ...m, enabled: !m.enabled } : m));
  };

  const moveMethod = (id, direction) => {
    const index = methods.findIndex(m => m.id === id);
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === methods.length - 1)) return;

    const newMethods = [...methods];
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    [newMethods[index], newMethods[newIndex]] = [newMethods[newIndex], newMethods[index]];

    setMethods(newMethods.map((m, i) => ({ ...m, order: i + 1 })));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-bold text-gray-800">طرق الدفع</h3>
        <button
          onClick={() => { setEditingMethod(null); setShowModal(true); }}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
        >
          <FiPlus /> إضافة طريقة
        </button>
      </div>

      <div className="bg-white rounded-xl border overflow-hidden">
        <div className="grid grid-cols-12 gap-4 p-4 bg-gray-50 font-medium text-gray-700 text-sm">
          <div className="col-span-1">ترتيب</div>
          <div className="col-span-3">الطريقة</div>
          <div className="col-span-2">الرسوم</div>
          <div className="col-span-2">الحد الأدنى</div>
          <div className="col-span-2">الحد الأقصى</div>
          <div className="col-span-2">إجراءات</div>
        </div>

        {methods.sort((a, b) => (a.order || 0) - (b.order || 0)).map((method, index) => (
          <div
            key={method.id}
            className={`grid grid-cols-12 gap-4 p-4 items-center border-t ${!method.enabled ? 'bg-gray-50 opacity-60' : ''}`}
          >
            <div className="col-span-1 flex flex-col gap-1">
              <button
                onClick={() => moveMethod(method.id, 'up')}
                disabled={index === 0}
                className="p-1 hover:bg-gray-100 rounded disabled:opacity-30"
              >
                ▲
              </button>
              <button
                onClick={() => moveMethod(method.id, 'down')}
                disabled={index === methods.length - 1}
                className="p-1 hover:bg-gray-100 rounded disabled:opacity-30"
              >
                ▼
              </button>
            </div>

            <div className="col-span-3 flex items-center gap-3">
              <span className="text-2xl">{method.icon}</span>
              <div>
                <p className="font-medium text-gray-800">{method.name}</p>
                <p className="text-xs text-gray-500">{method.name_en}</p>
              </div>
            </div>

            <div className="col-span-2">
              {method.fee_type === 'none' ? (
                <span className="text-gray-400">بدون رسوم</span>
              ) : method.fee_type === 'percent' ? (
                <span className="text-orange-600">{method.fee}%</span>
              ) : (
                <span className="text-orange-600">{method.fee} ر.س</span>
              )}
            </div>

            <div className="col-span-2">
              {method.min > 0 ? `${method.min} ر.س` : '-'}
            </div>

            <div className="col-span-2">
              {method.max > 0 ? `${method.max} ر.س` : 'غير محدد'}
            </div>

            <div className="col-span-2 flex items-center gap-2">
              <button
                onClick={() => toggleMethod(method.id)}
                className={`p-2 rounded-lg ${method.enabled ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}
              >
                {method.enabled ? <FiCheck /> : <FiX />}
              </button>
              <button
                onClick={() => { setEditingMethod(method); setShowModal(true); }}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <FiEdit2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleDeleteMethod(method.id)}
                className="p-2 hover:bg-red-100 text-red-500 rounded-lg"
              >
                <FiTrash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-6 border-b">
                <h3 className="text-lg font-bold text-gray-800">
                  {editingMethod ? 'تعديل طريقة الدفع' : 'إضافة طريقة دفع'}
                </h3>
              </div>

              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">الاسم (عربي) *</label>
                    <input
                      type="text"
                      value={methodForm.name}
                      onChange={(e) => setMethodForm(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">الاسم (إنجليزي)</label>
                    <input
                      type="text"
                      value={methodForm.name_en}
                      onChange={(e) => setMethodForm(prev => ({ ...prev, name_en: e.target.value }))}
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                      dir="ltr"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">الأيقونة</label>
                  <div className="flex gap-2 flex-wrap">
                    {icons.map(icon => (
                      <button
                        key={icon}
                        type="button"
                        onClick={() => setMethodForm(prev => ({ ...prev, icon }))}
                        className={`text-2xl p-2 rounded-lg border ${methodForm.icon === icon ? 'border-green-500 bg-green-50' : 'border-gray-200'}`}
                      >
                        {icon}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">نوع الرسوم</label>
                  <select
                    value={methodForm.fee_type}
                    onChange={(e) => setMethodForm(prev => ({ ...prev, fee_type: e.target.value }))}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                  >
                    <option value="none">بدون رسوم</option>
                    <option value="percent">نسبة مئوية</option>
                    <option value="fixed">مبلغ ثابت</option>
                  </select>
                </div>

                {methodForm.fee_type !== 'none' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {methodForm.fee_type === 'percent' ? 'النسبة (%)' : 'المبلغ (ر.س)'}
                    </label>
                    <input
                      type="number"
                      value={methodForm.fee}
                      onChange={(e) => setMethodForm(prev => ({ ...prev, fee: parseFloat(e.target.value) || 0 }))}
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                      min="0"
                      step="0.01"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">الحد الأدنى (ر.س)</label>
                    <input
                      type="number"
                      value={methodForm.min}
                      onChange={(e) => setMethodForm(prev => ({ ...prev, min: parseFloat(e.target.value) || 0 }))}
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                      min="0"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">الحد الأقصى (ر.س)</label>
                    <input
                      type="number"
                      value={methodForm.max}
                      onChange={(e) => setMethodForm(prev => ({ ...prev, max: parseFloat(e.target.value) || 0 }))}
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                      min="0"
                      placeholder="0 = غير محدد"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={methodForm.enabled}
                    onChange={(e) => setMethodForm(prev => ({ ...prev, enabled: e.target.checked }))}
                    className="w-5 h-5 text-green-600 rounded"
                  />
                  <span>تفعيل طريقة الدفع</span>
                </label>
              </div>

              <div className="p-6 border-t flex gap-3 justify-end">
                <button
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleSaveMethod}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
                >
                  <FiSave /> حفظ
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmModal
        isOpen={deleteConfirm.isOpen}
        onClose={() => setDeleteConfirm({ isOpen: false, id: null })}
        onConfirm={confirmDeleteMethod}
        title="حذف طريقة الدفع"
        message="هل أنت متأكد من حذف طريقة الدفع هذه؟"
        confirmText="حذف"
        type="danger"
      />
    </motion.div>
  );
};


// Currencies Tab
const CurrenciesTab = ({ currencies, setCurrencies }) => {
  const [showModal, setShowModal] = useState(false);
  const [editingCurrency, setEditingCurrency] = useState(null);
  const [currencyForm, setCurrencyForm] = useState({
    code: '',
    name: '',
    symbol: '',
    rate: 1,
    is_default: false
  });

  useEffect(() => {
    if (editingCurrency) {
      setCurrencyForm(editingCurrency);
    } else {
      setCurrencyForm({
        code: '',
        name: '',
        symbol: '',
        rate: 1,
        is_default: false
      });
    }
  }, [editingCurrency]);

  const handleSaveCurrency = () => {
    if (!currencyForm.code || !currencyForm.name) {
      toast.error('أدخل رمز العملة واسمها');
      return;
    }

    if (editingCurrency) {
      setCurrencies(prev => prev.map(c => c.code === editingCurrency.code ? currencyForm : c));
      toast.success('تم تحديث العملة');
    } else {
      if (currencies.find(c => c.code === currencyForm.code)) {
        toast.error('رمز العملة موجود مسبقاً');
        return;
      }
      setCurrencies(prev => [...prev, currencyForm]);
      toast.success('تم إضافة العملة');
    }

    setShowModal(false);
    setEditingCurrency(null);
  };

  const handleDeleteCurrency = (code) => {
    const currency = currencies.find(c => c.code === code);
    if (currency?.is_default) {
      toast.error('لا يمكن حذف العملة الافتراضية');
      return;
    }
    if (window.confirm('هل تريد حذف هذه العملة؟')) {
      setCurrencies(prev => prev.filter(c => c.code !== code));
      toast.success('تم حذف العملة');
    }
  };

  const setAsDefault = (code) => {
    setCurrencies(prev => prev.map(c => ({ ...c, is_default: c.code === code })));
    toast.success('تم تعيين العملة الافتراضية');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-bold text-gray-800">العملات</h3>
        <button
          onClick={() => { setEditingCurrency(null); setShowModal(true); }}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
        >
          <FiPlus /> إضافة عملة
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {currencies.map(currency => (
          <div
            key={currency.code}
            className={`bg-white rounded-xl border p-4 ${currency.is_default ? 'ring-2 ring-green-500' : ''}`}
          >
            <div className="flex justify-between items-start mb-3">
              <div>
                <h4 className="font-bold text-gray-800 flex items-center gap-2">
                  {currency.code}
                  {currency.is_default && (
                    <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full">افتراضي</span>
                  )}
                </h4>
                <p className="text-sm text-gray-500">{currency.name}</p>
              </div>
              <span className="text-2xl">{currency.symbol}</span>
            </div>

            <div className="text-center py-3 bg-gray-50 rounded-lg mb-3">
              <p className="text-sm text-gray-500">سعر الصرف</p>
              <p className="text-xl font-bold text-gray-800">{currency.rate}</p>
            </div>

            <div className="flex gap-2">
              {!currency.is_default && (
                <button
                  onClick={() => setAsDefault(currency.code)}
                  className="flex-1 text-sm text-green-600 hover:bg-green-50 py-1 rounded"
                >
                  تعيين افتراضي
                </button>
              )}
              <button
                onClick={() => { setEditingCurrency(currency); setShowModal(true); }}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <FiEdit2 className="w-4 h-4" />
              </button>
              {!currency.is_default && (
                <button
                  onClick={() => handleDeleteCurrency(currency.code)}
                  className="p-2 hover:bg-red-100 text-red-500 rounded-lg"
                >
                  <FiTrash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-white rounded-xl shadow-2xl w-full max-w-md"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-6 border-b">
                <h3 className="text-lg font-bold text-gray-800">
                  {editingCurrency ? 'تعديل العملة' : 'إضافة عملة'}
                </h3>
              </div>

              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">رمز العملة *</label>
                    <input
                      type="text"
                      value={currencyForm.code}
                      onChange={(e) => setCurrencyForm(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                      maxLength={3}
                      dir="ltr"
                      disabled={!!editingCurrency}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">الرمز</label>
                    <input
                      type="text"
                      value={currencyForm.symbol}
                      onChange={(e) => setCurrencyForm(prev => ({ ...prev, symbol: e.target.value }))}
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                      maxLength={5}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">اسم العملة *</label>
                  <input
                    type="text"
                    value={currencyForm.name}
                    onChange={(e) => setCurrencyForm(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">سعر الصرف</label>
                  <input
                    type="number"
                    value={currencyForm.rate}
                    onChange={(e) => setCurrencyForm(prev => ({ ...prev, rate: parseFloat(e.target.value) || 1 }))}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                    min="0"
                    step="0.01"
                  />
                </div>

                <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={currencyForm.is_default}
                    onChange={(e) => setCurrencyForm(prev => ({ ...prev, is_default: e.target.checked }))}
                    className="w-5 h-5 text-green-600 rounded"
                  />
                  <span>تعيين كعملة افتراضية</span>
                </label>
              </div>

              <div className="p-6 border-t flex gap-3 justify-end">
                <button
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleSaveCurrency}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
                >
                  <FiSave /> حفظ
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};


// Invoice Settings Tab
const InvoiceSettingsTab = ({ settings, setSettings }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <h3 className="text-lg font-bold text-gray-800">إعدادات الفواتير</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border p-6 space-y-4">
          <h4 className="font-bold text-gray-700 flex items-center gap-2">
            <FiFileText className="text-blue-500" />
            ترقيم الفواتير
          </h4>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">بادئة رقم الفاتورة</label>
            <input
              type="text"
              value={settings.prefix}
              onChange={(e) => setSettings(prev => ({ ...prev, prefix: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
              dir="ltr"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">الرقم التالي</label>
            <input
              type="number"
              value={settings.next_number}
              onChange={(e) => setSettings(prev => ({ ...prev, next_number: parseInt(e.target.value) || 1 }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
              min="1"
            />
          </div>

          <div className="p-3 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">معاينة:</p>
            <p className="font-mono text-lg text-gray-800">{settings.prefix}-{String(settings.next_number).padStart(5, '0')}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border p-6 space-y-4">
          <h4 className="font-bold text-gray-700 flex items-center gap-2">
            <FiPercent className="text-orange-500" />
            الضريبة والخصم
          </h4>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">نسبة ضريبة القيمة المضافة (%)</label>
            <input
              type="number"
              value={settings.vat_rate}
              onChange={(e) => setSettings(prev => ({ ...prev, vat_rate: parseFloat(e.target.value) || 0 }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
              min="0"
              max="100"
              step="0.1"
            />
          </div>

          <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={settings.vat_included}
              onChange={(e) => setSettings(prev => ({ ...prev, vat_included: e.target.checked }))}
              className="w-5 h-5 text-green-600 rounded"
            />
            <span>الأسعار شاملة الضريبة</span>
          </label>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">الخصم الافتراضي (%)</label>
            <input
              type="number"
              value={settings.default_discount}
              onChange={(e) => setSettings(prev => ({ ...prev, default_discount: parseFloat(e.target.value) || 0 }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
              min="0"
              max="100"
              step="0.1"
            />
          </div>
        </div>

        <div className="bg-white rounded-xl border p-6 space-y-4">
          <h4 className="font-bold text-gray-700">شروط الدفع</h4>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">مدة السداد (أيام)</label>
            <select
              value={settings.payment_terms}
              onChange={(e) => setSettings(prev => ({ ...prev, payment_terms: parseInt(e.target.value) }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            >
              <option value={0}>فوري</option>
              <option value={7}>7 أيام</option>
              <option value={14}>14 يوم</option>
              <option value={30}>30 يوم</option>
              <option value={45}>45 يوم</option>
              <option value={60}>60 يوم</option>
              <option value={90}>90 يوم</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">تنسيق التاريخ</label>
            <select
              value={settings.date_format}
              onChange={(e) => setSettings(prev => ({ ...prev, date_format: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            >
              <option value="ar-SA">عربي (هجري)</option>
              <option value="ar-EG">عربي (ميلادي)</option>
              <option value="en-US">إنجليزي (MM/DD/YYYY)</option>
              <option value="en-GB">إنجليزي (DD/MM/YYYY)</option>
            </select>
          </div>
        </div>

        <div className="bg-white rounded-xl border p-6 space-y-4">
          <h4 className="font-bold text-gray-700">خيارات إضافية</h4>

          <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={settings.show_qr}
              onChange={(e) => setSettings(prev => ({ ...prev, show_qr: e.target.checked }))}
              className="w-5 h-5 text-green-600 rounded"
            />
            <div>
              <span className="font-medium">إظهار رمز QR</span>
              <p className="text-sm text-gray-500">رمز QR للفاتورة الإلكترونية (ZATCA)</p>
            </div>
          </label>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">ملاحظات افتراضية</label>
            <textarea
              value={settings.default_notes}
              onChange={(e) => setSettings(prev => ({ ...prev, default_notes: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
              rows={3}
              placeholder="ملاحظات تظهر في أسفل الفاتورة..."
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default AdvancedPaymentSettings;
