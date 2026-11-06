
import React, { useState } from 'react';
import { StatCard, Button, Badge, ConfirmationModal, Toast, cn } from '../components/ui';

const MOCK_PAYOUTS = [
    { id: 'PO-9201', amount: 450000, date: '22 Fév 2024', status: 'COMPLETED', method: 'Virement Orange Money' },
    { id: 'PO-9188', amount: 125000, date: '15 Fév 2024', status: 'COMPLETED', method: 'Virement Bancaire (UBA)' },
    { id: 'PO-9172', amount: 200000, date: '08 Fév 2024', status: 'COMPLETED', method: 'Virement Wave' },
];

export const Payouts: React.FC = () => {
    const [isPayoutModalOpen, setIsPayoutModalOpen] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [showToast, setShowToast] = useState(false);

    const availableBalance = 1245000;

    const handleConfirmPayout = () => {
        setIsPayoutModalOpen(false);
        setIsProcessing(true);
        setTimeout(() => {
            setIsProcessing(false);
            setShowToast(true);
        }, 2500);
    };

    return (
        <div className="space-y-10 pb-12">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
                <div>
                    <h2 className="text-4xl font-black text-slate-900 tracking-tighter">Mes Retraits</h2>
                    <p className="text-slate-400 mt-2 font-bold uppercase text-[10px] tracking-[0.3em]">Gérez votre trésorerie et vos virements</p>
                </div>
                <Button
                    variant="secondary"
                    className="w-full md:w-auto px-10 py-5 rounded-3xl text-sm"
                    onClick={() => setIsPayoutModalOpen(true)}
                    isLoading={isProcessing}
                >
                    Demander un virement
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <StatCard
                    label="Solde Disponible"
                    value={`${availableBalance.toLocaleString()} FCFA`}
                    color="emerald"
                    icon={<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
                />
                <StatCard
                    label="Total Retiré"
                    value="2,450,000 FCFA"
                    color="slate"
                    icon={<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" /></svg>}
                />
                <StatCard
                    label="Dernier Retrait"
                    value="450,000 FCFA"
                    color="blue"
                    icon={<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
                />
            </div>

            <div className="bg-white rounded-[3.5rem] border border-slate-100 shadow-sm overflow-hidden">
                <div className="p-10 border-b border-slate-50 flex justify-between items-center">
                    <h3 className="text-xl font-black text-slate-900 tracking-tight">Historique des Virements</h3>
                    <Badge variant="neutral">Vue 12 derniers mois</Badge>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-slate-50">
                                <th className="px-8 py-6 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">ID Retrait</th>
                                <th className="px-8 py-6 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Date</th>
                                <th className="px-8 py-6 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Méthode</th>
                                <th className="px-8 py-6 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Montant</th>
                                <th className="px-8 py-6 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Statut</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {MOCK_PAYOUTS.map((po) => (
                                <tr key={po.id} className="hover:bg-slate-50/50 transition-colors group">
                                    <td className="px-8 py-7">
                                        <span className="font-mono font-black text-sm text-slate-600">#{po.id}</span>
                                    </td>
                                    <td className="px-8 py-7 text-sm font-bold text-slate-500">{po.date}</td>
                                    <td className="px-8 py-7">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400">
                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" /></svg>
                                            </div>
                                            <span className="text-sm font-bold text-slate-700">{po.method}</span>
                                        </div>
                                    </td>
                                    <td className="px-8 py-7 font-black text-slate-900 text-sm">{po.amount.toLocaleString()} FCFA</td>
                                    <td className="px-8 py-7">
                                        <Badge variant="success">Complété</Badge>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <ConfirmationModal
                isOpen={isPayoutModalOpen}
                onClose={() => setIsPayoutModalOpen(false)}
                onConfirm={handleConfirmPayout}
                variant="info"
                title="Vérification du Virement"
                message={`Vous êtes sur le point de virer ${availableBalance.toLocaleString()} FCFA vers votre compte principal Wave. Cette opération est irréversible.`}
                confirmLabel="Confirmer le virement"
                icon={<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-10 h-10"><path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" /></svg>}
            />

            <Toast
                isVisible={showToast}
                onClose={() => setShowToast(false)}
                message="Demande de virement envoyée à la banque !"
                type="success"
            />
        </div>
    );
};
