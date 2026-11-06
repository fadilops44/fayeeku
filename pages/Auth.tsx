
import React, { useState } from 'react';
import { useSession } from '../hooks/useSession';
import { errorMessage } from '../services/api';

interface AuthProps {
  onBack: () => void;
}

const inputClass = 'w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-4 text-sm focus:ring-2 focus:ring-blue-600 outline-none transition-all';

export const Auth: React.FC<AuthProps> = ({ onBack }) => {
  const { login, register } = useSession();
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ businessName: '', name: '', email: '', password: '' });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [field]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (isRegister) await register(form);
      else await login(form.email, form.password);
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Left Decoration */}
      <div className="hidden lg:flex w-1/2 bg-slate-900 p-20 flex-col justify-between relative overflow-hidden">
        <div className="relative z-10">
          <button onClick={onBack} className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors mb-20 font-bold">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
            Retour
          </button>
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white font-black text-3xl mb-12 shadow-2xl shadow-blue-600/20">F</div>
          <h2 className="text-6xl font-black text-white leading-tight">Vos encaissements, <span className="text-blue-500">planifiés.</span></h2>
          <p className="text-slate-400 text-xl mt-8 max-w-md leading-relaxed">Échéances, liens de paiement Wave et Orange Money, relances WhatsApp : tout est préparé pour vous.</p>
        </div>
        <div className="relative z-10 flex gap-12 text-white/50 text-xs font-bold uppercase tracking-widest">
          <span>Wave</span>
          <span>Orange Money</span>
          <span>WhatsApp</span>
        </div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/10 rounded-full blur-[120px] -mr-48 -mt-48"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-indigo-600/10 rounded-full blur-[120px] -ml-48 -mb-48"></div>
      </div>

      {/* Right Form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-white lg:bg-slate-50">
        <div className="w-full max-w-md space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
          <div className="lg:hidden text-center">
            <button onClick={onBack} className="text-slate-400 text-sm font-bold mb-6">← Retour</button>
            <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center text-white font-black text-2xl mx-auto mb-4">F</div>
            <h1 className="text-2xl font-black">FAYEEKU</h1>
          </div>

          <div className="bg-white p-10 rounded-[2.5rem] shadow-xl shadow-slate-200/40 border border-slate-100">
            <div className="mb-10">
              <h2 className="text-3xl font-black text-slate-900 tracking-tight">
                {isRegister ? 'Créer votre espace' : 'Heureux de vous revoir'}
              </h2>
              <p className="text-slate-400 mt-2 text-sm">{isRegister ? 'Inscrivez votre entreprise en une minute.' : 'Connectez-vous pour gérer vos encaissements.'}</p>
            </div>

            <form className="space-y-6" onSubmit={submit} noValidate={false}>
              {isRegister && (
                <>
                  <div className="space-y-1.5">
                    <label htmlFor="businessName" className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Nom de l'entreprise</label>
                    <input id="businessName" required minLength={2} value={form.businessName} onChange={set('businessName')} placeholder="ex. Galsen Fitness" className={inputClass} />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="name" className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Votre nom</label>
                    <input id="name" required minLength={2} autoComplete="name" value={form.name} onChange={set('name')} placeholder="Prénom Nom" className={inputClass} />
                  </div>
                </>
              )}

              <div className="space-y-1.5">
                <label htmlFor="email" className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Adresse Email</label>
                <input id="email" required type="email" autoComplete="email" value={form.email} onChange={set('email')} placeholder="vous@entreprise.sn" className={inputClass} />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="password" className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Mot de passe</label>
                <input id="password" required type="password" minLength={isRegister ? 8 : 1} autoComplete={isRegister ? 'new-password' : 'current-password'} value={form.password} onChange={set('password')} placeholder="••••••••" className={inputClass} />
                {isRegister && <p className="text-[11px] text-slate-400">8 caractères minimum.</p>}
              </div>

              {error && (
                <p role="alert" className="text-sm font-bold text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">{error}</p>
              )}

              <button type="submit" disabled={submitting} className="w-full py-5 bg-blue-600 text-white font-black rounded-2xl hover:bg-blue-700 transition-all shadow-xl shadow-blue-100 mt-4 active:scale-95 disabled:opacity-60">
                {submitting ? 'Veuillez patienter…' : isRegister ? 'Créer mon compte' : 'Accéder au dashboard'}
              </button>
            </form>

            <div className="mt-8 pt-6 border-t border-slate-50 text-center">
              <p className="text-sm text-slate-500">
                {isRegister ? 'Vous avez déjà un compte ?' : "Vous n'avez pas de compte ?"}
                <button
                  onClick={() => { setIsRegister(!isRegister); setError(null); }}
                  className="ml-2 text-blue-600 font-bold hover:underline"
                >
                  {isRegister ? 'Se connecter' : "S'inscrire"}
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
