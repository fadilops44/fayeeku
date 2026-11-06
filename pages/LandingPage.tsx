
import React from 'react';

const MarqueeStyles = () => (
  <style>{`
    @keyframes marquee {
      0% { transform: translateX(0); }
      100% { transform: translateX(-50%); }
    }
    .animate-marquee {
      display: flex;
      width: max-content;
      animation: marquee var(--duration, 40s) linear infinite;
    }
    .animate-marquee:hover {
      animation-play-state: paused;
    }
    .marquee-reverse {
      animation-direction: reverse;
    }
  `}</style>
);

interface LandingProps {
  onGetStarted: () => void;
  onDemo: () => void;
}

// ── Shared SVG icons ────────────────────────────────────────────────────────
const IconArrow = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
  </svg>
);
const IconPlay = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
    <path fillRule="evenodd" d="M4.5 5.653c0-1.427 1.529-2.33 2.779-1.643l11.54 6.347c1.295.712 1.295 2.573 0 3.286L7.28 19.99c-1.25.687-2.779-.217-2.779-1.643V5.653z" clipRule="evenodd" />
  </svg>
);
const IconCheck = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3.5 h-3.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
  </svg>
);
const IconGym = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18M18.75 3v18M9 6h6M9 9h6M9 12h6M9 15h6M9 18h6" />
  </svg>
);
const IconGraduation = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147L12 14.304l7.74-4.157m-15.48 0L12 5.991l7.74 4.156m-15.48 0v4.283c0 .77.533 1.432 1.288 1.583A12.526 12.526 0 0012 16.744a12.526 12.526 0 005.474-1.724 1.75 1.75 0 001.288-1.583v-4.283m-15.48 0l7.74 4.157" />
  </svg>
);
const IconUser = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
  </svg>
);
const IconHeart = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
  </svg>
);
const IconBriefcase = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 14.15v4.25c0 .414-.336.75-.75.75H4.5a.75.75 0 01-.75-.75v-4.25m16.5 0a2.25 2.25 0 00-2.25-2.25H12m8.25 2.25l-2.844-6.915A2.25 2.25 0 0015.303 6H8.697a2.25 2.25 0 00-2.103 1.235L3.75 14.15m16.5 0h-8.25m-8.25 0H12" />
  </svg>
);
const IconCpu = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 3v1.5M4.5 8.25H3m18 0h-1.5m-15 7.5H3m18 0h-1.5m-15-7.5V1.5A.75.75 0 015.25 0h13.5a.75.75 0 01.75.75v14.4 a.75.75 0 01-.75.75H5.25a.75.75 0 01-.75-.75V8.25zM12 11.25a2.25 2.25 0 100-4.5 2.25 2.25 0 000 4.5zM12 14.25v2.25m3.75-5.25h2.25M6 11.25h2.25" />
  </svg>
);
const IconSignal = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.59 14.37a6 6 0 01-7.18 0M18.22 11.77a9 9 0 00-12.44 0m2.52 7.02l.008.01a1 1 0 001.3-.1c1.54-1.63 4.14-1.63 5.68 0a1 1 0 001.3.1l.008-.01M12 18.75V21m-4.5-4.5H4.5m15 0h-3" />
  </svg>
);
const IconCreditCard = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 003.75 19.5z" />
  </svg>
);
const IconArrowPath = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
  </svg>
);
const IconCalendar = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
  </svg>
);
const IconLink = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
  </svg>
);
const IconShieldCheck = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751A11.959 11.959 0 0112 2.714z" />
  </svg>
);
const IconInfo = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
    <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
  </svg>
);
const IconSparkles = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.456-2.455l.259-1.036.259 1.036a3.375 3.375 0 002.455 2.456l1.035.259-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
  </svg>
);

// ── Section label ────────────────────────────────────────────────────────────
const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-5">{children}</p>
);

