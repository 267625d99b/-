import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    FiUsers, FiUser, FiUserPlus, FiUserX, FiUserCheck,
    FiEdit2, FiTrash2, FiSearch, FiFilter, FiGrid, FiList,
    FiMail, FiPhone, FiCalendar, FiClock, FiShield, FiActivity,
    FiMoreVertical, FiDownload, FiSend, FiRefreshCw, FiEye,
    FiLock, FiUnlock, FiStar, FiCheck, FiX, FiCopy, FiLink
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import api from '../../services/api';

const AdvancedUsersManager = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState('cards'); // cards, table
    const [searchQuery, setSearchQuery] = useState('');
    const [filters, setFilters] = useState({
        role: 'all',
        status: 'all',
        sortBy: 'created_at',
        sortOrder: 'desc'
    });

    // Modals
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showProfileModal, setShowProfileModal] = useState(false);
    const [showInviteModal, setShowInviteModal] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);

    // Sample data
    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const res = await api.get('/users');
            setUsers(res.data || []);
        } catch (error) {
            console.error('Error fetching users:', error);
            toast.error('خطأ في جلب المستخدمين');
            setUsers([]);
        } finally {
            setLoading(false);
        }
    };

    const sampleUsers = [
        {
            id: 1, name: 'أحمد محمد', username: 'ahmed', email: 'ahmed@company.com',
            phone: '+966501234567', role: 'admin', status: 'active',
            avatar: null, created_at: '2024-01-01', last_login: '2024-01-20T10:30:00',
            login_count: 156, permissions: ['all']
        },
        {
            id: 2, name: 'خالد علي', username: 'khaled', email: 'khaled@company.com',
            phone: '+966507654321', role: 'manager', status: 'active',
            avatar: null, created_at: '2024-01-05', last_login: '2024-01-19T14:20:00',
            login_count: 89, permissions: ['vehicles', 'drivers', 'reports']
        },
        {
            id: 3, name: 'محمد سعد', username: 'mohammed', email: 'mohammed@company.com',
            phone: '+966509876543', role: 'user', status: 'inactive',
            avatar: null, created_at: '2024-01-10', last_login: '2024-01-15T09:00:00',
            login_count: 34, permissions: ['vehicles']
        },
        {
            id: 4, name: 'عبدالله فهد', username: 'abdullah', email: 'abdullah@company.com',
            phone: '+966502345678', role: 'accountant', status: 'vacation',
            avatar: null, created_at: '2024-01-12', last_login: '2024-01-18T16:45:00',
            login_count: 67, permissions: ['payments', 'reports']
        }
    ];

    const roles = [
        { id: 'admin', name: 'مدير النظام', color: 'purple', icon: FiShield },
        { id: 'manager', name: 'مدير', color: 'blue', icon: FiUsers },
        { id: 'accountant', name: 'محاسب', color: 'green', icon: FiActivity },
        { id: 'user', name: 'مستخدم', color: 'gray', icon: FiUser }
    ];

    const statuses = [
        { id: 'active', name: 'نشط', color: 'green' },
        { id: 'inactive', name: 'معطل', color: 'red' },
        { id: 'vacation', name: 'في إجازة', color: 'yellow' },
        { id: 'pending', name: 'قيد المراجعة', color: 'blue' }
    ];

    // Filter users
    const filteredUsers = users.filter(user => {
        if (filters.role !== 'all' && user.role !== filters.role) return false;
        if (filters.status !== 'all' && user.status !== filters.status) return false;
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            return user.name?.toLowerCase().includes(query) ||
                user.email?.toLowerCase().includes(query) ||
                user.username?.toLowerCase().includes(query);
        }
        return true;
    }).sort((a, b) => {
        const order = filters.sortOrder === 'asc' ? 1 : -1;
        if (filters.sortBy === 'name') return a.name.localeCompare(b.name) * order;
        if (filters.sortBy === 'created_at') return (new Date(a.created_at) - new Date(b.created_at)) * order;
        if (filters.sortBy === 'last_login') return (new Date(a.last_login) - new Date(b.last_login)) * order;
        return 0;
    });

    // Stats
    const stats = {
        total: users.length,
        active: users.filter(u => u.status === 'active').length,
        inactive: users.filter(u => u.status === 'inactive').length,
        admins: users.filter(u => u.role === 'admin').length
    };

    const getRoleBadge = (roleId) => {
        const role = roles.find(r => r.id === roleId);
        return role ? (
            <span className={`px-2 py-1 rounded-full text-xs font-medium bg-${role.color}-100 text-${role.color}-700`}>
                {role.name}
            </span>
        ) : null;
    };

    const getStatusBadge = (statusId) => {
        const status = statuses.find(s => s.id === statusId);
        return status ? (
            <span className={`px-2 py-1 rounded-full text-xs font-medium bg-${status.color}-100 text-${status.color}-700`}>
                {status.name}
            </span>
        ) : null;
    };

    const handleExport = () => {
        const data = filteredUsers.map(u => ({
            الاسم: u.name, المستخدم: u.username, البريد: u.email,
            الهاتف: u.phone, الدور: roles.find(r => r.id === u.role)?.name,
            الحالة: statuses.find(s => s.id === u.status)?.name
        }));
        const csv = [Object.keys(data[0]).join(','), ...data.map(row => Object.values(row).join(','))].join('\n');
        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = 'users.csv'; a.click();
        toast.success('تم تصدير قائمة المستخدمين');
    };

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
                        <FiUsers className="text-blue-600" />
                        إدارة المستخدمين المتقدمة
                    </h2>
                    <p className="text-gray-600 mt-1">إدارة شاملة للمستخدمين والصلاحيات</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => setShowInviteModal(true)}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
                    >
                        <FiSend /> دعوة مستخدم
                    </button>
                    <button
                        onClick={() => setShowAddModal(true)}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                    >
                        <FiUserPlus /> إضافة مستخدم
                    </button>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl border p-4">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                            <FiUsers className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
                            <p className="text-sm text-gray-500">إجمالي المستخدمين</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white rounded-xl border p-4">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                            <FiUserCheck className="w-5 h-5 text-green-600" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-gray-800">{stats.active}</p>
                            <p className="text-sm text-gray-500">نشط</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white rounded-xl border p-4">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
                            <FiUserX className="w-5 h-5 text-red-600" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-gray-800">{stats.inactive}</p>
                            <p className="text-sm text-gray-500">معطل</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white rounded-xl border p-4">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                            <FiShield className="w-5 h-5 text-purple-600" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-gray-800">{stats.admins}</p>
                            <p className="text-sm text-gray-500">مدراء</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-xl border p-4">
                <div className="flex flex-wrap items-center gap-4">
                    {/* Search */}
                    <div className="flex-1 min-w-[200px]">
                        <div className="relative">
                            <FiSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pr-10 pl-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                                placeholder="بحث بالاسم أو البريد..."
                            />
                        </div>
                    </div>

                    {/* Role Filter */}
                    <select
                        value={filters.role}
                        onChange={(e) => setFilters(prev => ({ ...prev, role: e.target.value }))}
                        className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="all">جميع الأدوار</option>
                        {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                    </select>

                    {/* Status Filter */}
                    <select
                        value={filters.status}
                        onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
                        className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="all">جميع الحالات</option>
                        {statuses.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>

                    {/* Sort */}
                    <select
                        value={filters.sortBy}
                        onChange={(e) => setFilters(prev => ({ ...prev, sortBy: e.target.value }))}
                        className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="created_at">تاريخ الإنشاء</option>
                        <option value="name">الاسم</option>
                        <option value="last_login">آخر دخول</option>
                    </select>

                    {/* View Mode */}
                    <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
                        <button
                            onClick={() => setViewMode('cards')}
                            className={`p-2 rounded ${viewMode === 'cards' ? 'bg-white shadow' : ''}`}
                        >
                            <FiGrid className="w-5 h-5" />
                        </button>
                        <button
                            onClick={() => setViewMode('table')}
                            className={`p-2 rounded ${viewMode === 'table' ? 'bg-white shadow' : ''}`}
                        >
                            <FiList className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Export */}
                    <button
                        onClick={handleExport}
                        className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 flex items-center gap-2"
                    >
                        <FiDownload /> تصدير
                    </button>
                </div>
            </div>

            {/* Users List */}
            {viewMode === 'cards' ? (
                <UsersCardsView
                    users={filteredUsers}
                    roles={roles}
                    statuses={statuses}
                    onView={(user) => { setSelectedUser(user); setShowProfileModal(true); }}
                    onEdit={(user) => { setSelectedUser(user); setShowEditModal(true); }}
                    onDelete={(user) => handleDeleteUser(user.id)}
                    onToggleStatus={(user) => handleToggleStatus(user)}
                />
            ) : (
                <UsersTableView
                    users={filteredUsers}
                    roles={roles}
                    statuses={statuses}
                    onView={(user) => { setSelectedUser(user); setShowProfileModal(true); }}
                    onEdit={(user) => { setSelectedUser(user); setShowEditModal(true); }}
                    onDelete={(user) => handleDeleteUser(user.id)}
                    onToggleStatus={(user) => handleToggleStatus(user)}
                />
            )}

            {/* Modals */}
            <AnimatePresence>
                {showAddModal && (
                    <AddUserModal
                        roles={roles}
                        onClose={() => setShowAddModal(false)}
                        onSave={(user) => {
                            setUsers(prev => [...prev, { ...user, id: Date.now() }]);
                            setShowAddModal(false);
                            toast.success('تم إضافة المستخدم');
                        }}
                    />
                )}
            </AnimatePresence>

            <AnimatePresence>
                {showEditModal && selectedUser && (
                    <EditUserModal
                        user={selectedUser}
                        roles={roles}
                        statuses={statuses}
                        onClose={() => { setShowEditModal(false); setSelectedUser(null); }}
                        onSave={(updatedUser) => {
                            setUsers(prev => prev.map(u => u.id === updatedUser.id ? updatedUser : u));
                            setShowEditModal(false);
                            toast.success('تم تحديث المستخدم');
                        }}
                    />
                )}
            </AnimatePresence>

            <AnimatePresence>
                {showProfileModal && selectedUser && (
                    <UserProfileModal
                        user={selectedUser}
                        roles={roles}
                        statuses={statuses}
                        onClose={() => { setShowProfileModal(false); setSelectedUser(null); }}
                    />
                )}
            </AnimatePresence>

            <AnimatePresence>
                {showInviteModal && (
                    <InviteUserModal
                        roles={roles}
                        onClose={() => setShowInviteModal(false)}
                        onSend={(invite) => {
                            toast.success(`تم إرسال دعوة إلى ${invite.email}`);
                            setShowInviteModal(false);
                        }}
                    />
                )}
            </AnimatePresence>
        </div>
    );

    async function handleDeleteUser(id) {
        if (confirm('هل أنت متأكد من حذف هذا المستخدم؟')) {
            try {
                await api.delete(`/users/${id}`);
                setUsers(prev => prev.filter(u => u.id !== id));
                toast.success('تم حذف المستخدم');
            } catch (error) {
                toast.error(error.response?.data?.message || 'خطأ في حذف المستخدم');
            }
        }
    }

    async function handleToggleStatus(user) {
        try {
            await api.put(`/users/${user.id}/toggle-status`);
            const newStatus = user.status === 'active' ? 'inactive' : 'active';
            setUsers(prev => prev.map(u => u.id === user.id ? { ...u, status: newStatus } : u));
            toast.success(newStatus === 'active' ? 'تم تفعيل المستخدم' : 'تم تعطيل المستخدم');
        } catch (error) {
            toast.error(error.response?.data?.message || 'خطأ في تغيير الحالة');
        }
    }
};


