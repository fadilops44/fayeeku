import React, { useEffect, useMemo, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { BarChart3, Users, Zap, Gem, Search, Download, Slash, ShieldCheck, Settings, Activity, CheckCircle2, Clock } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { api, errorMessage } from '../services/api';
import { Toast, Pagination } from '../components/ui';
import { usePagination } from '../hooks/usePagination';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Merchant {
  id: string;
  name: string;
  email: string;
  status: 'verified' | 'suspended';
  volume: number;
  joinedAt: string;
  customers: number;
  plans: number;
  waveConfigured: boolean;
}

interface Overview {
  stats: { gmv: number; activeMerchants: number; totalMerchants: number; successRate: number | null; platformRevenue: number };
  volume: { name: string; value: number }[];
  merchants: Merchant[];
  paymentMode: 'simulation' | 'live';
  timeTravel: boolean;
}

interface CycleReport {
  now: string;
  invoicesCreated: number;
  remindersPrepared: number;
  subscriptionsSuspended: number;
}

const ROLES = [
  {
    name: 'Gérant (marchand)',
    description: 'Compte créé à l’inscription d’une entreprise. Accès limité aux données de sa propre entreprise : le serveur filtre chaque requête par son identifiant marchand.',
    rights: ['Tableau de bord', 'Membres', 'Plans et liens de paiement', 'Relances', 'Rapports et export', 'Paramètres et clés Wave'],
  },
  {
    name: 'Administrateur plateforme',
    description: 'Exploitant de Fayeeku. Ne voit pas le détail des membres des marchands, seulement des agrégats.',
    rights: ['Statistiques globales', 'Suspension / réactivation d’un marchand', 'Déclenchement du cycle de facturation'],
  },
];

const fcfa = (n: number) => n.toLocaleString('fr-FR');

export const AdminPanel: React.FC<{ initialTab?: 'hub' | 'merchants' | 'roles' | 'system' }> = ({ initialTab = 'hub' }) => {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [data, setData] = useState<Overview | null>(null);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [cycleDate, setCycleDate] = useState('');
  const [cycleRunning, setCycleRunning] = useState(false);
  const [lastCycle, setLastCycle] = useState<CycleReport | null>(null);

  useEffect(() => setActiveTab(initialTab), [initialTab]);

  const load = () => api<Overview>('/admin/overview').then(setData).catch((e) => setToast({ message: errorMessage(e), type: 'error' }));
  useEffect(() => { load(); }, []);

  const merchants = useMemo(
    () => (data?.merchants ?? []).filter(m => `${m.name} ${m.email}`.toLowerCase().includes(search.toLowerCase())),
    [data, search],
  );
  const { pageItems: pageMerchants, pagination } = usePagination(merchants, 10, search);

  const toggleMerchant = async (m: Merchant) => {
    try {
      await api(`/admin/merchants/${m.id}/toggle`, { method: 'POST' });
      setToast({ message: m.status === 'verified' ? `${m.name} suspendu` : `${m.name} réactivé`, type: 'success' });
      load();
    } catch (e) {
      setToast({ message: errorMessage(e), type: 'error' });
    }
  };

  const runCycle = async () => {
    setCycleRunning(true);
    try {
      const body = cycleDate ? { now: new Date(cycleDate).toISOString() } : {};
      setLastCycle(await api<CycleReport>('/admin/cycle', { method: 'POST', body }));
      load();
    } catch (e) {
      setToast({ message: errorMessage(e), type: 'error' });
    } finally {
      setCycleRunning(false);
    }
  };

  const exportMerchants = () => {
    const rows = [['Marchand', 'Email', 'Statut', 'Membres', 'Plans', 'Volume encaissé (FCFA)', 'Inscription'], ...merchants.map(m => [m.name, m.email, m.status === 'verified' ? 'Actif' : 'Suspendu', m.customers, m.plans, m.volume, m.joinedAt])];
    const csv = '﻿' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `marchands_fayeeku_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const stats = data?.stats;

  return (
    <div className="space-y-8 pb-20 animate-in fade-in duration-700">
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tight">Console Propriétaire</h2>
          <p className="text-slate-400 font-bold text-[10px] uppercase tracking-[0.2em] mt-2 flex items-center gap-2">
            <Activity className="w-3 h-3 text-emerald-500" />
            Gestion globale de l'écosystème FAYEEKU {data && `• paiements : ${data.paymentMode === 'live' ? 'réels' : 'simulation'}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 bg-white p-2 rounded-[1.5rem] border border-slate-100 shadow-sm">
          {[
            { id: 'hub', label: 'Vue d’ensemble', icon: BarChart3 },
            { id: 'merchants', label: 'Marchands', icon: Users },
            { id: 'roles', label: 'Rôles', icon: ShieldCheck },
            { id: 'system', label: 'Système', icon: Settings },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "px-5 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2.5",
                activeTab === tab.id
                  ? "bg-slate-900 text-white shadow-xl shadow-slate-200"
                  : "text-slate-400 hover:text-slate-600 hover:bg-slate-50"
              )}
            >
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'hub' && (
        <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-700">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { label: 'Volume encaissé (total)', value: stats ? fcfa(stats.gmv) : '…', unit: 'CFA', icon: BarChart3, tone: 'bg-blue-50 text-blue-600' },
              { label: 'Marchands actifs', value: stats ? `${stats.activeMerchants}/${stats.totalMerchants}` : '…', unit: '', icon: Users, tone: 'bg-emerald-50 text-emerald-600' },
              { label: 'Taux de succès des paiements', value: stats?.successRate != null ? String(stats.successRate) : '—', unit: '%', icon: Zap, tone: 'bg-amber-50 text-amber-600' },
              { label: 'Commission théorique (1,5 %)', value: stats ? fcfa(stats.platformRevenue) : '…', unit: 'CFA', icon: Gem, tone: 'bg-indigo-50 text-indigo-600' },
            ].map((stat, i) => (
              <div key={i} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
                <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center mb-6", stat.tone)}>
                  <stat.icon className="w-6 h-6" />
                </div>
                <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.15em]">{stat.label}</p>
                <div className="flex items-baseline gap-2 mt-2">
                  <h4 className="text-3xl font-black text-slate-900 tracking-tighter">{stat.value}</h4>
                  <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">{stat.unit}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-sm">
            <div className="mb-10">
              <h3 className="text-2xl font-black text-slate-900 tracking-tight">Volume encaissé</h3>
              <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] mt-2">7 derniers jours, tous marchands</p>
            </div>
            <div className="h-[340px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.volume ?? []}>
                  <defs>
                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0f172a" stopOpacity={0.1} />
                      <stop offset="95%" stopColor="#0f172a" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 800, fill: '#94a3b8' }} dy={15} />
                  <YAxis hide />
                  <Tooltip
                    contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15)', fontWeight: 900, fontSize: '12px', padding: '16px' }}
                    itemStyle={{ color: '#0f172a' }}
                    formatter={(value: number) => [`${fcfa(value)} CFA`, 'Volume']}
                  />
                  <Area type="monotone" dataKey="value" stroke="#0f172a" strokeWidth={4} fillOpacity={1} fill="url(#colorValue)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'merchants' && (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="relative w-full md:w-[480px]">
              <Search className="w-5 h-5 absolute left-5 top-1/2 -translate-y-1/2 text-slate-300" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher par nom ou email..."
                className="w-full pl-14 pr-6 py-5 bg-white border border-slate-100 rounded-[1.5rem] text-sm font-bold outline-none focus:border-slate-900 focus:ring-4 focus:ring-slate-50 transition-all"
              />
            </div>
            <button onClick={exportMerchants} className="px-8 py-5 bg-white border border-slate-100 text-slate-900 rounded-[1.5rem] font-black text-[10px] uppercase tracking-widest hover:bg-slate-50 transition-all flex items-center gap-2">
              <Download className="w-4 h-4" />
              Exporter
            </button>
          </div>

          <div className="bg-white rounded-[3.5rem] border border-slate-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] bg-slate-50/50">
                    <th className="px-10 py-8">Marchand</th>
                    <th className="px-10 py-8">Statut</th>
                    <th className="px-10 py-8">Activité</th>
                    <th className="px-10 py-8">Volume encaissé</th>
                    <th className="px-10 py-8">Inscription</th>
                    <th className="px-10 py-8 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {pageMerchants.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/30 transition-colors group">
                      <td className="px-10 py-8">
                        <div className="flex items-center gap-5">
                          <div className="w-14 h-14 rounded-2xl bg-slate-50 flex items-center justify-center font-black text-slate-400">{m.name.charAt(0)}</div>
                          <div>
                            <span className="font-black text-slate-900 block text-base tracking-tight">{m.name}</span>
                            <span className="text-[10px] font-bold text-slate-400">{m.email}{m.waveConfigured ? ' • Wave connecté' : ''}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-10 py-8">
                        <div className="flex items-center gap-2">
                          <div className={cn("w-2 h-2 rounded-full", m.status === 'verified' ? 'bg-emerald-500' : 'bg-rose-500')}></div>
                          <span className={cn("text-[10px] font-black uppercase tracking-widest", m.status === 'verified' ? 'text-emerald-600' : 'text-rose-600')}>
                            {m.status === 'verified' ? 'Actif' : 'Suspendu'}
                          </span>
                        </div>
                      </td>
                      <td className="px-10 py-8 text-xs font-bold text-slate-500">{m.customers} membres • {m.plans} plans</td>
                      <td className="px-10 py-8">
                        <span className="font-black text-slate-900 text-base">{fcfa(m.volume)} <span className="text-[10px] text-slate-300 font-bold">CFA</span></span>
                      </td>
                      <td className="px-10 py-8">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{new Date(m.joinedAt).toLocaleDateString('fr-FR')}</span>
                      </td>
                      <td className="px-10 py-8 text-right">
                        <button
                          onClick={() => toggleMerchant(m)}
                          className={cn(
                            "px-5 h-12 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 ml-auto transition-all",
                            m.status === 'verified' ? 'bg-slate-50 text-slate-500 hover:bg-rose-50 hover:text-rose-600' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          )}
                        >
                          {m.status === 'verified' ? <><Slash className="w-4 h-4" /> Suspendre</> : <><CheckCircle2 className="w-4 h-4" /> Réactiver</>}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {merchants.length === 0 && (
                    <tr><td colSpan={6} className="px-10 py-16 text-center text-sm text-slate-400">{data ? 'Aucun marchand.' : 'Chargement…'}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <Pagination {...pagination} className="border-t border-slate-50 px-10" />
          </div>
        </div>
      )}

      {activeTab === 'roles' && (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div>
            <h3 className="text-3xl font-black text-slate-900 tracking-tight">Rôles et droits</h3>
            <p className="text-slate-500 text-sm font-medium mt-2">Deux rôles existent dans cette version. Les droits sont vérifiés par le serveur à chaque requête.</p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {ROLES.map(role => (
              <div key={role.name} className="bg-white rounded-[3rem] border border-slate-100 p-10 shadow-sm">
                <h4 className="text-2xl font-black text-slate-900 tracking-tight">{role.name}</h4>
                <p className="text-sm text-slate-500 leading-relaxed font-medium mt-3">{role.description}</p>
                <div className="flex flex-wrap gap-3 mt-8">
                  {role.rights.map(r => (
                    <span key={r} className="px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest bg-slate-900 text-white">{r}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'system' && (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="bg-white rounded-[3rem] border border-slate-100 p-10 shadow-sm space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-slate-900 text-white flex items-center justify-center"><Clock className="w-6 h-6" /></div>
              <div>
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">Cycle de facturation</h3>
                <p className="text-sm text-slate-500">Exécuté automatiquement au début de chaque heure. Il crée les échéances, prépare les relances et suspend les inscriptions impayées.</p>
              </div>
            </div>
            {data?.timeTravel && (
              <div className="space-y-2 max-w-md">
                <label htmlFor="cycleDate" className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Date simulée (démonstration, facultatif)</label>
                <input
                  id="cycleDate"
                  type="datetime-local"
                  value={cycleDate}
                  onChange={(e) => setCycleDate(e.target.value)}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold text-slate-700 outline-none focus:border-slate-900"
                />
                <p className="text-[11px] text-slate-400">Laissez vide pour utiliser la date réelle. Une date future permet de montrer les relances J-1, J+1… et la suspension sans attendre.</p>
              </div>
            )}
            <button
              onClick={runCycle}
              disabled={cycleRunning}
              className="px-10 py-5 bg-slate-900 text-white rounded-[1.5rem] font-black text-[10px] uppercase tracking-widest hover:bg-slate-800 transition-all disabled:opacity-60"
            >
              {cycleRunning ? 'Exécution…' : 'Exécuter le cycle maintenant'}
            </button>
            {lastCycle && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  ['Échéances créées', lastCycle.invoicesCreated],
                  ['Relances préparées', lastCycle.remindersPrepared],
                  ['Inscriptions suspendues', lastCycle.subscriptionsSuspended],
                ].map(([label, value]) => (
                  <div key={label as string} className="p-6 rounded-2xl bg-slate-50 border border-slate-100">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
                    <p className="text-3xl font-black text-slate-900 mt-1">{value}</p>
                  </div>
                ))}
                <p className="sm:col-span-3 text-[11px] text-slate-400">Cycle exécuté pour le {new Date(lastCycle.now).toLocaleString('fr-FR')}.</p>
              </div>
            )}
          </div>
        </div>
      )}

      <Toast isVisible={!!toast} onClose={() => setToast(null)} message={toast?.message ?? ''} type={toast?.type ?? 'success'} />
    </div>
  );
};
