
import React, { useState } from 'react';
import { Role } from '../types';

interface AuthProps {
  onLogin: (role: Role) => void;
  onBack: () => void;
}

export const Auth: React.FC<AuthProps> = ({ onLogin, onBack }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [roleSelection, setRoleSelection] = useState<Role>(Role.MERCHANT);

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
          <h2 className="text-6xl font-black text-white leading-tight">Accédez à la puissance <span className="text-blue-500">Fintech.</span></h2>
          <p className="text-slate-400 text-xl mt-8 max-w-md leading-relaxed">Automatisez vos revenus et concentrez-vous sur ce qui compte vraiment : votre croissance.</p>
        </div>
        <div className="relative z-10 flex gap-12 text-white/50 text-xs font-bold uppercase tracking-widest">
          <span>Wave Direct</span>
          <span>Orange Money API</span>
          <span>256-bit AES</span>
        </div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/10 rounded-full blur-[120px] -mr-48 -mt-48"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-indigo-600/10 rounded-full blur-[120px] -ml-48 -mb-48"></div>
      </div>

      {/* Right Form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-white lg:bg-slate-50">
        <div className="w-full max-w-md space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
          <div className="lg:hidden text-center">
            <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center text-white font-black text-2xl mx-auto mb-4">F</div>
            <h1 className="text-2xl font-black">FAYEEKU</h1>
          </div>

          <div className="bg-white p-10 rounded-[2.5rem] shadow-xl shadow-slate-200/40 border border-slate-100">
            <div className="mb-10">
              <h2 className="text-3xl font-black text-slate-900 tracking-tight">
                {isRegister ? 'Rejoignez-nous' : 'Heureux de vous revoir'}
              </h2>
              <p className="text-slate-400 mt-2 text-sm">Connectez-vous pour gérer vos opérations.</p>
            </div>

            <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); onLogin(roleSelection); }}>
              <div className="flex bg-slate-100 p-1.5 rounded-2xl gap-1">
                <button
                  type="button"
                  onClick={() => setRoleSelection(Role.MERCHANT)}
                  className={`flex-1 py-2 text-xs font-black uppercase tracking-widest rounded-xl transition-all ${roleSelection === Role.MERCHANT ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}
                >Marchand</button>
                <button
                  type="button"
                  onClick={() => setRoleSelection(Role.ADMIN)}
                  className={`flex-1 py-2 text-xs font-black uppercase tracking-widest rounded-xl transition-all ${roleSelection === Role.ADMIN ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}
                >Admin</button>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Adresse Email</label>
                <input required type="email" placeholder="john@company.sn" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-4 text-sm focus:ring-2 focus:ring-blue-600 outline-none transition-all" />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Mot de passe</label>
                <input required type="password" placeholder="••••••••" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-4 text-sm focus:ring-2 focus:ring-blue-600 outline-none transition-all" />
              </div>

              <button type="submit" className="w-full py-5 bg-blue-600 text-white font-black rounded-2xl hover:bg-blue-700 transition-all shadow-xl shadow-blue-100 mt-4 active:scale-95">
                {isRegister ? "Créer mon compte" : 'Accéder au dashboard'}
              </button>
            </form>

            <div className="mt-8 pt-6 border-t border-slate-50 text-center">
              <p className="text-sm text-slate-500">
                {isRegister ? 'Vous avez déjà un compte ?' : "Vous n'avez pas de compte ?"}
                <button
                  onClick={() => setIsRegister(!isRegister)}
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
