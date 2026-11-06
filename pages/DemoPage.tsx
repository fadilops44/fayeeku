
import React, { useState, useEffect } from 'react';

interface DemoPageProps {
    onGetStarted: () => void;
    onBack: () => void;
}

// ── Icon helpers ──────────────────────────────────────────────────────────────
const IconArrow = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
        <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
    </svg>
);
const IconBack = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
        <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
    </svg>
);
const IconGrid = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor" className="w-5 h-5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
    </svg>
);
const IconUsers = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor" className="w-5 h-5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
    </svg>
);
const IconCalendar = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor" className="w-5 h-5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
    </svg>
);
const IconChart = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor" className="w-5 h-5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
    </svg>
);
const IconSettings = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor" className="w-5 h-5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
);

// ── Section label ─────────────────────────────────────────────────────────────
const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-5">{children}</p>
);

// ── Bar chart ─────────────────────────────────────────────────────────────────
const BarChart: React.FC = () => {
    const [animated, setAnimated] = useState(false);
    const bars = [
        { label: 'Lun', wave: 30, orange: 15 },
        { label: 'Mar', wave: 48, orange: 24 },
        { label: 'Mer', wave: 38, orange: 20 },
        { label: 'Jeu', wave: 60, orange: 31 },
        { label: 'Ven', wave: 44, orange: 23 },
        { label: 'Sam', wave: 53, orange: 27 },
        { label: 'Dim', wave: 36, orange: 19 },
    ];
    useEffect(() => {
        const t = setTimeout(() => setAnimated(true), 400);
        return () => clearTimeout(t);
    }, []);
    return (
        <div className="flex items-end gap-1.5 h-28 w-full">
            {bars.map((b, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <div className="w-full flex flex-col justify-end gap-0.5" style={{ height: 100 }}>
                        <div
                            className="w-full bg-orange-400/70 rounded-t-sm transition-all duration-700"
                            style={{ height: animated ? `${b.orange / 91 * 100 * 0.38}px` : '0px', transitionDelay: `${i * 70}ms` }}
                        />
                        <div
                            className="w-full bg-blue-500 rounded-t-sm transition-all duration-700"
                            style={{ height: animated ? `${b.wave / 91 * 100 * 0.55}px` : '0px', transitionDelay: `${i * 70}ms` }}
                        />
                    </div>
                    <span className="text-slate-400 text-[9px] font-medium">{b.label}</span>
                </div>
            ))}
        </div>
    );
};

// ── Transaction row ───────────────────────────────────────────────────────────
const TxRow: React.FC<{
    name: string;
    amount: string;
    status: 'success' | 'pending' | 'failed';
    method: string;
    delay: number;
}> = ({ name, amount, status, method, delay }) => {
    const [visible, setVisible] = useState(false);
    useEffect(() => {
        const t = setTimeout(() => setVisible(true), delay);
        return () => clearTimeout(t);
    }, [delay]);
    const cfg = {
        success: { bg: 'bg-emerald-50', text: 'text-emerald-600', dot: 'bg-emerald-500', label: 'Réussi' },
        pending: { bg: 'bg-amber-50', text: 'text-amber-600', dot: 'bg-amber-400', label: 'En cours' },
        failed: { bg: 'bg-rose-50', text: 'text-rose-500', dot: 'bg-rose-400', label: 'Échoué' },
    }[status];
    return (
        <div
            className={`flex items-center justify-between py-3 border-b border-slate-100 last:border-0 transition-all duration-500 ${visible ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-3'
                }`}
        >
            <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600 text-xs font-bold">
                    {name[0]}
                </div>
                <div>
                    <p className="text-slate-900 text-xs font-semibold leading-none">{name}</p>
                    <p className="text-slate-400 text-[10px] mt-0.5">{method}</p>
                </div>
            </div>
            <div className="flex items-center gap-3">
                <span className="text-slate-900 text-xs font-bold">{amount}</span>
                <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${cfg.bg} ${cfg.text}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                    {cfg.label}
                </span>
            </div>
        </div>
    );
};

