import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiHome, FiMapPin, FiPhone, FiMail, FiGlobe, FiCalendar,
  FiUsers, FiDollarSign, FiFileText, FiClock, FiPlus, FiEdit2,
  FiTrash2, FiSave, FiUpload, FiX, FiCheck, FiAlertTriangle,
  FiDownload, FiShare2, FiArchive, FiAward, FiBriefcase,
  FiLink, FiInstagram, FiTwitter, FiFacebook, FiLinkedin
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import api from '../../services/api';
import ConfirmModal from '../common/ConfirmModal';

const AdvancedCompanySettings = () => {
  const [activeTab, setActiveTab] = useState('info');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const [companyData, setCompanyData] = useState({
    // المعلومات الأساسية
    company_name: '',
    company_name_en: '',
    legal_name: '',
    business_type: 'fleet_management',
    establishment_date: '',
    capital: '',
    employees_count: '',
    
    // معلومات الاتصال
    phone: '',
    phone2: '',
    fax: '',
    email: '',
    website: '',
    
    // العنوان
    address: '',
    city: '',
    region: '',
    postal_code: '',
    country: 'السعودية',
    
    // المعلومات القانونية
    commercial_register: '',
    cr_expiry_date: '',
    tax_number: '',
    license_number: '',
    license_expiry_date: '',
    
    // التواصل الاجتماعي
    social_links: {
      twitter: '',
      instagram: '',
      facebook: '',
      linkedin: '',
      snapchat: ''
    },
    
    // الشهادات
    certifications: []
  });
  
  const [branches, setBranches] = useState([]);
  const [workingHours, setWorkingHours] = useState({
    sunday: { open: '08:00', close: '17:00', isOpen: true },
    monday: { open: '08:00', close: '17:00', isOpen: true },
    tuesday: { open: '08:00', close: '17:00', isOpen: true },
    wednesday: { open: '08:00', close: '17:00', isOpen: true },
    thursday: { open: '08:00', close: '17:00', isOpen: true },
    friday: { open: '08:00', close: '17:00', isOpen: false },
    saturday: { open: '08:00', close: '17:00', isOpen: false }
  });
  const [holidays, setHolidays] = useState([]);
  const [documents, setDocuments] = useState([]);
  
  const [showBranchModal, setShowBranchModal] = useState(false);
  const [editingBranch, setEditingBranch] = useState(null);
  const [showDocumentModal, setShowDocumentModal] = useState(false);

  useEffect(() => {
    fetchCompanyData();
  }, []);

  const fetchCompanyData = async () => {
    setLoading(true);
    try {
      // جلب بيانات الشركة
      const res = await api.get('/settings/company');
      if (res.data) {
        setCompanyData(prev => ({ ...prev, ...res.data }));
      }
      
      // جلب الفروع
      try {
        const branchesRes = await api.get('/settings/branches');
        setBranches(branchesRes.data || []);
      } catch (e) { console.log('Branches not available'); }
      
      // جلب ساعات العمل
      try {
        const hoursRes = await api.get('/settings/working-hours');
        if (hoursRes.data) setWorkingHours(hoursRes.data);
      } catch (e) { console.log('Working hours not available'); }
      
      // جلب الإجازات
      try {
        const holidaysRes = await api.get('/settings/holidays');
        setHolidays(holidaysRes.data || []);
      } catch (e) { console.log('Holidays not available'); }
      
      // جلب المستندات
      try {
        const docsRes = await api.get('/settings/company-documents');
        setDocuments(docsRes.data || []);
      } catch (e) { console.log('Documents not available'); }
      
    } catch (error) {
      console.error('Error fetching company data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // حفظ بيانات الشركة
      await api.put('/settings/company', companyData);
      
      // حفظ ساعات العمل
      await api.put('/settings/working-hours', workingHours);
      
      toast.success('تم حفظ بيانات الشركة');
    } catch (error) {
      toast.error('خطأ في الحفظ');
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: 'info', label: 'المعلومات الأساسية', icon: FiHome },
    { id: 'branches', label: 'الفروع', icon: FiMapPin },
    { id: 'hours', label: 'ساعات العمل', icon: FiClock },
    { id: 'documents', label: 'المستندات', icon: FiFileText }
  ];

  const businessTypes = [
    { value: 'fleet_management', label: 'إدارة أسطول' },
    { value: 'car_rental', label: 'تأجير سيارات' },
    { value: 'transportation', label: 'نقل وشحن' },
    { value: 'logistics', label: 'خدمات لوجستية' },
    { value: 'other', label: 'أخرى' }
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
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <FiHome className="text-blue-600" />
            إعدادات الشركة المتقدمة
          </h2>
          <p className="text-gray-600 mt-1">إدارة شاملة لبيانات الشركة والفروع</p>
        </div>
        
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 disabled:bg-gray-300"
        >
          {saving ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div> : <FiSave />}
          حفظ التغييرات
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-gray-100 rounded-xl overflow-x-auto">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-3 rounded-lg transition-all whitespace-nowrap ${
              activeTab === tab.id 
                ? 'bg-white shadow-md text-blue-600 font-bold' 
                : 'text-gray-600 hover:bg-gray-200'
            }`}
          >
            <tab.icon className="w-5 h-5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Info Tab */}
      {activeTab === 'info' && (
        <CompanyInfoTab 
          data={companyData} 
          onChange={setCompanyData}
          businessTypes={businessTypes}
        />
      )}

      {/* Branches Tab */}
      {activeTab === 'branches' && (
        <BranchesTab 
          branches={branches}
          setBranches={setBranches}
          showModal={showBranchModal}
          setShowModal={setShowBranchModal}
          editingBranch={editingBranch}
          setEditingBranch={setEditingBranch}
        />
      )}

      {/* Working Hours Tab */}
      {activeTab === 'hours' && (
        <WorkingHoursTab 
          workingHours={workingHours}
          setWorkingHours={setWorkingHours}
          holidays={holidays}
          setHolidays={setHolidays}
        />
      )}

      {/* Documents Tab */}
      {activeTab === 'documents' && (
        <DocumentsTab 
          documents={documents}
          setDocuments={setDocuments}
          showModal={showDocumentModal}
          setShowModal={setShowDocumentModal}
        />
      )}
    </div>
  );
};


// Company Info Tab
const CompanyInfoTab = ({ data, onChange, businessTypes }) => {
  const daysUntilExpiry = (date) => {
    if (!date) return null;
    const expiry = new Date(date);
    const today = new Date();
    const diff = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
    return diff;
  };

  const crDays = daysUntilExpiry(data.cr_expiry_date);
  const licenseDays = daysUntilExpiry(data.license_expiry_date);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Expiry Alerts */}
      {(crDays !== null && crDays <= 30) || (licenseDays !== null && licenseDays <= 30) ? (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
          <h4 className="font-bold text-yellow-800 flex items-center gap-2 mb-2">
            <FiAlertTriangle /> تنبيهات انتهاء الصلاحية
          </h4>
          <div className="space-y-1 text-sm">
            {crDays !== null && crDays <= 30 && (
              <p className={crDays <= 0 ? 'text-red-600' : 'text-yellow-700'}>
                • السجل التجاري {crDays <= 0 ? 'منتهي الصلاحية!' : `ينتهي خلال ${crDays} يوم`}
              </p>
            )}
            {licenseDays !== null && licenseDays <= 30 && (
              <p className={licenseDays <= 0 ? 'text-red-600' : 'text-yellow-700'}>
                • الترخيص {licenseDays <= 0 ? 'منتهي الصلاحية!' : `ينتهي خلال ${licenseDays} يوم`}
              </p>
            )}
          </div>
        </div>
      ) : null}

      {/* Basic Info */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <FiBriefcase className="text-blue-600" />
          المعلومات الأساسية
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">اسم الشركة (عربي) *</label>
            <input
              type="text"
              value={data.company_name}
              onChange={(e) => onChange(prev => ({ ...prev, company_name: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="اسم الشركة"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">اسم الشركة (إنجليزي)</label>
            <input
              type="text"
              value={data.company_name_en}
              onChange={(e) => onChange(prev => ({ ...prev, company_name_en: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              dir="ltr"
              placeholder="Company Name"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">الاسم القانوني</label>
            <input
              type="text"
              value={data.legal_name}
              onChange={(e) => onChange(prev => ({ ...prev, legal_name: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="الاسم المسجل رسمياً"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">نوع النشاط</label>
            <select
              value={data.business_type}
              onChange={(e) => onChange(prev => ({ ...prev, business_type: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              {businessTypes.map(type => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">تاريخ التأسيس</label>
            <input
              type="date"
              value={data.establishment_date}
              onChange={(e) => onChange(prev => ({ ...prev, establishment_date: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">رأس المال</label>
            <input
              type="text"
              value={data.capital}
              onChange={(e) => onChange(prev => ({ ...prev, capital: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="مثال: 1,000,000 ر.س"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">عدد الموظفين</label>
            <input
              type="number"
              value={data.employees_count}
              onChange={(e) => onChange(prev => ({ ...prev, employees_count: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="عدد الموظفين"
            />
          </div>
        </div>
      </div>

      {/* Contact Info */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <FiPhone className="text-green-600" />
          معلومات الاتصال
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">الهاتف الرئيسي *</label>
            <input
              type="tel"
              value={data.phone}
              onChange={(e) => onChange(prev => ({ ...prev, phone: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              dir="ltr"
              placeholder="05xxxxxxxx"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">هاتف إضافي</label>
            <input
              type="tel"
              value={data.phone2}
              onChange={(e) => onChange(prev => ({ ...prev, phone2: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              dir="ltr"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">الفاكس</label>
            <input
              type="tel"
              value={data.fax}
              onChange={(e) => onChange(prev => ({ ...prev, fax: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              dir="ltr"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">البريد الإلكتروني *</label>
            <input
              type="email"
              value={data.email}
              onChange={(e) => onChange(prev => ({ ...prev, email: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              dir="ltr"
              placeholder="info@company.com"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">الموقع الإلكتروني</label>
            <input
              type="url"
              value={data.website}
              onChange={(e) => onChange(prev => ({ ...prev, website: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              dir="ltr"
              placeholder="https://www.company.com"
            />
          </div>
        </div>
      </div>

      {/* Address */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <FiMapPin className="text-red-600" />
          العنوان
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">العنوان التفصيلي</label>
            <textarea
              value={data.address}
              onChange={(e) => onChange(prev => ({ ...prev, address: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              rows={2}
              placeholder="الشارع، الحي، المبنى..."
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">المدينة</label>
            <input
              type="text"
              value={data.city}
              onChange={(e) => onChange(prev => ({ ...prev, city: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">المنطقة</label>
            <input
              type="text"
              value={data.region}
              onChange={(e) => onChange(prev => ({ ...prev, region: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">الرمز البريدي</label>
            <input
              type="text"
              value={data.postal_code}
              onChange={(e) => onChange(prev => ({ ...prev, postal_code: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              dir="ltr"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">الدولة</label>
            <input
              type="text"
              value={data.country}
              onChange={(e) => onChange(prev => ({ ...prev, country: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Legal Info */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <FiFileText className="text-purple-600" />
          المعلومات القانونية
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">رقم السجل التجاري *</label>
            <input
              type="text"
              value={data.commercial_register}
              onChange={(e) => onChange(prev => ({ ...prev, commercial_register: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              dir="ltr"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">تاريخ انتهاء السجل</label>
            <input
              type="date"
              value={data.cr_expiry_date}
              onChange={(e) => onChange(prev => ({ ...prev, cr_expiry_date: e.target.value }))}
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                crDays !== null && crDays <= 30 ? 'border-yellow-500 bg-yellow-50' : ''
              }`}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">الرقم الضريبي</label>
            <input
              type="text"
              value={data.tax_number}
              onChange={(e) => onChange(prev => ({ ...prev, tax_number: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              dir="ltr"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">رقم الترخيص</label>
            <input
              type="text"
              value={data.license_number}
              onChange={(e) => onChange(prev => ({ ...prev, license_number: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              dir="ltr"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">تاريخ انتهاء الترخيص</label>
            <input
              type="date"
              value={data.license_expiry_date}
              onChange={(e) => onChange(prev => ({ ...prev, license_expiry_date: e.target.value }))}
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                licenseDays !== null && licenseDays <= 30 ? 'border-yellow-500 bg-yellow-50' : ''
              }`}
            />
          </div>
        </div>
      </div>

      {/* Social Links */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <FiLink className="text-indigo-600" />
          حسابات التواصل الاجتماعي
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { key: 'twitter', icon: FiTwitter, label: 'Twitter / X', color: 'text-blue-400' },
            { key: 'instagram', icon: FiInstagram, label: 'Instagram', color: 'text-pink-500' },
            { key: 'facebook', icon: FiFacebook, label: 'Facebook', color: 'text-blue-600' },
            { key: 'linkedin', icon: FiLinkedin, label: 'LinkedIn', color: 'text-blue-700' }
          ].map(social => (
            <div key={social.key}>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                <social.icon className={social.color} />
                {social.label}
              </label>
              <input
                type="url"
                value={data.social_links?.[social.key] || ''}
                onChange={(e) => onChange(prev => ({
                  ...prev,
                  social_links: { ...prev.social_links, [social.key]: e.target.value }
                }))}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                dir="ltr"
                placeholder={`https://${social.key}.com/...`}
              />
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
};


// Branches Tab
const BranchesTab = ({ branches, setBranches, showModal, setShowModal, editingBranch, setEditingBranch }) => {
  const [branchForm, setBranchForm] = useState({
    name: '',
    name_en: '',
    type: 'branch',
    address: '',
    city: '',
    region: '',
    phone: '',
    email: '',
    manager_name: '',
    manager_phone: '',
    is_main: false,
    is_active: true
  });
  const [deleteConfirm, setDeleteConfirm] = useState({ isOpen: false, id: null });

  useEffect(() => {
    if (editingBranch) {
      setBranchForm(editingBranch);
    } else {
      setBranchForm({
        name: '',
        name_en: '',
        type: 'branch',
        address: '',
        city: '',
        region: '',
        phone: '',
        email: '',
        manager_name: '',
        manager_phone: '',
        is_main: false,
        is_active: true
      });
    }
  }, [editingBranch]);

  const handleSaveBranch = async () => {
    if (!branchForm.name) {
      toast.error('أدخل اسم الفرع');
      return;
    }

    try {
      if (editingBranch) {
        await api.put(`/settings/branches/${editingBranch.id}`, branchForm);
        setBranches(prev => prev.map(b => b.id === editingBranch.id ? { ...branchForm, id: editingBranch.id } : b));
        toast.success('تم تحديث الفرع');
      } else {
        const res = await api.post('/settings/branches', branchForm);
        setBranches(prev => [...prev, { ...branchForm, id: res.data.id }]);
        toast.success('تم إضافة الفرع');
      }
      
      setShowModal(false);
      setEditingBranch(null);
    } catch (error) {
      toast.error('خطأ في حفظ الفرع');
    }
  };

  const handleDeleteBranch = async (id) => {
    setDeleteConfirm({ isOpen: true, id });
  };

  const confirmDeleteBranch = async () => {
    const id = deleteConfirm.id;
    setDeleteConfirm({ isOpen: false, id: null });
    try {
      await api.delete(`/settings/branches/${id}`);
      setBranches(prev => prev.filter(b => b.id !== id));
      toast.success('تم حذف الفرع');
    } catch (error) {
      toast.error('خطأ في حذف الفرع');
    }
  };

  const setAsMain = async (id) => {
    try {
      const branch = branches.find(b => b.id === id);
      await api.put(`/settings/branches/${id}`, { ...branch, is_main: true });
      setBranches(prev => prev.map(b => ({ ...b, is_main: b.id === id })));
      toast.success('تم تعيين الفرع الرئيسي');
    } catch (error) {
      toast.error('خطأ في تعيين الفرع الرئيسي');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-bold text-gray-800">الفروع والمواقع</h3>
        <button
          onClick={() => { setEditingBranch(null); setShowModal(true); }}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <FiPlus /> إضافة فرع
        </button>
      </div>

      {/* Branches List */}
      {branches.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <FiMapPin className="w-12 h-12 mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500">لا توجد فروع مضافة</p>
          <button
            onClick={() => setShowModal(true)}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            إضافة أول فرع
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {branches.map(branch => (
            <div
              key={branch.id}
              className={`bg-white rounded-xl border p-4 ${branch.is_main ? 'ring-2 ring-blue-500' : ''}`}
            >
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h4 className="font-bold text-gray-800 flex items-center gap-2">
                    {branch.name}
                    {branch.is_main && (
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full">رئيسي</span>
                    )}
                  </h4>
                  <p className="text-sm text-gray-500">{branch.city}</p>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => { setEditingBranch(branch); setShowModal(true); }}
                    className="p-2 hover:bg-gray-100 rounded-lg"
                  >
                    <FiEdit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteBranch(branch.id)}
                    className="p-2 hover:bg-red-100 text-red-500 rounded-lg"
                  >
                    <FiTrash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              
              <div className="space-y-2 text-sm">
                <p className="flex items-center gap-2 text-gray-600">
                  <FiMapPin className="text-gray-400" />
                  {branch.address || 'لم يحدد'}
                </p>
                <p className="flex items-center gap-2 text-gray-600">
                  <FiPhone className="text-gray-400" />
                  {branch.phone || 'لم يحدد'}
                </p>
                <p className="flex items-center gap-2 text-gray-600">
                  <FiUsers className="text-gray-400" />
                  المدير: {branch.manager || 'لم يحدد'}
                </p>
              </div>
              
              {!branch.is_main && (
                <button
                  onClick={() => setAsMain(branch.id)}
                  className="mt-3 text-sm text-blue-600 hover:text-blue-800"
                >
                  تعيين كفرع رئيسي
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Branch Modal */}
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
                  {editingBranch ? 'تعديل الفرع' : 'إضافة فرع جديد'}
                </h3>
              </div>
              
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">اسم الفرع *</label>
                  <input
                    type="text"
                    value={branchForm.name}
                    onChange={(e) => setBranchForm(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="مثال: الفرع الرئيسي"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">المدينة</label>
                  <input
                    type="text"
                    value={branchForm.city}
                    onChange={(e) => setBranchForm(prev => ({ ...prev, city: e.target.value }))}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">العنوان</label>
                  <textarea
                    value={branchForm.address}
                    onChange={(e) => setBranchForm(prev => ({ ...prev, address: e.target.value }))}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    rows={2}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">الهاتف</label>
                  <input
                    type="tel"
                    value={branchForm.phone}
                    onChange={(e) => setBranchForm(prev => ({ ...prev, phone: e.target.value }))}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    dir="ltr"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">مدير الفرع</label>
                  <input
                    type="text"
                    value={branchForm.manager}
                    onChange={(e) => setBranchForm(prev => ({ ...prev, manager: e.target.value }))}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                
                <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={branchForm.is_main}
                    onChange={(e) => setBranchForm(prev => ({ ...prev, is_main: e.target.checked }))}
                    className="w-5 h-5 text-blue-600 rounded"
                  />
                  <span>تعيين كفرع رئيسي</span>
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
                  onClick={handleSaveBranch}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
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
        onConfirm={confirmDeleteBranch}
        title="حذف الفرع"
        message="هل أنت متأكد من حذف هذا الفرع؟"
        confirmText="حذف"
        type="danger"
      />
    </motion.div>
  );
};


// Working Hours Tab
const WorkingHoursTab = ({ workingHours, setWorkingHours, holidays, setHolidays }) => {
  const [newHoliday, setNewHoliday] = useState({ name: '', date: '', type: 'official', is_recurring: false });

  const days = [
    { key: 'sunday', label: 'الأحد' },
    { key: 'monday', label: 'الإثنين' },
    { key: 'tuesday', label: 'الثلاثاء' },
    { key: 'wednesday', label: 'الأربعاء' },
    { key: 'thursday', label: 'الخميس' },
    { key: 'friday', label: 'الجمعة' },
    { key: 'saturday', label: 'السبت' }
  ];

  const isCurrentlyOpen = () => {
    const now = new Date();
    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const today = dayNames[now.getDay()];
    const currentTime = now.toTimeString().slice(0, 5);
    
    const todayHours = workingHours[today];
    if (!todayHours?.isOpen) return false;
    
    return currentTime >= todayHours.open && currentTime <= todayHours.close;
  };

  const handleAddHoliday = async () => {
    if (!newHoliday.name || !newHoliday.date) {
      toast.error('أدخل اسم وتاريخ العطلة');
      return;
    }
    try {
      const res = await api.post('/settings/holidays', newHoliday);
      setHolidays(prev => [...prev, { ...newHoliday, id: res.data.id }]);
      setNewHoliday({ name: '', date: '', type: 'official', is_recurring: false });
      toast.success('تم إضافة العطلة');
    } catch (error) {
      toast.error('خطأ في إضافة العطلة');
    }
  };

  const handleDeleteHoliday = async (id) => {
    try {
      await api.delete(`/settings/holidays/${id}`);
      setHolidays(prev => prev.filter(h => h.id !== id));
      toast.success('تم حذف العطلة');
    } catch (error) {
      toast.error('خطأ في حذف العطلة');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Current Status */}
      <div className={`p-4 rounded-xl flex items-center justify-between ${
        isCurrentlyOpen() ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
      }`}>
        <div className="flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full ${isCurrentlyOpen() ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
          <span className={`font-bold ${isCurrentlyOpen() ? 'text-green-700' : 'text-red-700'}`}>
            {isCurrentlyOpen() ? 'مفتوح الآن' : 'مغلق الآن'}
          </span>
        </div>
        <span className="text-sm text-gray-600">
          {new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>

      {/* Working Hours */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <FiClock className="text-blue-600" />
          ساعات العمل الأسبوعية
        </h3>
        
        <div className="space-y-3">
          {days.map(day => (
            <div key={day.key} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
              <label className="flex items-center gap-3 w-32">
                <input
                  type="checkbox"
                  checked={workingHours[day.key]?.isOpen}
                  onChange={(e) => setWorkingHours(prev => ({
                    ...prev,
                    [day.key]: { ...prev[day.key], isOpen: e.target.checked }
                  }))}
                  className="w-5 h-5 text-blue-600 rounded"
                />
                <span className="font-medium">{day.label}</span>
              </label>
              
              {workingHours[day.key]?.isOpen ? (
                <div className="flex items-center gap-2 flex-1">
                  <input
                    type="time"
                    value={workingHours[day.key]?.open || '08:00'}
                    onChange={(e) => setWorkingHours(prev => ({
                      ...prev,
                      [day.key]: { ...prev[day.key], open: e.target.value }
                    }))}
                    className="px-3 py-1 border rounded-lg"
                  />
                  <span className="text-gray-500">إلى</span>
                  <input
                    type="time"
                    value={workingHours[day.key]?.close || '17:00'}
                    onChange={(e) => setWorkingHours(prev => ({
                      ...prev,
                      [day.key]: { ...prev[day.key], close: e.target.value }
                    }))}
                    className="px-3 py-1 border rounded-lg"
                  />
                </div>
              ) : (
                <span className="text-gray-400 flex-1">مغلق</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Holidays */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <FiCalendar className="text-orange-600" />
          أيام العطل والإجازات
        </h3>
        
        {/* Add Holiday */}
        <div className="flex flex-wrap gap-3 mb-4 p-4 bg-gray-50 rounded-lg">
          <input
            type="text"
            value={newHoliday.name}
            onChange={(e) => setNewHoliday(prev => ({ ...prev, name: e.target.value }))}
            className="flex-1 min-w-[150px] px-4 py-2 border rounded-lg"
            placeholder="اسم العطلة"
          />
          <input
            type="date"
            value={newHoliday.date}
            onChange={(e) => setNewHoliday(prev => ({ ...prev, date: e.target.value }))}
            className="px-4 py-2 border rounded-lg"
          />
          <label className="flex items-center gap-2 px-3">
            <input
              type="checkbox"
              checked={newHoliday.recurring}
              onChange={(e) => setNewHoliday(prev => ({ ...prev, recurring: e.target.checked }))}
              className="w-4 h-4 text-blue-600 rounded"
            />
            <span className="text-sm">سنوية</span>
          </label>
          <button
            onClick={handleAddHoliday}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
          >
            <FiPlus /> إضافة
          </button>
        </div>
        
        {/* Holidays List */}
        {holidays.length === 0 ? (
          <p className="text-center text-gray-500 py-4">لا توجد عطل مضافة</p>
        ) : (
          <div className="space-y-2">
            {holidays.map(holiday => (
              <div key={holiday.id} className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                <div>
                  <span className="font-medium text-gray-800">{holiday.name}</span>
                  <span className="text-sm text-gray-500 mr-3">
                    {new Date(holiday.date).toLocaleDateString('ar-SA')}
                  </span>
                  {holiday.recurring && (
                    <span className="px-2 py-0.5 bg-orange-100 text-orange-700 text-xs rounded-full mr-2">
                      سنوية
                    </span>
                  )}
                </div>
                <button
                  onClick={() => handleDeleteHoliday(holiday.id)}
                  className="p-2 hover:bg-red-100 text-red-500 rounded-lg"
                >
                  <FiTrash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
        
        {/* Default Holidays */}
        <div className="mt-4 pt-4 border-t">
          <p className="text-sm text-gray-600 mb-2">إضافة عطل رسمية:</p>
          <div className="flex flex-wrap gap-2">
            {[
              { name: 'عيد الفطر', date: '2025-03-30' },
              { name: 'عيد الأضحى', date: '2025-06-06' },
              { name: 'اليوم الوطني', date: '2025-09-23' },
              { name: 'يوم التأسيس', date: '2025-02-22' }
            ].map(h => (
              <button
                key={h.name}
                onClick={() => {
                  setHolidays(prev => [...prev, { ...h, id: Date.now(), recurring: true }]);
                  toast.success(`تم إضافة ${h.name}`);
                }}
                className="px-3 py-1 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm"
              >
                + {h.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
};


// Documents Tab
const DocumentsTab = ({ documents, setDocuments, showModal, setShowModal }) => {
  const [docForm, setDocForm] = useState({
    name: '',
    type: 'commercial_register',
    expiry_date: '',
    issue_date: '',
    file_path: '',
    notes: ''
  });
  const fileRef = useRef(null);

  const documentTypes = [
    { value: 'commercial_register', label: 'السجل التجاري', icon: '📋' },
    { value: 'tax_certificate', label: 'الشهادة الضريبية', icon: '📄' },
    { value: 'license', label: 'الترخيص', icon: '📜' },
    { value: 'iso_certificate', label: 'شهادة ISO', icon: '🏆' },
    { value: 'insurance', label: 'وثيقة التأمين', icon: '🛡️' },
    { value: 'contract', label: 'عقد', icon: '📝' },
    { value: 'other', label: 'أخرى', icon: '📁' }
  ];

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    if (file.size > 10 * 1024 * 1024) {
      toast.error('حجم الملف كبير جداً! الحد الأقصى 10MB');
      return;
    }
    
    const reader = new FileReader();
    reader.onloadend = () => {
      setDocForm(prev => ({ ...prev, file_path: reader.result, fileName: file.name }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveDocument = async () => {
    if (!docForm.name) {
      toast.error('أدخل اسم المستند');
      return;
    }
    
    try {
      const res = await api.post('/settings/company-documents', docForm);
      setDocuments(prev => [...prev, {
        ...docForm,
        id: res.data.id,
        created_at: new Date().toISOString()
      }]);
      
      setDocForm({
        name: '',
        type: 'commercial_register',
        expiry_date: '',
        issue_date: '',
        file_path: '',
        notes: ''
      });
      setShowModal(false);
      toast.success('تم إضافة المستند');
    } catch (error) {
      toast.error('خطأ في إضافة المستند');
    }
  };

  const handleDeleteDocument = async (id) => {
    if (window.confirm('هل تريد حذف هذا المستند؟')) {
      try {
        await api.delete(`/settings/company-documents/${id}`);
        setDocuments(prev => prev.filter(d => d.id !== id));
        toast.success('تم حذف المستند');
      } catch (error) {
        toast.error('خطأ في حذف المستند');
      }
    }
  };

  const daysUntilExpiry = (date) => {
    if (!date) return null;
    const expiry = new Date(date);
    const today = new Date();
    return Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
  };

  const getExpiryStatus = (date) => {
    const days = daysUntilExpiry(date);
    if (days === null) return null;
    if (days <= 0) return { color: 'red', text: 'منتهي' };
    if (days <= 30) return { color: 'yellow', text: `${days} يوم` };
    if (days <= 90) return { color: 'orange', text: `${days} يوم` };
    return { color: 'green', text: 'ساري' };
  };

  // فلترة المستندات المنتهية أو قريبة الانتهاء
  const expiringDocs = documents.filter(d => {
    const days = daysUntilExpiry(d.expiry_date);
    return days !== null && days <= 30;
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Expiry Alerts */}
      {expiringDocs.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
          <h4 className="font-bold text-yellow-800 flex items-center gap-2 mb-2">
            <FiAlertTriangle /> مستندات تحتاج تجديد
          </h4>
          <div className="space-y-1">
            {expiringDocs.map(doc => {
              const status = getExpiryStatus(doc.expiry_date);
              return (
                <p key={doc.id} className={`text-sm ${status?.color === 'red' ? 'text-red-600' : 'text-yellow-700'}`}>
                  • {doc.name}: {status?.text}
                </p>
              );
            })}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-bold text-gray-800">المستندات الرسمية</h3>
        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <FiPlus /> إضافة مستند
        </button>
      </div>

      {/* Documents Grid */}
      {documents.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <FiFileText className="w-12 h-12 mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500">لا توجد مستندات مرفوعة</p>
          <button
            onClick={() => setShowModal(true)}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            رفع أول مستند
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {documents.map(doc => {
            const typeInfo = documentTypes.find(t => t.value === doc.type);
            const status = getExpiryStatus(doc.expiry_date);
            
            return (
              <div key={doc.id} className="bg-white rounded-xl border p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{typeInfo?.icon || '📄'}</span>
                    <div>
                      <h4 className="font-bold text-gray-800">{doc.name}</h4>
                      <p className="text-sm text-gray-500">{typeInfo?.label}</p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    {doc.file && (
                      <a
                        href={doc.file}
                        download={doc.fileName || doc.name}
                        className="p-2 hover:bg-gray-100 rounded-lg"
                      >
                        <FiDownload className="w-4 h-4" />
                      </a>
                    )}
                    <button
                      onClick={() => handleDeleteDocument(doc.id)}
                      className="p-2 hover:bg-red-100 text-red-500 rounded-lg"
                    >
                      <FiTrash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                
                {doc.expiry_date && (
                  <div className={`flex items-center justify-between p-2 rounded-lg ${
                    status?.color === 'red' ? 'bg-red-50' :
                    status?.color === 'yellow' ? 'bg-yellow-50' :
                    status?.color === 'orange' ? 'bg-orange-50' : 'bg-green-50'
                  }`}>
                    <span className="text-sm text-gray-600">تاريخ الانتهاء:</span>
                    <span className={`text-sm font-medium ${
                      status?.color === 'red' ? 'text-red-600' :
                      status?.color === 'yellow' ? 'text-yellow-600' :
                      status?.color === 'orange' ? 'text-orange-600' : 'text-green-600'
                    }`}>
                      {new Date(doc.expiry_date).toLocaleDateString('ar-SA')}
                    </span>
                  </div>
                )}
                
                {doc.notes && (
                  <p className="mt-2 text-sm text-gray-500">{doc.notes}</p>
                )}
                
                <p className="mt-2 text-xs text-gray-400">
                  رُفع في: {new Date(doc.uploadedAt).toLocaleDateString('ar-SA')}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* Document Modal */}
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
              className="bg-white rounded-xl shadow-2xl w-full max-w-lg"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-6 border-b">
                <h3 className="text-lg font-bold text-gray-800">إضافة مستند جديد</h3>
              </div>
              
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">اسم المستند *</label>
                  <input
                    type="text"
                    value={docForm.name}
                    onChange={(e) => setDocForm(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="مثال: السجل التجاري 2024"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">نوع المستند</label>
                  <select
                    value={docForm.type}
                    onChange={(e) => setDocForm(prev => ({ ...prev, type: e.target.value }))}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    {documentTypes.map(type => (
                      <option key={type.value} value={type.value}>
                        {type.icon} {type.label}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">تاريخ الانتهاء</label>
                  <input
                    type="date"
                    value={docForm.expiry_date}
                    onChange={(e) => setDocForm(prev => ({ ...prev, expiry_date: e.target.value }))}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">الملف</label>
                  <div
                    className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-blue-500 cursor-pointer"
                    onClick={() => fileRef.current?.click()}
                  >
                    {docForm.file ? (
                      <div className="flex items-center justify-center gap-2">
                        <FiCheck className="text-green-500" />
                        <span className="text-gray-700">{docForm.fileName}</span>
                      </div>
                    ) : (
                      <>
                        <FiUpload className="mx-auto text-3xl text-gray-400 mb-2" />
                        <p className="text-sm text-gray-500">اضغط لرفع الملف</p>
                        <p className="text-xs text-gray-400">PDF, JPG, PNG (الحد: 10MB)</p>
                      </>
                    )}
                  </div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">ملاحظات</label>
                  <textarea
                    value={docForm.notes}
                    onChange={(e) => setDocForm(prev => ({ ...prev, notes: e.target.value }))}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    rows={2}
                    placeholder="ملاحظات إضافية..."
                  />
                </div>
              </div>
              
              <div className="p-6 border-t flex gap-3 justify-end">
                <button
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleSaveDocument}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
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

export default AdvancedCompanySettings;
