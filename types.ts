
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
  createdAt?: string;
}

// Une ligne par échéance : SUCCESS = payée, PENDING = à payer, FAILED = impayée après relances
export interface Transaction {
  id: string;
  reference: string;
  customerId: string;
  customerName: string;
  amount: number;
  // Déjà versé sur cette échéance (paiement en plusieurs fois ou en espèces partiel)
  amountPaid: number;
  currency: string;
  status: PaymentStatus;
  provider: 'wave' | 'om' | 'cash';
  createdAt: string;
  dueAt?: string;
  overdue?: boolean;
  description: string;
  receipts: Receipt[];
}

// Reçu d'un versement, consultable sur /recu/<token>. `cancelled` : encaissement en espèces annulé
export interface Receipt {
  id: string;
  reference: string;
  amount: number;
  channel: 'wave' | 'om' | 'cash';
  token: string | null;
  paidAt: string;
  recordedBy: string | null;
  cancelled: { at: string; by: string | null; reason: string | null } | null;
}

// Plan de paiement (appelé « abonnement » dans l'interface)
export interface Subscription {
  id: string;
  title: string;
  amount: number;
  frequency: Frequency;
  status: 'active' | 'paused' | 'cancelled';
  nextBillingDate: string;
  channel: 'wave' | 'om';
  allowInstallments?: boolean;
  progress: number;
  customerCount?: number;
  suspendedCount?: number;
}

// Lien de paiement personnel d'un membre inscrit à un plan
export interface PlanLink {
  subscriptionId: string;
  customerName: string;
  phone: string;
  status: string;
  link: string;
  message: string;
  waLink: string;
}

// Message WhatsApp préparé par le cycle automatique, à envoyer par le marchand.
// TO_SEND : préparé ; OPENED : ouvert dans WhatsApp, envoi à confirmer (l'envoi déclaré le retire de la liste)
export interface OutboundMessage {
  id: string;
  kind: string;
  status: 'TO_SEND' | 'OPENED';
  openedAt?: string | null;
  customerName: string;
  body: string;
  waLink: string;
  createdAt: string;
}

export interface MerchantSettings {
  businessName: string;
  email: string;
  phone: string;
  address: string;
  website: string;
  logo: string;
}

export interface PaymentConfig {
  mode: 'simulation' | 'live';
  waveConfigured: boolean;
  webhookUrl: string;
}

export interface MerchantNotification {
  id: string;
  type: string;
  title: string;
  desc: string;
  time: string;
  status: 'success' | 'error' | 'info' | 'neutral';
  read: boolean;
}

// Added RoleDefinition interface to resolve "Module '"../types"' has no exported member 'RoleDefinition'" error in AdminPanel.tsx
export interface RoleDefinition {
  id: string;
  name: string;
  description: string;
  permissions: Permission[];
  isSystem: boolean;
}
