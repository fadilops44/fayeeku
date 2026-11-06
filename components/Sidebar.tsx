
import React from 'react';
import { ICONS } from '../constants';
import { Role, Permission } from '../types';
import { useMerchantData } from '../hooks/useMerchantData';

interface SidebarProps {
  activePage: string;
  onNavigate: (page: string) => void;
  userRole: Role;
  userPermissions: Permission[];
  businessName?: string;
  // Nombre de messages de relance préparés et pas encore envoyés
  pendingMessages?: number;
  onLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activePage, onNavigate, userRole, userPermissions, businessName = '', pendingMessages = 0, onLogout }) => {
  const { settings } = useMerchantData();
  const isAdmin = userRole === Role.ADMIN;
  const merchantItems = [
    { id: 'dashboard', label: 'Tableau de Bord', icon: ICONS.Dashboard },
    { id: 'customers', label: 'Membres', icon: ICONS.Customers },
    {
      id: 'payments', label: 'Paiements', icon: (props: any) => (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H3m-2.25 0c.621 0 1.125.504 1.125 1.125V18M3 3h.75M4.5 3h.75M6 3h.75m10.5 0h.75m1.5 0h.75m1.5 0h.75M6 21h.75m1.5 0h.75m1.5 0h.75m10.5-15V5.25c0-.621.504-1.125 1.125-1.125H21m-2.25 0c.621 0 1.125.504 1.125 1.125V18" />
        </svg>
      )
    },
    {
      id: 'subscriptions', label: 'Abonnements', icon: (props: any) => (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
        </svg>
      )
    },
    {
      id: 'reports', label: 'Rapports', icon: (props: any) => (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" />
        </svg>
      )
    },
    {
      id: 'notifications', label: 'Relances', icon: (props: any) => (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75v-.7V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" />
        </svg>
      )
    },
    { id: 'settings', label: 'Paramètres', icon: ICONS.Settings },
  ];

  const adminItems = [
    { id: 'admin', label: 'Console', icon: ICONS.Dashboard },
    { id: 'roles', label: 'Rôles', icon: ICONS.Settings },
    { id: 'settings', label: 'Système', icon: ICONS.Settings },
  ];

  const items = userRole === Role.ADMIN
    ? adminItems
    : merchantItems;

  return (
    <aside className="w-20 md:w-72 bg-slate-900 text-white flex flex-col transition-all duration-300 h-screen shrink-0">
      <div className="p-6 md:p-8 flex items-center gap-4">
        {/* Profile Card */}
        <div className="flex items-center gap-4 bg-slate-900/50 p-5 rounded-[2rem] border border-white/5 group hover:bg-slate-900 transition-all cursor-pointer">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-black shadow-lg">
            {!isAdmin && settings.logo ? <img src={settings.logo} alt="" className="w-full h-full object-cover rounded-2xl" /> : (businessName.charAt(0) || 'F')}
          </div>
          <div className="overflow-hidden">
            <span className="text-white font-black block text-sm tracking-tight truncate">{businessName}</span>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              {isAdmin ? 'Administration' : 'Espace marchand'}
            </span>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-4 py-8 flex flex-col gap-2 overflow-y-auto">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`flex items-center gap-4 px-4 py-4 rounded-2xl transition-all group ${activePage === item.id
              ? 'bg-blue-600 text-white shadow-xl shadow-blue-900/40'
              : 'text-slate-500 hover:bg-slate-800 hover:text-white'
              }`}
          >
            <item.icon className="w-6 h-6 shrink-0" />
            <span className="font-bold text-sm hidden md:block">{item.label}</span>
            {item.id === 'notifications' && pendingMessages > 0 && (
              <span className="ml-auto hidden md:inline-flex min-w-6 h-6 px-2 rounded-full bg-rose-500 text-white text-[10px] font-black items-center justify-center">{pendingMessages}</span>
            )}
          </button>
        ))}
      </nav>

      <div className="p-6 hidden md:block">
        <button
          onClick={onLogout}
          className="w-full mt-6 py-4 flex items-center justify-center gap-3 text-sm font-bold text-slate-500 hover:text-white hover:bg-red-600/10 hover:text-red-500 rounded-2xl transition-all"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
          </svg>
          Déconnexion
        </button>
      </div>
    </aside>
  );
};
