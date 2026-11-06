
import React, { useState } from 'react';
import { StatCard, Button, Badge, ConfirmationModal, Toast, Pagination, cn } from '../components/ui';
import { usePagination } from '../hooks/usePagination';
import { PaymentStatus } from '../types';

import { useMerchantData } from '../hooks/useMerchantData';
import { errorMessage } from '../services/api';

// Ouvre l'onglet WhatsApp au moment du clic (sinon le navigateur bloque la fenêtre),
// puis y charge le message une fois préparé par le serveur.
export async function openWhatsApp(prepare: () => Promise<string>) {
    const tab = window.open('', '_blank');
    try {
        const link = await prepare();
        if (tab) tab.location.href = link;
        else window.location.href = link;
    } catch (e) {
        tab?.close();
        throw e;
    }
}

const statusLabel = (tx: { status: string; overdue?: boolean }) =>
    tx.status === 'SUCCESS' ? 'Payé' : tx.status === 'FAILED' ? 'Impayé' : tx.overdue ? 'En retard' : 'À venir';

export const Payments: React.FC = () => {
    const { transactions, relancerPayment } = useMerchantData();
    const [filter, setFilter] = useState<'ALL' | PaymentStatus>('ALL');
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const [selectedTx, setSelectedTx] = useState<any>(null);

    const filtered = transactions.filter(tx => filter === 'ALL' || tx.status === filter);
    const { pageItems, pagination } = usePagination(filtered, 10, filter);

    const handleRelance = (tx: any) => {
        setSelectedTx(tx);
    };

    const confirmRelance = async () => {
        if (!selectedTx) return;
        const tx = selectedTx;
        setSelectedTx(null);
        try {
            await openWhatsApp(async () => (await relancerPayment(tx.id)).waLink);
            setToast({ message: `Relance ouverte dans WhatsApp pour ${tx.customerName}`, type: 'success' });
        } catch (e) {
            setToast({ message: errorMessage(e), type: 'error' });
        }
    };

    return (
        <div className="space-y-8 pb-12">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-4xl font-black text-slate-900 tracking-tighter">Gestion des Paiements</h2>
                    <p className="text-slate-400 font-bold mt-2 uppercase text-[10px] tracking-[0.3em]">Une ligne par échéance • suivi du recouvrement</p>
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
                        {f === 'ALL' ? 'Tous' : f === 'SUCCESS' ? 'Payés' : f === 'PENDING' ? 'À payer' : 'Impayés'}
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
                            <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Échéance / paiement</th>
                            <th className="px-8 py-6 text-right"></th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                        {filtered.length === 0 && (
                            <tr><td colSpan={5} className="px-8 py-12 text-center text-sm text-slate-400">Aucune échéance dans cette catégorie.</td></tr>
                        )}
                        {pageItems.map((tx) => (
                            <tr key={tx.id} className="hover:bg-slate-50/50 transition-colors group">
                                <td className="px-8 py-6">
                                    <p className="font-black text-slate-900">{tx.customerName}</p>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{tx.reference} • {tx.description} • {tx.provider === 'om' ? 'Orange Money' : 'Wave'}</p>
                                </td>
                                <td className="px-8 py-6">
                                    <span className="font-black text-slate-900">{tx.amount.toLocaleString('fr-FR')} FCFA</span>
                                </td>
                                <td className="px-8 py-6">
                                    <Badge variant={tx.status === 'SUCCESS' ? 'success' : tx.status === 'FAILED' ? 'error' : tx.overdue ? 'warning' : 'neutral'}>
                                        {statusLabel(tx)}
                                    </Badge>
                                </td>
                                <td className="px-8 py-6 text-slate-400 font-bold text-xs">
                                    {tx.status === 'SUCCESS'
                                        ? `Payé le ${new Date(tx.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`
                                        : `Dû le ${new Date(tx.dueAt ?? tx.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}`}
                                </td>
                                <td className="px-8 py-6 text-right">
                                    {(tx.status === 'FAILED' || tx.overdue) && tx.status !== 'SUCCESS' && (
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
                <Pagination {...pagination} className="border-t border-slate-50 px-8" />
            </div>

            <ConfirmationModal
                isOpen={!!selectedTx}
                onClose={() => setSelectedTx(null)}
                onConfirm={confirmRelance}
                title="Relancer le Paiement ?"
                message={`Un message WhatsApp avec le lien de paiement de ${selectedTx?.customerName} (${selectedTx?.amount.toLocaleString('fr-FR')} FCFA) va s'ouvrir : il vous restera à l'envoyer.`}
                confirmLabel="Ouvrir WhatsApp"
                variant="info"
            />

            <Toast
                isVisible={!!toast}
                onClose={() => setToast(null)}
                message={toast?.message ?? ''}
                type={toast?.type ?? 'success'}
            />
        </div>
    );
};
