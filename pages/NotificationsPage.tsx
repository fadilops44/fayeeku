
import React from 'react';
import { Badge, Pagination, cn } from '../components/ui';
import { usePagination } from '../hooks/usePagination';

import { useMerchantData } from '../hooks/useMerchantData';

const KIND_LABEL: Record<string, string> = {
    'J-2': 'Rappel J-2',
    'J-1': 'Rappel J-1',
    J0: 'Jour de l’échéance',
    RELANCE_1: 'Relance 1',
    RELANCE_2: 'Relance 2',
    RELANCE_3: 'Dernière relance',
    SUSPENSION: 'Suspension',
    RECU: 'Reçu de paiement',
    MANUEL: 'Relance manuelle',
};

const TYPE_LABEL: Record<string, string> = {
    payment_success: 'Paiement',
    payment_failed: 'Échec',
    suspension: 'Suspension',
    new_customer: 'Membre',
    reminder: 'Relances',
    system: 'Système',
};

export const NotificationsPage: React.FC = () => {
    const { notifications, messages, markMessageOpened, markMessageSent } = useMerchantData();
    const { pageItems: pageMessages, pagination: messagesPagination } = usePagination(messages, 5);
    const { pageItems: pageNotifications, pagination: notificationsPagination } = usePagination(notifications, 10);

    // 1. Ouvre WhatsApp avec le message prérempli (Fayeeku ne sait pas si le message part vraiment)
    const open = (id: string, link: string) => {
        window.open(link, '_blank', 'noopener');
        markMessageOpened(id).catch(() => undefined);
    };
    // 2. Le gérant déclare l'avoir envoyé : seule une relance déclarée envoyée permet, 24 h plus tard, la suspension
    const confirmSent = (id: string) => markMessageSent(id).catch(() => undefined);

    return (
        <div className="space-y-12 pb-12">
            <section className="space-y-6">
                <div>
                    <h2 className="text-4xl font-black text-slate-900 tracking-tighter">Messages à envoyer</h2>
                    <p className="text-slate-400 font-bold mt-2 uppercase text-[10px] tracking-[0.3em]">Préparés automatiquement selon le calendrier des échéances</p>
                    <p className="text-xs text-slate-500 mt-3 max-w-2xl">Ouvrez le message dans WhatsApp, envoyez-le, puis confirmez l’envoi. Un membre n’est jamais suspendu sans qu’une relance de retard ait été déclarée envoyée depuis au moins 24 h. Fayeeku ne peut pas vérifier la réception.</p>
                </div>
                {messages.length === 0 ? (
                    <p className="bg-white p-8 rounded-[2.5rem] border border-slate-100 text-sm text-slate-400">Aucun message en attente. Les rappels apparaîtront ici à J-2, J-1, le jour de l’échéance puis en cas de retard.</p>
                ) : (
                    <div className="space-y-3">
                        {pageMessages.map((m) => (
                            <div key={m.id} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center gap-4">
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-3 flex-wrap">
                                        <p className="font-black text-slate-900">{m.customerName}</p>
                                        <Badge variant={m.kind === 'SUSPENSION' ? 'error' : m.kind.startsWith('RELANCE') ? 'warning' : m.kind === 'RECU' ? 'success' : 'info'}>{KIND_LABEL[m.kind] ?? m.kind}</Badge>
                                        <span className={cn('text-[10px] font-black uppercase tracking-widest', m.status === 'OPENED' ? 'text-amber-600' : 'text-slate-400')}>
                                            {m.status === 'OPENED' ? 'Ouvert dans WhatsApp • envoi à confirmer' : 'Préparé'}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-2 whitespace-pre-line line-clamp-3">{m.body}</p>
                                </div>
                                <div className="shrink-0 flex flex-col gap-2">
                                    <button onClick={() => open(m.id, m.waLink)} className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black">
                                        {m.status === 'OPENED' ? 'Rouvrir dans WhatsApp' : 'Envoyer sur WhatsApp'}
                                    </button>
                                    {m.status === 'OPENED' && (
                                        <button onClick={() => confirmSent(m.id)} className="px-6 py-3 rounded-xl border-2 border-slate-900 text-slate-900 text-xs font-black hover:bg-slate-50">
                                            J’ai envoyé le message
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                        <Pagination {...messagesPagination} className="px-2" />
                    </div>
                )}
            </section>

            <section className="space-y-6">
                <div>
                    <h2 className="text-3xl font-black text-slate-900 tracking-tighter">Notifications</h2>
                    <p className="text-slate-400 font-bold mt-2 uppercase text-[10px] tracking-[0.3em]">Activités et alertes opérationnelles</p>
                </div>

                <div className="space-y-4">
                    {notifications.length === 0 && <p className="text-sm text-slate-400">Aucune notification.</p>}
                    {pageNotifications.map((n) => (
                        <div key={n.id} className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-6 group hover:shadow-lg transition-all">
                            <div className={cn(
                                "w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border-4 border-white shadow-sm transition-transform group-hover:scale-110",
                                n.status === 'success' ? 'bg-emerald-50 text-emerald-600' :
                                    n.status === 'error' ? 'bg-rose-50 text-rose-600' :
                                        n.status === 'info' ? 'bg-blue-50 text-blue-600' : 'bg-slate-100 text-slate-600'
                            )}>
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                                </svg>
                            </div>
                            <div className="flex-1">
                                <div className="flex justify-between items-start gap-4">
                                    <h4 className="font-black text-slate-900 tracking-tight">{n.title}</h4>
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest shrink-0">
                                        {new Date(n.time).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>
                                <p className="text-sm text-slate-500 font-medium mt-1">{n.desc}</p>
                            </div>
                            <div className="hidden sm:inline-flex"><Badge variant={n.status}>{TYPE_LABEL[n.type] ?? n.type}</Badge></div>
                        </div>
                    ))}
                    <Pagination {...notificationsPagination} className="px-2" />
                </div>
            </section>
        </div>
    );
};
