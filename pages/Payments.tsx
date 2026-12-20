
import React, { useState } from 'react';
import { StatCard, Button, Badge, ConfirmationModal, Toast, Pagination, Input, cn } from '../components/ui';
import { usePagination } from '../hooks/usePagination';
import { PaymentStatus, Receipt, Transaction } from '../types';

import { CashPayment, useMerchantData } from '../hooks/useMerchantData';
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

const statusLabel = (tx: Transaction) =>
    tx.status === 'SUCCESS' ? 'Payé' : tx.status === 'FAILED' ? 'Impayé' : tx.amountPaid > 0 ? 'Partiel' : tx.overdue ? 'En retard' : 'À venir';

const CHANNEL_LABEL = { wave: 'Wave', om: 'Orange Money', cash: 'Espèces' } as const;
const fcfa = (n: number) => `${n.toLocaleString('fr-FR')} FCFA`;

export const Payments: React.FC = () => {
    const { transactions, relancerPayment, recordCashPayment, cancelCashPayment, markMessageOpened } = useMerchantData();
    // Versements d'une échéance (reçus) et annulation d'un encaissement en espèces saisi par erreur.
    // On garde l'identifiant : la liste se met à jour d'elle-même après une annulation.
    const [receiptsOf, setReceiptsOf] = useState<string | null>(null);
    const [cancelling, setCancelling] = useState<Receipt | null>(null);
    const [cancelReason, setCancelReason] = useState('');
    const [cancelError, setCancelError] = useState<string | null>(null);
    const [cancelSaving, setCancelSaving] = useState(false);
    const receiptsTx = transactions.find(t => t.id === receiptsOf) ?? null;
    // Encaissement en espèces : échéance choisie, saisie, puis résultat (reçu à envoyer)
    const [cashTx, setCashTx] = useState<Transaction | null>(null);
    const [cashForm, setCashForm] = useState({ amount: '', note: '' });
    const [cashError, setCashError] = useState<string | null>(null);
    const [cashSaving, setCashSaving] = useState(false);
    const [cashResult, setCashResult] = useState<CashPayment | null>(null);
    const [filter, setFilter] = useState<'ALL' | PaymentStatus>('ALL');
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const [selectedTx, setSelectedTx] = useState<any>(null);

    const filtered = transactions.filter(tx => filter === 'ALL' || tx.status === filter);
    const { pageItems, pagination } = usePagination(filtered, 10, filter);

    const handleRelance = (tx: any) => {
        setSelectedTx(tx);
    };

    const openCash = (tx: Transaction) => {
        setCashTx(tx);
        setCashForm({ amount: String(tx.amount - tx.amountPaid), note: '' });
        setCashError(null);
        setCashResult(null);
    };

    const closeCash = () => {
        setCashTx(null);
        setCashResult(null);
    };

    const submitCash = async () => {
        if (!cashTx) return;
        setCashError(null);
        setCashSaving(true);
        try {
            setCashResult(await recordCashPayment(cashTx.id, { amount: Number(cashForm.amount), note: cashForm.note || undefined }));
        } catch (e) {
            setCashError(errorMessage(e));
        } finally {
            setCashSaving(false);
        }
    };

    const sendReceipt = () => {
        const msg = cashResult?.receiptMessage;
        if (!msg) return;
        window.open(msg.waLink, '_blank', 'noopener');
        // Ouvert seulement : l'envoi se confirme ensuite dans « Relances »
        markMessageOpened(msg.id).catch(() => undefined);
        closeCash();
        setToast({ message: 'Reçu ouvert dans WhatsApp', type: 'success' });
    };

    const closeReceipts = () => {
        setReceiptsOf(null);
        setCancelling(null);
    };

    const startCancel = (r: Receipt) => {
        setCancelling(r);
        setCancelReason('');
        setCancelError(null);
    };

    const submitCancel = async () => {
        if (!cancelling) return;
        setCancelError(null);
        setCancelSaving(true);
        try {
            const res = await cancelCashPayment(cancelling.id, cancelReason);
            setCancelling(null);
            setToast({ message: `Encaissement ${res.reference} annulé • reste à payer ${fcfa(res.remaining)}`, type: 'success' });
        } catch (e) {
            setCancelError(errorMessage(e));
        } finally {
            setCancelSaving(false);
        }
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
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{tx.reference} • {tx.description} • {CHANNEL_LABEL[tx.provider]}</p>
                                </td>
                                <td className="px-8 py-6">
                                    <span className="font-black text-slate-900">{fcfa(tx.amount)}</span>
                                    {tx.status !== 'SUCCESS' && tx.amountPaid > 0 && (
                                        <p className="text-[10px] font-bold text-emerald-600 mt-1">Versé {fcfa(tx.amountPaid)} • reste {fcfa(tx.amount - tx.amountPaid)}</p>
                                    )}
                                </td>
                                <td className="px-8 py-6">
                                    <Badge variant={tx.status === 'SUCCESS' ? 'success' : tx.status === 'FAILED' ? 'error' : tx.amountPaid > 0 ? 'info' : tx.overdue ? 'warning' : 'neutral'}>
                                        {statusLabel(tx)}
                                    </Badge>
                                </td>
                                <td className="px-8 py-6 text-slate-400 font-bold text-xs">
                                    {tx.status === 'SUCCESS'
                                        ? `Payé le ${new Date(tx.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`
                                        : `Dû le ${new Date(tx.dueAt ?? tx.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}`}
                                </td>
                                <td className="px-8 py-6">
                                    <div className="flex items-center justify-end gap-2 flex-wrap">
                                        {tx.receipts.length > 0 && (
                                            <button
                                                onClick={() => setReceiptsOf(tx.id)}
                                                title="Voir les versements et leurs reçus"
                                                className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-slate-900 px-3 py-2"
                                            >
                                                Reçus ({tx.receipts.length})
                                            </button>
                                        )}
                                        {tx.status !== 'SUCCESS' && (
                                            <Button variant="outline" size="sm" className="rounded-xl px-4 py-2" onClick={() => openCash(tx)}>
                                                Encaisser
                                            </Button>
                                        )}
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
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <Pagination {...pagination} className="border-t border-slate-50 px-8" />
            </div>

            {cashTx && (
                <div className="fixed inset-0 z-[300] flex items-center justify-center p-6 animate-in fade-in duration-300">
                    <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-md" onClick={closeCash} />
                    <div className="bg-white w-full max-w-md rounded-[3rem] shadow-2xl relative z-10 overflow-hidden border border-slate-100">
                        {!cashResult ? (
                            <>
                                <div className="p-10 pb-6 space-y-2">
                                    <h3 className="text-2xl font-black text-slate-900 tracking-tight">Paiement en espèces</h3>
                                    <p className="text-sm text-slate-500 font-bold">
                                        {cashTx.customerName} • {cashTx.description}<br />
                                        Reste à payer : <span className="text-slate-900">{fcfa(cashTx.amount - cashTx.amountPaid)}</span>
                                    </p>
                                </div>
                                <div className="px-10 space-y-4">
                                    <Input label="Montant reçu (FCFA)" type="number" inputMode="numeric" min={1} max={cashTx.amount - cashTx.amountPaid} value={cashForm.amount} onChange={(e) => setCashForm({ ...cashForm, amount: e.target.value })} />
                                    <Input label="Commentaire (facultatif)" placeholder="ex. remis au secrétariat" maxLength={200} value={cashForm.note} onChange={(e) => setCashForm({ ...cashForm, note: e.target.value })} />
                                    <p className="text-[11px] text-slate-400">Un montant inférieur au reste enregistre un versement partiel ; un reçu est créé pour chaque versement.</p>
                                    {cashError && <p className="text-sm font-bold text-rose-600 bg-rose-50 border border-rose-100 rounded-2xl px-4 py-3">{cashError}</p>}
                                </div>
                                <div className="p-8 flex flex-col gap-3">
                                    <Button className="w-full py-5 rounded-2xl" isLoading={cashSaving} onClick={submitCash}>Enregistrer le paiement</Button>
                                    <Button variant="ghost" className="w-full py-4 rounded-2xl text-slate-400" onClick={closeCash}>Annuler</Button>
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="p-10 flex flex-col items-center text-center bg-emerald-50">
                                    <div className="w-20 h-20 rounded-[1.5rem] flex items-center justify-center text-white text-3xl mb-6 shadow-xl bg-emerald-500">✓</div>
                                    <h3 className="text-2xl font-black text-slate-900 tracking-tight">Paiement enregistré</h3>
                                    <p className="text-slate-500 mt-4 text-sm font-bold leading-relaxed">
                                        {cashResult.fullyPaid ? 'L’échéance est entièrement réglée.' : `Reste à payer : ${fcfa(cashResult.remaining)}.`}<br />
                                        Reçu {cashResult.reference}
                                    </p>
                                </div>
                                <div className="p-8 flex flex-col gap-3">
                                    {cashResult.receiptMessage && (
                                        <Button variant="secondary" className="w-full py-5 rounded-2xl" onClick={sendReceipt}>Envoyer le reçu sur WhatsApp</Button>
                                    )}
                                    <a href={cashResult.receiptUrl} target="_blank" rel="noopener" className="w-full py-4 rounded-2xl text-center text-sm font-black text-slate-700 bg-slate-50 hover:bg-slate-100">Voir le reçu</a>
                                    <Button variant="ghost" className="w-full py-4 rounded-2xl text-slate-400" onClick={closeCash}>Fermer</Button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}

            {receiptsTx && (
                <div className="fixed inset-0 z-[300] flex items-center justify-center p-6 animate-in fade-in duration-300">
                    <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-md" onClick={closeReceipts} />
                    <div className="bg-white w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[3rem] shadow-2xl relative z-10 border border-slate-100">
                        <div className="p-10 pb-6 space-y-2">
                            <h3 className="text-2xl font-black text-slate-900 tracking-tight">Versements</h3>
                            <p className="text-sm text-slate-500 font-bold">
                                {receiptsTx.customerName} • {receiptsTx.reference}<br />
                                Versé {fcfa(receiptsTx.amountPaid)} sur {fcfa(receiptsTx.amount)}
                                {receiptsTx.amountPaid < receiptsTx.amount && <> • reste <span className="text-slate-900">{fcfa(receiptsTx.amount - receiptsTx.amountPaid)}</span></>}
                            </p>
                        </div>
                        <ul className="px-10 space-y-3">
                            {receiptsTx.receipts.map(r => (
                                <li key={r.id} className={cn('rounded-2xl border p-4 space-y-2', r.cancelled ? 'border-rose-100 bg-rose-50/50' : 'border-slate-100 bg-slate-50')}>
                                    <div className="flex justify-between items-start gap-4">
                                        <div>
                                            <p className={cn('font-black', r.cancelled ? 'text-slate-400 line-through' : 'text-slate-900')}>{fcfa(r.amount)}</p>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                                                {CHANNEL_LABEL[r.channel]} • {new Date(r.paidAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                                {r.recordedBy && ` • saisi par ${r.recordedBy}`}
                                            </p>
                                            <p className="text-[10px] font-mono text-slate-400 mt-1">{r.reference}</p>
                                        </div>
                                        <div className="flex flex-col items-end gap-1 shrink-0">
                                            {r.token && (
                                                <a href={`/recu/${r.token}`} target="_blank" rel="noopener" className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-slate-900 px-2 py-1">Voir le reçu</a>
                                            )}
                                            {r.channel === 'cash' && !r.cancelled && cancelling?.id !== r.id && (
                                                <button onClick={() => startCancel(r)} className="text-[10px] font-black uppercase tracking-widest text-rose-500 hover:text-rose-700 px-2 py-1">Annuler</button>
                                            )}
                                        </div>
                                    </div>
                                    {r.cancelled && (
                                        <p className="text-[11px] font-bold text-rose-700">
                                            Annulé le {new Date(r.cancelled.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                            {r.cancelled.by && ` par ${r.cancelled.by}`} — {r.cancelled.reason}
                                        </p>
                                    )}
                                    {cancelling?.id === r.id && (
                                        <div className="space-y-3 pt-2">
                                            <Input label="Motif de l’annulation" placeholder="ex. montant mal saisi" maxLength={200} value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
                                            <p className="text-[11px] text-slate-400">Le paiement n’est pas supprimé : il reste dans l’historique, son reçu affichera « annulé » et l’échéance redeviendra à payer.</p>
                                            {cancelError && <p className="text-sm font-bold text-rose-600 bg-rose-50 border border-rose-100 rounded-2xl px-4 py-3">{cancelError}</p>}
                                            <div className="flex gap-2">
                                                <Button variant="danger" size="sm" className="rounded-xl px-4 py-2" isLoading={cancelSaving} onClick={submitCancel}>Confirmer l’annulation</Button>
                                                <Button variant="ghost" size="sm" className="rounded-xl px-4 py-2 text-slate-400" onClick={() => setCancelling(null)}>Retour</Button>
                                            </div>
                                        </div>
                                    )}
                                </li>
                            ))}
                        </ul>
                        <div className="p-8">
                            <Button variant="ghost" className="w-full py-4 rounded-2xl text-slate-400" onClick={closeReceipts}>Fermer</Button>
                        </div>
                    </div>
                </div>
            )}

            <ConfirmationModal
                isOpen={!!selectedTx}
                onClose={() => setSelectedTx(null)}
                onConfirm={confirmRelance}
                title="Relancer le Paiement ?"
                message={`Un message WhatsApp avec le lien de paiement de ${selectedTx?.customerName} (${selectedTx ? fcfa(selectedTx.amount - selectedTx.amountPaid) : ""}) va s'ouvrir : il vous restera à l'envoyer.`}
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