// Users Cards View
const UsersCardsView = ({ users, roles, statuses, onView, onEdit, onDelete, onToggleStatus }) => {
    const formatDate = (date) => {
        if (!date) return '-';
        return new Date(date).toLocaleDateString('ar-SA');
    };

    const formatDateTime = (date) => {
        if (!date) return '-';
        return new Date(date).toLocaleString('ar-SA', { dateStyle: 'short', timeStyle: 'short' });
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {users.map(user => {
                const role = roles.find(r => r.id === user.role);
                const status = statuses.find(s => s.id === user.status);
                const RoleIcon = role?.icon || FiUser;

                return (
                    <motion.div
                        key={user.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`bg-white rounded-xl border overflow-hidden hover:shadow-lg transition-shadow ${user.status !== 'active' ? 'opacity-75' : ''
                            }`}
                    >
                        {/* Header */}
                        <div className={`h-2 bg-${role?.color || 'gray'}-500`} />

                        <div className="p-5">
                            {/* Avatar & Info */}
                            <div className="flex items-start gap-4 mb-4">
                                <div className={`w-14 h-14 rounded-full bg-gradient-to-br from-${role?.color || 'gray'}-400 to-${role?.color || 'gray'}-600 flex items-center justify-center text-white text-xl font-bold`}>
                                    {user.avatar ? (
                                        <img src={user.avatar} alt={user.name} className="w-full h-full rounded-full object-cover" />
                                    ) : (
                                        user.name?.charAt(0) || 'U'
                                    )}
                                </div>
                                <div className="flex-1">
                                    <h4 className="font-bold text-gray-800">{user.name}</h4>
                                    <p className="text-sm text-gray-500">@{user.username}</p>
                                    <div className="flex gap-2 mt-2">
                                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium bg-${role?.color}-100 text-${role?.color}-700`}>
                                            {role?.name}
                                        </span>
                                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium bg-${status?.color}-100 text-${status?.color}-700`}>
                                            {status?.name}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Contact Info */}
                            <div className="space-y-2 text-sm text-gray-600 mb-4">
                                <div className="flex items-center gap-2">
                                    <FiMail className="w-4 h-4 text-gray-400" />
                                    <span dir="ltr">{user.email}</span>
                                </div>
                                {user.phone && (
                                    <div className="flex items-center gap-2">
                                        <FiPhone className="w-4 h-4 text-gray-400" />
                                        <span dir="ltr">{user.phone}</span>
                                    </div>
                                )}
                            </div>

                            {/* Stats */}
                            <div className="grid grid-cols-2 gap-3 mb-4 text-center">
                                <div className="bg-gray-50 rounded-lg p-2">
                                    <p className="text-lg font-bold text-gray-800">{user.login_count || 0}</p>
                                    <p className="text-xs text-gray-500">مرات الدخول</p>
                                </div>
                                <div className="bg-gray-50 rounded-lg p-2">
                                    <p className="text-xs font-medium text-gray-800">{formatDateTime(user.last_login)}</p>
                                    <p className="text-xs text-gray-500">آخر دخول</p>
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="flex gap-2 pt-3 border-t">
                                <button
                                    onClick={() => onView(user)}
                                    className="flex-1 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm flex items-center justify-center gap-1"
                                >
                                    <FiEye className="w-4 h-4" /> عرض
                                </button>
                                <button
                                    onClick={() => onEdit(user)}
                                    className="px-3 py-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200"
                                >
                                    <FiEdit2 className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => onToggleStatus(user)}
                                    className={`px-3 py-2 rounded-lg ${user.status === 'active'
                                        ? 'bg-yellow-100 text-yellow-600 hover:bg-yellow-200'
                                        : 'bg-green-100 text-green-600 hover:bg-green-200'
                                        }`}
                                >
                                    {user.status === 'active' ? <FiLock className="w-4 h-4" /> : <FiUnlock className="w-4 h-4" />}
                                </button>
                                <button
                                    onClick={() => onDelete(user)}
                                    className="px-3 py-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
                                >
                                    <FiTrash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    </motion.div>
                );
            })}
        </div>
    );
};


