
import React, { useState, useEffect, useRef } from 'react';
import { LandingPage } from './pages/LandingPage';
import { DemoPage } from './pages/DemoPage';
import { Auth } from './pages/Auth';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './pages/Dashboard';
import { Customers } from './pages/Customers';
import { AdminPanel } from './pages/AdminPanel';
import { PaymentPage } from './pages/PaymentPage';
import { ReceiptPage } from './pages/ReceiptPage';
import { SimulatorPage } from './pages/SimulatorPage';
import { Settings } from './pages/Settings';
import { History } from './pages/History';
import { Payments } from './pages/Payments';
import { Subscriptions } from './pages/Subscriptions';
import { Reports } from './pages/Reports';
import { NotificationsPage } from './pages/NotificationsPage';
import { MerchantDataProvider, useMerchantData } from './hooks/useMerchantData';
import { SessionProvider, useSession } from './hooks/useSession';
import { Role, Permission } from './types';

const timeAgo = (iso: string) => {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "À l'instant";
  if (minutes < 60) return `Il y a ${minutes} min`;
  if (minutes < 24 * 60) return `Il y a ${Math.round(minutes / 60)} h`;
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
};

const FullScreenLoader: React.FC<{ label: string }> = ({ label }) => (
  <div className="flex h-screen w-screen items-center justify-center bg-slate-50">
    <div className="flex flex-col items-center gap-6">
      <div className="h-12 w-12 animate-spin rounded-full border-[4px] border-slate-200 border-t-blue-600 shadow-xl" />
      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 animate-pulse">{label}</p>
    </div>
  </div>
);

