
import React, { useState, useMemo } from 'react';
import { Frequency, IntervalUnit, Subscription, Customer } from '../types';
import { Button, Input, Badge, ConfirmationModal, Toast, cn } from '../components/ui';
import { useMerchantData } from '../hooks/useMerchantData';

// MOCK_CUSTOMERS dynamically replaced by members from hook

export const Subscriptions: React.FC = () => {
  const { members, subscriptions, addSubscription, updateSubscription, toggleSubscriptionStatus } = useMerchantData();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [generatedLink, setGeneratedLink] = useState('');
  const [autoMessage, setAutoMessage] = useState('');
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [confirmingAction, setConfirmingAction] = useState<{ id: string, type: 'pause' | 'resume' } | null>(null);

  const [selectedCustomerIds, setSelectedCustomerIds] = useState<string[]>([]);
  const [searchCustomer, setSearchCustomer] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    amount: '',
    frequency: Frequency.MONTHLY,
    startDate: '',
    endDate: '',
    intervalUnit: IntervalUnit.MONTH,
    intervalValue: '1',
    expiration: '24h',
    channel: 'wave' as 'wave' | 'om'
  });

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setShowToast(true);
  };

  const filteredCustomers = useMemo(() => {
    return members.filter(c => c.name.toLowerCase().includes(searchCustomer.toLowerCase()));
  }, [searchCustomer, members]);

  const toggleCustomer = (id: string) => {
    setSelectedCustomerIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const selectAllCustomers = () => {
    if (selectedCustomerIds.length === members.length && members.length > 0) {
      setSelectedCustomerIds([]);
    } else {
      setSelectedCustomerIds(members.map(c => c.id));
    }
  };

  const openNewModal = () => {
    setEditingId(null);
    setFormData({
      title: '',
      amount: '',
      frequency: Frequency.MONTHLY,
      startDate: '',
      endDate: '',
      intervalUnit: IntervalUnit.MONTH,
      intervalValue: '1',
      expiration: '24h',
      channel: 'wave'
    });
    setSelectedCustomerIds([]);
    setIsModalOpen(true);
  };

  const handleCreateOrUpdate = () => {
    if (!formData.title || !formData.amount) {
      return;
    }

    // btoa plante sur les caractères hors Latin-1 (’, emojis…) : jeton indépendant du titre
    const token = `${Date.now().toString(36)}${Math.random().toString(36).substring(2, 6)}`;
    const link = `${window.location.origin}/pay/${token}`;
    const amountFormatted = parseInt(formData.amount).toLocaleString();

    const message = `Bonjour 👋\nMerci de bien vouloir confirmer votre renouvellement de ${amountFormatted} FCFA.\nCliquez ici pour payer : ${link}\nMerci 🙏`;

    setGeneratedLink(link);
    setAutoMessage(message);

    if (editingId) {
      updateSubscription(editingId, {
        title: formData.title,
        amount: parseInt(formData.amount),
        frequency: formData.frequency,
        nextBillingDate: formData.startDate || 'À confirmer',
        channel: formData.channel
      });
      triggerToast('Plan mis à jour avec succès');
      setIsModalOpen(false);
    } else {
      if (selectedCustomerIds.length === 0) return;
      addSubscription({
        title: formData.title,
        amount: parseInt(formData.amount),
        frequency: formData.frequency,
        status: 'active',
        nextBillingDate: formData.startDate || 'À confirmer',
        channel: formData.channel
      });
      setIsModalOpen(false);
      setShowLinkModal(true);
      triggerToast('Nouveau plan de paiement créé');
    }
  };

  const handleConfirmAction = () => {
    if (!confirmingAction) return;
    const { id, type } = confirmingAction;
    // Assuming toggleSubscriptionStatus exists in our hook
    toggleSubscriptionStatus(id);
    setConfirmingAction(null);
    triggerToast(type === 'pause' ? 'Plan suspendu' : 'Plan réactivé');
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    triggerToast('Copié dans le presse-papier');
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tighter">Planifications</h2>
          <p className="text-slate-400 font-bold mt-2 uppercase text-[10px] tracking-[0.3em]">Moteur de revenus récurrents • v1.4</p>
        </div>
        <Button
          variant="secondary"
          onClick={() => setIsModalOpen(true)}
          className="shadow-2xl shadow-blue-200 px-8 py-5 rounded-3xl"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-5 h-5 mr-3">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Nouveau Plan Multi-Clients
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {subscriptions.map((item) => (
          <div key={item.id} className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm hover:shadow-2xl transition-all group overflow-hidden relative">
            <div className="flex justify-between items-start mb-6">
              <div className="flex -space-x-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="w-10 h-10 rounded-xl border-2 border-white bg-slate-50 flex items-center justify-center text-[10px] font-black text-slate-400">
                    {i}
                  </div>
                ))}
                {item.customerCount && item.customerCount > 3 && (
                  <div className="w-10 h-10 rounded-xl border-2 border-white bg-blue-600 flex items-center justify-center text-[10px] font-black text-white shadow-sm">
                    +{item.customerCount - 3}
                  </div>
                )}
              </div>
              <Badge variant={item.status === 'active' ? 'success' : 'neutral'}>
                {item.status === 'active' ? 'ACTIF' : 'SUSPENDU'}
              </Badge>
            </div>
            <h4 className="font-black text-slate-900 text-xl tracking-tight group-hover:text-blue-600 transition-colors">{item.title}</h4>
            <div className="flex items-baseline gap-1 mt-3">
              <span className="text-3xl font-black text-slate-900">{item.amount.toLocaleString()}</span>
              <span className="text-[10px] text-slate-400 font-black tracking-widest uppercase">FCFA</span>
            </div>

            <div className="mt-8 space-y-4">
              <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-400">
                <span>Fréquence</span>
                <span className="text-slate-900">{item.frequency.replace('_', ' ')}</span>
              </div>
              <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-400">
                <span>Prochaine traite</span>
                <span className="text-blue-600 font-black">{item.nextBillingDate}</span>
              </div>
            </div>

            <div className="mt-8 flex gap-3 opacity-0 group-hover:opacity-100 transition-all transform translate-y-2 group-hover:translate-y-0">
              <Button
                variant="outline"
                size="sm"
                className="flex-1 rounded-2xl"
                onClick={() => setConfirmingAction({ id: item.id, type: item.status === 'active' ? 'pause' : 'resume' })}
              >
                {item.status === 'active' ? 'Suspendre' : 'Activer'}
              </Button>
              <Button variant="ghost" size="sm" className="w-12 h-12 p-0 rounded-xl border border-slate-100 flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
                </svg>
              </Button>
            </div>

            <div className="absolute top-0 right-0 w-24 h-24 bg-slate-50/50 rounded-bl-[100px] -mr-12 -mt-12 group-hover:bg-blue-50 transition-colors pointer-events-none"></div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl flex items-center justify-center z-[200] p-4 md:p-10 animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-5xl rounded-[3rem] shadow-2xl relative animate-in zoom-in duration-400 flex flex-col lg:flex-row overflow-hidden max-h-[90vh]">

            <div className="w-full lg:w-80 border-r border-slate-100 bg-slate-50/30 flex flex-col">
              <div className="p-8 border-b border-slate-100">
                <h4 className="font-black text-slate-900 uppercase tracking-widest text-[10px] mb-6">Destinataires ({selectedCustomerIds.length})</h4>
                <div className="space-y-4">
                  <Input
                    placeholder="Filtrer..."
                    value={searchCustomer}
                    onChange={(e) => setSearchCustomer(e.target.value)}
                    className="py-3 text-xs"
                    icon={<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" /></svg>}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={selectAllCustomers}
                    className="w-full text-[9px] py-3 rounded-xl hover:bg-slate-900 hover:text-white transition-all border-2"
                  >
                    {selectedCustomerIds.length === members.length && members.length > 0 ? 'Désélectionner Tout' : 'Sélectionner Tout'}
                  </Button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-2 bg-slate-50/50">
                {filteredCustomers.map(customer => (
                  <button
                    key={customer.id}
                    onClick={() => toggleCustomer(customer.id)}
                    className={cn(
                      'w-full p-4 rounded-2xl flex items-center gap-4 transition-all border-2',
                      selectedCustomerIds.includes(customer.id)
                        ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-100 scale-[1.02]'
                        : 'bg-white text-slate-600 border-slate-100 hover:border-slate-300'
                    )}
                  >
                    <div className={cn(
                      'w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs shrink-0 transition-colors',
                      selectedCustomerIds.includes(customer.id) ? 'bg-white/20' : 'bg-blue-50 text-blue-600'
                    )}>
                      {customer.name.charAt(0)}
                    </div>
                    <div className="text-left overflow-hidden">
                      <p className="text-xs font-black truncate tracking-tight">{customer.name}</p>
                      <p className={cn(
                        'text-[10px] font-bold opacity-60 tracking-widest uppercase',
                        selectedCustomerIds.includes(customer.id) ? 'text-white' : 'text-slate-400'
                      )}>{customer.phone}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 flex flex-col bg-white">
              <div className="p-8 border-b border-slate-50 flex justify-between items-center">
                <div>
                  <h3 className="text-3xl font-black text-slate-900 tracking-tighter">Configuration du Plan</h3>
                  <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] mt-1">Détails financiers et récurrence</p>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="w-12 h-12 bg-slate-50 hover:bg-rose-50 hover:text-rose-500 rounded-2xl flex items-center justify-center transition-all group">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-5 h-5 group-hover:rotate-90 transition-transform">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-10 lg:p-14 space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="col-span-2">
                    <Input
                      label="Motif du paiement"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="ex: Frais Scolaires Mensuels"
                      className="py-5"
                    />
                  </div>

                  <Input
                    label="Montant (FCFA)"
                    type="number"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    placeholder="ex: 25000"
                    className="py-5 text-xl font-black"
                  />

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Fréquence</label>
                    <select
                      value={formData.frequency}
                      onChange={(e) => setFormData({ ...formData, frequency: e.target.value as Frequency })}
                      className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-5 font-black text-slate-700 outline-none focus:border-blue-600 cursor-pointer appearance-none"
                    >
                      <option value={Frequency.ONE_TIME}>Paiement Unique</option>
                      <option value={Frequency.DAILY}>Quotidien</option>
                      <option value={Frequency.WEEKLY}>Hebdomadaire</option>
                      <option value={Frequency.MONTHLY}>Mensuel</option>
                      <option value={Frequency.YEARLY}>Annuel</option>
                    </select>
                  </div>

                  <Input
                    label="Date de Début"
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="py-5"
                  />

                  <Input
                    label="Date de Fin (Optionnel)"
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    className="py-5"
                  />

                  <div className="col-span-2 space-y-3">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-1">Expiration du lien</label>
                    <div className="grid grid-cols-4 gap-3">
                      {['1h', '24h', '7j', 'Jamais'].map(exp => (
                        <button
                          key={exp}
                          onClick={() => setFormData({ ...formData, expiration: exp })}
                          className={cn(
                            'py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border-2',
                            formData.expiration === exp
                              ? 'bg-slate-900 text-white border-slate-900 shadow-xl'
                              : 'bg-slate-50 text-slate-400 border-slate-100 hover:border-slate-300'
                          )}
                        >{exp}</button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-8 bg-slate-50/80 border-t border-slate-100 flex gap-4">
                <Button variant="outline" onClick={() => setIsModalOpen(false)} className="flex-1 py-6 rounded-2xl">Annuler</Button>
                <Button variant="secondary" onClick={handleCreateOrUpdate} className="flex-[2] py-6 text-lg rounded-2xl">Générer Lien & Message</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Success Modal */}
      {showLinkModal && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-2xl flex items-center justify-center z-[300] p-4 animate-in fade-in duration-500">
          <div className="bg-white w-full max-w-lg rounded-[3.5rem] shadow-2xl relative animate-in slide-in-from-bottom-8 duration-500 overflow-hidden border border-white/20">

            <div className="p-8 bg-slate-900 text-white flex items-center gap-6">
              <div className="w-16 h-16 bg-emerald-500 text-white rounded-[1.5rem] flex items-center justify-center shadow-xl shadow-emerald-500/20 rotate-3 transition-transform">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-8 h-8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
              </div>
              <div>
                <h3 className="text-2xl font-black tracking-tighter">Lien configuré</h3>
                <p className="text-[10px] font-black text-emerald-400 uppercase tracking-[0.3em] mt-1">Prêt pour diffusion WhatsApp/SMS</p>
              </div>
            </div>

            <div className="p-10 space-y-10">
              <div className="space-y-4">
                <div className="flex justify-between items-center px-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Lien de paiement sécurisé</label>
                  <button
                    onClick={() => copyToClipboard(generatedLink)}
                    className="text-[10px] font-black text-blue-600 hover:text-blue-700 uppercase tracking-widest flex items-center gap-1"
                  >
                    Copier
                  </button>
                </div>
                <div className="px-6 py-5 bg-slate-50 border-2 border-slate-100 rounded-3xl font-mono text-xs font-bold text-slate-600 break-all select-all">
                  {generatedLink}
                </div>
              </div>

              <div className="space-y-4">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Aperçu du message intelligent</label>
                <div className="p-6 bg-emerald-50 border-2 border-emerald-100/50 rounded-4xl rounded-tl-none relative shadow-sm">
                  <p className="text-sm font-bold text-slate-700 leading-relaxed whitespace-pre-wrap italic">
                    {autoMessage}
                  </p>
                  <div className="absolute top-0 -left-2 w-0 h-0 border-t-[15px] border-t-emerald-50 border-l-[15px] border-l-transparent"></div>
                </div>
              </div>
            </div>

            <div className="p-8 pt-0 bg-white flex flex-col sm:flex-row gap-4">
              <Button
                variant="secondary"
                className="flex-1 py-6 bg-emerald-600 hover:bg-emerald-700 shadow-xl shadow-emerald-100 rounded-2xl"
                onClick={() => {
                  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(autoMessage)}`;
                  window.open(whatsappUrl, '_blank');
                }}
              >
                WhatsApp
              </Button>
              <Button variant="outline" className="flex-1 py-6 shadow-sm rounded-2xl border-2" onClick={() => setShowLinkModal(false)}>Terminer</Button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal Section */}
      <ConfirmationModal
        isOpen={!!confirmingAction}
        onClose={() => setConfirmingAction(null)}
        onConfirm={handleConfirmAction}
        variant={confirmingAction?.type === 'pause' ? 'danger' : 'info'}
        title={confirmingAction?.type === 'pause' ? 'Suspendre le Plan ?' : 'Réactiver le Plan ?'}
        message={confirmingAction?.type === 'pause'
          ? "La suspension du plan arrêtera les prélèvements automatiques pour tous les clients rattachés immédiatement."
          : "La réactivation du plan reprendra les cycles de facturation selon le calendrier initial."}
        confirmLabel={confirmingAction?.type === 'pause' ? 'Confirmer la suspension' : 'Réactiver maintenant'}
      />

      {/* Toast Sections */}
      <Toast
        isVisible={showToast}
        onClose={() => setShowToast(false)}
        message={toastMessage}
        type="success"
      />
    </div>
  );
};
