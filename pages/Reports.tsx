
import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { StatCard, Button } from '../components/ui';

const revenueData = [
    { name: 'Sep', amount: 1200000 },
    { name: 'Oct', amount: 1500000 },
    { name: 'Nov', amount: 1100000 },
    { name: 'Déc', amount: 2300000 },
    { name: 'Jan', amount: 2800000 },
    { name: 'Fév', amount: 3100000 },
];

import { useMerchantData } from '../hooks/useMerchantData';
import { PaymentStatus } from '../types';

export const Reports: React.FC = () => {
    const { transactions } = useMerchantData();

    const totalSuccess = transactions.filter(tx => tx.status === PaymentStatus.SUCCESS).length;
    const totalFailed = transactions.filter(tx => tx.status === PaymentStatus.FAILED).length;
    const successRate = transactions.length > 0
        ? ((totalSuccess / (totalSuccess + totalFailed)) * 100).toFixed(1)
        : '0';

    const handleExport = () => {
        const headers = ['ID', 'Client', 'Montant', 'Statut', 'Date'];
        const rows = transactions.map(tx => [
            tx.id,
            tx.customerName,
            tx.amount,
            tx.status,
            tx.createdAt
        ]);
        const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", `rapport_fayekou_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };
    return (
        <div className="space-y-10 pb-12">
            <div className="flex justify-between items-end">
                <div>
                    <h2 className="text-4xl font-black text-slate-900 tracking-tighter">Rapports & Statistiques</h2>
                    <p className="text-slate-400 font-bold mt-2 uppercase text-[10px] tracking-[0.3em]">Analyse profonde de la croissance</p>
                </div>
                <Button variant="outline" className="rounded-2xl px-8 border-2 shadow-sm" onClick={handleExport}>
                    Exporter Excel
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard label="Croissance Mensuelle" value="+15.4%" change="vs mois dernier" trend="up" color="emerald" />
                <StatCard label="Taux de Réussite" value={`${successRate}%`} change="Moyenne globale" trend="neutral" color="blue" />
                <StatCard label="Revenu Moyen / Client" value="12,500 F" change="+5% vs Jan" trend="up" color="violet" />
            </div>

            <div className="bg-white p-10 rounded-[4rem] border border-slate-100 shadow-sm relative overflow-hidden group">
                <div className="mb-12">
                    <h3 className="text-2xl font-black text-slate-900 tracking-tighter">Évolution des Revenus</h3>
                    <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mt-1">Projection sur les 6 derniers mois</p>
                </div>
                <div className="h-[400px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={revenueData}>
                            <defs>
                                <linearGradient id="colorReport" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.15} />
                                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="5 5" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 900, fill: '#94a3b8' }} dy={10} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }} tickFormatter={(val) => `${val / 1000000}M`} />
                            <Tooltip
                                contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 40px 60px -15px rgb(0 0 0 / 0.1)', padding: '20px' }}
                            />
                            <Area type="monotone" dataKey="amount" stroke="#2563eb" strokeWidth={5} fill="url(#colorReport)" />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
};
