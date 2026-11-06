
import React, { useState, useMemo } from 'react';
import { Frequency, IntervalUnit, PlanLink, Subscription } from '../types';
import { Button, Input, Badge, ConfirmationModal, Toast, Pagination, cn } from '../components/ui';
import { usePagination } from '../hooks/usePagination';
import { useMerchantData } from '../hooks/useMerchantData';
import { errorMessage } from '../services/api';

const FREQUENCY_LABEL: Record<string, string> = {
  one_time: 'Paiement unique',
  daily: 'Quotidien',
  weekly: 'Hebdomadaire',
  monthly: 'Mensuel',
  quarterly: 'Trimestriel',
  yearly: 'Annuel',
  custom: 'Personnalisé',
};

const emptyForm = () => ({
  title: '',
  amount: '',
  frequency: Frequency.MONTHLY,
  startDate: '',
  endDate: '',
  intervalUnit: IntervalUnit.MONTH,
  intervalValue: '1',
  channel: 'wave' as 'wave' | 'om',
  allowInstallments: false,
});

export const Subscriptions: React.FC = () => {
  const { members, subscriptions, addSubscription, updateSubscription, toggleSubscriptionStatus, getPlanLinks } = useMerchantData();
  const { pageItems: pagePlans, pagination } = usePagination(subscriptions, 6);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Subscription | null>(null);
  const [links, setLinks] = useState<PlanLink[] | null>(null);
  const [linksTitle, setLinksTitle] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [confirmingAction, setConfirmingAction] = useState<{ id: string, type: 'pause' | 'resume' } | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [selectedCustomerIds, setSelectedCustomerIds] = useState<string[]>([]);
  const [searchCustomer, setSearchCustomer] = useState('');
  const [formData, setFormData] = useState(emptyForm());

  const activeMembers = useMemo(() => members.filter(m => m.status === 'active'), [members]);
  const filteredCustomers = useMemo(() => {
    return activeMembers.filter(c => c.name.toLowerCase().includes(searchCustomer.toLowerCase()));
  }, [searchCustomer, activeMembers]);

  const toggleCustomer = (id: string) => {
    setSelectedCustomerIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const selectAllCustomers = () => {
    if (selectedCustomerIds.length === activeMembers.length && activeMembers.length > 0) {
      setSelectedCustomerIds([]);
    } else {
      setSelectedCustomerIds(activeMembers.map(c => c.id));
    }
  };

  const openNewModal = () => {
    setEditing(null);
    setFormData(emptyForm());
    setSelectedCustomerIds([]);
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (plan: Subscription) => {
    setEditing(plan);
    setFormData({ ...emptyForm(), title: plan.title, amount: String(plan.amount), frequency: plan.frequency, channel: plan.channel, allowInstallments: !!plan.allowInstallments });
    setSelectedCustomerIds([]);
    setFormError(null);
    setIsModalOpen(true);
  };

  const showLinks = (title: string, list: PlanLink[]) => {
    setLinksTitle(title);
    setLinks(list);
  };

  const handleCreateOrUpdate = async () => {
    setFormError(null);
    if (!formData.title.trim() || !formData.amount) return setFormError('Le motif et le montant sont obligatoires.');
    if (!editing && selectedCustomerIds.length === 0) return setFormError('Sélectionnez au moins un membre à gauche.');
    setSaving(true);
    try {
      if (editing) {
        const res = await updateSubscription(editing.id, {
          title: formData.title,
          amount: parseInt(formData.amount, 10),
          channel: formData.channel,
          allowInstallments: formData.allowInstallments,
          customerIds: selectedCustomerIds.length ? selectedCustomerIds : undefined,
        });
        setIsModalOpen(false);
        setToast({ message: 'Plan mis à jour', type: 'success' });
        if (selectedCustomerIds.length) showLinks(res.plan.title, res.links);
      } else {
        const res = await addSubscription({
          title: formData.title,
          amount: parseInt(formData.amount, 10),
          frequency: formData.frequency,
          intervalUnit: formData.frequency === Frequency.CUSTOM ? formData.intervalUnit : undefined,
          intervalValue: formData.frequency === Frequency.CUSTOM ? parseInt(formData.intervalValue, 10) : undefined,
          channel: formData.channel,
          allowInstallments: formData.allowInstallments,
          startDate: formData.startDate || undefined,
          endDate: formData.endDate || undefined,
          customerIds: selectedCustomerIds,
        });
        setIsModalOpen(false);
        showLinks(res.plan.title, res.links);
        setToast({ message: 'Nouveau plan de paiement créé', type: 'success' });
      }
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const openLinks = async (plan: Subscription) => {
    try {
      showLinks(plan.title, await getPlanLinks(plan.id));
    } catch (e) {
      setToast({ message: errorMessage(e), type: 'error' });
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmingAction) return;
    const { id, type } = confirmingAction;
    setConfirmingAction(null);
    try {
      await toggleSubscriptionStatus(id);
      setToast({ message: type === 'pause' ? 'Plan mis en pause' : 'Plan réactivé', type: 'success' });
    } catch (e) {
      setToast({ message: errorMessage(e), type: 'error' });
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(
      () => setToast({ message: 'Copié dans le presse-papier', type: 'success' }),
      () => setToast({ message: 'Copie impossible : sélectionnez le lien à la main', type: 'error' }),
    );
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tighter">Planifications</h2>
          <p className="text-slate-400 font-bold mt-2 uppercase text-[10px] tracking-[0.3em]">Échéances, liens de paiement et relances automatiques</p>
        </div>
        <Button
          variant="secondary"
          onClick={openNewModal}
          className="shadow-2xl shadow-blue-200 px-8 py-5 rounded-3xl"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-5 h-5 mr-3">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Nouveau Plan Multi-Clients
        </Button>
      </div>

      {subscriptions.length === 0 && (
        <div className="bg-white p-12 rounded-[3rem] border border-dashed border-slate-200 text-center">
          <p className="font-black text-slate-900">Aucun plan pour le moment</p>
          <p className="text-sm text-slate-500 mt-2">Créez un plan, choisissez les membres concernés : chacun reçoit son lien de paiement personnel.</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {pagePlans.map((item) => (
          <div key={item.id} className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm hover:shadow-2xl transition-all group overflow-hidden relative">
            <div className="flex justify-between items-start mb-6">
              <div className="flex items-center gap-2">
                <div className="h-10 px-4 rounded-xl bg-blue-50 text-blue-600 flex items-center text-[10px] font-black uppercase tracking-widest">
                  {item.customerCount ?? 0} membre{(item.customerCount ?? 0) > 1 ? 's' : ''}
                </div>
                {!!item.suspendedCount && (
                  <div className="h-10 px-3 rounded-xl bg-rose-50 text-rose-600 flex items-center text-[10px] font-black uppercase tracking-widest">{item.suspendedCount} suspendu{item.suspendedCount > 1 ? 's' : ''}</div>
                )}
              </div>
              <Badge variant={item.status === 'active' ? 'success' : 'neutral'}>
                {item.status === 'active' ? 'ACTIF' : 'EN PAUSE'}
              </Badge>
            </div>
            <h4 className="font-black text-slate-900 text-xl tracking-tight group-hover:text-blue-600 transition-colors">{item.title}</h4>
            <div className="flex items-baseline gap-1 mt-3">
              <span className="text-3xl font-black text-slate-900">{item.amount.toLocaleString('fr-FR')}</span>
              <span className="text-[10px] text-slate-400 font-black tracking-widest uppercase">FCFA</span>
            </div>

            <div className="mt-8 space-y-4">
              <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-400">
                <span>Fréquence</span>
                <span className="text-slate-900">{FREQUENCY_LABEL[item.frequency] ?? item.frequency}</span>
              </div>
              {item.allowInstallments && (
                <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-400">
                  <span>Paiement</span>
                  <span className="text-emerald-600">En plusieurs fois</span>
                </div>
              )}
              <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-400">
                <span>Prochaine échéance</span>
                <span className="text-blue-600 font-black">{item.nextBillingDate ? new Date(item.nextBillingDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</span>
              </div>
              <div>
                <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">
                  <span>Recouvrement</span>
                  <span className="text-slate-900">{item.progress}%</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${item.progress}%` }} />
                </div>
              </div>
            </div>

            <div className="mt-8 flex gap-3">
              <Button variant="secondary" size="sm" className="flex-1 rounded-2xl" onClick={() => openLinks(item)}>
                Liens
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-1 rounded-2xl"
                onClick={() => setConfirmingAction({ id: item.id, type: item.status === 'active' ? 'pause' : 'resume' })}
              >
                {item.status === 'active' ? 'Pause' : 'Activer'}
              </Button>
              <Button variant="ghost" size="sm" aria-label="Modifier le plan" onClick={() => openEditModal(item)} className="w-12 h-12 p-0 rounded-xl border border-slate-100 flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
                </svg>
              </Button>
            </div>

            <div className="absolute top-0 right-0 w-24 h-24 bg-slate-50/50 rounded-bl-[100px] -mr-12 -mt-12 group-hover:bg-blue-50 transition-colors pointer-events-none"></div>
          </div>
        ))}
      </div>
      <Pagination {...pagination} sizes={[6, 12, 24]} />

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl flex items-center justify-center z-[200] p-4 md:p-10 animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-5xl rounded-[3rem] shadow-2xl relative animate-in zoom-in duration-400 flex flex-col lg:flex-row overflow-hidden max-h-[90vh]">

            <div className="w-full lg:w-80 border-r border-slate-100 bg-slate-50/30 flex flex-col max-h-[35vh] lg:max-h-none">
              <div className="p-8 border-b border-slate-100">
                <h4 className="font-black text-slate-900 uppercase tracking-widest text-[10px] mb-6">
                  {editing ? 'Ajouter des membres' : 'Destinataires'} ({selectedCustomerIds.length})
                </h4>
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
                    {selectedCustomerIds.length === activeMembers.length && activeMembers.length > 0 ? 'Désélectionner Tout' : 'Sélectionner Tout'}
                  </Button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-2 bg-slate-50/50">
                {filteredCustomers.length === 0 && <p className="text-xs text-slate-400 p-4">Aucun membre actif. Ajoutez des membres dans l'onglet Membres.</p>}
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
                  <h3 className="text-3xl font-black text-slate-900 tracking-tighter">{editing ? 'Modifier le Plan' : 'Configuration du Plan'}</h3>
                  <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] mt-1">
                    {editing ? 'Les changements s’appliquent aux prochaines échéances' : 'Détails financiers et récurrence'}
                  </p>
                </div>
                <button aria-label="Fermer" onClick={() => setIsModalOpen(false)} className="w-12 h-12 bg-slate-50 hover:bg-rose-50 hover:text-rose-500 rounded-2xl flex items-center justify-center transition-all group">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-5 h-5 group-hover:rotate-90 transition-transform">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-10 lg:p-14 space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="md:col-span-2">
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
                    min={100}
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    placeholder="ex: 25000"
                    className="py-5 text-xl font-black"
                  />

                  <div className="space-y-2">
                    <label htmlFor="frequency" className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Fréquence</label>
                    <select
                      id="frequency"
                      disabled={!!editing}
                      value={formData.frequency}
                      onChange={(e) => setFormData({ ...formData, frequency: e.target.value as Frequency })}
                      className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-5 font-black text-slate-700 outline-none focus:border-blue-600 cursor-pointer appearance-none disabled:opacity-60"
                    >
                      <option value={Frequency.ONE_TIME}>Paiement Unique</option>
                      <option value={Frequency.DAILY}>Quotidien</option>
                      <option value={Frequency.WEEKLY}>Hebdomadaire</option>
                      <option value={Frequency.MONTHLY}>Mensuel</option>
                      <option value={Frequency.QUARTERLY}>Trimestriel</option>
                      <option value={Frequency.YEARLY}>Annuel</option>
                      <option value={Frequency.CUSTOM}>Personnalisé</option>
                    </select>
                  </div>

                  {formData.frequency === Frequency.CUSTOM && !editing && (
                    <div className="md:col-span-2 grid grid-cols-2 gap-6">
                      <Input
                        label="Tous les"
                        type="number"
                        min={1}
                        value={formData.intervalValue}
                        onChange={(e) => setFormData({ ...formData, intervalValue: e.target.value })}
                        className="py-5"
                      />
                      <div className="space-y-2">
                        <label htmlFor="intervalUnit" className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Unité</label>
                        <select
                          id="intervalUnit"
                          value={formData.intervalUnit}
                          onChange={(e) => setFormData({ ...formData, intervalUnit: e.target.value as IntervalUnit })}
                          className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-5 font-black text-slate-700 outline-none focus:border-blue-600 cursor-pointer appearance-none"
                        >
                          <option value={IntervalUnit.DAY}>jours</option>
                          <option value={IntervalUnit.WEEK}>semaines</option>
                          <option value={IntervalUnit.MONTH}>mois</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {!editing && (
                    <>
                      <Input
                        label="Première échéance"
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
                    </>
                  )}

                  <div className="md:col-span-2 space-y-3">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-1">Moyen de paiement mis en avant</label>
                    <div className="grid grid-cols-2 gap-3">
                      {([['wave', 'Wave'], ['om', 'Orange Money']] as const).map(([value, label]) => (
                        <button
                          key={value}
                          onClick={() => setFormData({ ...formData, channel: value })}
                          className={cn(
                            'py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border-2',
                            formData.channel === value
                              ? 'bg-slate-900 text-white border-slate-900 shadow-xl'
                              : 'bg-slate-50 text-slate-400 border-slate-100 hover:border-slate-300'
                          )}
                        >{label}</button>
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-400 ml-1">Le membre peut toujours choisir l'autre moyen sur sa page de paiement.</p>
                  </div>

                  <label className="md:col-span-2 flex items-start gap-4 p-5 rounded-2xl bg-slate-50 border border-slate-100 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.allowInstallments}
                      onChange={(e) => setFormData({ ...formData, allowInstallments: e.target.checked })}
                      className="mt-1 w-5 h-5 accent-slate-900"
                    />
                    <span>
                      <span className="block text-sm font-black text-slate-900">Autoriser le paiement en plusieurs fois</span>
                      <span className="block text-[11px] text-slate-400 mt-1">Le membre choisit le montant de chaque versement (1 000 FCFA minimum). Les relances portent sur le reste à payer et l’inscription n’est réactivée qu’une fois l’échéance soldée.</span>
                    </span>
                  </label>
                </div>
              </div>

              <div className="p-8 bg-slate-50/80 border-t border-slate-100 space-y-4">
                {formError && <p role="alert" className="text-sm font-bold text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">{formError}</p>}
                <div className="flex gap-4">
                  <Button variant="outline" onClick={() => setIsModalOpen(false)} className="flex-1 py-6 rounded-2xl">Annuler</Button>
                  <Button variant="secondary" isLoading={saving} onClick={handleCreateOrUpdate} className="flex-[2] py-6 text-lg rounded-2xl">
                    {editing ? 'Enregistrer' : 'Générer Lien & Message'}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Liens de paiement personnels */}
      {links && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-2xl flex items-center justify-center z-[300] p-4 animate-in fade-in duration-500">
          <div className="bg-white w-full max-w-2xl rounded-[3.5rem] shadow-2xl relative animate-in slide-in-from-bottom-8 duration-500 overflow-hidden border border-white/20 max-h-[90vh] flex flex-col">

            <div className="p-8 bg-slate-900 text-white flex items-center gap-6">
              <div className="w-16 h-16 bg-emerald-500 text-white rounded-[1.5rem] flex items-center justify-center shadow-xl shadow-emerald-500/20 rotate-3">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-8 h-8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
              </div>
              <div>
                <h3 className="text-2xl font-black tracking-tighter">Liens de paiement</h3>
                <p className="text-[10px] font-black text-emerald-400 uppercase tracking-[0.3em] mt-1">{linksTitle} • un lien permanent par membre</p>
              </div>
            </div>

            <div className="p-8 space-y-4 overflow-y-auto">
              {links.map((l) => (
                <div key={l.subscriptionId} className="p-5 rounded-3xl border-2 border-slate-100 space-y-3">
                  <div className="flex justify-between items-center gap-4">
                    <div>
                      <p className="font-black text-slate-900">{l.customerName}</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{l.phone}{l.status === 'SUSPENDED' ? ' • suspendu' : ''}</p>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <Button variant="outline" size="sm" className="rounded-xl" onClick={() => copyToClipboard(l.link)}>Copier</Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="rounded-xl bg-emerald-600 hover:bg-emerald-700"
                        onClick={() => window.open(l.waLink, '_blank', 'noopener')}
                      >
                        WhatsApp
                      </Button>
                    </div>
                  </div>
                  <p className="font-mono text-[11px] text-slate-500 break-all select-all">{l.link}</p>
                </div>
              ))}
            </div>

            <div className="p-8 pt-0">
              <Button variant="outline" className="w-full py-6 shadow-sm rounded-2xl border-2" onClick={() => setLinks(null)}>Terminer</Button>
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
        title={confirmingAction?.type === 'pause' ? 'Mettre le plan en pause ?' : 'Réactiver le Plan ?'}
        message={confirmingAction?.type === 'pause'
          ? "Plus aucune nouvelle échéance ni relance ne sera créée pour les membres de ce plan, jusqu'à sa réactivation."
          : "Les échéances et les relances reprendront selon le calendrier du plan."}
        confirmLabel={confirmingAction?.type === 'pause' ? 'Mettre en pause' : 'Réactiver maintenant'}
      />

      <Toast
        isVisible={!!toast}
        onClose={() => setToast(null)}
        message={toast?.message ?? ''}
        type={toast?.type ?? 'success'}
      />
    </div>
  );
};
