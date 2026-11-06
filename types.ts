
export enum Role {
  ADMIN = 'ADMIN',
  MERCHANT = 'MERCHANT'
}

export enum Permission {
  VIEW_DASHBOARD = 'view_dashboard',
  MANAGE_CUSTOMERS = 'manage_customers',
  MANAGE_SCHEDULES = 'manage_schedules',
  VIEW_REPORTS = 'view_reports',
  MANAGE_API_KEYS = 'manage_api_keys',
  MANAGE_TEAM = 'manage_team',
  SYSTEM_ADMIN = 'system_admin'
}

export enum Frequency {
  ONE_TIME = 'one_time',
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
  QUARTERLY = 'quarterly',
  YEARLY = 'yearly',
  CUSTOM = 'custom'
}

export enum IntervalUnit {
  DAY = 'day',
  WEEK = 'week',
  MONTH = 'month'
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED'
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  permissions: Permission[];
  roleName?: string;
  businessName?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  status: 'active' | 'inactive';
  merchantId: string;
}

export interface Transaction {
  id: string;
  reference: string;
  customerId: string;
  customerName: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  provider: 'wave' | 'om';
  createdAt: string;
  description: string;
}

export interface Subscription {
  id: string;
  title: string;
  amount: number;
  frequency: Frequency;
  status: 'active' | 'paused' | 'cancelled';
  nextBillingDate: string;
  channel: 'wave' | 'om';
  progress: number;
  customerCount?: number;
}

// Added RoleDefinition interface to resolve "Module '"../types"' has no exported member 'RoleDefinition'" error in AdminPanel.tsx
export interface RoleDefinition {
  id: string;
  name: string;
  description: string;
  permissions: Permission[];
  isSystem: boolean;
}
