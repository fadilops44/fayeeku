
import React, { useEffect, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import { getPaymentInsights } from '../services/geminiService';
import { StatCard, Button, Badge, ConfirmationModal, Toast, cn } from '../components/ui';

// Dynamic data will be computed inside the component

import { useMerchantData } from '../hooks/useMerchantData';
import { PaymentStatus } from '../types';

export const Dashboard: React.FC = () => {
  const { transactions, members, bulkRelancerPayments } = useMerchantData();
  const [isRelanceModalOpen, setIsRelanceModalOpen] = useState(false);
  const [isRelancing, setIsRelancing] = useState(false);
  const [showToast, setShowToast] = useState(false);

  // Compute weeklyData
  const days = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
  const weeklyDataMap: Record<string, { amount: number, count: number }> = { 'Lun': { amount: 0, count: 0 }, 'Mar': { amount: 0, count: 0 }, 'Mer': { amount: 0, count: 0 }, 'Jeu': { amount: 0, count: 0 }, 'Ven': { amount: 0, count: 0 }, 'Sam': { amount: 0, count: 0 }, 'Dim': { amount: 0, count: 0 } };

  transactions.forEach(t => {
    if (t.status === PaymentStatus.SUCCESS) {
      const d = new Date(t.createdAt);
      if (!isNaN(d.getTime())) {
        const dayName = days[d.getDay()];
        if (weeklyDataMap[dayName]) {
          weeklyDataMap[dayName].amount += t.amount;
          weeklyDataMap[dayName].count += 1;
        }
      }
    }
  });
  const weeklyData = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map(day => ({
    name: day,
    amount: weeklyDataMap[day].amount || 0,
    count: weeklyDataMap[day].count || 0
  }));

  // Compute operatorData
  const waveCount = transactions.filter(t => t.provider === 'wave').length;
  const omCount = transactions.filter(t => t.provider === 'om').length;
  const totalOps = waveCount + omCount || 1;
  const operatorData = [
    { name: 'Wave', value: Math.round((waveCount / totalOps) * 100) || 0, color: '#2563eb' },
    { name: 'Orange Money', value: Math.round((omCount / totalOps) * 100) || 0, color: '#f97316' },
  ];

  // Compute LIVE_ACTIVITIES
  const LIVE_ACTIVITIES = transactions.slice(0, 4).map((t, index) => {
    const member = members.find(m => m.id === t.customerId);
    let timeStr = 'Récemment';
    try {
      timeStr = new Date(t.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) { }

    return {
      id: t.id || String(index),
      type: 'PAYMENT',
      user: member ? member.name : (t as any).customerName || 'Client Inconnu',
      amount: t.amount,
      time: timeStr,
      status: t.status === PaymentStatus.SUCCESS ? 'SUCCESS' : t.status === PaymentStatus.FAILED ? 'FAILED' : 'INFO',
      event: t.description || 'Paiement',
    };
  });

  // Calculate live stats
  const monthlyRevenue = transactions
    .filter(t => t.status === PaymentStatus.SUCCESS)
    .reduce((acc, t) => acc + t.amount, 0);

  const pendingCount = transactions.filter(t => t.status === PaymentStatus.PENDING).length;
  const pendingAmount = transactions
    .filter(t => t.status === PaymentStatus.PENDING)
    .reduce((acc, t) => acc + t.amount, 0);

  const failedCount = transactions.filter(t => t.status === PaymentStatus.FAILED).length;
  const failedAmount = transactions
    .filter(t => t.status === PaymentStatus.FAILED)
    .reduce((acc, t) => acc + t.amount, 0);

  const handleConfirmRelance = () => {
    setIsRelanceModalOpen(false);
    setIsRelancing(true);
    bulkRelancerPayments();
    setTimeout(() => {
      setIsRelancing(false);
      setShowToast(true);
    }, 1500);
  };

  return (
    <div className="space-y-10 pb-12">
      {/* Alert Banner for Failed Payments */}
      <div className="bg-white border-2 border-rose-100 rounded-[3.5rem] p-8 flex flex-col sm:flex-row items-center justify-between gap-8 shadow-xl shadow-rose-50/20 animate-in slide-in-from-top-4 duration-700">
        <div className="flex items-center gap-6">
          <div className="w-20 h-20 bg-rose-500 rounded-[2rem] flex items-center justify-center text-white font-black text-3xl shadow-xl shadow-rose-200 border-4 border-white animate-pulse">!</div>
          <div>
            <h4 className="font-black text-slate-900 tracking-tighter text-2xl">{failedCount} échecs détectés</h4>
            <p className="text-rose-500 text-[10px] font-black uppercase tracking-[0.3em] mt-1 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              Relance Intelligente via WhatsApp prête
            </p>
          </div>
        </div>
        <Button
          variant="danger"
          onClick={() => setIsRelanceModalOpen(true)}
          isLoading={isRelancing}
          disabled={failedCount === 0}
          className={cn(
            "w-full sm:w-auto px-10 py-5 text-sm transition-all",
            failedCount === 0 && "opacity-50 grayscale cursor-not-allowed"
          )}
        >
          Relancer maintenant
        </Button>
      </div>

      {/* KPI Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          label="Revenus du Mois"
          value={`${monthlyRevenue.toLocaleString()} FCFA`}
          change="+12.5% vs Janv."
          trend="up"
          color="emerald"
          icon={<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" /></svg>}
        />
        <StatCard
          label="Paiements en Attente"
          value={`${pendingAmount.toLocaleString()} FCFA`}
          change={`${pendingCount} transactions`}
          trend="neutral"
          color="blue"
          icon={<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" /></svg>}
        />
        <StatCard
          label="Paiements Échoués"
          value={`${failedAmount.toLocaleString()} FCFA`}
          change={`${failedCount} échecs à relancer`}
          trend="down"
          color="rose"
          icon={<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0zm-9 3.75h.008v.008H12v-.008z" /></svg>}
        />
        <StatCard
          label="Nombre de Membres"
          value={`${members.length.toLocaleString()}`}
          change="+45 ce mois"
          trend="up"
          color="violet"
          icon={<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-3.833-6.249c-.184 0-.368.003-.552.01a5.22 5.22 0 0 0-4.864-3.415 5.22 5.22 0 0 0-4.862 3.415 4.125 4.125 0 0 0-4.385 6.225 9.337 9.337 0 0 0 4.123.952 9.38 9.38 0 0 0 2.625-.372M9 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm11 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm-6 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" /></svg>}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Main Chart */}
        <div className="lg:col-span-2 bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-sm">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 mb-12">
            <div>
              <h3 className="text-3xl font-black text-slate-900 tracking-tighter">Flux de Trésorerie</h3>
              <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.3em] mt-1">Analyse des encaissements hebdomadaires</p>
            </div>
            <div className="flex gap-2 bg-slate-50 p-1.5 rounded-2xl border border-slate-100">
              <button className="px-8 py-3 bg-white text-slate-900 shadow-xl rounded-xl text-[10px] font-black uppercase tracking-widest border border-slate-100">7 Jours</button>
              <button className="px-8 py-3 text-slate-400 rounded-xl text-[10px] font-black hover:bg-slate-100 transition-colors uppercase tracking-widest">30 Jours</button>
            </div>
          </div>
          <div className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyData}>
                <defs>
                  <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="5 5" vertical={false} stroke="#f8fafc" />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 900 }}
                  dy={20}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 700 }}
                  tickFormatter={(val) => `${(val / 1000)}k`}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '24px',
                    border: 'none',
                    boxShadow: '0 40px 60px -15px rgb(0 0 0 / 0.15)',
                    padding: '24px',
                    fontFamily: 'inherit',
                  }}
                  itemStyle={{ fontWeight: 900, color: '#0f172a' }}
                  cursor={{ stroke: '#2563eb', strokeWidth: 3, strokeDasharray: '8 8' }}
                />
                <Area
                  type="monotone"
                  dataKey="amount"
                  stroke="#2563eb"
                  strokeWidth={5}
                  fillOpacity={1}
                  fill="url(#colorAmount)"
                  animationDuration={2500}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Analytics Distribution */}
        <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-sm">
          <div className="mb-10">
            <h3 className="text-xl font-black text-slate-900 tracking-tight">Répartition Opérateurs</h3>
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mt-1">Volume par canal de paiement</p>
          </div>
          <div className="h-[250px] relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={operatorData}
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={8}
                  dataKey="value"
                >
                  {operatorData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 40px -10px rgb(0 0 0 / 0.1)', padding: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-black text-slate-900">65%</span>
              <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Wave</span>
            </div>
          </div>
          <div className="mt-8 space-y-3">
            {operatorData.map((op) => (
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
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mt-1">Nouveaux inscrits sur 7 jours</p>
          </div>
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }} />
                <YAxis hide />
                <Tooltip
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 20px -5px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-6 p-6 bg-blue-50/50 rounded-3xl border border-blue-100">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Total Clients</p>
                <p className="text-2xl font-black text-slate-900 mt-1">1,240</p>
              </div>
              <Badge variant="success">+15%</Badge>
            </div>
          </div>
        </div>

        {/* Live Activity */}
        <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-sm flex flex-col h-full">
          <div className="flex justify-between items-center mb-10">
            <h3 className="font-black text-slate-900 text-xs uppercase tracking-[0.3em]">Activité Live</h3>
            <div className="flex gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500/50"></span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500/20"></span>
            </div>
          </div>

          <div className="space-y-8 flex-1">
            {LIVE_ACTIVITIES.map((act) => (
              <div key={act.id} className="flex items-center justify-between group cursor-default">
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center font-black text-[10px] shadow-sm transition-transform group-hover:scale-110",
                    act.status === 'SUCCESS' ? 'bg-emerald-50 text-emerald-600' :
                      act.status === 'FAILED' ? 'bg-rose-50 text-rose-600' : 'bg-blue-50 text-blue-600'
                  )}>
                    {act.user.charAt(0)}
                  </div>
                  <div>
                    <p className="font-black text-slate-900 text-sm tracking-tight">{act.user}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{act.event || 'Paiement Wave'}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={cn(
                    "font-black text-sm",
                    act.status === 'SUCCESS' ? 'text-emerald-600' :
                      act.status === 'FAILED' ? 'text-rose-600' : 'text-slate-900'
                  )}>
                    {act.amount > 0 ? `+${act.amount.toLocaleString()}` : '—'}
                  </p>
                  <p className="text-[9px] font-bold text-slate-300 uppercase tracking-widest">{act.time}</p>
                </div>
              </div>
            ))}
          </div>

          <Button variant="ghost" className="mt-8 text-[10px] w-full border border-slate-50 py-4 hover:border-slate-100">Voir tout l'historique</Button>
        </div>
      </div>

      {/* Confirmation Modal for Relances */}
      <ConfirmationModal
        isOpen={isRelanceModalOpen}
        onClose={() => setIsRelanceModalOpen(false)}
        onConfirm={handleConfirmRelance}
        variant="info"
        title="Démarrer les Relances ?"
        message={`Nous allons envoyer automatiquement un message personnalisé via WhatsApp aux ${failedCount} clients dont le paiement a échoué.`}
        confirmLabel="Envoyer les Relances"
        icon={<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-10 h-10"><path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" /></svg>}
      />

      {/* Toast Feedback */}
      <Toast
        isVisible={showToast}
        onClose={() => setShowToast(false)}
        message="Relances WhatsApp envoyées avec succès !"
        type="success"
      />
    </div >
  );
};
