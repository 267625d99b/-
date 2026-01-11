import { useSelector, useDispatch } from 'react-redux';
import { useEffect } from 'react';
import { fetchMyPermissions } from '../store/slices/rolesSlice';

/**
 * Hook للتحقق من صلاحيات المستخدم
 * @returns {Object} - دوال وبيانات الصلاحيات
 */
const usePermissions = () => {
  const dispatch = useDispatch();
  const { myPermissions, isAdmin, loading } = useSelector(state => state.roles);
  const { isAuthenticated } = useSelector(state => state.auth);

  // جلب الصلاحيات عند تسجيل الدخول
  useEffect(() => {
    if (isAuthenticated && myPermissions.length === 0 && !isAdmin) {
      dispatch(fetchMyPermissions());
    }
  }, [isAuthenticated, dispatch]);

  /**
   * التحقق من وجود صلاحية معينة
   * @param {string} permission - اسم الصلاحية
   * @returns {boolean}
   */
  const hasPermission = (permission) => {
    if (isAdmin) return true;
    return myPermissions.includes(permission);
  };

  /**
   * التحقق من وجود أي صلاحية من قائمة
   * @param {string[]} permissions - قائمة الصلاحيات
   * @returns {boolean}
   */
  const hasAnyPermission = (permissions) => {
    if (isAdmin) return true;
    return permissions.some(p => myPermissions.includes(p));
  };

  /**
   * التحقق من وجود جميع الصلاحيات
   * @param {string[]} permissions - قائمة الصلاحيات
   * @returns {boolean}
   */
  const hasAllPermissions = (permissions) => {
    if (isAdmin) return true;
    return permissions.every(p => myPermissions.includes(p));
  };

  /**
   * التحقق من صلاحية العرض لموديول معين
   * @param {string} module - اسم الموديول
   * @returns {boolean}
   */
  const canView = (module) => hasPermission(`view_${module}`);

  /**
   * التحقق من صلاحية الإضافة لموديول معين
   * @param {string} module - اسم الموديول
   * @returns {boolean}
   */
  const canCreate = (module) => hasPermission(`create_${module}`);

  /**
   * التحقق من صلاحية التعديل لموديول معين
   * @param {string} module - اسم الموديول
   * @returns {boolean}
   */
  const canEdit = (module) => hasPermission(`edit_${module}`);

  /**
   * التحقق من صلاحية الحذف لموديول معين
   * @param {string} module - اسم الموديول
   * @returns {boolean}
   */
  const canDelete = (module) => hasPermission(`delete_${module}`);

  /**
   * التحقق من صلاحيات CRUD كاملة لموديول
   * @param {string} module - اسم الموديول
   * @returns {Object}
   */
  const getModulePermissions = (module) => ({
    canView: canView(module),
    canCreate: canCreate(module),
    canEdit: canEdit(module),
    canDelete: canDelete(module),
  });

  return {
    permissions: myPermissions,
    isAdmin,
    loading,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    canView,
    canCreate,
    canEdit,
    canDelete,
    getModulePermissions,
  };
};

export default usePermissions;
