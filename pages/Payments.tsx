
import React, { useState } from 'react';
import { StatCard, Button, Badge, ConfirmationModal, Toast, cn } from '../components/ui';
import { PaymentStatus } from '../types';

import { useMerchantData } from '../hooks/useMerchantData';

export const Payments: React.FC = () => {
    const { transactions, relancerPayment } = useMerchantData();
    const [filter, setFilter] = useState<'ALL' | PaymentStatus>('ALL');
    const [showToast, setShowToast] = useState(false);
    const [isRelancing, setIsRelancing] = useState(false);
    const [selectedTx, setSelectedTx] = useState<any>(null);

    const filtered = transactions.filter(tx => filter === 'ALL' || tx.status === filter);

    const handleRelance = (tx: any) => {
        setSelectedTx(tx);
    };

    const confirmRelance = () => {
        if (!selectedTx) return;
        setIsRelancing(true);
        relancerPayment(selectedTx.id);
        setTimeout(() => {
            setIsRelancing(false);
            setSelectedTx(null);
            setShowToast(true);
        }, 800);
    };

    return (
        <div className="space-y-8 pb-12">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-4xl font-black text-slate-900 tracking-tighter">Gestion des Paiements</h2>
                    <p className="text-slate-400 font-bold mt-2 uppercase text-[10px] tracking-[0.3em]">Suivi des flux et recouvrement</p>
                </div>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-4">
                {['ALL', 'SUCCESS', 'PENDING', 'FAILED'].map((f) => (
                    <button
                        key={f}
                        onClick={() => setFilter(f as any)}
                        className={cn(
                            "px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap border-2",
                            filter === f
                                ? "bg-slate-900 text-white border-slate-900 shadow-xl"
                                : "bg-white text-slate-400 border-slate-100 hover:border-slate-300"
                        )}
                    >
                        {f === 'ALL' ? 'Tous' : f === 'SUCCESS' ? 'Réussis' : f === 'PENDING' ? 'En attente' : 'Échoués'}
                    </button>
                ))}
            </div>

            <div className="bg-white rounded-[3rem] border border-slate-100 shadow-sm overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50/50 border-b border-slate-100">
                            <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Client / Réf</th>
                            <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Montant</th>
                            <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Statut</th>
                            <th className="px-8 py-6 text-[10px) font-black text-slate-400 uppercase tracking-widest">Date</th>
                            <th className="px-8 py-6 text-right"></th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                        {filtered.map((tx) => (
                            <tr key={tx.id} className="hover:bg-slate-50/50 transition-colors group">
                                <td className="px-8 py-6">
                                    <p className="font-black text-slate-900">{tx.customerName}</p>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{tx.id} • {tx.provider}</p>
                                </td>
                                <td className="px-8 py-6">
                                    <span className="font-black text-slate-900">{tx.amount.toLocaleString()} FCFA</span>
                                </td>
                                <td className="px-8 py-6">
                                    <Badge variant={tx.status === 'SUCCESS' ? 'success' : tx.status === 'FAILED' ? 'danger' : 'neutral'}>
                                        {tx.status}
                                    </Badge>
                                </td>
                                <td className="px-8 py-6 text-slate-400 font-bold text-xs">
                                    {new Date(tx.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                </td>
                                <td className="px-8 py-6 text-right">
                                    {tx.status === 'FAILED' && (
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            className="rounded-xl px-6 py-2 shadow-lg shadow-blue-100"
                                            onClick={() => handleRelance(tx)}
                                        >
                                            Relancer
                                        </Button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <ConfirmationModal
                isOpen={!!selectedTx}
                onClose={() => setSelectedTx(null)}
                onConfirm={confirmRelance}
                title="Relancer le Paiement ?"
                message={`Nous allons envoyer une invitation de paiement WhatsApp à ${selectedTx?.customer} pour un montant de ${selectedTx?.amount.toLocaleString()} FCFA.`}
                confirmLabel="Envoyer Relance"
                variant="info"
            />

            <Toast
                isVisible={showToast}
                onClose={() => setShowToast(false)}
                message="Relance envoyée avec succès !"
                type="success"
            />
        </div>
    );
};
