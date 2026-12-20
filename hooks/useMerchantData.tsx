import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import type {
  Customer,
  MerchantNotification,
  MerchantSettings,
  OutboundMessage,
  PaymentConfig,
  PlanLink,
  Subscription,
  Transaction,
} from '../types';

// Données de l'espace marchand, chargées depuis l'API et partagées par toutes les pages.
// Chaque action appelle le serveur puis recharge la vue d'ensemble : l'écran reflète toujours la base.

export const DEFAULT_SETTINGS: MerchantSettings = { businessName: '', email: '', phone: '', address: '', website: '', logo: '' };

interface Overview {
  settings: MerchantSettings;
  payment: PaymentConfig;
  members: Customer[];
  subscriptions: Subscription[];
  transactions: Transaction[];
  notifications: MerchantNotification[];
  messages: OutboundMessage[];
}

const EMPTY: Overview = {
  settings: DEFAULT_SETTINGS,
  payment: { mode: 'simulation', waveConfigured: false, webhookUrl: '' },
  members: [],
  subscriptions: [],
  transactions: [],
  notifications: [],
  messages: [],
};

export interface NewPlan {
  title: string;
  amount: number;
  frequency: string;
  intervalUnit?: string;
  intervalValue?: number;
  channel: 'wave' | 'om';
  allowInstallments?: boolean;
  startDate?: string;
  endDate?: string;
  customerIds: string[];
}

// Résultat d'un encaissement en espèces : le reçu WhatsApp est prêt à être envoyé
export interface CashPayment {
  reference: string;
  receiptUrl: string;
  receiptMessage: { id: string; waLink: string } | null;
  remaining: number;
  fullyPaid: boolean;
}

export interface Reminder {
  invoiceId: string;
  customerName: string;
  amount: number;
  waLink: string;
}

function useMerchantDataSource(enabled: boolean) {
  const [data, setData] = useState<Overview>(EMPTY);
  const [isLoading, setIsLoading] = useState(enabled);
  const [loadError, setLoadError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setData(await api<Overview>('/merchant/overview'));
      setLoadError(null);
    } catch (e: any) {
      setLoadError(e.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    refresh();
    // Les paiements arrivent par notification serveur : rafraîchissement régulier de l'écran
    const timer = setInterval(refresh, 15_000);
    return () => clearInterval(timer);
  }, [enabled, refresh]);

  // Exécute une action puis recharge les données
  const run = <T,>(fn: () => Promise<T>) => async () => {
    const result = await fn();
    await refresh();
    return result;
  };

  return {
    ...data,
    isLoading,
    loadError,
    refresh,
    addMember: (m: { name: string; phone: string; email?: string }) => run(() => api<Customer>('/merchant/customers', { method: 'POST', body: m }))(),
    importMembers: (rows: { name: string; phone: string; email?: string }[]) =>
      run(() => api<{ imported: number }>('/merchant/customers/bulk', { method: 'POST', body: { customers: rows } }))(),
    updateMember: (id: string, m: Partial<Customer>) =>
      run(() => api<Customer>(`/merchant/customers/${id}`, { method: 'PATCH', body: { name: m.name, phone: m.phone, email: m.email ?? '' } }))(),
    toggleMemberStatus: (id: string) => run(() => api<Customer>(`/merchant/customers/${id}/toggle`, { method: 'POST' }))(),
    addSubscription: (p: NewPlan) => run(() => api<{ plan: any; links: PlanLink[] }>('/merchant/plans', { method: 'POST', body: p }))(),
    updateSubscription: (id: string, p: { title?: string; amount?: number; channel?: 'wave' | 'om'; allowInstallments?: boolean; customerIds?: string[] }) =>
      run(() => api<{ plan: any; links: PlanLink[] }>(`/merchant/plans/${id}`, { method: 'PATCH', body: p }))(),
    toggleSubscriptionStatus: (id: string) => run(() => api(`/merchant/plans/${id}/toggle`, { method: 'POST' }))(),
    getPlanLinks: (id: string) => api<{ links: PlanLink[] }>(`/merchant/plans/${id}/links`).then((r) => r.links),
    recordCashPayment: (invoiceId: string, p: { amount: number; note?: string }) =>
      run(() => api<CashPayment>(`/merchant/invoices/${invoiceId}/cash`, { method: 'POST', body: p }))(),
    cancelCashPayment: (paymentId: string, reason: string) =>
      run(() => api<{ reference: string; remaining: number; reopened: boolean }>(`/merchant/payments/${paymentId}/cancel`, { method: 'POST', body: { reason } }))(),
    relancerPayment: (invoiceId: string) => run(() => api<Reminder>(`/merchant/invoices/${invoiceId}/remind`, { method: 'POST' }))(),
    bulkRelancerPayments: () => run(() => api<{ reminders: Reminder[] }>('/merchant/invoices/remind-overdue', { method: 'POST' }).then((r) => r.reminders))(),
    markMessageOpened: (id: string) => run(() => api(`/merchant/messages/${id}/opened`, { method: 'POST' }))(),
    markMessageSent: (id: string) => run(() => api(`/merchant/messages/${id}/sent`, { method: 'POST' }))(),
    markAllNotificationsRead: () => run(() => api('/merchant/notifications/read-all', { method: 'POST' }))(),
    updateSettings: (s: Partial<MerchantSettings> & { waveApiKey?: string; waveWebhookSecret?: string }) =>
      run(() => api('/merchant/settings', { method: 'PATCH', body: s }))(),
  };
}

type MerchantData = ReturnType<typeof useMerchantDataSource>;
const MerchantDataContext = createContext<MerchantData | null>(null);

// `enabled` est faux pour un administrateur : il n'a pas d'espace marchand à charger
export const MerchantDataProvider: React.FC<{ enabled: boolean; children: React.ReactNode }> = ({ enabled, children }) => (
  <MerchantDataContext.Provider value={useMerchantDataSource(enabled)}>{children}</MerchantDataContext.Provider>
);

export function useMerchantData(): MerchantData {
  const ctx = useContext(MerchantDataContext);
  if (!ctx) throw new Error('useMerchantData doit être utilisé dans MerchantDataProvider');
  return ctx;
}
