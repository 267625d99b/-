import usePermissions from '../../hooks/usePermissions';

/**
 * مكون لحماية العناصر حسب الصلاحيات
 * @param {Object} props
 * @param {string} props.permission - الصلاحية المطلوبة
 * @param {string[]} props.permissions - قائمة الصلاحيات (أي واحدة)
 * @param {string[]} props.allPermissions - قائمة الصلاحيات (جميعها)
 * @param {string} props.module - اسم الموديول للتحقق من view_module
 * @param {React.ReactNode} props.children - المحتوى المحمي
 * @param {React.ReactNode} props.fallback - المحتوى البديل عند عدم وجود صلاحية
 */
const ProtectedComponent = ({ 
  permission, 
  permissions, 
  allPermissions,
  module,
  children, 
  fallback = null 
}) => {
  const { hasPermission, hasAnyPermission, hasAllPermissions, canView, isAdmin } = usePermissions();

  // المدير له كل الصلاحيات
  if (isAdmin) return children;

  // التحقق من صلاحية واحدة
  if (permission && hasPermission(permission)) return children;

  // التحقق من أي صلاحية من القائمة
  if (permissions && hasAnyPermission(permissions)) return children;

  // التحقق من جميع الصلاحيات
  if (allPermissions && hasAllPermissions(allPermissions)) return children;

  // التحقق من صلاحية عرض موديول
  if (module && canView(module)) return children;

  // عرض المحتوى البديل أو لا شيء
  return fallback;
};

/**
 * مكون زر محمي
 */
export const ProtectedButton = ({ 
  permission, 
  module, 
  action = 'view', // view, create, edit, delete
  children, 
  ...props 
}) => {
  const { hasPermission, isAdmin } = usePermissions();
  
  const requiredPermission = permission || `${action}_${module}`;
  
  if (!isAdmin && !hasPermission(requiredPermission)) {
    return null;
  }

  return <button {...props}>{children}</button>;
};

/**
 * مكون رابط محمي
 */
export const ProtectedLink = ({ 
  permission, 
  module,
  children, 
  fallback = null,
  ...props 
}) => {
  const { hasPermission, canView, isAdmin } = usePermissions();
  
  if (isAdmin) return <a {...props}>{children}</a>;
  
  if (permission && hasPermission(permission)) return <a {...props}>{children}</a>;
  if (module && canView(module)) return <a {...props}>{children}</a>;

  return fallback;
};

export default ProtectedComponent;
