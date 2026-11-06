import React, { useState, useEffect } from 'react';
import { Button, Input, Badge, cn } from '../components/ui';
import { useMerchantData } from '../hooks/useMerchantData';

export const Settings: React.FC = () => {
  const { settings, updateSettings } = useMerchantData();
  const [activeTab, setActiveTab] = useState<'profile' | 'logo' | 'contact' | 'users' | 'billing' | 'password'>('profile');
  const [profileData, setProfileData] = useState(settings);
  const [showToast, setShowToast] = useState(false);

  useEffect(() => {
    setProfileData(settings);
  }, [settings]);

  const handleSave = () => {
    updateSettings(profileData);
    setShowToast(true);
  };

  const tabs = [
    { id: 'profile', label: 'Profil' },
    { id: 'logo', label: 'Logo' },
    { id: 'contact', label: 'Coordonnées' },
    { id: 'users', label: 'Utilisateurs' },
    { id: 'billing', label: 'Plan & Facturation' },
    { id: 'password', label: 'Mot de passe' },
  ] as const;

  return (
    <div className="max-w-5xl space-y-10 pb-20">
      {/* Header */}
      <div>
        <h2 className="text-4xl font-black text-slate-900 tracking-tighter">Paramètres</h2>
        <p className="text-slate-400 mt-2 font-bold uppercase text-[10px] tracking-[0.3em]">Configuration optimale de votre interface</p>
      </div>

      <div className="flex gap-2 bg-white p-2 rounded-[2rem] w-fit border border-slate-100 shadow-sm overflow-x-auto whitespace-nowrap scrollbar-hide">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all',
              activeTab === tab.id ? 'bg-slate-900 text-white shadow-xl' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid gap-10">
        {activeTab === 'profile' && (
          <div className="bg-white p-10 md:p-12 rounded-[3.5rem] border border-slate-100 shadow-sm space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="grid md:grid-cols-2 gap-10">
              <Input label="Nom de l'entreprise" defaultValue="Xarala Academy" />
              <Input label="Adresse Email" defaultValue="contact@xarala.sn" />
            </div>
            <div className="flex justify-end pt-4">
              <Button className="px-12 py-5 rounded-2xl">Sauvegarder</Button>
            </div>
          </div>
        )}

        {activeTab === 'logo' && (
          <div className="bg-white p-12 rounded-[3.5rem] border border-slate-100 shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col items-center gap-8 py-10 border-2 border-dashed border-slate-100 rounded-[2.5rem]">
              <div className="w-32 h-32 bg-slate-50 rounded-[3rem] flex items-center justify-center text-slate-300 font-black text-4xl border-4 border-white shadow-inner">L</div>
              <div className="text-center">
                <p className="font-black text-slate-900">Logo de l'entreprise</p>
                <p className="text-xs text-slate-400 mt-2 font-bold uppercase tracking-widest">PNG, JPG ou SVG (Max 2MB)</p>
              </div>
              <Button variant="outline">Télécharger un nouveau logo</Button>
            </div>
          </div>
        )}

        {activeTab === 'contact' && (
          <div className="bg-white p-12 rounded-[3.5rem] border border-slate-100 shadow-sm space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="grid md:grid-cols-2 gap-8">
              <Input label="Téléphone" defaultValue="+221 33 000 00 00" />
              <Input label="Adresse Physique" defaultValue="Dakar, Sénégal" />
              <Input label="Site Web" defaultValue="https://xarala.sn" />
            </div>
            <div className="flex justify-end pt-4">
              <Button className="px-12 py-5 rounded-2xl">Enregistrer</Button>
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="bg-white p-12 rounded-[3.5rem] border border-slate-100 shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500 text-center py-20">
            <h4 className="text-2xl font-black text-slate-900 tracking-tight">Gestion d'équipe (Pro)</h4>
            <p className="text-slate-400 font-bold mt-2">Votre plan actuel ne permet pas d'ajouter des collaborateurs.</p>
            <Button variant="secondary" className="mt-8 px-10 rounded-2xl">Passer à l'offre BUSINESS</Button>
          </div>
        )}

        {activeTab === 'billing' && (
          <div className="bg-white p-12 rounded-[3.5rem] border border-slate-100 shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex justify-between items-center p-8 bg-blue-50/50 rounded-[2.5rem] border border-blue-100">
              <div>
                <Badge variant="info" className="mb-2">PLAN ACTUEL</Badge>
                <h4 className="text-2xl font-black text-blue-900">Marchand BASIC</h4>
                <p className="text-sm font-bold text-blue-600 mt-1">Gratuit (1.5% commission)</p>
              </div>
              <Button className="rounded-2xl px-8">Upgrade</Button>
            </div>
          </div>
        )}

        {activeTab === 'password' && (
          <div className="bg-white p-12 rounded-[3.5rem] border border-slate-100 shadow-sm space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="grid md:grid-cols-1 gap-8 max-w-md">
              <Input label="Ancien mot de passe" type="password" />
              <Input label="Nouveau mot de passe" type="password" />
              <Input label="Confirmer le mot de passe" type="password" />
            </div>
            <div className="flex justify-start pt-4">
              <Button className="px-12 py-5 rounded-2xl">Mettre à jour</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
