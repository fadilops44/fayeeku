
import React, { useState } from 'react';
import { Customer } from '../types';
import { CSVImportModal } from '../components/CSVImportModal';
import { Button, Input, Badge, ConfirmationModal, Toast, Pagination, cn } from '../components/ui';
import { usePagination } from '../hooks/usePagination';

import { useMerchantData } from '../hooks/useMerchantData';
import { errorMessage } from '../services/api';

export const Customers: React.FC = () => {
  const { members: customers, transactions, addMember, importMembers, updateMember, toggleMemberStatus } = useMerchantData();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [deletingCustomer, setDeletingCustomer] = useState<{ id: string, name: string } | null>(null);
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', email: '' });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const triggerToast = (msg: string, type: 'success' | 'error' = 'success') => setToast({ message: msg, type });

  const handleAddCustomer = async () => {
    setFormError(null);
    if (!newCustomer.name || !newCustomer.phone) return setFormError('Le nom et le téléphone sont obligatoires.');
    setSaving(true);
    try {
      await addMember(newCustomer);
      setIsModalOpen(false);
      setNewCustomer({ name: '', phone: '', email: '' });
      triggerToast('Membre ajouté avec succès');
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const handleEditCustomer = async () => {
    if (!editingCustomer) return;
    setFormError(null);
    setSaving(true);
    try {
      await updateMember(editingCustomer.id, editingCustomer);
      setEditingCustomer(null);
      triggerToast('Informations mises à jour');
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    // On désactive plutôt que de supprimer : l'historique des paiements reste consultable
    if (!deletingCustomer) return;
    const target = deletingCustomer;
    setDeletingCustomer(null);
    try {
      await toggleMemberStatus(target.id);
      triggerToast('Statut du membre mis à jour');
    } catch (e) {
      triggerToast(errorMessage(e), 'error');
    }
  };

  const handleImportCSV = async (imported: Omit<Customer, 'id' | 'status' | 'merchantId'>[]) => {
    try {
      const res = await importMembers(imported.map(c => ({ name: c.name, phone: c.phone, email: c.email || '' })));
      triggerToast(`${res.imported} membres importés`);
    } catch (e) {
      triggerToast(`Import refusé : ${errorMessage(e)}`, 'error');
    }
  };

  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.phone.includes(searchTerm) ||
    c.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const { pageItems: pageCustomers, pagination } = usePagination(filteredCustomers, 10, searchTerm);

  const [selectedMemberHistory, setSelectedMemberHistory] = useState<Customer | null>(null);

  const handleToggleStatus = async (member: Customer) => {
    try {
      await toggleMemberStatus(member.id);
      triggerToast(member.status === 'active' ? `Membre ${member.name} désactivé` : `Membre ${member.name} réactivé`);
    } catch (e) {
      triggerToast(errorMessage(e), 'error');
    }
  };

  const memberHistory = selectedMemberHistory ? transactions.filter(t => t.customerId === selectedMemberHistory.id) : [];

  return (
    <div className="space-y-10 pb-12">
      {/* Header Section */}
      <div className="bg-white p-8 md:p-12 rounded-[3.5rem] border border-slate-100 shadow-sm space-y-10">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8">
          <div>
            <h2 className="text-4xl font-black text-slate-900 tracking-tighter">Gestion des Membres</h2>
            <p className="text-slate-400 mt-2 font-bold uppercase text-[10px] tracking-[0.3em]">{customers.length} membre{customers.length > 1 ? 's' : ''} • {customers.filter(c => c.status === 'active').length} actif{customers.filter(c => c.status === 'active').length > 1 ? 's' : ''}</p>
          </div>
          <div className="flex flex-wrap gap-4 w-full lg:w-auto">
            <Button
              variant="outline"
              onClick={() => setIsImportModalOpen(true)}
              className="flex-1 lg:flex-none border-2 px-8 rounded-2xl"
            >
              Import CSV
            </Button>
            <Button
              variant="secondary"
              onClick={() => { setFormError(null); setIsModalOpen(true); }}
              className="flex-1 lg:flex-none px-8 rounded-2xl"
            >
              Ajouter un membre
            </Button>
          </div>
        </div>

        <div className="flex gap-4 items-center">
          <Input
            placeholder="Rechercher un membre..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 py-6 text-lg rounded-3xl"
            icon={<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" /></svg>}
          />
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-[3.5rem] border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] bg-slate-50/50 border-b border-slate-100">
                <th className="px-10 py-8">Membre</th>
                <th className="px-10 py-8">Contact</th>
                <th className="px-10 py-8">Statut</th>
                <th className="px-10 py-8">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {pageCustomers.map((member) => (
                <tr key={member.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-10 py-7">
                    <div className="flex items-center gap-5">
                      <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center font-black">
                        {member.name.charAt(0)}
                      </div>
                      <div>
                        <span className="font-black text-slate-900 block">{member.name}</span>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{member.email || 'Email non fourni'}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-10 py-7 text-xs font-black text-slate-600">{member.phone}</td>
                  <td className="px-10 py-7">
                    <Badge variant={member.status === 'active' ? 'success' : 'neutral'}>
                      {member.status === 'active' ? 'Actif' : 'Inactif'}
                    </Badge>
                  </td>
                  <td className="px-10 py-7">
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="sm" onClick={() => { setFormError(null); setEditingCustomer(member); }} className="text-[10px] font-black uppercase">Modifier</Button>
                      <Button variant="ghost" size="sm" onClick={() => handleToggleStatus(member)} className={cn("text-[10px] font-black uppercase", member.status === 'active' ? "text-rose-500" : "text-emerald-500")}>
                        {member.status === 'active' ? 'Désactiver' : 'Activer'}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setSelectedMemberHistory(member)} className="text-[10px] font-black uppercase text-blue-600">Historique</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination {...pagination} className="border-t border-slate-50 px-10" />
      </div>

      {/* Member History Drawer Placeholder */}
      {selectedMemberHistory && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-[300] flex justify-end">
          <div className="w-full max-w-lg bg-white h-full shadow-2xl p-12 transition-transform animate-in slide-in-from-right duration-500">
            <div className="flex justify-between items-start mb-12">
              <div>
                <h3 className="text-3xl font-black text-slate-900 tracking-tighter">Historique Membre</h3>
                <p className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-2">{selectedMemberHistory.name}</p>
              </div>
              <button onClick={() => setSelectedMemberHistory(null)} className="p-4 bg-slate-50 rounded-2xl">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <div className="space-y-8 overflow-y-auto max-h-[75vh]">
              {memberHistory.length === 0 && <p className="text-sm text-slate-400">Aucune échéance pour ce membre. Inscrivez-le à un plan depuis l'onglet Abonnements.</p>}
              {memberHistory.map((h) => (
                <div key={h.id} className="flex gap-6 pb-8 border-b border-slate-50 last:border-0">
                  <div className={cn('w-2 h-2 rounded-full mt-2 shrink-0', h.status === 'SUCCESS' ? 'bg-emerald-500' : h.status === 'FAILED' ? 'bg-rose-500' : 'bg-amber-400')} />
                  <div>
                    <p className="font-black text-slate-900">{h.description} — {h.status === 'SUCCESS' ? 'payé' : h.status === 'FAILED' ? 'impayé' : h.overdue ? 'en retard' : 'à venir'}</p>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">
                      Échéance du {new Date(h.dueAt ?? h.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })} • {h.amount.toLocaleString('fr-FR')} F
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal Nouveau Client */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl flex items-center justify-center z-[200] p-6 animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-md rounded-[3rem] shadow-2xl p-10 space-y-8 animate-in zoom-in duration-400">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-3xl font-black text-slate-900 tracking-tighter">Nouveau Client</h3>
                <p className="text-slate-500 text-sm font-medium mt-1">Ajoutez un client manuellement au répertoire.</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 hover:bg-rose-50 hover:text-rose-500 transition-all">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="space-y-6">
              <Input
                label="Nom complet"
                value={newCustomer.name}
                onChange={e => setNewCustomer({ ...newCustomer, name: e.target.value })}
                placeholder="ex: Mamadou Fall"
              />
              <Input
                label="Téléphone"
                type="tel"
                value={newCustomer.phone}
                onChange={e => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                placeholder="+221 77..."
              />
              <Input
                label="Email (Optionnel)"
                type="email"
                value={newCustomer.email}
                onChange={e => setNewCustomer({ ...newCustomer, email: e.target.value })}
                placeholder="client@mail.com"
              />
            </div>
            {formError && <p role="alert" className="text-sm font-bold text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">{formError}</p>}
            <div className="flex gap-4 pt-4">
              <Button variant="outline" onClick={() => setIsModalOpen(false)} className="flex-1">Annuler</Button>
              <Button variant="secondary" isLoading={saving} onClick={handleAddCustomer} className="flex-[2]">Enregistrer</Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Edition Client */}
      {editingCustomer && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl flex items-center justify-center z-[200] p-6 animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-md rounded-[3rem] shadow-2xl p-10 space-y-8 animate-in zoom-in duration-400">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-3xl font-black text-slate-900 tracking-tighter">Modifier Client</h3>
                <p className="text-slate-500 text-sm font-medium mt-1">Mise à jour des informations du profil.</p>
              </div>
              <button onClick={() => setEditingCustomer(null)} className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 hover:bg-rose-50 hover:text-rose-500 transition-all">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="space-y-6">
              <Input
                label="Nom complet"
                value={editingCustomer.name}
                onChange={e => setEditingCustomer({ ...editingCustomer, name: e.target.value })}
              />
              <Input
                label="Téléphone"
                type="tel"
                value={editingCustomer.phone}
                onChange={e => setEditingCustomer({ ...editingCustomer, phone: e.target.value })}
              />
              <Input
                label="Email"
                type="email"
                value={editingCustomer.email ?? ''}
                onChange={e => setEditingCustomer({ ...editingCustomer, email: e.target.value })}
              />
            </div>
            {formError && <p role="alert" className="text-sm font-bold text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">{formError}</p>}
            <div className="flex gap-4 pt-4">
              <Button variant="outline" onClick={() => setEditingCustomer(null)} className="flex-1">Annuler</Button>
              <Button variant="primary" isLoading={saving} onClick={handleEditCustomer} className="flex-[2]">Sauvegarder</Button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal Section */}
      <ConfirmationModal
        isOpen={!!deletingCustomer}
        onClose={() => setDeletingCustomer(null)}
        onConfirm={handleConfirmDelete}
        variant="danger"
        title="Désactiver le membre ?"
        message={`${deletingCustomer?.name} ne recevra plus de nouvelles échéances. Son historique de paiements reste conservé.`}
        confirmLabel="Désactiver"
        cancelLabel="Annuler"
      />

      {/* Toast Sections */}
      <Toast
        isVisible={!!toast}
        onClose={() => setToast(null)}
        message={toast?.message ?? ''}
        type={toast?.type ?? 'success'}
      />

      {/* Modal Importation CSV */}
      <CSVImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={handleImportCSV}
      />
    </div>
  );
};
