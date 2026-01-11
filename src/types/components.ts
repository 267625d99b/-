/**
 * أنواع المكونات (Components)
 */

import { ReactNode, CSSProperties } from 'react';

// ==================== المكونات العامة ====================

// زر
export interface ButtonProps {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'warning' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  icon?: ReactNode;
  iconPosition?: 'left' | 'right';
  type?: 'button' | 'submit' | 'reset';
  className?: string;
  style?: CSSProperties;
  onClick?: () => void;
}

// حقل إدخال
export interface InputProps {
  label?: string;
  name: string;
  type?: 'text' | 'email' | 'password' | 'number' | 'tel' | 'date' | 'textarea';
  value?: string | number;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  error?: string;
  hint?: string;
  icon?: ReactNode;
  className?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
}

// Modal
export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  showCloseButton?: boolean;
  closeOnOverlayClick?: boolean;
  footer?: ReactNode;
  className?: string;
}

// بطاقة
export interface CardProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  icon?: ReactNode;
  actions?: ReactNode;
  className?: string;
  style?: CSSProperties;
  onClick?: () => void;
  hoverable?: boolean;
}

// جدول
export interface TableColumn<T = unknown> {
  key: string;
  title: string;
  dataIndex?: keyof T;
  width?: string | number;
  align?: 'left' | 'center' | 'right';
  sortable?: boolean;
  render?: (value: unknown, record: T, index: number) => ReactNode;
}

export interface TableProps<T = unknown> {
  columns: TableColumn<T>[];
  data: T[];
  loading?: boolean;
  emptyText?: string;
  rowKey?: keyof T | ((record: T) => string | number);
  onRowClick?: (record: T) => void;
  selectedRows?: (string | number)[];
  onSelectionChange?: (selectedKeys: (string | number)[]) => void;
  pagination?: {
    current: number;
    pageSize: number;
    total: number;
    onChange: (page: number, pageSize: number) => void;
  };
}

// ترقيم الصفحات
export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  itemsPerPage?: number;
  totalItems?: number;
  showInfo?: boolean;
}

// ==================== مكونات النماذج ====================

// نموذج السائق
export interface DriverFormData {
  name: string;
  phone: string;
  email?: string;
  national_id: string;
  national_id_expiry?: string;
  license_number: string;
  license_expiry?: string;
  birth_date?: string;
  address?: string;
  city?: string;
  nationality?: string;
  blood_type?: string;
  status?: 'active' | 'inactive' | 'suspended';
  join_date?: string;
  avatar?: string;
  notes?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relation?: string;
}

// نموذج المركبة
export interface VehicleFormData {
  plate_number: string;
  brand: string;
  model: string;
  year: number;
  color?: string;
  type?: string;
  status?: 'active' | 'inactive' | 'maintenance' | 'sold';
  mileage?: number;
  vin?: string;
  fuel_type?: 'petrol' | 'diesel' | 'hybrid' | 'electric';
  engine_size?: string;
  transmission?: 'automatic' | 'manual';
  seats?: number;
  purchase_date?: string;
  purchase_price?: number;
  image?: string;
  notes?: string;
}

// نموذج الدفعة
export interface PaymentFormData {
  driver_id: number;
  vehicle_id?: number;
  amount: number;
  payment_date: string;
  due_date?: string;
  status?: 'pending' | 'paid' | 'overdue' | 'cancelled';
  payment_type: 'rent' | 'installment' | 'fine' | 'other';
  payment_method?: 'cash' | 'bank_transfer' | 'check' | 'card';
  reference_number?: string;
  notes?: string;
}

// ==================== مكونات الإحصائيات ====================

export interface StatsCardProps {
  title: string;
  value: string | number;
  icon?: ReactNode;
  trend?: {
    value: number;
    direction: 'up' | 'down';
    label?: string;
  };
  color?: 'primary' | 'success' | 'warning' | 'danger' | 'info';
  loading?: boolean;
  onClick?: () => void;
}

// ==================== مكونات التنبيهات ====================

export interface ToastProps {
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  duration?: number;
  onClose?: () => void;
}

export interface AlertProps {
  type: 'success' | 'error' | 'warning' | 'info';
  title?: string;
  message: string;
  closable?: boolean;
  onClose?: () => void;
  action?: {
    label: string;
    onClick: () => void;
  };
}