const Workspace: React.FC = () => {
  const { user, logout } = useSession();
  const { settings, notifications, messages, isLoading, markAllNotificationsRead } = useMerchantData();
  const [activePage, setActivePage] = useState<string>(user?.role === Role.ADMIN ? 'admin' : 'dashboard');
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);

  const isAdmin = user?.role === Role.ADMIN;
  const unreadCount = notifications.filter(n => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const hasPermission = (p: Permission) => user?.permissions.includes(p);

  if (!isAdmin && isLoading) return <FullScreenLoader label="Connexion au Core FAYEEKU..." />;

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <Sidebar
        activePage={activePage}
        onNavigate={(p) => setActivePage(p)}
        userRole={user?.role || Role.MERCHANT}
        userPermissions={user?.permissions || []}
        businessName={isAdmin ? 'Plateforme' : settings.businessName}
        pendingMessages={messages.length}
        onLogout={logout}
      />

      <main className="flex-1 overflow-y-auto p-4 md:p-8 relative">
        <header className="flex justify-between items-center mb-8 relative z-[100]">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-slate-900 capitalize tracking-tight">
                {activePage === 'admin' ? 'Administration Globale' :
                  activePage === 'dashboard' ? 'Tableau de Bord' :
                    activePage === 'subscriptions' ? 'Abonnements' :
                      activePage === 'customers' ? 'Membres' :
                        activePage === 'payments' ? 'Historique Paiements' :
                          activePage === 'reports' ? 'Rapports' :
                            activePage === 'notifications' ? 'Relances & Alertes' :
                              activePage === 'history' ? 'Historique' :
                                activePage === 'roles' ? 'Rôles' :
                                  activePage === 'settings' ? 'Paramètres' :
                                    activePage}
              </h1>
              {user?.roleName && (
                <span className="px-2 py-0.5 bg-blue-50 text-blue-600 text-[10px] font-black uppercase rounded-full border border-blue-100">
                  {user.roleName}
                </span>
              )}
            </div>
            <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mt-0.5">FAYEEKU • {isAdmin ? 'Console plateforme' : 'Espace marchand'}</p>
          </div>
          <div className="flex items-center gap-4">
            {/* Notification Bell */}
            {!isAdmin && (
            <div className="relative" ref={notificationRef}>
              <button
                aria-label="Notifications"
                onClick={() => setShowNotifications(!showNotifications)}
                className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all shadow-sm border ${showNotifications ? 'bg-blue-600 text-white border-blue-600' : 'bg-white border-slate-200 text-slate-400 hover:border-blue-100'
                  }`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                </svg>
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-slate-50 animate-bounce">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Dropdown */}
              {showNotifications && (
                <div className="absolute right-0 mt-4 w-[380px] bg-white rounded-[2rem] shadow-2xl border border-slate-100 overflow-hidden animate-in slide-in-from-top-4 duration-300">
                  <div className="p-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                    <h4 className="font-black text-slate-900 uppercase tracking-widest text-xs">Notifications</h4>
                    <button onClick={() => markAllNotificationsRead()} className="text-[10px] font-black text-blue-600 uppercase hover:underline">Tout lire</button>
                  </div>
                  <div className="max-h-[400px] overflow-y-auto">
                    {notifications.length > 0 ? (
                      notifications.slice(0, 20).map(n => (
                        <div key={n.id} className={`p-6 border-b border-slate-50 hover:bg-slate-50 transition-colors relative ${!n.read ? 'bg-blue-50/30' : ''}`}>
                          <div className="flex gap-4">
                            <div className={`w-10 h-10 rounded-xl shrink-0 flex items-center justify-center ${n.type === 'payment_success' ? 'bg-emerald-100 text-emerald-600' :
                              n.status === 'error' ? 'bg-rose-100 text-rose-600' :
                                n.type === 'new_customer' || n.type === 'reminder' ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-600'
                              }`}>
                              {n.type === 'payment_success' && '✓'}
                              {n.status === 'error' && '!'}
                              {n.type === 'new_customer' && '👤'}
                              {n.type === 'reminder' && '✉'}
                              {n.type === 'system' && '⚙️'}
                            </div>
                            <div>
                              <p className="text-sm font-black text-slate-900">{n.title}</p>
                              <p className="text-xs text-slate-500 mt-1 leading-relaxed">{n.desc}</p>
                              <p className="text-[10px] font-bold text-slate-400 mt-2 uppercase tracking-widest">{timeAgo(n.time)}</p>
                            </div>
                          </div>
                          {!n.read && <div className="absolute top-6 right-6 w-2 h-2 bg-blue-600 rounded-full"></div>}
                        </div>
                      ))
                    ) : (
                      <div className="p-12 text-center">
                        <p className="text-slate-400 text-sm font-bold">Aucune notification</p>
                      </div>
                    )}
                  </div>
                  <div className="p-4 text-center">
                    <button
                      onClick={() => {
                        setActivePage('history');
                        setShowNotifications(false);
                      }}
                      className="text-xs font-black text-slate-400 uppercase tracking-widest hover:text-blue-600 transition-colors"
                    >
                      Voir l'historique complet
                    </button>
                  </div>
                </div>
              )}
            </div>
            )}

            {/* Header Right */}
            <div className="flex items-center gap-6">
              <div className="hidden md:flex flex-col items-end">
                <span className="text-sm font-black text-slate-900 tracking-tight">{isAdmin ? user?.name : settings.businessName}</span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{isAdmin ? 'Administrateur' : user?.name}</span>
              </div>
              {/* Initiale affichée localement : le nom n'est envoyé à aucun service tiers */}
              <button aria-label="Paramètres" className="w-10 h-10 rounded-xl bg-blue-800 text-white font-black border-2 border-white shadow-sm flex items-center justify-center" onClick={() => setActivePage('settings')}>
                {(user?.name ?? '?').charAt(0).toUpperCase()}
              </button>
            </div>
          </div>
        </header>

        <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
          {!isAdmin && (
            <>
              {activePage === 'dashboard' && hasPermission(Permission.VIEW_DASHBOARD) && <Dashboard onNavigate={setActivePage} />}
              {activePage === 'customers' && hasPermission(Permission.MANAGE_CUSTOMERS) && <Customers />}
              {activePage === 'subscriptions' && <Subscriptions />}
              {activePage === 'payments' && <Payments />}
              {activePage === 'reports' && <Reports />}
              {activePage === 'notifications' && <NotificationsPage />}
              {activePage === 'history' && <History />}
              {activePage === 'settings' && <Settings />}
            </>
          )}
          {isAdmin && (
            <>
              {activePage === 'admin' && <AdminPanel />}
              {activePage === 'roles' && <AdminPanel initialTab="roles" />}
              {activePage === 'settings' && <AdminPanel initialTab="system" />}
            </>
          )}
        </div>
      </main>
    </div>
  );
};

const Root: React.FC = () => {
  const { user, restoring } = useSession();
  const [view, setView] = useState<'landing' | 'auth' | 'demo'>('landing');

  // Pages publiques, accessibles sans compte
  const path = window.location.pathname;
  if (path.startsWith('/pay/')) return <PaymentPage token={decodeURIComponent(path.slice('/pay/'.length))} />;
  if (path.startsWith('/recu/')) return <ReceiptPage token={decodeURIComponent(path.slice('/recu/'.length))} />;
  if (path.startsWith('/simulateur/')) return <SimulatorPage transactionId={decodeURIComponent(path.slice('/simulateur/'.length))} />;

  if (restoring) return <FullScreenLoader label="Chargement..." />;

  if (user) {
    return (
      <MerchantDataProvider enabled={user.role === Role.MERCHANT}>
        <Workspace />
      </MerchantDataProvider>
    );
  }

  if (view === 'demo') return <DemoPage onGetStarted={() => setView('auth')} onBack={() => setView('landing')} />;
  if (view === 'auth') return <Auth onBack={() => setView('landing')} />;
  return <LandingPage onGetStarted={() => setView('auth')} onDemo={() => setView('demo')} />;
};

const App: React.FC = () => (
  <SessionProvider>
    <Root />
  </SessionProvider>
);

export default App;
