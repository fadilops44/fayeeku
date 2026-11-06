
import React, { useEffect, useMemo, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import { StatCard, Button, ConfirmationModal, Toast, cn } from '../components/ui';
import { useMerchantData, Reminder } from '../hooks/useMerchantData';
import { api, errorMessage } from '../services/api';
import { collectedPayments } from '../services/collected';
import { PaymentStatus, Transaction } from '../types';

const DAY = 86_400_000;
const fcfa = (n: number) => `${n.toLocaleString('fr-FR')} FCFA`;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const remainingOf = (t: Transaction) => Math.max(0, t.amount - t.amountPaid);

export const Dashboard: React.FC<{ onNavigate?: (page: string) => void }> = ({ onNavigate }) => {
  const { transactions, members, bulkRelancerPayments } = useMerchantData();
  const [isRelanceModalOpen, setIsRelanceModalOpen] = useState(false);
  const [isRelancing, setIsRelancing] = useState(false);
  const [reminders, setReminders] = useState<Reminder[] | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [insight, setInsight] = useState<{ available: boolean; text: string | null } | null>(null);

  // Analyse IA (facultative, côté serveur) : chargée une fois à l'ouverture
  useEffect(() => {
    api<{ available: boolean; text: string | null }>('/insights', { method: 'POST' }).then(setInsight).catch(() => setInsight(null));
  }, []);

  const stats = useMemo(() => {
    const now = new Date();
    const paid = collectedPayments(transactions);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const inRange = (iso: string, from: Date, to: Date) => { const d = new Date(iso); return d >= from && d < to; };
    const monthRevenue = paid.filter(t => inRange(t.paidAt, monthStart, now)).reduce((s, t) => s + t.amount, 0);
    // Comparaison au même nombre de jours du mois précédent
    const prevSamePoint = new Date(prevMonthStart.getTime() + (now.getTime() - monthStart.getTime()));
    const prevRevenue = paid.filter(t => inRange(t.paidAt, prevMonthStart, prevSamePoint)).reduce((s, t) => s + t.amount, 0);
    const revenueChange = prevRevenue ? Math.round(((monthRevenue - prevRevenue) / prevRevenue) * 100) : null;

    const upcoming = transactions.filter(t => t.status === PaymentStatus.PENDING && !t.overdue);
    const overdue = transactions.filter(t => t.status !== PaymentStatus.SUCCESS && (t.overdue || t.status === PaymentStatus.FAILED));
    const newMembers = members.filter(m => m.createdAt && new Date(m.createdAt) >= monthStart).length;

    // 7 derniers jours, par date réelle
    const days = [...Array(7)].map((_, i) => startOfDay(new Date(now.getTime() - (6 - i) * DAY)));
    const weekly = days.map(d => {
      const next = new Date(d.getTime() + DAY);
      const dayPaid = paid.filter(t => inRange(t.paidAt, d, next));
      return {
        name: d.toLocaleDateString('fr-FR', { weekday: 'short' }),
        amount: dayPaid.reduce((s, t) => s + t.amount, 0),
        count: dayPaid.length,
        members: members.filter(m => m.createdAt && inRange(m.createdAt, d, next)).length,
      };
    });

    const countOf = (channel: string) => paid.filter(t => t.channel === channel).length;
    const totalOps = paid.length;
    const operators = [
      { name: 'Wave', value: totalOps ? Math.round((countOf('wave') / totalOps) * 100) : 0, color: '#2563eb' },
      { name: 'Orange Money', value: totalOps ? Math.round((countOf('om') / totalOps) * 100) : 0, color: '#f97316' },
      { name: 'Espèces', value: totalOps ? Math.round((countOf('cash') / totalOps) * 100) : 0, color: '#64748b' },
    ];

    const activity = [...transactions]
      .filter(t => t.status === PaymentStatus.SUCCESS || t.overdue)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);

    return {
      monthRevenue, revenueChange, upcoming, overdue, newMembers, weekly, operators, totalOps, activity,
      // Ce qui reste vraiment à recevoir : les versements déjà reçus sont déduits
      upcomingAmount: upcoming.reduce((s, t) => s + remainingOf(t), 0),
      overdueAmount: overdue.reduce((s, t) => s + remainingOf(t), 0),
    };
  }, [transactions, members]);

  const overdueCount = stats.overdue.length;

  const handleConfirmRelance = async () => {
    setIsRelanceModalOpen(false);
    setIsRelancing(true);
    try {
      setReminders(await bulkRelancerPayments());
    } catch (e) {
      setToast(errorMessage(e));
    } finally {
      setIsRelancing(false);
    }
  };

  return (
    <div className="space-y-10 pb-12">
      {/* Bandeau des retards */}
      <div className={cn(
        "bg-white border-2 rounded-[3.5rem] p-8 flex flex-col sm:flex-row items-center justify-between gap-8 shadow-xl animate-in slide-in-from-top-4 duration-700",
        overdueCount ? 'border-rose-100 shadow-rose-50/20' : 'border-emerald-100 shadow-emerald-50/20'
      )}>
        <div className="flex items-center gap-6">
          <div className={cn(
            "w-20 h-20 rounded-[2rem] flex items-center justify-center text-white font-black text-3xl shadow-xl border-4 border-white",
            overdueCount ? 'bg-rose-500 shadow-rose-200 animate-pulse' : 'bg-emerald-500 shadow-emerald-200'
          )}>{overdueCount ? '!' : '✓'}</div>
          <div>
            <h4 className="font-black text-slate-900 tracking-tighter text-2xl">
              {overdueCount ? `${overdueCount} échéance${overdueCount > 1 ? 's' : ''} en retard` : 'Aucun retard de paiement'}
            </h4>
            <p className={cn("text-[10px] font-black uppercase tracking-[0.3em] mt-1", overdueCount ? 'text-rose-500' : 'text-emerald-600')}>
              {overdueCount ? `${fcfa(stats.overdueAmount)} à recouvrer • relance WhatsApp en un clic` : 'Les relances automatiques suivent les prochaines échéances'}
            </p>
          </div>
        </div>
        <Button
          variant="danger"
          onClick={() => setIsRelanceModalOpen(true)}
          isLoading={isRelancing}
          disabled={overdueCount === 0}
          className={cn(
            "w-full sm:w-auto px-10 py-5 text-sm transition-all",
            overdueCount === 0 && "opacity-50 grayscale cursor-not-allowed"
          )}
        >
          Relancer maintenant
        </Button>
      </div>

      {/* KPI Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          label="Encaissé ce mois"
          value={fcfa(stats.monthRevenue)}
          change={stats.revenueChange === null ? 'Pas de comparaison' : `${stats.revenueChange >= 0 ? '+' : ''}${stats.revenueChange}% vs mois dernier`}
          trend={stats.revenueChange === null ? 'neutral' : stats.revenueChange >= 0 ? 'up' : 'down'}
          color="emerald"
          icon={<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" /></svg>}
        />
        <StatCard
          label="À encaisser"
          value={fcfa(stats.upcomingAmount)}
          change={`${stats.upcoming.length} échéance${stats.upcoming.length > 1 ? 's' : ''} à venir`}
          trend="neutral"
          color="blue"
          icon={<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" /></svg>}
        />
        <StatCard
          label="En retard"
          value={fcfa(stats.overdueAmount)}
          change={`${overdueCount} à relancer`}
          trend={overdueCount ? 'down' : 'neutral'}
          color="rose"
          icon={<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0zm-9 3.75h.008v.008H12v-.008z" /></svg>}
        />
        <StatCard
          label="Nombre de Membres"
          value={`${members.length.toLocaleString('fr-FR')}`}
          change={`+${stats.newMembers} ce mois`}
          trend={stats.newMembers ? 'up' : 'neutral'}
          color="violet"
          icon={<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-3.833-6.249c-.184 0-.368.003-.552.01a5.22 5.22 0 0 0-4.864-3.415 5.22 5.22 0 0 0-4.862 3.415 4.125 4.125 0 0 0-4.385 6.225 9.337 9.337 0 0 0 4.123.952 9.38 9.38 0 0 0 2.625-.372M9 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm11 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm-6 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" /></svg>}
        />
      </div>

      {insight?.available && insight.text && (
        <div className="bg-gradient-to-br from-slate-900 to-blue-900 text-white p-8 rounded-[3rem] shadow-xl">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-300">Analyse IA (Gemini) • indicative, à vérifier</p>
          <p className="mt-3 text-sm leading-relaxed text-slate-100">{insight.text}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Main Chart */}
        <div className="lg:col-span-2 bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-sm">
          <div className="mb-12">
            <h3 className="text-3xl font-black text-slate-900 tracking-tighter">Flux de Trésorerie</h3>
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.3em] mt-1">Encaissements des 7 derniers jours</p>
          </div>
          <div className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.weekly}>
                <defs>
                  <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="5 5" vertical={false} stroke="#f8fafc" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 900 }} dy={20} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 700 }} tickFormatter={(val) => `${(val / 1000)}k`} />
                <Tooltip
                  formatter={(v: number) => [fcfa(v), 'Encaissé']}
                  contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 40px 60px -15px rgb(0 0 0 / 0.15)', padding: '24px', fontFamily: 'inherit' }}
                  itemStyle={{ fontWeight: 900, color: '#0f172a' }}
                  cursor={{ stroke: '#2563eb', strokeWidth: 3, strokeDasharray: '8 8' }}
                />
                <Area type="monotone" dataKey="amount" stroke="#2563eb" strokeWidth={5} fillOpacity={1} fill="url(#colorAmount)" animationDuration={1500} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Analytics Distribution */}
        <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-sm">
          <div className="mb-10">
            <h3 className="text-xl font-black text-slate-900 tracking-tight">Répartition Opérateurs</h3>
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mt-1">Paiements reçus par canal</p>
          </div>
          <div className="h-[250px] relative">
            {stats.totalOps > 0 ? (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={stats.operators} innerRadius={60} outerRadius={80} paddingAngle={8} dataKey="value">
                      {stats.operators.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => `${v}%`} contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 40px -10px rgb(0 0 0 / 0.1)', padding: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-2xl font-black text-slate-900">{stats.operators[0].value}%</span>
                  <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Wave</span>
                </div>
              </>
            ) : (
              <p className="h-full flex items-center justify-center text-sm text-slate-400">Aucun paiement reçu</p>
            )}
          </div>
          <div className="mt-8 space-y-3">
            {stats.operators.map((op) => (
              <div key={op.name} className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: op.color }} />
                  <span className="text-slate-500">{op.name}</span>
                </div>
                <span className="text-slate-900">{op.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-sm">
          <div className="mb-10">
            <h3 className="text-xl font-black text-slate-900 tracking-tight">Croissance Clients</h3>
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mt-1">Nouveaux membres sur 7 jours</p>
          </div>
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.weekly}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }} />
                <YAxis hide allowDecimals={false} />
                <Tooltip formatter={(v: number) => [v, 'Nouveaux membres']} cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 20px -5px rgb(0 0 0 / 0.1)' }} />
                <Bar dataKey="members" fill="#2563eb" radius={[6, 6, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-6 p-6 bg-blue-50/50 rounded-3xl border border-blue-100">
            <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Total membres</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{members.length.toLocaleString('fr-FR')}</p>
          </div>
        </div>

        {/* Live Activity */}
        <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-sm flex flex-col h-full">
          <div className="flex justify-between items-center mb-10">
            <h3 className="font-black text-slate-900 text-xs uppercase tracking-[0.3em]">Activité récente</h3>
          </div>

          <div className="space-y-8 flex-1">
            {stats.activity.length === 0 && <p className="text-sm text-slate-400">Aucune activité pour le moment.</p>}
            {stats.activity.map((act) => (
              <div key={act.id} className="flex items-center justify-between group cursor-default">
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center font-black text-[10px] shadow-sm transition-transform group-hover:scale-110",
                    act.status === 'SUCCESS' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                  )}>
                    {act.customerName.charAt(0)}
                  </div>
                  <div>
                    <p className="font-black text-slate-900 text-sm tracking-tight">{act.customerName}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{act.status === 'SUCCESS' ? act.description : `En retard • ${act.description}`}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={cn("font-black text-sm", act.status === 'SUCCESS' ? 'text-emerald-600' : 'text-rose-600')}>
                    {act.status === 'SUCCESS' ? '+' : ''}{act.amount.toLocaleString('fr-FR')}
                  </p>
                  <p className="text-[9px] font-bold text-slate-300 uppercase tracking-widest">
                    {new Date(act.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <Button variant="ghost" onClick={() => onNavigate?.('payments')} className="mt-8 text-[10px] w-full border border-slate-50 py-4 hover:border-slate-100">Voir tous les paiements</Button>
        </div>
      </div>

      <ConfirmationModal
        isOpen={isRelanceModalOpen}
        onClose={() => setIsRelanceModalOpen(false)}
        onConfirm={handleConfirmRelance}
        variant="info"
        title="Préparer les relances ?"
        message={`Un message WhatsApp personnalisé, avec le lien de paiement, sera préparé pour chacun des ${overdueCount} membres en retard. Vous les enverrez d'un clic.`}
        confirmLabel="Préparer les relances"
        icon={<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-10 h-10"><path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" /></svg>}
      />

      {/* Relances préparées : une ligne par membre, envoi d'un clic */}
      {reminders && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl flex items-center justify-center z-[300] p-4 animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-lg rounded-[3rem] shadow-2xl overflow-hidden max-h-[85vh] flex flex-col">
            <div className="p-8 border-b border-slate-100">
              <h3 className="text-2xl font-black text-slate-900 tracking-tighter">Relances prêtes</h3>
              <p className="text-sm text-slate-500 mt-1">Cliquez sur « Envoyer » : WhatsApp s'ouvre avec le message prérempli.</p>
            </div>
            <div className="p-6 space-y-3 overflow-y-auto">
              {reminders.map(r => (
                <div key={r.invoiceId} className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-slate-100">
                  <div>
                    <p className="font-black text-slate-900 text-sm">{r.customerName}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{fcfa(r.amount)}</p>
                  </div>
                  <a href={r.waLink} target="_blank" rel="noopener noreferrer" className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black">Envoyer</a>
                </div>
              ))}
            </div>
            <div className="p-6 border-t border-slate-100">
              <Button variant="outline" className="w-full py-4 rounded-2xl" onClick={() => setReminders(null)}>Fermer</Button>
            </div>
          </div>
        </div>
      )}

      <Toast isVisible={!!toast} onClose={() => setToast(null)} message={toast ?? ''} type="error" />
    </div >
  );
};
