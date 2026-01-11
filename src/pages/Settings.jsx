import { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { motion } from 'framer-motion';
import { 
  FiUser, FiHome, FiDollarSign, FiPrinter, FiUsers, FiActivity, 
  FiSettings, FiDownload, FiDroplet, FiShield, FiSun, FiBarChart2, FiBell, FiLock
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import { login } from '../store/slices/authSlice';
import api from '../services/api';
import BackupManager from '../components/Settings/BackupManager';
import ChangePasswordModal from '../components/Settings/ChangePasswordModal';
import AdvancedBrandingSettings from '../components/Settings/AdvancedBrandingSettings';
import AdvancedThemeSettings from '../components/Settings/AdvancedThemeSettings';
import AdvancedCompanySettings from '../components/Settings/AdvancedCompanySettings';
import AdvancedPaymentSettings from '../components/Settings/AdvancedPaymentSettings';
import AdvancedAlertSettings from '../components/Settings/AdvancedAlertSettings';
import AdvancedPrintSettings from '../components/Settings/AdvancedPrintSettings';
import AdvancedUsersManager from '../components/Settings/AdvancedUsersManager';
import AdvancedSystemSettings from '../components/Settings/AdvancedSystemSettings';
import EditUserModal from '../components/Settings/EditUserModal';
import RolesManager from '../components/Roles/RolesManager';
import ProfileSettings from '../components/Settings/ProfileSettings';
import AccountStats from '../components/Settings/AccountStats';
import TwoFactorSettings from '../components/Settings/TwoFactorSettings';
const Settings = () => {
  const dispatch = useDispatch();
  const { user, token } = useSelector(state => state.auth);
  
  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isEditUserModalOpen, setIsEditUserModalOpen] = useState(false);
  
  // بيانات المستخدم
  const [profile, setProfile] = useState({ 
    name: '', 
    username: '', 
    email: '', 
    phone: '', 
    avatar: '',
    jobTitle: '',
    department: '',
    employeeId: '',
    bio: '',
    location: '',
    socialLinks: { linkedin: '', twitter: '', website: '' },
    signature: ''
  });
  const [avatarPreview, setAvatarPreview] = useState(null);
  
  // سجل النشاطات
  const [activityLog, setActivityLog] = useState([]);
  
  // حالة الحفظ
  const [profileSaving, setProfileSaving] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  useEffect(() => {
    fetchData();
  }, [token]);

  const fetchData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      // جلب بيانات المستخدم
      const userRes = await api.get('/auth/me');
      setProfile({
        name: userRes.data.name || userRes.data.username || '',
        username: userRes.data.username || '',
        email: userRes.data.email || '',
        phone: userRes.data.phone || '',
        avatar: userRes.data.avatar || '',
        jobTitle: userRes.data.jobTitle || userRes.data.job_title || '',
        department: userRes.data.department || '',
        employeeId: userRes.data.employeeId || userRes.data.employee_id || '',
        bio: userRes.data.bio || '',
        location: userRes.data.location || '',
        socialLinks: userRes.data.socialLinks || { linkedin: '', twitter: '', website: '' },
        signature: userRes.data.signature || ''
      });
      // تحديث معاينة الصورة
      if (userRes.data.avatar) {
        setAvatarPreview(userRes.data.avatar);
      }
      
      // جلب إعدادات النظام
      try {
        await api.get('/settings');
        // الإعدادات تُدار الآن في المكونات الفرعية
      } catch (e) { console.log('Settings not available yet'); }
      
      // جلب المستخدمين (للمدير فقط)
      if (user?.role === 'admin') {
        // جلب سجل النشاطات
        try {
          const logRes = await api.get('/settings/activity-log?limit=20');
          setActivityLog(logRes.data.logs || []);
        } catch (e) { console.log('Activity log not available'); }
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'profile', label: 'الملف الشخصي', icon: FiUser },
    { id: 'account-stats', label: 'إحصائيات الحساب', icon: FiBarChart2 },
    { id: 'security', label: 'الأمان (2FA)', icon: FiLock },
    { id: 'theme', label: 'الثيمات والألوان', icon: FiSun },
    { id: 'branding', label: 'الهوية البصرية', icon: FiDroplet },
    { id: 'company', label: 'الشركة', icon: FiHome },
    { id: 'payments', label: 'المدفوعات', icon: FiDollarSign },
    { id: 'alerts', label: 'التنبيهات', icon: FiBell },
    { id: 'print', label: 'الطباعة', icon: FiPrinter },
    { id: 'users', label: 'المستخدمين', icon: FiUsers },
    { id: 'roles', label: 'الأدوار والصلاحيات', icon: FiShield },
    { id: 'activity', label: 'سجل النشاطات', icon: FiActivity },
    { id: 'system', label: 'النظام', icon: FiSettings },
    { id: 'backup', label: 'النسخ الاحتياطي', icon: FiDownload },
  ];

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>;
  }


  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-800">الإعدادات</h1>
        <p className="text-gray-600 mt-1">إدارة إعدادات الحساب والنظام</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* القائمة الجانبية */}
        <div className="lg:w-64 flex-shrink-0">
          <div className="card p-2 space-y-1">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                  activeTab === tab.id ? 'bg-primary-600 text-white' : 'hover:bg-gray-100 text-gray-700'
                }`}
              >
                <tab.icon className="w-5 h-5" />
                <span className="font-medium">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* المحتوى */}
        <div className="flex-1">
          <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card">
            
            {/* الثيمات والألوان */}
            {activeTab === 'theme' && (
              <AdvancedThemeSettings />
            )}

            {/* الهوية البصرية */}
            {activeTab === 'branding' && (
              <AdvancedBrandingSettings />
            )}

            {/* الملف الشخصي */}
            {activeTab === 'profile' && (
              <ProfileSettings 
                user={{
                  ...user,
                  name: profile.name,
                  username: profile.username,
                  email: profile.email,
                  phone: profile.phone,
                  avatar: avatarPreview || profile.avatar,
                  jobTitle: profile.jobTitle,
                  department: profile.department,
                  employeeId: profile.employeeId,
                  bio: profile.bio,
                  location: profile.location,
                  socialLinks: profile.socialLinks,
                  signature: profile.signature,
                  joinDate: user?.created_at ? new Date(user.created_at).toLocaleDateString('ar-SA') : '2024-01-15',
                  lastLogin: 'اليوم 10:30 ص',
                  loginCount: 247,
                  lastPasswordChange: 'منذ 30 يوم'
                }}
                onUpdateProfile={async (data) => {
                  setProfileSaving(true);
                  try {
                    const response = await api.put('/auth/profile', {
                      name: data.name,
                      username: data.username,
                      email: data.email,
                      phone: data.phone,
                      avatar: data.avatar,
                      jobTitle: data.jobTitle,
                      department: data.department,
                      employeeId: data.employeeId,
                      bio: data.bio,
                      location: data.location,
                      socialLinks: data.socialLinks,
                      signature: data.signature
                    });
                    dispatch(login({ user: response.data.user, role: response.data.user.role, token }));
                    setProfile(prev => ({ ...prev, ...data }));
                    if (data.avatar) setAvatarPreview(data.avatar);
                    toast.success('تم حفظ الملف الشخصي');
                  } catch (error) {
                    toast.error(error.response?.data?.message || 'خطأ في الحفظ');
                    throw error;
                  } finally {
                    setProfileSaving(false);
                  }
                }}
                saving={profileSaving}
              />
            )}

            {/* إحصائيات الحساب */}
            {activeTab === 'account-stats' && (
              <AccountStats user={user} />
            )}

            {/* إعدادات الأمان - المصادقة الثنائية */}
            {activeTab === 'security' && (
              <TwoFactorSettings />
            )}

            {/* إعدادات الشركة */}
            {activeTab === 'company' && (
              <AdvancedCompanySettings />
            )}

            {/* إعدادات المدفوعات */}
            {activeTab === 'payments' && (
              <AdvancedPaymentSettings />
            )}

            {/* إعدادات التنبيهات */}
            {activeTab === 'alerts' && (
              <AdvancedAlertSettings />
            )}

            {/* إعدادات الطباعة */}
            {activeTab === 'print' && (
              <AdvancedPrintSettings />
            )}

            {/* إدارة المستخدمين */}
            {activeTab === 'users' && (
              <AdvancedUsersManager />
            )}

            {/* الأدوار والصلاحيات */}
            {activeTab === 'roles' && (
              <RolesManager />
            )}

            {/* سجل النشاطات */}
            {activeTab === 'activity' && (
              <div>
                <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2"><FiActivity className="text-primary-600" /> سجل النشاطات</h2>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {activityLog.length === 0 ? <p className="text-gray-500 text-center py-8">لا توجد نشاطات مسجلة</p> : activityLog.map(log => (
                    <div key={log.id} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                      <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center"><FiActivity className="text-primary-600" /></div>
                      <div className="flex-1">
                        <p className="font-medium text-gray-800">{log.user_name || log.username || 'مستخدم'}</p>
                        <p className="text-sm text-gray-600">{log.action} - {log.entity_type}</p>
                        <p className="text-xs text-gray-400">{new Date(log.created_at).toLocaleString('ar-SA')}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* إعدادات النظام */}
            {activeTab === 'system' && (
              <AdvancedSystemSettings />
            )}

            {/* النسخ الاحتياطي */}
            {activeTab === 'backup' && <BackupManager />}
          </motion.div>
        </div>
      </div>

      <ChangePasswordModal isOpen={isPasswordModalOpen} onClose={() => setIsPasswordModalOpen(false)} />
      <EditUserModal 
        isOpen={isEditUserModalOpen} 
        onClose={() => { setIsEditUserModalOpen(false); setSelectedUser(null); }} 
        user={selectedUser}
        onSuccess={fetchData}
      />
    </div>
  );
};

export default Settings;