// Users Table View
const UsersTableView = ({ users, roles, statuses, onView, onEdit, onDelete, onToggleStatus }) => {
    const formatDateTime = (date) => {
        if (!date) return '-';
        return new Date(date).toLocaleString('ar-SA', { dateStyle: 'short', timeStyle: 'short' });
    };

    return (
        <div className="bg-white rounded-xl border overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">المستخدم</th>
                            <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">البريد</th>
                            <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">الدور</th>
                            <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">الحالة</th>
                            <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">آخر دخول</th>
                            <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">الدخول</th>
                            <th className="px-4 py-3 text-center text-sm font-medium text-gray-700">إجراءات</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {users.map(user => {
                            const role = roles.find(r => r.id === user.role);
                            const status = statuses.find(s => s.id === user.status);

                            return (
                                <tr key={user.id} className={`hover:bg-gray-50 ${user.status !== 'active' ? 'opacity-60' : ''}`}>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-10 h-10 rounded-full bg-gradient-to-br from-${role?.color}-400 to-${role?.color}-600 flex items-center justify-center text-white font-bold`}>
                                                {user.name?.charAt(0) || 'U'}
                                            </div>
                                            <div>
                                                <p className="font-medium text-gray-800">{user.name}</p>
                                                <p className="text-sm text-gray-500">@{user.username}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-gray-600" dir="ltr">{user.email}</td>
                                    <td className="px-4 py-3">
                                        <span className={`px-2 py-1 rounded-full text-xs font-medium bg-${role?.color}-100 text-${role?.color}-700`}>
                                            {role?.name}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className={`px-2 py-1 rounded-full text-xs font-medium bg-${status?.color}-100 text-${status?.color}-700`}>
                                            {status?.name}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-sm text-gray-600">{formatDateTime(user.last_login)}</td>
                                    <td className="px-4 py-3 text-sm text-gray-600">{user.login_count || 0}</td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-center gap-1">
                                            <button onClick={() => onView(user)} className="p-2 hover:bg-gray-100 rounded-lg" title="عرض">
                                                <FiEye className="w-4 h-4" />
                                            </button>
                                            <button onClick={() => onEdit(user)} className="p-2 hover:bg-blue-100 text-blue-600 rounded-lg" title="تعديل">
                                                <FiEdit2 className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => onToggleStatus(user)}
                                                className={`p-2 rounded-lg ${user.status === 'active' ? 'hover:bg-yellow-100 text-yellow-600' : 'hover:bg-green-100 text-green-600'}`}
                                                title={user.status === 'active' ? 'تعطيل' : 'تفعيل'}
                                            >
                                                {user.status === 'active' ? <FiLock className="w-4 h-4" /> : <FiUnlock className="w-4 h-4" />}
                                            </button>
                                            <button onClick={() => onDelete(user)} className="p-2 hover:bg-red-100 text-red-600 rounded-lg" title="حذف">
                                                <FiTrash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {users.length === 0 && (
                <div className="p-12 text-center">
                    <FiUsers className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">لا يوجد مستخدمين</p>
                </div>
            )}
        </div>
    );
};


// Add User Modal
const AddUserModal = ({ roles, onClose, onSave }) => {
    const [formData, setFormData] = useState({
        name: '', username: '', email: '', phone: '', password: '',
        role: 'user', status: 'active', permissions: [],
        job_title: '', department: '', employee_id: ''
    });
    const [saving, setSaving] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.name || !formData.username || !formData.email || !formData.password) {
            toast.error('يرجى ملء جميع الحقول المطلوبة');
            return;
        }
        
        setSaving(true);
        try {
            const res = await api.post('/users', formData);
            onSave({
                ...formData,
                id: res.data.id,
                created_at: new Date().toISOString(),
                login_count: 0
            });
            toast.success('تم إضافة المستخدم بنجاح');
        } catch (error) {
            toast.error(error.response?.data?.message || 'خطأ في إضافة المستخدم');
        } finally {
            setSaving(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={onClose}
        >
            <motion.div
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.9 }}
                className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
                onClick={e => e.stopPropagation()}
            >
                <div className="p-6 border-b">
                    <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                        <FiUserPlus className="text-blue-600" />
                        إضافة مستخدم جديد
                    </h3>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">الاسم الكامل *</label>
                            <input
                                type="text"
                                value={formData.name}
                                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">اسم المستخدم *</label>
                            <input
                                type="text"
                                value={formData.username}
                                onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))}
                                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                                dir="ltr"
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">البريد الإلكتروني *</label>
                        <input
                            type="email"
                            value={formData.email}
                            onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                            dir="ltr"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">رقم الهاتف</label>
                        <input
                            type="tel"
                            value={formData.phone}
                            onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                            dir="ltr"
                            placeholder="+966501234567"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">كلمة المرور *</label>
                        <input
                            type="password"
                            value={formData.password}
                            onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                            dir="ltr"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">الدور</label>
                        <select
                            value={formData.role}
                            onChange={(e) => setFormData(prev => ({ ...prev, role: e.target.value }))}
                            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                        >
                            {roles.map(r => (
                                <option key={r.id} value={r.id}>{r.name}</option>
                            ))}
                        </select>
                    </div>

                    <div className="flex gap-3 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                        >
                            إلغاء
                        </button>
                        <button
                            type="submit"
                            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                        >
                            إضافة المستخدم
                        </button>
                    </div>
                </form>
            </motion.div>
        </motion.div>
    );
};


// Edit User Modal
const EditUserModal = ({ user, roles, statuses, onClose, onSave }) => {
    const [formData, setFormData] = useState({ ...user });
    const [saving, setSaving] = useState(false);
    const [showPasswordChange, setShowPasswordChange] = useState(false);
    const [newPassword, setNewPassword] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await api.put(`/users/${user.id}`, formData);
            onSave(formData);
            toast.success('تم تحديث المستخدم بنجاح');
        } catch (error) {
            toast.error(error.response?.data?.message || 'خطأ في تحديث المستخدم');
        } finally {
            setSaving(false);
        }
    };
    
    const handleChangePassword = async () => {
        if (!newPassword || newPassword.length < 6) {
            toast.error('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
            return;
        }
        try {
            await api.put(`/users/${user.id}/password`, { password: newPassword });
            toast.success('تم تغيير كلمة المرور بنجاح');
            setShowPasswordChange(false);
            setNewPassword('');
        } catch (error) {
            toast.error(error.response?.data?.message || 'خطأ في تغيير كلمة المرور');
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={onClose}
        >
            <motion.div
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.9 }}
                className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
                onClick={e => e.stopPropagation()}
            >
                <div className="p-6 border-b">
                    <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                        <FiEdit2 className="text-blue-600" />
                        تعديل المستخدم
                    </h3>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">الاسم الكامل</label>
                            <input
                                type="text"
                                value={formData.name}
                                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">اسم المستخدم</label>
                            <input
                                type="text"
                                value={formData.username}
                                onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))}
                                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                                dir="ltr"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">البريد الإلكتروني</label>
                        <input
                            type="email"
                            value={formData.email}
                            onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                            dir="ltr"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">رقم الهاتف</label>
                        <input
                            type="tel"
                            value={formData.phone}
                            onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                            dir="ltr"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">الدور</label>
                            <select
                                value={formData.role}
                                onChange={(e) => setFormData(prev => ({ ...prev, role: e.target.value }))}
                                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                            >
                                {roles.map(r => (
                                    <option key={r.id} value={r.id}>{r.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">الحالة</label>
                            <select
                                value={formData.status}
                                onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value }))}
                                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                            >
                                {statuses.map(s => (
                                    <option key={s.id} value={s.id}>{s.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="flex gap-3 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                        >
                            إلغاء
                        </button>
                        <button
                            type="submit"
                            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                        >
                            حفظ التغييرات
                        </button>
                    </div>
                </form>
            </motion.div>
        </motion.div>
    );
};

// User Profile Modal
const UserProfileModal = ({ user, roles, statuses, onClose }) => {
    const role = roles.find(r => r.id === user.role);
    const status = statuses.find(s => s.id === user.status);

    const formatDate = (date) => {
        if (!date) return '-';
        return new Date(date).toLocaleDateString('ar-SA');
    };

    const formatDateTime = (date) => {
        if (!date) return '-';
        return new Date(date).toLocaleString('ar-SA');
    };

    // Sample activity log
    const activityLog = [
        { id: 1, action: 'تسجيل دخول', date: '2024-01-20T10:30:00', ip: '192.168.1.1' },
        { id: 2, action: 'تعديل مركبة', date: '2024-01-20T11:15:00', details: 'تحديث بيانات المركبة أ ب ج 1234' },
        { id: 3, action: 'إضافة سائق', date: '2024-01-19T14:20:00', details: 'إضافة السائق محمد أحمد' },
        { id: 4, action: 'تسجيل خروج', date: '2024-01-19T17:00:00', ip: '192.168.1.1' }
    ];

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={onClose}
        >
            <motion.div
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.9 }}
                className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className={`h-24 bg-gradient-to-r from-${role?.color}-500 to-${role?.color}-600 relative`}>
                    <button
                        onClick={onClose}
                        className="absolute top-4 left-4 p-2 bg-white/20 hover:bg-white/30 rounded-lg text-white"
                    >
                        <FiX className="w-5 h-5 text-white" />
                    </button>
                </div>

                {/* Avatar */}
                <div className="px-6 -mt-12">
                    <div className={`w-24 h-24 rounded-full bg-gradient-to-br from-${role?.color}-400 to-${role?.color}-600 flex items-center justify-center text-white text-3xl font-bold border-4 border-white shadow-lg`}>
                        {user.avatar ? (
                            <img src={user.avatar} alt={user.name} className="w-full h-full rounded-full object-cover" />
                        ) : (
                            user.name?.charAt(0) || 'U'
                        )}
                    </div>
                </div>

                <div className="p-6">
                    {/* Basic Info */}
                    <div className="mb-6">
                        <h3 className="text-2xl font-bold text-gray-800">{user.name}</h3>
                        <p className="text-gray-500">@{user.username}</p>
                        <div className="flex gap-2 mt-2">
                            <span className={`px-3 py-1 rounded-full text-sm font-medium bg-${role?.color}-100 text-${role?.color}-700`}>
                                {role?.name}
                            </span>
                            <span className={`px-3 py-1 rounded-full text-sm font-medium bg-${status?.color}-100 text-${status?.color}-700`}>
                                {status?.name}
                            </span>
                        </div>
                    </div>

                    {/* Contact Info */}
                    <div className="grid grid-cols-2 gap-4 mb-6">
                        <div className="bg-gray-50 rounded-lg p-4">
                            <div className="flex items-center gap-2 text-gray-500 mb-1">
                                <FiMail className="w-4 h-4" />
                                <span className="text-sm">البريد الإلكتروني</span>
                            </div>
                            <p className="font-medium" dir="ltr">{user.email}</p>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-4">
                            <div className="flex items-center gap-2 text-gray-500 mb-1">
                                <FiPhone className="w-4 h-4" />
                                <span className="text-sm">رقم الهاتف</span>
                            </div>
                            <p className="font-medium" dir="ltr">{user.phone || '-'}</p>
                        </div>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-3 gap-4 mb-6">
                        <div className="bg-blue-50 rounded-lg p-4 text-center">
                            <p className="text-2xl font-bold text-blue-600">{user.login_count || 0}</p>
                            <p className="text-sm text-gray-600">مرات الدخول</p>
                        </div>
                        <div className="bg-green-50 rounded-lg p-4 text-center">
                            <p className="text-sm font-medium text-green-600">{formatDate(user.created_at)}</p>
                            <p className="text-sm text-gray-600">تاريخ الإنشاء</p>
                        </div>
                        <div className="bg-purple-50 rounded-lg p-4 text-center">
                            <p className="text-sm font-medium text-purple-600">{formatDateTime(user.last_login)}</p>
                            <p className="text-sm text-gray-600">آخر دخول</p>
                        </div>
                    </div>

                    {/* Permissions */}
                    <div className="mb-6">
                        <h4 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                            <FiShield className="text-purple-600" />
                            الصلاحيات
                        </h4>
                        <div className="flex flex-wrap gap-2">
                            {(user.permissions || ['vehicles', 'drivers']).map(perm => (
                                <span key={perm} className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm">
                                    {perm === 'all' ? 'جميع الصلاحيات' : perm}
                                </span>
                            ))}
                        </div>
                    </div>

                    {/* Activity Log */}
                    <div>
                        <h4 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                            <FiActivity className="text-blue-600" />
                            سجل النشاطات
                        </h4>
                        <div className="space-y-3 max-h-48 overflow-y-auto">
                            {activityLog.map(log => (
                                <div key={log.id} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                                        <FiActivity className="w-4 h-4 text-blue-600" />
                                    </div>
                                    <div className="flex-1">
                                        <p className="font-medium text-gray-800">{log.action}</p>
                                        {log.details && <p className="text-sm text-gray-500">{log.details}</p>}
                                        <p className="text-xs text-gray-400 mt-1">{formatDateTime(log.date)}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="p-6 border-t flex gap-3 justify-end">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                    >
                        إغلاق
                    </button>
                </div>
            </motion.div>
        </motion.div>
    );
};


// Invite User Modal
const InviteUserModal = ({ roles, onClose, onSend }) => {
    const [formData, setFormData] = useState({
        email: '',
        phone: '',
        name: '',
        role: 'user',
        message: 'مرحباً، تمت دعوتك للانضمام إلى نظام إدارة الأسطول.',
        expires_in: '7'
    });
    const [inviteLink, setInviteLink] = useState('');
    const [sending, setSending] = useState(false);

    const generateLink = () => {
        const link = `https://app.example.com/invite/${Date.now().toString(36)}`;
        setInviteLink(link);
        toast.success('تم إنشاء رابط الدعوة');
    };

    const copyLink = () => {
        navigator.clipboard.writeText(inviteLink);
        toast.success('تم نسخ الرابط');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.email && !formData.phone) {
            toast.error('يرجى إدخال البريد الإلكتروني أو رقم الهاتف');
            return;
        }
        
        setSending(true);
        try {
            await api.post('/users/invite', {
                email: formData.email,
                phone: formData.phone,
                name: formData.name,
                role: formData.role
            });
            onSend(formData);
        } catch (error) {
            toast.error(error.response?.data?.message || 'خطأ في إرسال الدعوة');
        } finally {
            setSending(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={onClose}
        >
            <motion.div
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.9 }}
                className="bg-white rounded-xl shadow-2xl w-full max-w-lg"
                onClick={e => e.stopPropagation()}
            >
                <div className="p-6 border-b">
                    <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                        <FiSend className="text-green-600" />
                        دعوة مستخدم جديد
                    </h3>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">البريد الإلكتروني *</label>
                        <input
                            type="email"
                            value={formData.email}
                            onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                            dir="ltr"
                            placeholder="user@example.com"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">الدور</label>
                        <select
                            value={formData.role}
                            onChange={(e) => setFormData(prev => ({ ...prev, role: e.target.value }))}
                            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                        >
                            {roles.map(r => (
                                <option key={r.id} value={r.id}>{r.name}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">صلاحية الرابط</label>
                        <select
                            value={formData.expires_in}
                            onChange={(e) => setFormData(prev => ({ ...prev, expires_in: e.target.value }))}
                            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                        >
                            <option value="1">يوم واحد</option>
                            <option value="3">3 أيام</option>
                            <option value="7">أسبوع</option>
                            <option value="30">شهر</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">رسالة الدعوة</label>
                        <textarea
                            value={formData.message}
                            onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
                            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                            rows={3}
                        />
                    </div>

                    {/* Generate Link */}
                    <div className="bg-gray-50 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-gray-700">رابط الدعوة</span>
                            <button
                                type="button"
                                onClick={generateLink}
                                className="text-sm text-green-600 hover:text-green-700 flex items-center gap-1"
                            >
                                <FiLink className="w-4 h-4" /> إنشاء رابط
                            </button>
                        </div>
                        {inviteLink && (
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={inviteLink}
                                    readOnly
                                    className="flex-1 px-3 py-2 bg-white border rounded-lg text-sm"
                                    dir="ltr"
                                />
                                <button
                                    type="button"
                                    onClick={copyLink}
                                    className="px-3 py-2 bg-gray-200 rounded-lg hover:bg-gray-300"
                                >
                                    <FiCopy className="w-4 h-4" />
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="flex gap-3 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                        >
                            إلغاء
                        </button>
                        <button
                            type="submit"
                            className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center justify-center gap-2"
                        >
                            <FiSend /> إرسال الدعوة
                        </button>
                    </div>
                </form>
            </motion.div>
        </motion.div>
    );
};

export default AdvancedUsersManager;