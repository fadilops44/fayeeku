
import React from 'react';
import { Badge, cn } from '../components/ui';

import { useMerchantData } from '../hooks/useMerchantData';

export const NotificationsPage: React.FC = () => {
    const { notifications } = useMerchantData();
    return (
        <div className="space-y-8 pb-12">
            <div>
                <h2 className="text-4xl font-black text-slate-900 tracking-tighter">Notifications</h2>
                <p className="text-slate-400 font-bold mt-2 uppercase text-[10px] tracking-[0.3em]">Activités et alertes opérationnelles</p>
            </div>

            <div className="space-y-4">
                {notifications.map((n) => (
                    <div key={n.id} className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-6 group hover:shadow-lg transition-all">
                        <div className={cn(
                            "w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border-4 border-white shadow-sm transition-transform group-hover:scale-110",
                            n.status === 'success' ? 'bg-emerald-50 text-emerald-600' :
                                n.status === 'danger' ? 'bg-rose-50 text-rose-600' :
                                    n.status === 'info' ? 'bg-blue-50 text-blue-600' : 'bg-slate-100 text-slate-600'
                        )}>
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                            </svg>
                        </div>
                        <div className="flex-1">
                            <div className="flex justify-between items-start">
                                <h4 className="font-black text-slate-900 tracking-tight">{n.title}</h4>
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{n.time}</span>
                            </div>
                            <p className="text-sm text-slate-500 font-medium mt-1">{n.desc}</p>
                        </div>
                        <Badge variant={n.status as any} className="hidden sm:inline-flex">{n.type}</Badge>
                    </div>
                ))}
            </div>
        </div>
    );
};