// ── Main page ─────────────────────────────────────────────────────────────────
export const DemoPage: React.FC<DemoPageProps> = ({ onGetStarted, onBack }) => {
    const [activeTab, setActiveTab] = useState<'dashboard' | 'clients' | 'planifications'>('dashboard');
    const [ticker, setTicker] = useState(0);

    useEffect(() => {
        const iv = setInterval(() => setTicker(t => t + 1), 3500);
        return () => clearInterval(iv);
    }, []);

    const liveNames = ['Awa Diallo', 'Moussa Sow', 'Fatou Ba', 'Ibou Fall', 'Khadija N.'];
    const liveAmounts = ['3 500', '12 000', '7 800', '25 000', '9 150'];

    return (
        <div className="min-h-screen bg-white text-slate-900 antialiased">

            {/* ── NAV ──────────────────────────────────────────────────────────── */}
            <nav className="fixed top-0 w-full bg-white/80 backdrop-blur-xl z-[100] border-b border-slate-100/80">
                <div className="max-w-6xl mx-auto px-6 h-[68px] flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={onBack}
                            className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:border-slate-300 hover:text-slate-900 transition-all"
                        >
                            <IconBack />
                        </button>
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-black text-base shadow-md shadow-blue-200">
                                F
                            </div>
                            <span className="text-lg font-black tracking-tight text-slate-900">FAYEEKU</span>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 border border-blue-100 text-blue-600 text-[10px] font-semibold uppercase tracking-wider rounded-full">
                            <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse" />
                            Démo interactive
                        </span>
                        <button
                            onClick={onGetStarted}
                            className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800 transition-all shadow-sm"
                        >
                            Commencer gratuitement
                        </button>
                    </div>
                </div>
            </nav>

            {/* ── HERO ─────────────────────────────────────────────────────────── */}
            <section className="pt-32 pb-12">
                <div className="max-w-6xl mx-auto px-6 text-center">
                    <Label>Tableau de bord en direct</Label>
                    <h1 className="text-4xl md:text-5xl font-black text-slate-900 leading-tight tracking-tight mb-5">
                        Votre business,<br />
                        <span className="text-blue-600">piloté en temps réel.</span>
                    </h1>
                    <p className="text-slate-500 text-base leading-relaxed max-w-lg mx-auto">
                        Découvrez comment FAYEEKU automatise vos encaissements Wave & Orange Money — planification, relances et rapports inclus.
                    </p>
                </div>
            </section>

            {/* ── LIVE TICKER ──────────────────────────────────────────────────── */}
            <div className="max-w-6xl mx-auto px-6 mb-6">
                <div className="flex items-center gap-4 bg-emerald-50 border border-emerald-100 rounded-xl px-5 py-3">
                    <div className="flex items-center gap-2 shrink-0">
                        <span className="w-2 h-2 bg-emerald-500 rounded-full animate-ping" />
                        <span className="text-emerald-700 text-[10px] font-bold uppercase tracking-widest">Live</span>
                    </div>
                    <p className="text-sm font-medium text-emerald-800">
                        {liveNames[ticker % liveNames.length]} vient de payer{' '}
                        <span className="font-bold">{liveAmounts[ticker % liveAmounts.length]} FCFA</span> via Wave — il y a quelques secondes
                    </p>
                </div>
            </div>

            {/* ── DASHBOARD MOCKUP ─────────────────────────────────────────────── */}
            <div className="max-w-6xl mx-auto px-6 mb-20">
                <div className="bg-white rounded-2xl border border-slate-200 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.1)] overflow-hidden">

                    {/* Browser chrome */}
                    <div className="flex items-center gap-3 px-5 py-3 border-b border-slate-100 bg-slate-50/60">
                        <div className="flex gap-1.5">
                            <div className="w-2.5 h-2.5 bg-slate-300 rounded-full" />
                            <div className="w-2.5 h-2.5 bg-slate-300 rounded-full" />
                            <div className="w-2.5 h-2.5 bg-slate-300 rounded-full" />
                        </div>
                        <div className="flex-1 mx-4">
                            <div className="bg-slate-200/60 rounded-md px-3 py-1 flex items-center gap-2 max-w-xs mx-auto">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3 text-slate-400">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5a6 6 0 11-12 0 6 6 0 0112 0zM21 21l-5.197-5.197" />
                                </svg>
                                <span className="text-slate-400 text-xs font-mono">app.fayekou.sn/dashboard</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex" style={{ minHeight: 560 }}>

                        {/* Sidebar */}
                        <div className="w-16 bg-slate-900 flex flex-col items-center py-5 gap-4 shrink-0">
                            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-black text-sm">F</div>
                            <div className="w-6 h-px bg-slate-800 my-1" />
                            {[
                                { icon: <IconGrid />, tab: 'dashboard' as const },
                                { icon: <IconUsers />, tab: 'clients' as const },
                                { icon: <IconCalendar />, tab: 'planifications' as const },
                                { icon: <IconChart />, tab: null },
                                { icon: <IconSettings />, tab: null },
                            ].map((item, i) => (
                                <button
                                    key={i}
                                    onClick={() => item.tab && setActiveTab(item.tab)}
                                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${item.tab && activeTab === item.tab
                                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                                        : 'text-slate-500 hover:bg-slate-800 hover:text-slate-300'
                                        }`}
                                >
                                    {item.icon}
                                </button>
                            ))}
                        </div>

                        {/* Main panel */}
                        <div className="flex-1 bg-slate-50/40 p-6 overflow-auto">

                            {/* DASHBOARD */}
                            {activeTab === 'dashboard' && (
                                <div className="space-y-5">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h2 className="text-slate-900 text-base font-bold">Tableau de bord</h2>
                                            <p className="text-slate-400 text-xs mt-0.5">Dimanche 22 février 2026</p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                                            <span className="text-emerald-600 text-xs font-medium">Système opérationnel</span>
                                        </div>
                                    </div>

                                    {/* KPI cards */}
                                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                                        {[
                                            { label: 'Revenus du mois', value: '2 847 500 F', delta: '+23% vs mois dernier', color: 'text-emerald-600' },
                                            { label: 'Paiements réussis', value: '1 243', delta: '+18% de taux succès', color: 'text-emerald-600' },
                                            { label: 'Clients actifs', value: '384', delta: '+12 cette semaine', color: 'text-blue-600' },
                                            { label: 'Taux recouvrement', value: '96.4%', delta: 'Top 5% secteur', color: 'text-blue-600' },
                                        ].map((k, i) => (
                                            <div key={i} className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
                                                <p className="text-slate-400 text-[10px] font-medium uppercase tracking-wider mb-2">{k.label}</p>
                                                <p className="text-slate-900 text-lg font-black tracking-tight">{k.value}</p>
                                                <p className={`text-xs font-semibold mt-1 ${k.color}`}>{k.delta}</p>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Chart + breakdown */}
                                    <div className="grid lg:grid-cols-5 gap-4">
                                        <div className="lg:col-span-3 bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
                                            <div className="flex justify-between items-center mb-5">
                                                <div>
                                                    <p className="text-slate-900 text-sm font-semibold">Encaissements 7 jours</p>
                                                    <p className="text-slate-400 text-xs mt-0.5">Wave + Orange Money</p>
                                                </div>
                                                <div className="flex items-center gap-3 text-[10px] font-medium text-slate-500">
                                                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-blue-500 rounded-sm" />Wave</span>
                                                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-orange-400 rounded-sm" />Orange</span>
                                                </div>
                                            </div>
                                            <BarChart />
                                        </div>

                                        <div className="lg:col-span-2 bg-white rounded-xl p-5 border border-slate-200 shadow-sm flex flex-col">
                                            <p className="text-slate-900 text-sm font-semibold mb-1">Répartition opérateurs</p>
                                            <p className="text-slate-400 text-xs mb-5">Ce mois</p>
                                            <div className="flex flex-col gap-4 flex-1 justify-center">
                                                {[
                                                    { name: 'Wave', pct: 64, color: 'bg-blue-500' },
                                                    { name: 'Orange Money', pct: 31, color: 'bg-orange-400' },
                                                    { name: 'Free Money', pct: 5, color: 'bg-slate-300' },
                                                ].map((op, i) => (
                                                    <div key={i}>
                                                        <div className="flex justify-between mb-1.5">
                                                            <span className="text-slate-600 text-xs font-medium">{op.name}</span>
                                                            <span className="text-slate-900 text-xs font-bold">{op.pct}%</span>
                                                        </div>
                                                        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                                            <div className={`h-full ${op.color} rounded-full transition-all duration-1000`} style={{ width: `${op.pct}%` }} />
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Transactions */}
                                    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
                                        <div className="flex justify-between items-center mb-4">
                                            <p className="text-slate-900 text-sm font-semibold">Dernières transactions</p>
                                            <span className="text-blue-600 text-xs font-medium cursor-pointer hover:underline">Voir tout →</span>
                                        </div>
                                        <TxRow name="Malick Sy" amount="25 000 F" status="success" method="Wave" delay={100} />
                                        <TxRow name="Awa Diop" amount="15 000 F" status="failed" method="Orange Money" delay={200} />
                                        <TxRow name="Ibou Fall" amount="50 000 F" status="success" method="Wave" delay={300} />
                                        <TxRow name="Fatou Ba" amount="7 500 F" status="pending" method="Free Money" delay={400} />
                                        <TxRow name="Moussa Gueye" amount="30 000 F" status="success" method="Orange Money" delay={500} />
                                    </div>
                                </div>
                            )}

                            {/* CLIENTS */}
                            {activeTab === 'clients' && (
                                <div className="space-y-5">
                                    <div className="flex justify-between items-center">
                                        <div>
                                            <h2 className="text-slate-900 text-base font-bold">Clients</h2>
                                            <p className="text-slate-400 text-xs mt-0.5">384 abonnés actifs</p>
                                        </div>
                                        <button className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 transition-all">
                                            + Ajouter client
                                        </button>
                                    </div>
                                    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                                        <div className="grid grid-cols-4 px-5 py-3 border-b border-slate-100 text-slate-400 text-[10px] font-medium uppercase tracking-wider">
                                            <span>Client</span><span>Abonnement</span><span>Statut</span><span>Dernier paiement</span>
                                        </div>
                                        {[
                                            { name: 'Malick Sy', plan: '25 000 F/mois', status: 'Actif', last: "Aujourd'hui", ok: true },
                                            { name: 'Awa Diop', plan: '15 000 F/mois', status: 'En retard', last: 'Il y a 5j', ok: false },
                                            { name: 'Ibou Fall', plan: '50 000 F/mois', status: 'Actif', last: 'Hier', ok: true },
                                            { name: 'Fatou Sow', plan: '7 500 F/mois', status: 'Actif', last: 'Il y a 2j', ok: true },
                                            { name: 'Cheikh Diallo', plan: '12 000 F/mois', status: 'Suspendu', last: 'Il y a 15j', ok: false },
                                        ].map((c, i) => (
                                            <div key={i} className="grid grid-cols-4 px-5 py-3.5 border-b border-slate-100 last:border-0 hover:bg-slate-50 transition-colors">
                                                <div className="flex items-center gap-2.5">
                                                    <div className="w-7 h-7 bg-slate-100 rounded-lg flex items-center justify-center text-slate-600 text-xs font-bold">{c.name[0]}</div>
                                                    <span className="text-slate-900 text-xs font-medium">{c.name}</span>
                                                </div>
                                                <span className="text-slate-600 text-xs self-center">{c.plan}</span>
                                                <span className={`text-xs font-semibold self-center ${c.ok ? 'text-emerald-600' : 'text-rose-500'}`}>{c.status}</span>
                                                <span className="text-slate-400 text-xs self-center">{c.last}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* PLANIFICATIONS */}
                            {activeTab === 'planifications' && (
                                <div className="space-y-5">
                                    <div className="flex justify-between items-center">
                                        <div>
                                            <h2 className="text-slate-900 text-base font-bold">Planifications</h2>
                                            <p className="text-slate-400 text-xs mt-0.5">4 campagnes actives</p>
                                        </div>
                                        <button className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 transition-all">
                                            + Nouvelle planification
                                        </button>
                                    </div>
                                    <div className="grid md:grid-cols-2 gap-4">
                                        {[
                                            { name: 'Abonnement mensuel — Boutique A', next: 'Dans 3 jours', count: 47, amount: '1 175 000', active: true },
                                            { name: 'Cotisation hebdo — Tontine Dakar', next: 'Demain à 08h00', count: 23, amount: '345 000', active: true },
                                            { name: 'Facture trimestrielle — Corp B', next: 'Dans 12 jours', count: 8, amount: '960 000', active: true },
                                            { name: 'Rappel impayés — Novembre', next: 'En cours…', count: 12, amount: '288 000', active: false },
                                        ].map((p, i) => (
                                            <div key={i} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-all">
                                                <div className="flex items-center justify-between mb-3">
                                                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${p.active ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                                                        {p.active ? 'Actif' : 'En cours'}
                                                    </span>
                                                </div>
                                                <p className="text-slate-900 text-sm font-semibold mb-1">{p.name}</p>
                                                <p className="text-slate-400 text-xs mb-4">Prochain débit : {p.next}</p>
                                                <div className="flex justify-between border-t border-slate-100 pt-4">
                                                    <div>
                                                        <p className="text-slate-400 text-[10px] uppercase tracking-wider">Clients</p>
                                                        <p className="text-slate-900 font-bold text-sm">{p.count}</p>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="text-slate-400 text-[10px] uppercase tracking-wider">Montant total</p>
                                                        <p className="text-slate-900 font-bold text-sm">{p.amount} F</p>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* ── FEATURES RECAP ───────────────────────────────────────────────── */}
            <section className="py-28 bg-slate-50 border-y border-slate-100">
                <div className="max-w-6xl mx-auto px-6">
                    <div className="max-w-xl mb-16">
                        <Label>Ce que vous avez vu</Label>
                        <h2 className="text-3xl md:text-4xl font-black text-slate-900 leading-tight tracking-tight">
                            Tout ce qu'il vous faut,<br />dans un seul écran.
                        </h2>
                    </div>
                    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
                        {[
                            {
                                title: 'Automatisation totale',
                                desc: 'Vos débits partent sans intervention. Relances automatiques incluses.',
                                svg: <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />,
                            },
                            {
                                title: 'Analytiques temps réel',
                                desc: 'Revenus, taux de succès et churn visibles instantanément.',
                                svg: <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />,
                            },
                            {
                                title: 'CRM intégré',
                                desc: 'Gérez vos clients, relancez les retardataires, importez via CSV.',
                                svg: <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />,
                            },
                            {
                                title: 'Notifications push',
                                desc: 'Chaque paiement ou échec déclenche une alerte instantanée.',
                                svg: <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />,
                            },
                        ].map((f, i) => (
                            <div key={i} className="bg-white rounded-2xl p-6 border border-slate-200 hover:shadow-md transition-all duration-300">
                                <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 mb-4">
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor" className="w-5 h-5">
                                        {f.svg}
                                    </svg>
                                </div>
                                <h3 className="text-slate-900 font-semibold text-sm mb-2">{f.title}</h3>
                                <p className="text-slate-500 text-xs leading-relaxed">{f.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── TESTIMONIAL ──────────────────────────────────────────────────── */}
            <section className="py-28 bg-white">
                <div className="max-w-3xl mx-auto px-6">
                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-10">
                        <div className="text-5xl font-black text-slate-200 leading-none mb-6 select-none">"</div>
                        <p className="text-lg md:text-xl text-slate-700 font-medium leading-relaxed mb-8">
                            Depuis FAYEEKU, j'encaisse plus de 2 millions FCFA par mois sans lever le petit doigt.
                            Les relances automatiques ont récupéré 340 000 FCFA d'impayés en une semaine.
                        </p>
                        <div className="flex items-center gap-4 border-t border-slate-200 pt-6">
                            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-sm">A</div>
                            <div>
                                <p className="text-slate-900 font-semibold text-sm">Amadou Diallo</p>
                                <p className="text-slate-400 text-xs">Gérant, Xarala Academy · Dakar</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── CTA ──────────────────────────────────────────────────────────── */}
            <section className="py-28 bg-slate-900">
                <div className="max-w-2xl mx-auto px-6 text-center space-y-8">
                    <h2 className="text-4xl font-black text-white leading-tight tracking-tight">
                        Convaincu ?<br />Commencez gratuitement.
                    </h2>
                    <p className="text-slate-400 text-base">Aucune carte requise. Jusqu'à 10 clients offerts. Installation en 5 minutes.</p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center pt-2">
                        <button
                            onClick={onGetStarted}
                            className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-white text-slate-900 rounded-xl font-bold text-sm hover:bg-slate-100 transition-all shadow-xl group"
                        >
                            Créer mon compte — c'est gratuit
                            <span className="group-hover:translate-x-0.5 transition-transform"><IconArrow /></span>
                        </button>
                        <button
                            onClick={onBack}
                            className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-slate-800 text-slate-300 border border-slate-700 rounded-xl font-semibold text-sm hover:bg-slate-700 transition-all"
                        >
                            <IconBack />
                            Retour à l'accueil
                        </button>
                    </div>
                    <p className="text-slate-600 text-xs font-medium uppercase tracking-widest">+1 200 entreprises nous font confiance</p>
                </div>
            </section>

            {/* ── FOOTER MINI ──────────────────────────────────────────────────── */}
            <div className="bg-slate-950 border-t border-white/5 py-8 px-6 text-center">
                <p className="text-slate-600 text-xs font-medium">© 2024 FAYEEKU Technologies Inc. Sénégal — Fait avec passion à Dakar</p>
            </div>

        </div>
    );
};