// ── Dashboard mockup (hero right panel) ─────────────────────────────────────
const DashboardMockup = () => (
  <div className="relative">
    <div className="absolute -inset-4 bg-blue-600/5 rounded-[3rem] blur-2xl" />
    <div className="relative bg-white rounded-2xl shadow-[0_20px_60px_-10px_rgba(0,0,0,0.12)] border border-slate-200/80 overflow-hidden">
      {/* Top bar */}
      <div className="flex items-center gap-2 px-5 py-3.5 border-b border-slate-100 bg-slate-50/60">
        <div className="flex gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-slate-300" />
          <div className="w-2.5 h-2.5 rounded-full bg-slate-300" />
          <div className="w-2.5 h-2.5 rounded-full bg-slate-300" />
        </div>
        <div className="flex-1 mx-4 h-5 bg-slate-200/60 rounded-md" />
      </div>
      {/* Content */}
      <div className="flex" style={{ height: 340 }}>
        {/* Sidebar */}
        <div className="w-14 bg-slate-900 flex flex-col items-center py-5 gap-4">
          <div className="w-7 h-7 bg-blue-600 rounded-lg" />
          <div className="mt-2 space-y-3">
            {[true, false, false, false].map((active, i) => (
              <div key={i} className={`w-7 h-7 rounded-lg ${active ? 'bg-blue-600/20' : 'bg-slate-800'}`} />
            ))}
          </div>
        </div>
        {/* Main */}
        <div className="flex-1 p-5 space-y-4 bg-slate-50/50">
          {/* KPI row */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Revenus', val: '2.84M', color: 'bg-blue-500', up: true },
              { label: 'Succès', val: '96.4%', color: 'bg-emerald-500', up: true },
              { label: 'Clients', val: '384', color: 'bg-violet-500', up: true },
            ].map((k, i) => (
              <div key={i} className="bg-white rounded-xl p-3.5 border border-slate-200/60 shadow-sm">
                <div className={`w-5 h-1 ${k.color} rounded-full mb-2`} />
                <p className="text-slate-900 font-black text-sm leading-none">{k.val}</p>
                <p className="text-slate-400 text-[10px] mt-1">{k.label}</p>
              </div>
            ))}
          </div>
          {/* Chart */}
          <div className="bg-white rounded-xl p-4 border border-slate-200/60 shadow-sm">
            <div className="flex justify-between items-center mb-3">
              <div className="h-2 w-24 bg-slate-200 rounded" />
              <div className="flex gap-1.5">
                <div className="w-2 h-2 bg-blue-500 rounded-sm" />
                <div className="w-2 h-2 bg-orange-400 rounded-sm" />
              </div>
            </div>
            <div className="flex items-end gap-1.5" style={{ height: 72 }}>
              {[55, 75, 48, 90, 62, 84, 58].map((h, i) => (
                <div key={i} className="flex-1 flex flex-col gap-0.5 justify-end">
                  <div className="w-full bg-orange-400/30 rounded-t-sm" style={{ height: `${h * 0.35}%` }} />
                  <div className="w-full bg-blue-500 rounded-t-sm" style={{ height: `${h * 0.55}%` }} />
                </div>
              ))}
            </div>
          </div>
          {/* Transaction rows */}
          <div className="bg-white rounded-xl border border-slate-200/60 shadow-sm overflow-hidden">
            {[
              { name: 'Malick Sy', amount: '25 000 F', ok: true },
              { name: 'Awa Diop', amount: '15 000 F', ok: false },
              { name: 'Ibou Fall', amount: '50 000 F', ok: true },
            ].map((t, i) => (
              <div key={i} className={`flex items-center justify-between px-4 py-2.5 ${i < 2 ? 'border-b border-slate-100' : ''}`}>
                <div className="flex items-center gap-2.5">
                  <div className="w-6 h-6 rounded-lg bg-slate-100 flex items-center justify-center text-[9px] font-black text-slate-500">{t.name[0]}</div>
                  <div className="h-2 rounded" style={{ width: 52, background: '#e2e8f0' }} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black text-slate-900">{t.amount}</span>
                  <span className={`w-1.5 h-1.5 rounded-full ${t.ok ? 'bg-emerald-500' : 'bg-rose-400'}`} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </div>
);

// ── Chat illustration (problem section) ─────────────────────────────────────
const ChatIllustration = () => (
  <div className="relative">
    <div className="absolute bottom-0 inset-x-0 h-20 bg-gradient-to-t from-slate-50 to-transparent z-10 pointer-events-none rounded-b-2xl" />
    <div className="bg-white border border-slate-200 rounded-2xl shadow-lg shadow-slate-100 overflow-hidden">
      <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100 bg-slate-50/60">
        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-blue-600">
            <path fillRule="evenodd" d="M8.25 6.75a3.75 3.75 0 117.5 0 3.75 3.75 0 01-7.5 0zM15.75 9.75a3 3 0 116 0 3 3 0 01-6 0zM2.25 9.75a3 3 0 116 0 3 3 0 01-6 0zM6.31 15.117A6.745 6.745 0 0112 12a6.745 6.745 0 016.709 7.498.75.75 0 01-.372.568A12.696 12.696 0 0112 21.75c-2.305 0-4.47-.612-6.337-1.684a.75.75 0 01-.372-.568 6.787 6.787 0 011.019-4.38z" clipRule="evenodd" />
          </svg>
        </div>
        <div>
          <p className="text-slate-800 text-xs font-bold leading-none">Groupe Clients</p>
          <p className="text-slate-400 text-[10px] mt-0.5">247 participants</p>
        </div>
      </div>
      <div className="p-4 space-y-2.5">
        {([
          { msg: 'Rappel : paiement du mois en attente.', self: true },
          { msg: 'Ah oui pardon, je règle demain.', self: false, name: 'Awa D.' },
          { msg: 'Et pour Malick et Ibou ?', self: true },
          { msg: 'Je cherche la connexion…', self: false, name: 'Ibou' },
          { msg: 'Ibou toujours pas payé depuis 3 semaines', self: true },
        ] as { msg: string; self: boolean; name?: string }[]).map((m, i) => (
          <div key={i} className={`flex ${m.self ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[78%] px-3.5 py-2 rounded-2xl text-[11px] leading-relaxed ${m.self
              ? 'bg-blue-600 text-white rounded-br-sm'
              : 'bg-slate-100 text-slate-700 rounded-bl-sm'
              }`}>
              {!m.self && m.name && <p className="text-blue-500 font-bold text-[9px] mb-0.5">{m.name}</p>}
              {m.msg}
            </div>
          </div>
        ))}
        <div className="flex items-center gap-2 pt-1">
          <div className="flex gap-1 px-3 py-2 bg-slate-100 rounded-xl w-fit">
            {[0, 150, 300].map(d => (
              <span key={d} className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: `${d}ms` }} />
            ))}
          </div>
          <span className="text-slate-400 text-[10px]">Vous rédigez un rappel…</span>
        </div>
      </div>
    </div>
  </div>
);

