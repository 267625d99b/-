/**
 * أنواع TypeScript الأساسية لنظام إدارة السائقين والمركبات
 */

// ==================== المستخدمين ====================
export interface User {
  id: number;
  username: string;
  email: string;
  name: string;
  role: 'admin' | 'manager' | 'user' | 'viewer';
  avatar?: string;
  totp_enabled?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}

// ==================== السائقين ====================
export interface Driver {
  id: number;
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
  status: 'active' | 'inactive' | 'suspended';
  join_date?: string;
  avatar?: string;
  notes?: string;
  vehicle_id?: number;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relation?: string;
  assigned_vehicle_plate?: string;
  assigned_vehicle_brand?: string;
  assigned_vehicle_model?: string;
  created_at?: string;
  updated_at?: string;
}

// ==================== المركبات ====================
export interface Vehicle {
  id: number;
  plate_number: string;
  brand: string;
  model: string;
  year: number;
  color?: string;
  type?: string;
  status: 'active' | 'inactive' | 'maintenance' | 'sold';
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
  assigned_driver?: number;
  assigned_driver_name?: string;
  assigned_driver_phone?: string;
  created_at?: string;
  updated_at?: string;
}

// ==================== المدفوعات ====================
export interface Payment {
  id: number;
  driver_id: number;
  vehicle_id?: number;
  amount: number;
  payment_date: string;
  due_date?: string;
  status: 'pending' | 'paid' | 'overdue' | 'cancelled';
  payment_type: 'rent' | 'installment' | 'fine' | 'other';
  payment_method?: 'cash' | 'bank_transfer' | 'check' | 'card';
  reference_number?: string;
  notes?: string;
  driver_name?: string;
  plate_number?: string;
  created_at?: string;
  updated_at?: string;
}

// ==================== التأمين ====================
export interface Insurance {
  id: number;
  vehicle_id: number;
  policy_number: string;
  insurance_company: string;
  insurance_type: 'comprehensive' | 'third_party' | 'basic';
  start_date: string;
  expiry_date: string;
  premium_amount: number;
  coverage_details?: string;
  status: 'active' | 'expired' | 'cancelled';
  notes?: string;
  plate_number?: string;
  make?: string;
  model?: string;
  computed_status?: 'active' | 'warning' | 'urgent' | 'expired';
  days_until_expiry?: number;
  created_at?: string;
  updated_at?: string;
}

// ==================== الرخص ====================
export interface License {
  id: number;
  vehicle_id?: number;
  driver_id?: number;
  license_type: string;
  license_number: string;
  issue_date?: string;
  expiry_date: string;
  status: 'active' | 'expired' | 'suspended';
  category: 'vehicle' | 'driver';
  plate_number?: string;
  brand?: string;
  model?: string;
  driver_name?: string;
  computed_status?: 'active' | 'warning' | 'urgent' | 'expired';
  days_until_expiry?: number;
  created_at?: string;
  updated_at?: string;
}

// ==================== الصيانة ====================
export interface Maintenance {
  id: number;
  vehicle_id: number;
  type: string;
  description?: string;
  cost: number;
  maintenance_date: string;
  next_maintenance_date?: string;
  mileage_at_service?: number;
  service_provider?: string;
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  notes?: string;
  plate_number?: string;
  brand?: string;
  model?: string;
  created_at?: string;
  updated_at?: string;
}

// ==================== العقود ====================
export interface Contract {
  id: number;
  driver_id: number;
  vehicle_id?: number;
  contract_number?: string;
  start_date: string;
  end_date: string;
  monthly_rent: number;
  deposit_amount?: number;
  status: 'active' | 'expired' | 'terminated' | 'pending';
  terms?: string;
  notes?: string;
  driver_name?: string;
  plate_number?: string;
  created_at?: string;
  updated_at?: string;
}

// ==================== الحوادث ====================
export interface Accident {
  id: number;
  vehicle_id: number;
  driver_id?: number;
  accident_date: string;
  location?: string;
  description?: string;
  damage_description?: string;
  estimated_cost?: number;
  actual_cost?: number;
  insurance_claim?: boolean;
  claim_number?: string;
  status: 'reported' | 'under_investigation' | 'resolved' | 'closed';
  fault_party?: 'driver' | 'other' | 'unknown';
  police_report_number?: string;
  notes?: string;
  plate_number?: string;
  driver_name?: string;
  created_at?: string;
  updated_at?: string;
}

// ==================== الإشعارات ====================
export interface Notification {
  id: number;
  user_id?: number;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
  category?: 'insurance' | 'license' | 'payment' | 'maintenance' | 'contract' | 'summary';
  entity_type?: string;
  entity_id?: number;
  priority?: 0 | 1 | 2;
  is_read: boolean;
  link?: string;
  created_at?: string;
}

// ==================== المصروفات ====================
export interface Expense {
  id: number;
  vehicle_id?: number;
  driver_id?: number;
  category: string;
  amount: number;
  expense_date: string;
  description?: string;
  receipt_number?: string;
  payment_method?: string;
  notes?: string;
  plate_number?: string;
  driver_name?: string;
  created_at?: string;
  updated_at?: string;
}

// ==================== الديون ====================
export interface Debt {
  id: number;
  driver_id: number;
  amount: number;
  remaining_amount: number;
  reason?: string;
  due_date?: string;
  status: 'pending' | 'partial' | 'paid';
  notes?: string;
  driver_name?: string;
  created_at?: string;
  updated_at?: string;
}
