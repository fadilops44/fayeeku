
import React, { useState, useMemo, useEffect } from 'react';
import { api } from '../services/api';
import { Pagination } from '../components/ui';
import { usePagination } from '../hooks/usePagination';

// Journal d'audit du marchand : chaque action (connexion, paiement, relance, modification) y est tracée.

interface AuditLog {
  id: string;
  actor: string;
  action: string;
  entity: string;
  metadata: Record<string, any> | null;
  createdAt: string;
}

interface ActivityLog {
  id: string;
  type: 'PAYMENT' | 'CUSTOMER' | 'SECURITY' | 'SYSTEM';
  event: string;
  details: string;
  user: string;
  time: string;
  status: 'SUCCESS' | 'FAILED' | 'INFO' | 'WARNING';
  amount?: number;
}

// Libellé, catégorie et couleur de chaque action enregistrée par le serveur
const ACTIONS: Record<string, [string, ActivityLog['type'], ActivityLog['status']]> = {
  PAYMENT_STARTED: ['Paiement initié', 'PAYMENT', 'INFO'],
  PAYMENT_SUCCEEDED: ['Paiement reçu', 'PAYMENT', 'SUCCESS'],
  PAYMENT_FAILED: ['Paiement refusé', 'PAYMENT', 'FAILED'],
  CASH_PAYMENT_RECORDED: ['Paiement en espèces', 'PAYMENT', 'SUCCESS'],
  CASH_PAYMENT_CANCELLED: ['Encaissement annulé', 'PAYMENT', 'WARNING'],
  REMINDER_MANUAL: ['Relance ouverte dans WhatsApp', 'PAYMENT', 'INFO'],
  MESSAGE_SENT_DECLARED: ['Envoi de message déclaré', 'PAYMENT', 'INFO'],
  REMINDER_BULK: ['Relance groupée', 'PAYMENT', 'INFO'],
  SUBSCRIPTION_SUSPENDED: ['Inscription suspendue', 'PAYMENT', 'FAILED'],
  CUSTOMER_CREATED: ['Membre ajouté', 'CUSTOMER', 'INFO'],
  CUSTOMERS_IMPORTED: ['Import de membres', 'CUSTOMER', 'INFO'],
  CUSTOMER_UPDATED: ['Membre modifié', 'CUSTOMER', 'INFO'],
  CUSTOMER_ACTIVATED: ['Membre réactivé', 'CUSTOMER', 'INFO'],
  CUSTOMER_DEACTIVATED: ['Membre désactivé', 'CUSTOMER', 'WARNING'],
  PLAN_CREATED: ['Plan créé', 'SYSTEM', 'SUCCESS'],
  PLAN_UPDATED: ['Plan modifié', 'SYSTEM', 'INFO'],
  PLAN_PAUSED: ['Plan mis en pause', 'SYSTEM', 'WARNING'],
  PLAN_RESUMED: ['Plan réactivé', 'SYSTEM', 'INFO'],
  LOGIN: ['Connexion', 'SECURITY', 'INFO'],
  PASSWORD_CHANGED: ['Mot de passe modifié', 'SECURITY', 'WARNING'],
  SETTINGS_UPDATED: ['Paramètres modifiés', 'SECURITY', 'WARNING'],
  ACCOUNT_CREATED: ['Compte créé', 'SECURITY', 'SUCCESS'],
  MERCHANT_SUSPENDED: ['Compte suspendu par la plateforme', 'SECURITY', 'FAILED'],
  MERCHANT_REACTIVATED: ['Compte réactivé par la plateforme', 'SECURITY', 'INFO'],
};

function describe(log: AuditLog): string {
  const m = log.metadata ?? {};
  if (log.action === 'SETTINGS_UPDATED') return m.waveKeysChanged ? 'Clés Wave modifiées' : `Champs : ${(m.fields ?? []).join(', ')}`;
  if (log.action === 'CASH_PAYMENT_CANCELLED') return `${m.reference ?? ''} — motif : ${m.reason ?? 'non précisé'}`;
  if (log.action === 'MESSAGE_SENT_DECLARED') return `Message « ${m.kind ?? ''} » déclaré envoyé par le gérant`;
  if (log.action === 'PAYMENT_FAILED') return `${m.reference ?? ''} — ${m.reason ?? 'refusé'}`;
  if (log.action === 'PAYMENT_STARTED') return `${m.reference ?? ''} via ${m.channel === 'om' ? 'Orange Money' : 'Wave'}${m.provider === 'simulator' ? ' (simulé)' : ''}`;
  if (m.title) return String(m.title);
  if (m.name) return String(m.name);
  if (m.count !== undefined) return `${m.count} élément(s)`;
  return [m.reference, m.invoice].filter(Boolean).join(' • ') || log.entity;
}

const toActivity = (log: AuditLog): ActivityLog => {
  const [event, type, status] = ACTIONS[log.action] ?? [log.action, 'SYSTEM', 'INFO'];
  return {
    id: log.id,
    type,
    event,
    details: describe(log),
    user: log.actor === 'SYSTEM' ? 'Système' : log.actor === 'WEBHOOK' ? 'Opérateur' : log.actor === 'CLIENT' ? 'Membre' : log.actor,
    time: new Date(log.createdAt).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
    status,
    amount: log.metadata?.amount,
  };
};