// ── Main component ───────────────────────────────────────────────────────────
export const LandingPage: React.FC<LandingProps> = ({ onGetStarted, onDemo }) => {
  return (
    <div className="bg-white text-slate-900 antialiased">

      {/* ── NAV ─────────────────────────────────────────────────────────── */}
      <nav className="fixed top-0 w-full bg-white/80 backdrop-blur-xl z-[100] border-b border-slate-100/80">
        <div className="max-w-6xl mx-auto px-6 h-[68px] flex justify-between items-center">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-black text-base shadow-md shadow-blue-200">F</div>
            <span className="text-lg font-black tracking-tight text-slate-900">FAYEEKU</span>
          </div>
          {/* Links */}
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-500">
            {(['Produit', 'Tarifs', 'FAQ'] as const).map((l, i) => (
              <a key={i} href={`#${['solutions', 'pricing', 'faq'][i]}`} className="hover:text-slate-900 transition-colors">{l}</a>
            ))}
          </div>
          {/* Actions */}
          <div className="flex items-center gap-3">
            <button onClick={onDemo} className="hidden sm:flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-600 transition-colors px-4 py-2 rounded-lg hover:bg-blue-50">
              <IconPlay />
              Voir la démo
            </button>
            <button onClick={onGetStarted} className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800 transition-all shadow-sm">
              Se connecter
            </button>
          </div>
        </div>
      </nav>

      {/* ── HERO ────────────────────────────────────────────────────────── */}
      <section className="pt-40 pb-24 overflow-hidden">
        <div className="max-w-6xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center">

          {/* Left */}
          <div className="space-y-8">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-blue-50 border border-blue-100 rounded-full text-blue-600 text-xs font-semibold">
              <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse" />
              Conçu pour les entreprises du Sénégal
            </div>

            <div className="space-y-4">
              <h1 className="text-5xl md:text-[3.5rem] font-black text-slate-900 leading-[1.07] tracking-tight">
                Encaissez sans<br />
                courir après vos clients.
              </h1>
              <p className="text-lg text-slate-500 leading-relaxed max-w-md font-normal">
                FAYEEKU planifie vos échéances, envoie à chaque client son lien de paiement Wave ou Orange Money et prépare les relances — rapports inclus.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button onClick={onGetStarted} className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-blue-600 text-white rounded-xl font-semibold text-sm hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 group">
                Commencer gratuitement
                <span className="group-hover:translate-x-0.5 transition-transform"><IconArrow /></span>
              </button>
              <button onClick={onDemo} className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-white text-slate-700 border border-slate-200 rounded-xl font-semibold text-sm hover:border-slate-300 hover:bg-slate-50 transition-all">
                <IconPlay />
                Voir la démo
              </button>
            </div>

            {/* Social proof mini */}
            <div className="flex items-center gap-4 pt-2">
              <div className="flex -space-x-2">
                {['M', 'A', 'I', 'F', 'C'].map((l, i) => (
                  <div key={i} className="w-8 h-8 rounded-full bg-slate-200 border-2 border-white flex items-center justify-center text-[10px] font-black text-slate-600">{l}</div>
                ))}
              </div>
              <p className="text-sm text-slate-500">Vos clients paient en <span className="font-bold text-slate-900">quelques secondes</span> depuis Wave ou Orange Money</p>
            </div>
          </div>

          {/* Right */}
          <div className="hidden lg:block">
            <DashboardMockup />
          </div>
        </div>
      </section>

      {/* ── LOGOS ───────────────────────────────────────────────────────── */}
      <div className="border-y border-slate-100 py-10 bg-slate-50/40">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center gap-8 sm:gap-16 justify-center">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.25em] shrink-0">Compatible avec</p>
          <div className="flex flex-wrap items-center justify-center gap-10 sm:gap-16">
            {[
              { name: 'WAVE', color: 'text-slate-900' },
              { name: 'ORANGE', color: 'text-orange-500' },
              { name: 'FREE', color: 'text-slate-900' },
              { name: 'E-MONEY', color: 'text-slate-900' },
            ].map((b, i) => (
              <span key={i} className={`text-xl font-black tracking-tighter opacity-30 hover:opacity-80 transition-opacity duration-300 ${b.color}`}>{b.name}</span>
            ))}
          </div>
        </div>
      </div>

      {/* ── PROBLÈME ────────────────────────────────────────────────────── */}
      <section className="py-28 bg-slate-50">
        <div className="max-w-6xl mx-auto px-6 grid lg:grid-cols-2 gap-16 lg:gap-24 items-center">

          {/* Left — copy */}
          <div>
            <Label>Le Problème</Label>
            <h2 className="text-3xl md:text-4xl font-black text-slate-900 leading-tight tracking-tight mb-8">
              Vous relancez encore<br />
              vos clients <span className="text-rose-500">à la main</span> ?
            </h2>

            <div className="space-y-5">
              {[
                { title: 'Paiements oubliés', desc: 'Vos clients promettent, puis oublient. Vous attendez.', svg: <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" /> },
                { title: 'Relances manuelles', desc: 'Vous passez vos soirées sur WhatsApp à envoyer des rappels un par un.', svg: <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.765 9.765 0 01-6.694-2.395L3 21l2.394-2.306A8.954 8.954 0 013 12C3 7.444 7.03 3.75 12 3.75c4.97 0 9 3.694 9 8.25z" /> },
                { title: 'Aucune visibilité', desc: 'Pas de tableau de bord, pas de chiffres clairs sur qui a payé et combien.', svg: <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3M9 11.25v1.5M12 9v3.75m3-6v6" /> },
                { title: 'Trésorerie instable', desc: 'Impossible de prévoir votre mois quand les paiements tombent n\'importe quand.', svg: <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6L9 12.75l4.286-4.286a11.948 11.948 0 014.306 6.43l.776 2.898m0 0l3.182-5.511m-3.182 5.51l-5.511-3.181" /> },
              ].map((p, i) => (
                <div key={i} className="flex items-start gap-4 group">
                  <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 shrink-0 shadow-sm group-hover:border-rose-200 group-hover:text-rose-400 transition-all duration-200">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor" className="w-5 h-5">
                      {p.svg}
                    </svg>
                  </div>
                  <div className="pt-0.5">
                    <p className="text-sm font-semibold text-slate-900 mb-0.5">{p.title}</p>
                    <p className="text-sm text-slate-500 leading-relaxed">{p.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right — chat */}
          <div className="hidden lg:block">
            <ChatIllustration />
          </div>
        </div>
      </section>

      {/* ── LA SOLUTION ─────────────────────────────────────────────────── */}
      <section id="la-solution" className="py-28 bg-slate-50 border-y border-slate-100 scroll-mt-16 overflow-hidden">
        <div className="max-w-6xl mx-auto px-6">
          <div className="max-w-5xl mb-20 text-center mx-auto">
            <Label>L'Infrastructure de Revenu</Label>
            <h2 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight leading-[1.1] mb-6">
              Orchestration autonome du<br />
              <span className="text-blue-600">cycle de vie des paiements.</span>
            </h2>
            <p className="text-lg text-slate-500 max-w-2xl mx-auto font-normal">
              Oubliez les relances manuelles. FAYEEKU automatise chaque point de contact pour transformer vos créances en cash-flow prédictif.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                stage: 'ÉTAPE 01',
                title: 'Configuration de Flux',
                desc: 'Définissez vos modèles de facturation et règles de fréquence en moins de 60 secondes.',
                icon: <IconCpu />,
                color: 'border-blue-500'
              },
              {
                stage: 'ÉTAPE 02',
                title: 'Diffusion Omnicanale',
                desc: 'Chaque membre reçoit son lien de paiement personnel ; les rappels WhatsApp sont préparés et partent en un clic.',
                icon: <IconSignal />,
                color: 'border-indigo-500'
              },
              {
                stage: 'ÉTAPE 03',
                title: 'Exécution "2-Taps"',
                desc: 'Une expérience de paiement sans friction permettant à vos clients de régler en quelques secondes.',
                icon: <IconCreditCard />,
                color: 'border-emerald-500'
              },
              {
                stage: 'ÉTAPE 04',
                title: 'Rétention de Revenu',
                desc: 'Notre moteur de relance intelligent s\'occupe des impayés avec une précision chirurgicale.',
                icon: <IconArrowPath />,
                color: 'border-purple-500'
              }
            ].map((s, i) => (
              <div key={i} className="group flex flex-col bg-white border border-slate-200 rounded-[2rem] p-8 hover:border-blue-200 hover:shadow-2xl hover:shadow-blue-500/5 transition-all duration-500 relative">
                <div className="flex items-center justify-between mb-8">
                  <div className="text-[10px] font-black text-slate-300 tracking-[0.2em] group-hover:text-blue-500 transition-colors uppercase">
                    {s.stage}
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:text-blue-600 transition-colors">
                    {s.icon}
                  </div>
                </div>
                <h3 className="text-slate-900 font-bold text-lg mb-3 tracking-tight">{s.title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed mb-6 flex-1">{s.desc}</p>
                <div className={`h-1.5 w-8 rounded-full bg-slate-100 group-hover:w-full group-hover:h-1 group-hover:bg-blue-600 transition-all duration-500`} />
              </div>
            ))}
          </div>

          {/* Performance Strip */}
          <div className="mt-16 bg-slate-900 rounded-[2.5rem] p-8 md:p-12 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-blue-600/10 blur-[120px] pointer-events-none" />
            <div className="relative flex flex-col lg:flex-row items-center justify-between gap-10">
              <div className="flex flex-col md:flex-row items-center gap-8">
                <div className="relative">
                  <svg className="w-24 h-24 transform -rotate-90">
                    <circle cx="48" cy="48" r="44" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-slate-800" />
                    <circle cx="48" cy="48" r="44" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-blue-500" strokeDasharray="276" strokeDashoffset="10" />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center text-white font-black text-sm italic">LIVE</div>
                </div>
                <div className="text-center md:text-left">
                  <h4 className="text-white font-bold text-2xl mb-1 tracking-tight">Performance de Recouvrement</h4>
                  <p className="text-slate-400 text-sm max-w-sm">Votre taux de recouvrement, calculé en temps réel sur vos propres échéances.</p>
                </div>
              </div>
              <button
                onClick={onGetStarted}
                className="group inline-flex items-center gap-3 px-8 py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-500 transition-all shadow-xl shadow-blue-600/20 active:scale-95 whitespace-nowrap"
              >
                Déployer la solution
                <span className="group-hover:translate-x-1 transition-transform"><IconArrow /></span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── POUR QUI ? ─────────────────────────────────────────────────── */}
      <section className="py-28 bg-white overflow-hidden border-b border-slate-100">
        <MarqueeStyles />
        <div className="max-w-6xl mx-auto px-6 mb-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <Label>Pour qui ?</Label>
              <h2 className="text-3xl md:text-4xl font-black text-slate-900 leading-tight tracking-tight">
                Une infrastructure conçue pour<br />
                <span className="text-blue-600">tous les modèles récurrents.</span>
              </h2>
            </div>
            <p className="text-slate-500 text-base max-w-sm">
              Peu importe votre secteur, FAYEEKU automatise vos encaissements pour vous laisser vous concentrer sur votre croissance.
            </p>
          </div>
        </div>

        {/* Marquee area */}
        <div className="relative space-y-6">
          {/* Fades */}
          <div className="absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-white to-transparent z-10 pointer-events-none" />
          <div className="absolute inset-y-0 right-0 w-32 bg-gradient-to-l from-white to-transparent z-10 pointer-events-none" />

          {/* Row 1 */}
          <div className="flex overflow-hidden group">
            <div className="animate-marquee hover:pause flex items-center gap-4 px-2" style={{ '--duration': '50s' } as any}>
              {[
                "Salles de sport", "Coachs sportifs", "Clubs de football", "Académies sportives",
                "Studios de yoga", "Centres de formation", "Écoles privées", "Bootcamps tech",
                "Salles de sport", "Coachs sportifs", "Clubs de football", "Académies sportives",
                "Studios de yoga", "Centres de formation", "Écoles privées", "Bootcamps tech"
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3 px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl hover:border-blue-200 hover:bg-white hover:shadow-lg hover:shadow-blue-500/5 transition-all duration-300 whitespace-nowrap">
                  <div className="w-2 h-2 rounded-full bg-blue-500" />
                  <span className="text-slate-900 font-bold text-sm tracking-tight">{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Row 2 */}
          <div className="flex overflow-hidden group">
            <div className="animate-marquee marquee-reverse hover:pause flex items-center gap-4 px-2" style={{ '--duration': '60s' } as any}>
              {[
                "Community managers", "Agences marketing", "Développeurs freelance", "Consultants",
                "Comptables", "Sociétés de nettoyage", "Maintenance informatique", "Sécurité privée",
                "Community managers", "Agences marketing", "Développeurs freelance", "Consultants",
                "Comptables", "Sociétés de nettoyage", "Maintenance informatique", "Sécurité privée"
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3 px-6 py-4 bg-slate-900 border border-slate-800 rounded-2xl hover:bg-slate-800 transition-all duration-300 whitespace-nowrap">
                  <div className="w-2 h-2 rounded-full bg-blue-400" />
                  <span className="text-white font-bold text-sm tracking-tight">{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Row 3 */}
          <div className="flex overflow-hidden group">
            <div className="animate-marquee hover:pause flex items-center gap-4 px-2" style={{ '--duration': '45s' } as any}>
              {[
                "Associations", "ONG", "Clubs privés", "Tontines digitales",
                "Box mensuelles", "Influenceurs", "Podcasters", "Créateurs de contenu",
                "Associations", "ONG", "Clubs privés", "Tontines digitales",
                "Box mensuelles", "Influenceurs", "Podcasters", "Créateurs de contenu"
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3 px-6 py-4 bg-white border border-slate-200 rounded-2xl hover:border-blue-200 hover:shadow-lg hover:shadow-blue-500/5 transition-all duration-300 whitespace-nowrap">
                  <div className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="text-slate-900 font-bold text-sm tracking-tight">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── FEATURES ────────────────────────────────────────────────────── */}
      <section id="solutions" className="py-28 bg-slate-50 scroll-mt-16">
        <div className="max-w-6xl mx-auto px-6">
          <div className="max-w-xl mb-16">
            <Label>Fonctionnalités</Label>
            <h2 className="text-3xl md:text-4xl font-black text-slate-900 leading-tight tracking-tight">
              Tout ce qu'il faut pour<br />
              piloter vos encaissements.
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            {[
              { title: 'Paiements récurrents', desc: 'Échéances créées automatiquement ; vos clients valident chaque paiement dans Wave ou Orange Money.', featured: true },
              { title: 'Relance automatique', desc: 'Rappels WhatsApp à J-2, J-1 et le jour J, puis trois relances en cas de retard avant suspension.', featured: false },
              { title: 'Historique complet', desc: 'Consultez le détail de chaque transaction, exportez vos rapports et gardez une traçabilité totale.', featured: false },
              { title: 'Dashboard intelligent', desc: 'Suivez vos encaissements, vos retards et votre taux de recouvrement avec des indicateurs clairs.', featured: false },
              { title: 'Sécurité fintech', desc: 'L\'argent va directement sur votre compte Wave : FAYEEKU ne détient jamais vos fonds. Clés chiffrées, notifications signées.', featured: false },
              { title: 'Planification Multi-client', desc: 'Gérez des centaines de clients simultanément avec des calendriers d\'échéances flexibles et personnalisés.', featured: false },
            ].map((f, i) => (
              <div key={i} className={`rounded-2xl p-7 border transition-all duration-300 hover:shadow-md ${f.featured
                ? 'bg-slate-900 border-slate-800 text-white'
                : 'bg-white border-slate-200 text-slate-900'
                }`}>
                <h3 className={`font-bold text-base mb-3 ${f.featured ? 'text-white' : 'text-slate-900'}`}>{f.title}</h3>
                <p className={`text-sm leading-relaxed ${f.featured ? 'text-slate-400' : 'text-slate-500'}`}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="py-28 bg-white scroll-mt-16">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-20">
            <Label>Tarifs</Label>
            <h2 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight leading-tight mb-6">
              Une infrastructure puissante.<br />
              <span className="text-blue-600">Un prix transparent.</span>
            </h2>
            <p className="text-lg text-slate-500 font-normal">Sans frais cachés. Scalez votre activité en toute sérénité.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch max-w-6xl mx-auto">

            {/* BASIC */}
            <div className="group bg-white p-10 rounded-[2.5rem] border border-slate-200 flex flex-col hover:border-blue-200 transition-all duration-300">
              <div className="mb-8">
                <div className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">BASIC</div>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-4xl font-black text-slate-900 tracking-tight">4 900</span>
                  <span className="text-slate-400 font-bold text-sm">FCFA / mois</span>
                </div>
                <p className="text-slate-500 text-sm italic">Idéal pour les coachs et indépendants.</p>
              </div>

              <div className="space-y-6 mb-10 flex-1">
                <div>
                  <div className="text-[10px] font-bold text-slate-900 uppercase tracking-wider mb-3">Pour :</div>
                  <ul className="space-y-2">
                    {["Coachs indépendants", "Très petites structures", "Associations"].map((f, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-slate-600">
                        <div className="w-1.5 h-1.5 rounded-full bg-slate-200" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-900 uppercase tracking-wider mb-3">Inclus :</div>
                  <ul className="space-y-3">
                    {["100 membres max", "Gestion des paiements", "Tableau de bord simple", "1 utilisateur"].map((f, i) => (
                      <li key={i} className="flex items-center gap-3 text-sm text-slate-600">
                        <span className="text-blue-600 shrink-0"><IconCheck /></span>
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-4">
                <button onClick={onGetStarted} className="w-full py-4 bg-slate-50 text-slate-900 border border-slate-200 rounded-2xl font-bold text-sm hover:bg-slate-100 transition-all active:scale-95">
                  Commencer maintenant
                </button>
                <button className="w-full flex items-center justify-center gap-2 text-xs text-slate-400 hover:text-slate-600 transition-colors">
                  <IconInfo /> Pourquoi 4 900 ?
                </button>
              </div>
            </div>

            {/* PRO - Featured */}
            <div className="relative bg-slate-900 p-10 rounded-[2.5rem] flex flex-col shadow-2xl shadow-blue-500/10 scale-105 z-10 border border-blue-500/30">
              <div className="absolute -top-5 left-1/2 -translate-x-1/2 bg-blue-600 text-white px-6 py-2 rounded-full text-[11px] font-black uppercase tracking-widest shadow-xl">Recommandé</div>

              <div className="mb-8">
                <div className="text-xs font-black text-blue-400 uppercase tracking-widest mb-4">PRO</div>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-5xl font-black text-white tracking-tight">12 900</span>
                  <span className="text-slate-500 font-bold text-sm">FCFA / mois</span>
                </div>
                <p className="text-blue-100/60 text-sm font-medium">Le moteur de votre croissance.</p>
              </div>

              <div className="space-y-6 mb-10 flex-1">
                <div>
                  <div className="text-[10px] font-bold text-blue-400 uppercase tracking-wider mb-3">Pour :</div>
                  <ul className="space-y-2">
                    {["Salles de sport", "Centres de formation", "PME"].map((f, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-slate-300">
                        <div className="w-1.5 h-1.5 rounded-full bg-blue-500/50" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-blue-400 uppercase tracking-wider mb-3">Inclus :</div>
                  <ul className="space-y-3">
                    {["Membres illimités", "Rapports avancés", "Export Excel", "Relances automatiques"].map((f, i) => (
                      <li key={i} className="flex items-center gap-3 text-sm text-white">
                        <span className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center text-white shrink-0"><IconCheck /></span>
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <button onClick={onGetStarted} className="w-full py-5 bg-blue-600 text-white rounded-2xl font-black text-sm hover:bg-blue-500 transition-all shadow-xl shadow-blue-600/20 active:scale-95">
                Commencer maintenant
              </button>
            </div>

            {/* BUSINESS */}
            <div className="group bg-white p-10 rounded-[2.5rem] border border-slate-200 flex flex-col hover:border-blue-200 transition-all duration-300">
              <div className="mb-8">
                <div className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">BUSINESS</div>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-4xl font-black text-slate-900 tracking-tight">24 900</span>
                  <span className="text-slate-400 font-bold text-sm">FCFA / mois</span>
                </div>
                <p className="text-slate-500 text-sm italic">Pour les structures complexes.</p>
              </div>

              <div className="space-y-6 mb-10 flex-1">
                <div>
                  <div className="text-[10px] font-bold text-slate-900 uppercase tracking-wider mb-3">Pour :</div>
                  <ul className="space-y-2">
                    {["Grosses structures", "Chaînes de franchises", "Grands comptes"].map((f, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-slate-600">
                        <div className="w-1.5 h-1.5 rounded-full bg-slate-200" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-900 uppercase tracking-wider mb-3">Inclus :</div>
                  <ul className="space-y-3">
                    {["Tout le Pro", "Support prioritaire 24/7", "Personnalisation logo", "Accompagnement onboarding", "Assistance prioritaire"].map((f, i) => (
                      <li key={i} className="flex items-center gap-3 text-sm text-slate-600">
                        <span className="text-blue-600 shrink-0"><IconCheck /></span>
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <button onClick={onGetStarted} className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold text-sm hover:bg-slate-800 transition-all active:scale-95">
                Commencer maintenant
              </button>
            </div>

          </div>

          <p className="text-center mt-16 text-slate-400 text-xs tracking-wide">
            Tous les prix sont en FCFA. +1.5% de frais de transaction sur chaque encaissement réussi.
          </p>
        </div>
      </section>

      {/* ── FAQ ─────────────────────────────────────────────────────────── */}
      <section id="faq" className="py-28 bg-slate-50 scroll-mt-16">
        <div className="max-w-3xl mx-auto px-6">
          <div className="mb-14">
            <Label>FAQ</Label>
            <h2 className="text-3xl md:text-4xl font-black text-slate-900 leading-tight tracking-tight">Questions fréquentes</h2>
          </div>
          <div className="space-y-3">
            {[
              { q: "Quels opérateurs sont supportés ?", a: "Wave, via son API de paiement officielle. L'intégration d'Orange Money est prévue : dans la version actuelle, elle fonctionne en mode démonstration." },
              { q: "Mes données sont-elles sécurisées ?", a: "Vos clients valident le paiement dans leur application Wave ou Orange Money : FAYEEKU ne voit jamais leur code secret. Vos clés Wave sont chiffrées sur nos serveurs." },
              { q: "Puis-je résilier à tout moment ?", a: "Oui. Les plans sont sans engagement. La résiliation prend effet à la fin de la période en cours." },
              { q: "Comment mes clients valident-ils le paiement ?", a: "Ils ouvrent leur lien personnel, choisissent Wave ou Orange Money et confirment avec leur code secret dans l'application." },
            ].map((item, i) => (
              <details key={i} className="group bg-white border border-slate-200 rounded-2xl cursor-pointer transition-all hover:shadow-sm overflow-hidden">
                <summary className="list-none flex justify-between items-center px-6 py-5 font-semibold text-slate-900 text-sm">
                  {item.q}
                  <span className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 text-base group-open:rotate-45 transition-transform shrink-0 ml-4">+</span>
                </summary>
                <div className="px-6 pb-5 text-slate-500 text-sm leading-relaxed">
                  {item.a}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA FINAL ───────────────────────────────────────────────────── */}
      <section className="py-28 bg-slate-900">
        <div className="max-w-3xl mx-auto px-6 text-center space-y-8">
          <h2 className="text-4xl md:text-5xl font-black text-white leading-tight tracking-tight">
            Prêt à automatiser<br />vos encaissements ?
          </h2>
          <p className="text-slate-400 text-base">Commencez gratuitement. Aucune carte requise.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-2">
            <button onClick={onGetStarted} className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-white text-slate-900 rounded-xl font-bold text-sm hover:bg-slate-100 transition-all shadow-xl group">
              Créer mon compte gratuitement
              <span className="group-hover:translate-x-0.5 transition-transform"><IconArrow /></span>
            </button>
            <button onClick={onDemo} className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-slate-800 text-slate-300 border border-slate-700 rounded-xl font-semibold text-sm hover:bg-slate-700 transition-all">
              <IconPlay />
              Voir la démo
            </button>
          </div>
          <p className="text-slate-600 text-xs font-medium uppercase tracking-widest">Votre espace est prêt en une minute</p>
        </div>
      </section>

      {/* ── FOOTER ──────────────────────────────────────────────────────── */}
      <footer className="bg-slate-950 border-t border-white/5 py-16 text-white">
        <div className="max-w-6xl mx-auto px-6 grid md:grid-cols-4 gap-12">
          <div className="md:col-span-2 space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-black text-base">F</div>
              <span className="text-lg font-black tracking-tight">FAYEEKU</span>
            </div>
            <p className="text-slate-400 text-sm leading-relaxed max-w-xs">
              L'infrastructure de paiement récurrent pour les business africains. Sécurisé, automatisé, conçu pour scaler.
            </p>
            <p className="text-slate-600 text-xs font-medium uppercase tracking-widest">Fait avec passion à Dakar</p>
          </div>
          <div>
            <h4 className="font-bold text-xs text-slate-400 uppercase tracking-widest mb-5">Produit</h4>
            <ul className="space-y-3 text-sm text-slate-500">
              {["Automatisation", "Paiements Wave", "Orange Money", "Tarifs"].map((l, i) => (
                <li key={i}><a href={`#${['solutions', 'solutions', 'solutions', 'pricing'][i]}`} className="hover:text-white transition-colors">{l}</a></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-xs text-slate-400 uppercase tracking-widest mb-5">Légal</h4>
            <ul className="space-y-3 text-sm text-slate-500">
              {["Confidentialité", "CGU", "Support", "Statut système"].map((l, i) => (
                <li key={i}><a href="#" className="hover:text-white transition-colors">{l}</a></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="max-w-6xl mx-auto px-6 mt-12 pt-8 border-t border-white/5 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-slate-600">
          <p>© 2024 FAYEEKU Technologies Inc. Sénégal.</p>
          <div className="flex gap-6">
            {["Twitter", "LinkedIn", "YouTube"].map((s, i) => (
              <a key={i} href="#" className="hover:text-white transition-colors font-medium uppercase tracking-wider text-[10px]">{s}</a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
};
