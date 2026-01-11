import React, { useState, useRef, useCallback } from 'react';
import {
    FiUser, FiCamera, FiEdit3, FiSave, FiX, FiEye, FiEyeOff,
    FiShield, FiClock, FiActivity, FiCalendar,
    FiPhone, FiMail, FiBriefcase, FiUsers, FiHash,
    FiFileText, FiLink, FiCheck, FiAlertCircle,
    FiRefreshCw, FiAward, FiMapPin
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import { motion, AnimatePresence } from 'framer-motion';
import ImageCropModal from './ImageCropModal';
import SignaturePad from './SignaturePad';

const ProfileSettings = ({ user, onUpdateProfile }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState({
        name: user?.name || '',
        username: user?.username || '',
        email: user?.email || '',
        phone: user?.phone || '',
        jobTitle: user?.jobTitle || 'مدير النظام',
        department: user?.department || 'الإدارة العامة',
        employeeId: user?.employeeId || 'EMP-001',
        bio: user?.bio || '',
        location: user?.location || '',
        socialLinks: user?.socialLinks || { linkedin: '', twitter: '', website: '' },
        avatar: user?.avatar || null,
        signature: user?.signature || null
    });

    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });

    const [showPassword, setShowPassword] = useState({
        current: false,
        new: false,
        confirm: false
    });

    const [passwordStrength, setPasswordStrength] = useState(0);
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [showCropModal, setShowCropModal] = useState(false);
    const [showSignatureModal, setShowSignatureModal] = useState(false);
    const [selectedImage, setSelectedImage] = useState(null);

    const fileInputRef = useRef(null);

    // حساب قوة كلمة المرور
    const calculatePasswordStrength = useCallback((password) => {
        let strength = 0;
        if (password.length >= 8) strength += 25;
        if (/[a-z]/.test(password)) strength += 20;
        if (/[A-Z]/.test(password)) strength += 20;
        if (/[0-9]/.test(password)) strength += 20;
        if (/[^A-Za-z0-9]/.test(password)) strength += 15;
        return Math.min(strength, 100);
    }, []);

    // تحديث كلمة المرور
    const handlePasswordChange = (field, value) => {
        setPasswordData(prev => ({ ...prev, [field]: value }));
        if (field === 'newPassword') {
            setPasswordStrength(calculatePasswordStrength(value));
        }
    };

    // توليد كلمة مرور قوية
    const generateStrongPassword = () => {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
        let password = '';
        for (let i = 0; i < 14; i++) {
            password += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        handlePasswordChange('newPassword', password);
        toast.success('تم توليد كلمة مرور قوية');
    };

    // رفع الصورة
    const handleImageUpload = (event) => {
        const file = event.target.files[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                toast.error('حجم الصورة يجب أن يكون أقل من 5 ميجابايت');
                return;
            }

            const reader = new FileReader();
            reader.onload = (e) => {
                setSelectedImage(e.target.result);
                setShowCropModal(true);
            };
            reader.readAsDataURL(file);
        }
    };

    // حفظ الصورة المقصوصة
    const handleCropComplete = (croppedImage) => {
        setFormData(prev => ({ ...prev, avatar: croppedImage }));
        setShowCropModal(false);
        toast.success('تم تحديث الصورة الشخصية');
    };

    // حفظ التوقيع
    const handleSignatureSave = (signatureData) => {
        setFormData(prev => ({ ...prev, signature: signatureData }));
        setShowSignatureModal(false);
        toast.success('تم حفظ التوقيع الإلكتروني');
    };

    // حفظ التغييرات
    const handleSave = async () => {
        try {
            if (onUpdateProfile) {
                await onUpdateProfile(formData);
            }
            setIsEditing(false);
            toast.success('تم حفظ التغييرات بنجاح');
        } catch (error) {
            toast.error('حدث خطأ أثناء الحفظ');
        }
    };

    // إلغاء التعديل
    const handleCancel = () => {
        setFormData({
            name: user?.name || '',
            username: user?.username || '',
            email: user?.email || '',
            phone: user?.phone || '',
            jobTitle: user?.jobTitle || 'مدير النظام',
            department: user?.department || 'الإدارة العامة',
            employeeId: user?.employeeId || 'EMP-001',
            bio: user?.bio || '',
            location: user?.location || '',
            socialLinks: user?.socialLinks || { linkedin: '', twitter: '', website: '' },
            avatar: user?.avatar || null,
            signature: user?.signature || null
        });
        setIsEditing(false);
    };

    // مؤشر قوة كلمة المرور
    const PasswordStrengthIndicator = ({ strength }) => {
        const getColor = () => {
            if (strength < 25) return 'bg-red-500';
            if (strength < 50) return 'bg-orange-500';
            if (strength < 75) return 'bg-yellow-500';
            return 'bg-green-500';
        };

        const getLabel = () => {
            if (strength < 25) return 'ضعيفة جداً';
            if (strength < 50) return 'ضعيفة';
            if (strength < 75) return 'متوسطة';
            if (strength < 90) return 'قوية';
            return 'ممتازة';
        };

        return (
            <div className="mt-2">
                <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">قوة كلمة المرور</span>
                    <span className={`font-medium ${strength < 25 ? 'text-red-600' :
                        strength < 50 ? 'text-orange-600' :
                            strength < 75 ? 'text-yellow-600' : 'text-green-600'
                        }`}>
                        {getLabel()}
                    </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                    <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${strength}%` }}
                        className={`h-2 rounded-full transition-all duration-300 ${getColor()}`}
                    />
                </div>
            </div>
        );
    };

    // الحصول على الأحرف الأولى للاسم
    const getInitials = (name) => {
        if (!name) return 'U';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    // ألوان بسيطة للصورة الافتراضية
    const gradients = [
        'from-gray-500 to-gray-600',
        'from-gray-600 to-gray-700'
    ];

    const selectedGradient = gradients[formData.name?.length % gradients.length || 0];

    return (
        <div className="space-y-6">
            {/* Header Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                {/* Cover Image - لون رمادي بسيط */}
                <div className="h-32 relative bg-gray-100">
                </div>

                <div className="px-6 pb-6">
                    <div className="flex flex-col md:flex-row md:items-end gap-4 -mt-16 relative z-10">
                        {/* Avatar */}
                        <div className="relative">
                            <div className="w-32 h-32 rounded-xl overflow-hidden border-4 border-white shadow-lg bg-white">
                                {formData.avatar ? (
                                    <img
                                        src={formData.avatar}
                                        alt="الصورة الشخصية"
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className={`w-full h-full bg-gradient-to-br ${selectedGradient} flex items-center justify-center text-white text-3xl font-bold`}>
                                        {getInitials(formData.name)}
                                    </div>
                                )}
                            </div>

                            {isEditing && (
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    className="absolute bottom-2 right-2 p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-lg"
                                >
                                    <FiCamera />
                                </button>
                            )}

                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handleImageUpload}
                                className="hidden"
                            />
                        </div>

                        {/* User Info */}
                        <div className="flex-1 pt-4 md:pt-0">
                            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                                <div>
                                    <h2 className="text-2xl font-bold text-gray-800">{formData.name || 'المستخدم'}</h2>
                                    <p className="text-gray-600">{formData.jobTitle}</p>
                                    <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                                        <span className="flex items-center gap-1">
                                            <FiBriefcase className="text-gray-400" />
                                            {formData.department}
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <FiHash className="text-gray-400" />
                                            {formData.employeeId}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex gap-2">
                                    {isEditing ? (
                                        <>
                                            <button
                                                onClick={handleSave}
                                                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
                                            >
                                                <FiSave /> حفظ
                                            </button>
                                            <button
                                                onClick={handleCancel}
                                                className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors flex items-center gap-2"
                                            >
                                                <FiX /> إلغاء
                                            </button>
                                        </>
                                    ) : (
                                        <button
                                            onClick={() => setIsEditing(true)}
                                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                                        >
                                            <FiEdit3 /> تعديل الملف الشخصي
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column - Stats & Quick Info */}
                <div className="space-y-6">
                    {/* إحصائيات سريعة */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <FiActivity className="text-blue-600" />
                            إحصائيات الحساب
                        </h3>

                        <div className="space-y-4">
                            <div className="flex items-center justify-between p-3 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-blue-500 rounded-lg">
                                        <FiCalendar className="text-white" />
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-600">تاريخ الانضمام</p>
                                        <p className="font-semibold text-gray-800">{user?.joinDate || '2024-01-15'}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center justify-between p-3 bg-gradient-to-r from-green-50 to-green-100 rounded-lg">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-green-500 rounded-lg">
                                        <FiClock className="text-white" />
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-600">آخر دخول</p>
                                        <p className="font-semibold text-gray-800">{user?.lastLogin || 'اليوم 10:30 ص'}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center justify-between p-3 bg-gradient-to-r from-purple-50 to-purple-100 rounded-lg">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-purple-500 rounded-lg">
                                        <FiActivity className="text-white" />
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-600">مرات الدخول</p>
                                        <p className="font-semibold text-gray-800">{user?.loginCount || '247'} مرة</p>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center justify-between p-3 bg-gradient-to-r from-orange-50 to-orange-100 rounded-lg">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-orange-500 rounded-lg">
                                        <FiAward className="text-white" />
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-600">مستوى الحساب</p>
                                        <p className="font-semibold text-gray-800">مدير</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* التوقيع الإلكتروني */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <FiEdit3 className="text-purple-600" />
                            التوقيع الإلكتروني
                        </h3>

                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 min-h-[120px] flex items-center justify-center bg-gray-50">
                            {formData.signature ? (
                                <img src={formData.signature} alt="التوقيع" className="max-h-24" />
                            ) : (
                                <p className="text-gray-400 text-sm">لم يتم إضافة توقيع</p>
                            )}
                        </div>

                        {isEditing && (
                            <button
                                onClick={() => setShowSignatureModal(true)}
                                className="w-full mt-3 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center justify-center gap-2"
                            >
                                <FiEdit3 /> {formData.signature ? 'تعديل التوقيع' : 'إضافة توقيع'}
                            </button>
                        )}
                    </div>
                </div>

                {/* Right Column - Form Fields */}
                <div className="lg:col-span-2 space-y-6">
                    {/* المعلومات الأساسية */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                        <h3 className="text-lg font-semibold text-gray-800 mb-6 flex items-center gap-2">
                            <FiUser className="text-blue-600" />
                            المعلومات الأساسية
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    الاسم الكامل *
                                </label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                                    disabled={!isEditing}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500 transition-all"
                                    placeholder="أدخل الاسم الكامل"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    اسم المستخدم *
                                </label>
                                <input
                                    type="text"
                                    value={formData.username}
                                    onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))}
                                    disabled={!isEditing}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500 transition-all"
                                    placeholder="أدخل اسم المستخدم"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    <FiMail className="inline ml-1" />
                                    البريد الإلكتروني *
                                </label>
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                                    disabled={!isEditing}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500 transition-all"
                                    placeholder="example@domain.com"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    <FiPhone className="inline ml-1" />
                                    رقم الهاتف
                                </label>
                                <input
                                    type="tel"
                                    value={formData.phone}
                                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                                    disabled={!isEditing}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500 transition-all"
                                    placeholder="05xxxxxxxx"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    <FiBriefcase className="inline ml-1" />
                                    المسمى الوظيفي
                                </label>
                                <input
                                    type="text"
                                    value={formData.jobTitle}
                                    onChange={(e) => setFormData(prev => ({ ...prev, jobTitle: e.target.value }))}
                                    disabled={!isEditing}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500 transition-all"
                                    placeholder="المسمى الوظيفي"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    <FiUsers className="inline ml-1" />
                                    القسم / الفرع
                                </label>
                                <input
                                    type="text"
                                    value={formData.department}
                                    onChange={(e) => setFormData(prev => ({ ...prev, department: e.target.value }))}
                                    disabled={!isEditing}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500 transition-all"
                                    placeholder="القسم أو الفرع"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    <FiHash className="inline ml-1" />
                                    رقم الموظف
                                </label>
                                <input
                                    type="text"
                                    value={formData.employeeId}
                                    onChange={(e) => setFormData(prev => ({ ...prev, employeeId: e.target.value }))}
                                    disabled={!isEditing}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500 transition-all"
                                    placeholder="EMP-XXX"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    <FiMapPin className="inline ml-1" />
                                    الموقع
                                </label>
                                <input
                                    type="text"
                                    value={formData.location}
                                    onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                                    disabled={!isEditing}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500 transition-all"
                                    placeholder="المدينة، الدولة"
                                />
                            </div>

                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    <FiFileText className="inline ml-1" />
                                    نبذة مختصرة
                                </label>
                                <textarea
                                    value={formData.bio}
                                    onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value }))}
                                    disabled={!isEditing}
                                    rows={3}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500 transition-all resize-none"
                                    placeholder="اكتب نبذة مختصرة عنك..."
                                />
                            </div>
                        </div>
                    </div>

                    {/* روابط التواصل */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                        <h3 className="text-lg font-semibold text-gray-800 mb-6 flex items-center gap-2">
                            <FiLink className="text-indigo-600" />
                            روابط التواصل
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">LinkedIn</label>
                                <input
                                    type="url"
                                    value={formData.socialLinks.linkedin}
                                    onChange={(e) => setFormData(prev => ({
                                        ...prev,
                                        socialLinks: { ...prev.socialLinks, linkedin: e.target.value }
                                    }))}
                                    disabled={!isEditing}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500 transition-all"
                                    placeholder="linkedin.com/in/..."
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Twitter / X</label>
                                <input
                                    type="url"
                                    value={formData.socialLinks.twitter}
                                    onChange={(e) => setFormData(prev => ({
                                        ...prev,
                                        socialLinks: { ...prev.socialLinks, twitter: e.target.value }
                                    }))}
                                    disabled={!isEditing}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500 transition-all"
                                    placeholder="x.com/..."
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">الموقع الشخصي</label>
                                <input
                                    type="url"
                                    value={formData.socialLinks.website}
                                    onChange={(e) => setFormData(prev => ({
                                        ...prev,
                                        socialLinks: { ...prev.socialLinks, website: e.target.value }
                                    }))}
                                    disabled={!isEditing}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500 transition-all"
                                    placeholder="https://..."
                                />
                            </div>
                        </div>
                    </div>

                    {/* الأمان وكلمة المرور */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                                <FiShield className="text-green-600" />
                                الأمان وكلمة المرور
                            </h3>
                            <button
                                onClick={() => setShowPasswordModal(true)}
                                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
                            >
                                <FiShield /> تغيير كلمة المرور
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="p-4 bg-gray-50 rounded-lg">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-green-100 rounded-lg">
                                        <FiClock className="text-green-600" />
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-600">آخر تغيير لكلمة المرور</p>
                                        <p className="font-medium text-gray-800">{user?.lastPasswordChange || 'منذ 30 يوم'}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="p-4 bg-gray-50 rounded-lg">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-blue-100 rounded-lg">
                                        <FiShield className="text-blue-600" />
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-600">حالة الحساب</p>
                                        <p className="font-medium text-green-600">آمن ومحمي</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Password Change Modal */}
            <AnimatePresence>
                {showPasswordModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
                        onClick={() => setShowPasswordModal(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="bg-white rounded-xl shadow-xl max-w-md w-full p-6"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                                    <FiShield className="text-green-600" />
                                    تغيير كلمة المرور
                                </h3>
                                <button
                                    onClick={() => setShowPasswordModal(false)}
                                    className="text-gray-400 hover:text-gray-600 transition-colors"
                                >
                                    <FiX className="text-xl text-gray-600" />
                                </button>
                            </div>

                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        كلمة المرور الحالية *
                                    </label>
                                    <div className="relative">
                                        <input
                                            type={showPassword.current ? 'text' : 'password'}
                                            value={passwordData.currentPassword}
                                            onChange={(e) => handlePasswordChange('currentPassword', e.target.value)}
                                            className="w-full px-4 py-2.5 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                            placeholder="أدخل كلمة المرور الحالية"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(prev => ({ ...prev, current: !prev.current }))}
                                            className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                        >
                                            {showPassword.current ? <FiEyeOff /> : <FiEye />}
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        كلمة المرور الجديدة *
                                    </label>
                                    <div className="relative">
                                        <input
                                            type={showPassword.new ? 'text' : 'password'}
                                            value={passwordData.newPassword}
                                            onChange={(e) => handlePasswordChange('newPassword', e.target.value)}
                                            className="w-full px-4 py-2.5 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                            placeholder="أدخل كلمة المرور الجديدة"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(prev => ({ ...prev, new: !prev.new }))}
                                            className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                        >
                                            {showPassword.new ? <FiEyeOff /> : <FiEye />}
                                        </button>
                                    </div>

                                    {passwordData.newPassword && (
                                        <PasswordStrengthIndicator strength={passwordStrength} />
                                    )}

                                    <button
                                        type="button"
                                        onClick={generateStrongPassword}
                                        className="mt-2 text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1"
                                    >
                                        <FiRefreshCw className="text-xs" />
                                        توليد كلمة مرور قوية
                                    </button>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        تأكيد كلمة المرور *
                                    </label>
                                    <div className="relative">
                                        <input
                                            type={showPassword.confirm ? 'text' : 'password'}
                                            value={passwordData.confirmPassword}
                                            onChange={(e) => handlePasswordChange('confirmPassword', e.target.value)}
                                            className="w-full px-4 py-2.5 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                            placeholder="أعد إدخال كلمة المرور"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(prev => ({ ...prev, confirm: !prev.confirm }))}
                                            className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                        >
                                            {showPassword.confirm ? <FiEyeOff /> : <FiEye />}
                                        </button>
                                    </div>

                                    {passwordData.confirmPassword && passwordData.newPassword !== passwordData.confirmPassword && (
                                        <p className="mt-1 text-sm text-red-600 flex items-center gap-1">
                                            <FiAlertCircle />
                                            كلمات المرور غير متطابقة
                                        </p>
                                    )}

                                    {passwordData.confirmPassword && passwordData.newPassword === passwordData.confirmPassword && (
                                        <p className="mt-1 text-sm text-green-600 flex items-center gap-1">
                                            <FiCheck />
                                            كلمات المرور متطابقة
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="flex gap-3 mt-6">
                                <button
                                    onClick={() => {
                                        if (passwordData.newPassword === passwordData.confirmPassword && passwordStrength >= 50) {
                                            toast.success('تم تغيير كلمة المرور بنجاح');
                                            setShowPasswordModal(false);
                                            setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
                                            setPasswordStrength(0);
                                        }
                                    }}
                                    disabled={!passwordData.currentPassword || !passwordData.newPassword ||
                                        passwordData.newPassword !== passwordData.confirmPassword || passwordStrength < 50}
                                    className="flex-1 px-4 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                >
                                    <FiCheck /> تغيير كلمة المرور
                                </button>
                                <button
                                    onClick={() => setShowPasswordModal(false)}
                                    className="px-4 py-2.5 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                                >
                                    إلغاء
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Image Crop Modal */}
            {showCropModal && (
                <ImageCropModal
                    isOpen={showCropModal}
                    onClose={() => setShowCropModal(false)}
                    imageUrl={selectedImage}
                    onCropComplete={handleCropComplete}
                />
            )}

            {/* Signature Modal */}
            {showSignatureModal && (
                <SignaturePad
                    isOpen={showSignatureModal}
                    onClose={() => setShowSignatureModal(false)}
                    onSave={handleSignatureSave}
                    existingSignature={formData.signature}
                />
            )}
        </div>
    );
};

export default ProfileSettings;
