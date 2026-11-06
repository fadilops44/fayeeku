
import React, { useState } from 'react';
import { Permission, RoleDefinition } from '../types';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import {
  BarChart3, Users, Zap, Gem, Search, Download, Eye, Slash, ShieldCheck,
  FileText, CheckCircle2, XCircle, Settings, ChevronRight, Activity
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const VOLUME_DATA = [
  { name: 'Lun', value: 4000000 },
  { name: 'Mar', value: 3000000 },
  { name: 'Mer', value: 2000000 },
  { name: 'Jeu', value: 2780000 },
  { name: 'Ven', value: 1890000 },
  { name: 'Sam', value: 2390000 },
  { name: 'Dim', value: 3490000 },
];

const INITIAL_ROLES: RoleDefinition[] = [
  {
    id: '1',
    name: 'Gérant Boutique',
    description: 'Accès complet aux opérations quotidiennes de la boutique.',
    permissions: [Permission.VIEW_DASHBOARD, Permission.MANAGE_CUSTOMERS, Permission.MANAGE_SCHEDULES, Permission.VIEW_REPORTS],
    isSystem: true
  },
  {
    id: '2',
    name: 'Comptable',
    description: 'Accès limité aux rapports financiers et facturation.',
    permissions: [Permission.VIEW_DASHBOARD, Permission.VIEW_REPORTS],
    isSystem: true
  }
];

interface Merchant {
  id: string;
  name: string;
  email: string;
  status: 'verified' | 'pending' | 'suspended';
  volume: number;
  joinedAt: string;
  plan: 'Free' | 'Pro' | 'Enterprise';
}

const MOCK_MERCHANTS: Merchant[] = [
  { id: 'm1', name: 'Xarala Academy', email: 'contact@xarala.sn', status: 'verified', volume: 12500000, joinedAt: '2024-01-12', plan: 'Pro' },
  { id: 'm2', name: 'Galsen Fitness', email: 'fitness@galsen.sn', status: 'verified', volume: 4500000, joinedAt: '2024-02-05', plan: 'Free' },
  { id: 'm3', name: 'Sen School', email: 'admin@senschool.edu', status: 'pending', volume: 0, joinedAt: '2024-03-18', plan: 'Pro' },
  { id: 'm4', name: 'Freelance Hub', email: 'hub@freelance.sn', status: 'suspended', volume: 1200000, joinedAt: '2023-11-20', plan: 'Free' },
  { id: 'm5', name: 'Dakar Tech', email: 'hello@dakartech.sn', status: 'verified', volume: 8900000, joinedAt: '2023-12-01', plan: 'Enterprise' },
];

export const AdminPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'hub' | 'merchants' | 'roles' | 'kyc'>('hub');
  const [roles, setRoles] = useState<RoleDefinition[]>(INITIAL_ROLES);
  const [merchants] = useState<Merchant[]>(MOCK_MERCHANTS);

  const togglePermission = (roleId: string, permission: Permission) => {
    setRoles(prev => prev.map(role => {
      if (role.id !== roleId) return role;
      const hasPermission = role.permissions.includes(permission);
      return {
        ...role,
        permissions: hasPermission
          ? role.permissions.filter(p => p !== permission)
          : [...role.permissions, permission]
      };
    }));
  };

  return (
    <div className="space-y-8 pb-20 animate-in fade-in duration-700">
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tight">Console Propriétaire</h2>
          <p className="text-slate-400 font-bold text-[10px] uppercase tracking-[0.2em] mt-2 flex items-center gap-2">
            <Activity className="w-3 h-3 text-emerald-500" />
            Gestion globale de l'écosystème FAYEEKU
          </p>
        </div>
        <div className="flex flex-wrap gap-2 bg-white p-2 rounded-[1.5rem] border border-slate-100 shadow-sm">
          {[
            { id: 'hub', label: 'Overview', icon: BarChart3 },
            { id: 'merchants', label: 'Marchands', icon: Users },
            { id: 'kyc', label: 'KYC', icon: ShieldCheck },
            { id: 'roles', label: 'Permissions', icon: Settings },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "px-5 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2.5",
                activeTab === tab.id
                  ? "bg-slate-900 text-white shadow-xl shadow-slate-200"
                  : "text-slate-400 hover:text-slate-600 hover:bg-slate-50"
              )}
            >
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'hub' && (
        <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-700">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { label: 'Volume Global (GMV)', value: '45,890,000', unit: 'CFA', trend: '+12.5%', icon: BarChart3, color: 'blue' },
              { label: 'Marchands Actifs', value: '1,240', unit: 'SME', trend: '+48', icon: Users, color: 'emerald' },
              { label: 'Taux de Succès', value: '98.2', unit: '%', trend: '+0.4%', icon: Zap, color: 'amber' },
              { label: 'Revenus Plateforme', value: '4,200,000', unit: 'CFA', trend: '+8.2%', icon: Gem, color: 'indigo' },
            ].map((stat, i) => (
              <div key={i} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm relative overflow-hidden group hover:shadow-2xl hover:-translate-y-1 transition-all duration-500">
                <div className="relative z-10">
                  <div className="flex justify-between items-center mb-6">
                    <div className={cn(
                      "w-14 h-14 rounded-2xl flex items-center justify-center transition-transform duration-500 group-hover:scale-110",
                      `bg-${stat.color}-50 text-${stat.color}-600`
                    )}>
                      <stat.icon className="w-6 h-6" />
                    </div>
                    <span className="text-[10px] font-black text-emerald-500 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-100/50">
                      {stat.trend}
                    </span>
                  </div>
                  <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.15em]">{stat.label}</p>
                  <div className="flex items-baseline gap-2 mt-2">
                    <h4 className="text-3xl font-black text-slate-900 tracking-tighter">{stat.value}</h4>
                    <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">{stat.unit}</span>
                  </div>
                </div>
                <div className={cn(
                  "absolute -right-6 -bottom-6 w-32 h-32 rounded-full transition-transform duration-1000 group-hover:scale-150 opacity-20",
                  `bg-${stat.color}-100`
                )}></div>
              </div>
            ))}
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-sm">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-10">
                <div>
                  <h3 className="text-2xl font-black text-slate-900 tracking-tight">Volume de Transactions</h3>
                  <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] mt-2">Performance des 7 derniers jours</p>
                </div>
                <div className="flex gap-2">
                  <button className="bg-slate-900 text-white px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest">7 Jours</button>
                  <button className="bg-slate-50 text-slate-400 px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-slate-100 transition-all">30 Jours</button>
                </div>
              </div>
              <div className="h-[340px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={VOLUME_DATA}>
                    <defs>
                      <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0f172a" stopOpacity={0.1} />
                        <stop offset="95%" stopColor="#0f172a" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fontWeight: 800, fill: '#94a3b8' }}
                      dy={15}
                    />
                    <YAxis hide />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '24px',
                        border: 'none',
                        boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15)',
                        fontWeight: 900,
                        fontSize: '12px',
                        padding: '16px'
                      }}
                      itemStyle={{ color: '#0f172a' }}
                      formatter={(value: number) => [`${value.toLocaleString()} CFA`, 'Volume']}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke="#0f172a"
                      strokeWidth={4}
                      fillOpacity={1}
                      fill="url(#colorValue)"
                      animationDuration={2000}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-slate-900 p-10 rounded-[3.5rem] shadow-2xl relative overflow-hidden group">
              <div className="relative z-10 h-full flex flex-col">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-2xl font-black text-white tracking-tight">Répartition</h3>
                    <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] mt-2">Wave vs Orange Money</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                    <Zap className="w-5 h-5 text-amber-400" />
                  </div>
                </div>

                <div className="mt-14 space-y-10 flex-1">
                  <div className="space-y-4">
                    <div className="flex justify-between items-end">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[#1DA1F2] flex items-center justify-center text-white font-black text-xs">W</div>
                        <span className="text-[10px] font-black text-white uppercase tracking-widest">Wave Senegal</span>
                      </div>
                      <span className="text-3xl font-black text-blue-400 tracking-tighter">68%</span>
                    </div>
                    <div className="h-2.5 bg-white/10 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500 rounded-full w-[68%] transition-all duration-1000"></div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex justify-between items-end">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[#FF7900] flex items-center justify-center text-white font-black text-xs">OM</div>
                        <span className="text-[10px] font-black text-white uppercase tracking-widest">Orange Money</span>
                      </div>
                      <span className="text-3xl font-black text-orange-400 tracking-tighter">32%</span>
                    </div>
                    <div className="h-2.5 bg-white/10 rounded-full overflow-hidden">
                      <div className="h-full bg-orange-500 rounded-full w-[32%] transition-all duration-1000"></div>
                    </div>
                  </div>
                </div>

                <div className="mt-auto pt-10 border-t border-white/10">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-xl">🚀</div>
                      <div>
                        <p className="text-xs font-black text-white">Objectif mensuel</p>
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">85% du volume atteint</p>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-slate-600" />
                  </div>
                </div>
              </div>
              <div className="absolute top-0 right-0 w-80 h-80 bg-blue-600/10 rounded-full -mr-40 -mt-40 blur-[100px] group-hover:bg-blue-600/20 transition-all duration-1000"></div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'merchants' && (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="relative w-full md:w-[480px]">
              <Search className="w-5 h-5 absolute left-5 top-1/2 -translate-y-1/2 text-slate-300" />
              <input
                type="text"
                placeholder="Rechercher par nom, email ou NINEA..."
                className="w-full pl-14 pr-6 py-5 bg-white border border-slate-100 rounded-[1.5rem] text-sm font-bold outline-none focus:border-slate-900 focus:ring-4 focus:ring-slate-50 transition-all shadow-sm"
              />
            </div>
            <div className="flex gap-3 w-full md:w-auto">
              <button className="flex-1 md:flex-none px-8 py-5 bg-white border border-slate-100 text-slate-900 rounded-[1.5rem] font-black text-[10px] uppercase tracking-widest hover:bg-slate-50 transition-all flex items-center justify-center gap-2">
                <Download className="w-4 h-4" />
                Exporter
              </button>
              <button className="flex-1 md:flex-none px-8 py-5 bg-slate-900 text-white rounded-[1.5rem] font-black text-[10px] uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl shadow-slate-200">
                Nouveau Marchand
              </button>
            </div>
          </div>

          <div className="bg-white rounded-[3.5rem] border border-slate-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] bg-slate-50/50">
                    <th className="px-10 py-8">Marchand & Plan</th>
                    <th className="px-10 py-8">Statut KYC</th>
                    <th className="px-10 py-8">Volume Total</th>
                    <th className="px-10 py-8">Inscription</th>
                    <th className="px-10 py-8 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {merchants.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/30 transition-colors group">
                      <td className="px-10 py-8">
                        <div className="flex items-center gap-5">
                          <div className="w-14 h-14 rounded-2xl bg-slate-50 flex items-center justify-center font-black text-slate-400 group-hover:bg-slate-900 group-hover:text-white transition-all duration-500">
                            {m.name.charAt(0)}
                          </div>
                          <div>
                            <span className="font-black text-slate-900 block text-base tracking-tight">{m.name}</span>
                            <div className="flex items-center gap-2 mt-1">
                              <span className={cn(
                                "text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border",
                                m.plan === 'Enterprise' ? 'text-indigo-600 bg-indigo-50 border-indigo-100' :
                                  m.plan === 'Pro' ? 'text-blue-600 bg-blue-50 border-blue-100' :
                                    'text-slate-400 bg-slate-50 border-slate-100'
                              )}>{m.plan}</span>
                              <span className="text-[9px] font-bold text-slate-300 lowercase">{m.email}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-10 py-8">
                        <div className="flex items-center gap-2">
                          <div className={cn(
                            "w-2 h-2 rounded-full",
                            m.status === 'verified' ? 'bg-emerald-500' :
                              m.status === 'pending' ? 'bg-amber-500' : 'bg-rose-500'
                          )}></div>
                          <span className={cn(
                            "text-[10px] font-black uppercase tracking-widest",
                            m.status === 'verified' ? 'text-emerald-600' :
                              m.status === 'pending' ? 'text-amber-600' : 'text-rose-600'
                          )}>{m.status}</span>
                        </div>
                      </td>
                      <td className="px-10 py-8">
                        <span className="font-black text-slate-900 text-base">{m.volume.toLocaleString()} <span className="text-[10px] text-slate-300 font-bold">CFA</span></span>
                      </td>
                      <td className="px-10 py-8">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{m.joinedAt}</span>
                      </td>
                      <td className="px-10 py-8 text-right">
                        <div className="flex justify-end gap-3">
                          <button className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center hover:bg-slate-900 hover:text-white transition-all duration-500" title="Détails">
                            <Eye className="w-5 h-5" />
                          </button>
                          <button className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center hover:bg-rose-50 hover:text-rose-600 transition-all duration-500" title="Suspendre">
                            <Slash className="w-5 h-5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'kyc' && (
        <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="bg-slate-900 p-10 rounded-[3.5rem] flex flex-col lg:flex-row items-center gap-10 relative overflow-hidden">
            <div className="w-20 h-20 bg-white/10 rounded-[2rem] flex items-center justify-center text-4xl relative z-10">🛡️</div>
            <div className="flex-1 text-center lg:text-left relative z-10">
              <h3 className="text-2xl font-black text-white tracking-tight">Vérifications en attente</h3>
              <p className="text-slate-400 text-sm font-medium mt-2">Il y a 3 dossiers KYC qui nécessitent votre approbation immédiate pour débloquer les limites de transaction.</p>
            </div>
            <button className="w-full lg:w-auto px-10 py-5 bg-white text-slate-900 rounded-[1.5rem] font-black text-[10px] uppercase tracking-widest hover:bg-slate-100 transition-all shadow-2xl relative z-10">
              Traiter les dossiers
            </button>
            <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/20 rounded-full -mr-48 -mt-48 blur-[100px]"></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { name: 'Sen School', doc: 'NINEA', date: 'Il y a 2h', status: 'pending', icon: FileText },
              { name: 'Boutique Aliou', doc: 'Registre Commerce', date: 'Il y a 5h', status: 'pending', icon: ShieldCheck },
              { name: 'Tech Solutions', doc: 'ID Dirigeant', date: 'Hier', status: 'pending', icon: Users },
            ].map((item, i) => (
              <div key={i} className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 group">
                <div className="flex justify-between items-start mb-8">
                  <div className="w-16 h-16 bg-slate-50 rounded-[1.5rem] flex items-center justify-center text-slate-400 group-hover:bg-slate-900 group-hover:text-white transition-all duration-500">
                    <item.icon className="w-7 h-7" />
                  </div>
                  <span className="px-4 py-2 bg-amber-50 text-amber-600 text-[9px] font-black uppercase tracking-widest rounded-full border border-amber-100/50">
                    En attente
                  </span>
                </div>
                <h4 className="text-xl font-black text-slate-900 tracking-tight">{item.name}</h4>
                <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] mt-2">{item.doc}</p>
                <div className="flex items-center gap-2 mt-6 text-slate-300">
                  <Activity className="w-3 h-3" />
                  <p className="text-[10px] font-bold italic">{item.date}</p>
                </div>

                <div className="mt-10 flex gap-3">
                  <button className="flex-1 py-4 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Approuver
                  </button>
                  <button className="w-14 h-14 bg-slate-50 text-slate-400 rounded-2xl flex items-center justify-center hover:bg-rose-50 hover:text-rose-600 transition-all duration-500">
                    <XCircle className="w-6 h-6" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'roles' && (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <h3 className="text-3xl font-black text-slate-900 tracking-tight">Configuration des Rôles</h3>
              <p className="text-slate-500 text-sm font-medium mt-2">Définissez les capacités par défaut pour chaque type de collaborateur marchand.</p>
            </div>
            <button className="w-full md:w-auto px-10 py-5 bg-slate-900 text-white rounded-[1.5rem] font-black text-[10px] uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl">
              Nouveau Rôle
            </button>
          </div>

          <div className="grid grid-cols-1 gap-8">
            {roles.map(role => (
              <div key={role.id} className="bg-white rounded-[3.5rem] border border-slate-100 p-12 shadow-sm group hover:border-slate-900 transition-all duration-500">
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-12">
                  <div className="max-w-md">
                    <div className="flex items-center gap-4 mb-4">
                      <h4 className="text-2xl font-black text-slate-900 tracking-tight">{role.name}</h4>
                      {role.isSystem && (
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-900 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">Système</span>
                      )}
                    </div>
                    <p className="text-sm text-slate-500 leading-relaxed font-medium">{role.description}</p>
                  </div>

                  <div className="flex-1">
                    <div className="flex flex-wrap gap-3">
                      {Object.values(Permission).filter(p => p !== Permission.SYSTEM_ADMIN).map(permission => {
                        const isGranted = role.permissions.includes(permission);
                        return (
                          <button
                            key={permission}
                            onClick={() => togglePermission(role.id, permission)}
                            className={cn(
                              "px-5 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border",
                              isGranted
                                ? "bg-slate-900 text-white border-slate-900 shadow-xl shadow-slate-200"
                                : "bg-slate-50 text-slate-400 border-slate-100 hover:border-slate-300"
                            )}
                          >
                            {permission.replace('_', ' ')}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <button className="w-14 h-14 bg-slate-50 text-slate-400 rounded-2xl hover:text-slate-900 hover:bg-slate-100 transition-all flex items-center justify-center">
                      <Settings className="w-6 h-6" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};


