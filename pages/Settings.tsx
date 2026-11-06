import React, { useState, useEffect } from 'react';
import { Button, Input, Badge, Toast, cn } from '../components/ui';
import { useMerchantData } from '../hooks/useMerchantData';
import { api, errorMessage } from '../services/api';

const MAX_LOGO_BYTES = 200_000;

export const Settings: React.FC = () => {
  const { settings, payment, updateSettings } = useMerchantData();
  const [activeTab, setActiveTab] = useState<'profile' | 'logo' | 'contact' | 'payments' | 'password'>('profile');
  const [profileData, setProfileData] = useState(settings);
  const [wave, setWave] = useState({ waveApiKey: '', waveWebhookSecret: '' });
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    setProfileData(settings);
  }, [settings]);

  const save = async (fn: () => Promise<unknown>, success: string) => {
    setSaving(true);
    try {
      await fn();
      setToast({ message: success, type: 'success' });
    } catch (e) {
      setToast({ message: errorMessage(e), type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const field = (key: keyof typeof profileData) => (e: React.ChangeEvent<HTMLInputElement>) => setProfileData({ ...profileData, [key]: e.target.value });

  const handleLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return setToast({ message: 'Choisissez une image (PNG, JPG ou SVG).', type: 'error' });
    if (file.size > MAX_LOGO_BYTES) return setToast({ message: 'Image trop lourde : 200 Ko maximum.', type: 'error' });
    const reader = new FileReader();
    reader.onload = () => save(() => updateSettings({ logo: String(reader.result) }), 'Logo mis à jour');
    reader.readAsDataURL(file);
  };

  const changePassword = () => {
    if (passwords.next !== passwords.confirm) return setToast({ message: 'Les deux nouveaux mots de passe ne correspondent pas.', type: 'error' });
    save(async () => {
      await api('/auth/password', { method: 'POST', body: { currentPassword: passwords.current, newPassword: passwords.next } });
      setPasswords({ current: '', next: '', confirm: '' });
    }, 'Mot de passe modifié');
  };

  const tabs = [
    { id: 'profile', label: 'Profil' },
    { id: 'logo', label: 'Logo' },
    { id: 'contact', label: 'Coordonnées' },
    { id: 'payments', label: 'Paiements' },
    { id: 'password', label: 'Mot de passe' },
  ] as const;

  return (
    <div className="max-w-5xl space-y-10 pb-20">
      {/* Header */}
      <div>
        <h2 className="text-4xl font-black text-slate-900 tracking-tighter">Paramètres</h2>
        <p className="text-slate-400 mt-2 font-bold uppercase text-[10px] tracking-[0.3em]">Votre entreprise et vos moyens de paiement</p>
      </div>

      <div className="flex gap-2 bg-white p-2 rounded-[2rem] w-fit max-w-full border border-slate-100 shadow-sm overflow-x-auto whitespace-nowrap scrollbar-hide">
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
              <Input label="Nom de l'entreprise" value={profileData.businessName} onChange={field('businessName')} />
              <Input label="Adresse Email" type="email" value={profileData.email} onChange={field('email')} />
            </div>
            <p className="text-xs text-slate-400">Le nom de l'entreprise apparaît sur les pages de paiement et dans les messages envoyés à vos membres.</p>
            <div className="flex justify-end pt-4">
              <Button isLoading={saving} onClick={() => save(() => updateSettings({ businessName: profileData.businessName, email: profileData.email }), 'Profil enregistré')} className="px-12 py-5 rounded-2xl">Sauvegarder</Button>
            </div>
          </div>
        )}

        {activeTab === 'logo' && (
          <div className="bg-white p-12 rounded-[3.5rem] border border-slate-100 shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col items-center gap-8 py-10 border-2 border-dashed border-slate-100 rounded-[2.5rem]">
              <div className="w-32 h-32 bg-slate-50 rounded-[3rem] flex items-center justify-center text-slate-300 font-black text-4xl border-4 border-white shadow-inner overflow-hidden">
                {settings.logo ? <img src={settings.logo} alt="Logo actuel" className="w-full h-full object-cover" /> : settings.businessName.charAt(0) || 'L'}
              </div>
              <div className="text-center">
                <p className="font-black text-slate-900">Logo de l'entreprise</p>
                <p className="text-xs text-slate-400 mt-2 font-bold uppercase tracking-widest">PNG, JPG ou SVG (200 Ko max.)</p>
              </div>
              <label className="cursor-pointer px-6 py-3 rounded-xl border-2 border-slate-200 font-bold text-sm text-slate-700 hover:border-slate-900 transition-all">
                Choisir une image
                <input type="file" accept="image/*" className="sr-only" onChange={handleLogo} />
              </label>
              {settings.logo && (
                <button className="text-xs font-bold text-rose-500 hover:underline" onClick={() => save(() => updateSettings({ logo: '' }), 'Logo retiré')}>Retirer le logo</button>
              )}
            </div>
          </div>
        )}

        {activeTab === 'contact' && (
          <div className="bg-white p-12 rounded-[3.5rem] border border-slate-100 shadow-sm space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="grid md:grid-cols-2 gap-8">
              <Input label="Téléphone" value={profileData.phone} onChange={field('phone')} />
              <Input label="Adresse Physique" value={profileData.address} onChange={field('address')} />
              <Input label="Site Web" value={profileData.website} onChange={field('website')} />
            </div>
            <div className="flex justify-end pt-4">
              <Button isLoading={saving} onClick={() => save(() => updateSettings({ phone: profileData.phone, address: profileData.address, website: profileData.website }), 'Coordonnées enregistrées')} className="px-12 py-5 rounded-2xl">Enregistrer</Button>
            </div>
          </div>
        )}

        {activeTab === 'payments' && (
          <div className="bg-white p-12 rounded-[3.5rem] border border-slate-100 shadow-sm space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-wrap gap-3 items-center">
              <Badge variant={payment.mode === 'live' ? 'success' : 'warning'}>{payment.mode === 'live' ? 'Paiements réels activés' : 'Mode démonstration'}</Badge>
              <Badge variant={payment.waveConfigured ? 'success' : 'neutral'}>{payment.waveConfigured ? 'Wave connecté' : 'Wave non connecté'}</Badge>
            </div>
            <p className="text-sm text-slate-500 leading-relaxed">
              Les paiements Wave arrivent directement sur votre compte Wave Business : Fayeeku ne détient jamais vos fonds.
              Créez une clé d'API « Checkout » dans votre portail Wave Business, puis déclarez l'adresse de notification ci-dessous et copiez ici le secret de signature fourni par Wave.
              {payment.mode !== 'live' && ' Tant que la plateforme est en mode démonstration, les paiements passent par le simulateur, même si une clé est enregistrée.'}
            </p>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Adresse de notification (webhook) à déclarer chez Wave</label>
              <div className="px-5 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl font-mono text-xs text-slate-600 break-all select-all">{payment.webhookUrl}</div>
            </div>
            <div className="grid md:grid-cols-2 gap-8">
              <Input label="Clé d'API Wave" type="password" autoComplete="off" placeholder={payment.waveConfigured ? '•••••••• (enregistrée)' : 'wave_sn_prod_…'} value={wave.waveApiKey} onChange={(e) => setWave({ ...wave, waveApiKey: e.target.value })} />
              <Input label="Secret de signature des notifications" type="password" autoComplete="off" placeholder={payment.waveConfigured ? '•••••••• (enregistré)' : 'wave_sn_WHS_…'} value={wave.waveWebhookSecret} onChange={(e) => setWave({ ...wave, waveWebhookSecret: e.target.value })} />
            </div>
            <p className="text-xs text-slate-400">Les clés sont chiffrées sur le serveur et ne sont plus jamais affichées.</p>
            <div className="flex flex-wrap justify-end gap-4 pt-4">
              {payment.waveConfigured && (
                <Button variant="outline" disabled={saving} onClick={() => save(() => updateSettings({ waveApiKey: '', waveWebhookSecret: '' }), 'Wave déconnecté')} className="px-8 py-5 rounded-2xl">Déconnecter Wave</Button>
              )}
              <Button
                isLoading={saving}
                onClick={() => {
                  if (!wave.waveApiKey || !wave.waveWebhookSecret) return setToast({ message: 'Renseignez la clé et le secret.', type: 'error' });
                  save(async () => { await updateSettings(wave); setWave({ waveApiKey: '', waveWebhookSecret: '' }); }, 'Wave connecté');
                }}
                className="px-12 py-5 rounded-2xl"
              >
                Enregistrer les clés
              </Button>
            </div>
          </div>
        )}

        {activeTab === 'password' && (
          <div className="bg-white p-12 rounded-[3.5rem] border border-slate-100 shadow-sm space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="grid md:grid-cols-1 gap-8 max-w-md">
              <Input label="Ancien mot de passe" type="password" autoComplete="current-password" value={passwords.current} onChange={(e) => setPasswords({ ...passwords, current: e.target.value })} />
              <Input label="Nouveau mot de passe" type="password" autoComplete="new-password" value={passwords.next} onChange={(e) => setPasswords({ ...passwords, next: e.target.value })} />
              <Input label="Confirmer le mot de passe" type="password" autoComplete="new-password" value={passwords.confirm} onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })} />
            </div>
            <div className="flex justify-start pt-4">
              <Button isLoading={saving} onClick={changePassword} className="px-12 py-5 rounded-2xl">Mettre à jour</Button>
            </div>
          </div>
        )}
      </div>

      <Toast isVisible={!!toast} onClose={() => setToast(null)} message={toast?.message ?? ''} type={toast?.type ?? 'success'} />
    </div>
  );
};