export const History: React.FC = () => {
  const [filter, setFilter] = useState<'ALL' | ActivityLog['type']>('ALL');
  const [search, setSearch] = useState('');
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<{ logs: AuditLog[] }>('/merchant/history')
      .then(r => setLogs(r.logs.map(toActivity)))
      .finally(() => setLoading(false));
  }, []);

  const filteredHistory = useMemo(() => {
    return logs.filter(log => {
      const matchesFilter = filter === 'ALL' || log.type === filter;
      const matchesSearch = log.event.toLowerCase().includes(search.toLowerCase()) ||
                           log.details.toLowerCase().includes(search.toLowerCase());
      return matchesFilter && matchesSearch;
    });
  }, [filter, search, logs]);
  const { pageItems, pagination } = usePagination(filteredHistory, 10, `${filter}|${search}`);

  const exportCsv = () => {
    const cell = (v: unknown) => { const s = String(v ?? ''); return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const rows = [['Date', 'Événement', 'Origine', 'Détails', 'Montant'], ...filteredHistory.map(l => [l.time, l.event, l.user, l.details, l.amount ?? ''])];
    const blob = new Blob(['\uFEFF' + rows.map(r => r.map(cell).join(';')).join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `historique_fayeeku_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Search & Global Filters */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div className="relative w-full lg:w-[450px]">
          <input 
            type="text" 
            placeholder="Rechercher dans l'historique..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-14 pr-6 py-5 bg-white border-2 border-slate-100 rounded-3xl focus:border-blue-600 outline-none font-bold text-slate-700 shadow-sm transition-all"
          />
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6 absolute left-5 top-1/2 -translate-y-1/2 text-slate-300">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
        </div>
        
        <div className="flex flex-wrap gap-2 p-1.5 bg-white border border-slate-100 rounded-2xl shadow-sm overflow-x-auto w-full lg:w-auto">
          {(['ALL', 'PAYMENT', 'CUSTOMER', 'SECURITY', 'SYSTEM'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={`px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${
                filter === t ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-50'
              }`}
            >
              {t === 'ALL' ? 'Tout' : t === 'PAYMENT' ? 'Paiements' : t === 'CUSTOMER' ? 'Clients' : t === 'SECURITY' ? 'Sécurité' : 'Système'}
            </button>
          ))}
        </div>
      </div>

      {/* History Table/List */}
      <div className="bg-white rounded-[3rem] border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-8 border-b border-slate-50 flex justify-between items-center bg-slate-50/30">
           <h3 className="font-black text-slate-900 uppercase tracking-widest text-xs">Journal d'Audit & Flux Financiers</h3>
           <button onClick={exportCsv} disabled={filteredHistory.length === 0} className="flex items-center gap-2 px-6 py-3 bg-white border-2 border-slate-200 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-900 hover:text-white hover:border-slate-900 transition-all">
             <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
               <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
             </svg>
             Exporter CSV
           </button>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] bg-slate-50/50">
                <th className="px-10 py-6">Événement & Date</th>
                <th className="px-10 py-6">Utilisateur / Origine</th>
                <th className="px-10 py-6">Détails de l'opération</th>
                <th className="px-10 py-6 text-right">Montant / Impact</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {pageItems.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/80 transition-all group">
                  <td className="px-10 py-8">
                    <div className="flex items-center gap-4">
                       <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 ${
                         log.status === 'SUCCESS' ? 'bg-emerald-100 text-emerald-600' :
                         log.status === 'FAILED' ? 'bg-rose-100 text-rose-600' :
                         log.status === 'WARNING' ? 'bg-amber-100 text-amber-600' : 'bg-blue-100 text-blue-600'
                       }`}>
                         {log.type === 'PAYMENT' ? 'FC' : log.type === 'CUSTOMER' ? 'CL' : log.type === 'SECURITY' ? 'SH' : 'SY'}
                       </div>
                       <div>
                         <span className="font-black text-slate-900 block group-hover:text-blue-600 transition-colors">{log.event}</span>
                         <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{log.time}</span>
                       </div>
                    </div>
                  </td>
                  <td className="px-10 py-8">
                    <span className="text-xs font-black text-slate-600 bg-slate-100 px-3 py-1 rounded-lg uppercase tracking-wider">{log.user}</span>
                  </td>
                  <td className="px-10 py-8">
                    <p className="text-sm font-medium text-slate-500 leading-relaxed max-w-md">{log.details}</p>
                  </td>
                  <td className="px-10 py-8 text-right">
                    {log.amount ? (
                      <span className={`text-lg font-black ${log.status === 'SUCCESS' ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {log.amount.toLocaleString('fr-FR')} <span className="text-[10px] text-slate-400 uppercase">FCFA</span>
                      </span>
                    ) : (
                      <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest italic">—</span>
                    )}
                  </td>
                </tr>
              ))}
              {filteredHistory.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-10 py-20 text-center">
                    <div className="flex flex-col items-center gap-4">
                       <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-200 text-3xl">📭</div>
                       <p className="text-slate-400 font-bold">{loading ? 'Chargement…' : 'Aucune activité correspondant à vos critères.'}</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination {...pagination} className="border-t border-slate-50 px-10" />
      </div>

      <p className="text-center text-[11px] text-slate-400">Seules les 300 dernières actions sont chargées.</p>
    </div>
  );
};
