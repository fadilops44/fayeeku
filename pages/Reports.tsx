
import React, { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { StatCard, Button } from '../components/ui';
import { useMerchantData } from '../hooks/useMerchantData';
import { PaymentStatus } from '../types';
import { collectedPayments } from '../services/collected';

// Échappe une valeur pour le format CSV (guillemets, virgules, retours à la ligne)
const csvCell = (v: unknown) => {
    const s = String(v ?? '');
    return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const STATUS_FR: Record<string, string> = { SUCCESS: 'Payé', PENDING: 'À payer', FAILED: 'Impayé' };

export const Reports: React.FC = () => {
    const { transactions, members } = useMerchantData();

    const report = useMemo(() => {
        const now = new Date();
        const paid = transactions.filter(tx => tx.status === PaymentStatus.SUCCESS);
        // Montants encaissés : chaque versement à sa date, y compris partiel ou en espèces
        const collected = collectedPayments(transactions);
        // Échéances arrivées à terme : payées, impayées, ou à payer mais déjà en retard
        const due = transactions.filter(tx => tx.status !== PaymentStatus.PENDING || tx.overdue);
        const recoveryRate = due.length ? (paid.length / due.length) * 100 : null;

        const months = [...Array(6)].map((_, i) => {
            const start = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
            const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
            return {
                name: start.toLocaleDateString('fr-FR', { month: 'short' }),
                amount: collected.filter(t => { const d = new Date(t.paidAt); return d >= start && d < end; }).reduce((s, t) => s + t.amount, 0),
            };
        });
        const [prev, current] = months.slice(-2);
        const growth = prev.amount ? ((current.amount - prev.amount) / prev.amount) * 100 : null;
        const payers = new Set(collected.map(t => t.customerId)).size;
        const totalPaid = collected.reduce((s, t) => s + t.amount, 0);

        return { months, growth, recoveryRate, averagePerPayer: payers ? Math.round(totalPaid / payers) : 0, payers };
    }, [transactions]);

    const handleExport = () => {
        const headers = ['Référence', 'Membre', 'Motif', 'Montant (FCFA)', 'Déjà versé (FCFA)', 'Statut', 'Échéance', 'Payé le', 'Canal'];
        const rows = transactions.map(tx => [
            tx.reference,
            tx.customerName,
            tx.description,
            tx.amount,
            tx.amountPaid,
            tx.status !== PaymentStatus.SUCCESS && tx.amountPaid > 0 ? 'Partiel' : STATUS_FR[tx.status] ?? tx.status,
            tx.dueAt ? new Date(tx.dueAt).toLocaleDateString('fr-FR') : '',
            tx.status === PaymentStatus.SUCCESS ? new Date(tx.createdAt).toLocaleString('fr-FR') : '',
            tx.provider === 'om' ? 'Orange Money' : tx.provider === 'cash' ? 'Espèces' : 'Wave',
        ]);
        // Point-virgule et BOM UTF-8 : le fichier s'ouvre correctement dans Excel en français
        const csvContent = '﻿' + [headers, ...rows].map(r => r.map(csvCell).join(';')).join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", `rapport_fayeeku_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const pct = (v: number | null) => (v === null ? '—' : `${v.toFixed(1)}%`);

    return (
        <div className="space-y-10 pb-12">
            <div className="flex justify-between items-end gap-4 flex-wrap">
                <div>
                    <h2 className="text-4xl font-black text-slate-900 tracking-tighter">Rapports & Statistiques</h2>
                    <p className="text-slate-400 font-bold mt-2 uppercase text-[10px] tracking-[0.3em]">{transactions.length} échéances • {members.length} membres</p>
                </div>
                <Button variant="outline" className="rounded-2xl px-8 border-2 shadow-sm" onClick={handleExport} disabled={transactions.length === 0}>
                    Exporter (CSV pour Excel)
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard
                    label="Croissance Mensuelle"
                    value={report.growth === null ? '—' : `${report.growth >= 0 ? '+' : ''}${report.growth.toFixed(1)}%`}
                    change="mois en cours vs mois dernier"
                    trend={report.growth === null ? 'neutral' : report.growth >= 0 ? 'up' : 'down'}
                    color="emerald"
                />
                <StatCard label="Taux de recouvrement" value={pct(report.recoveryRate)} change="échéances arrivées à terme et payées" trend="neutral" color="blue" />
                <StatCard label="Montant moyen / payeur" value={`${report.averagePerPayer.toLocaleString('fr-FR')} F`} change={`${report.payers} membres ont payé`} trend="neutral" color="violet" />
            </div>

            <div className="bg-white p-10 rounded-[4rem] border border-slate-100 shadow-sm relative overflow-hidden group">
                <div className="mb-12">
                    <h3 className="text-2xl font-black text-slate-900 tracking-tighter">Évolution des Revenus</h3>
                    <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mt-1">Montants encaissés sur les 6 derniers mois</p>
                </div>
                <div className="h-[400px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={report.months}>
                            <defs>
                                <linearGradient id="colorReport" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.15} />
                                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="5 5" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 900, fill: '#94a3b8' }} dy={10} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }} tickFormatter={(val) => `${val / 1000}k`} />
                            <Tooltip
                                formatter={(v: number) => [`${v.toLocaleString('fr-FR')} FCFA`, 'Encaissé']}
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
