
import React, { useState, useEffect } from 'react';
import { Transaction, PaymentStatus } from '../types';
import { Button, Input, Badge, cn } from '../components/ui';
import { useMerchantData } from '../hooks/useMerchantData';

export const Transactions: React.FC = () => {
  const { transactions } = useMerchantData();
  const txs = transactions; // Map to dynamic
  const [filter, setFilter] = useState<'ALL' | PaymentStatus>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);

  const filtered = txs.filter(t => {
    const matchesFilter = filter === 'ALL' || t.status === filter;
    const name = (t as any).customerName || 'Client Inconnu';
    const matchesSearch = name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.reference.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.description?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="space-y-10 pb-12">
      {/* Header Section */}
      <div className="bg-white p-8 md:p-12 rounded-[3.5rem] border border-slate-100 shadow-sm space-y-10">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8">
          <div>
            <h2 className="text-4xl font-black text-slate-900 tracking-tighter">Flux Financiers</h2>
            <p className="text-slate-400 mt-2 font-bold uppercase text-[10px] tracking-[0.3em]">Historique des transactions temps-réel</p>
          </div>
          <div className="flex gap-4 w-full lg:w-auto">
            <Button variant="outline" className="flex-1 lg:flex-none">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5 mr-3">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
              </svg>
              Exporter (.csv)
            </Button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-6">
          <Input
            placeholder="Rechercher une transaction ou référence..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 rounded-[2.5rem] py-5"
            icon={<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" /></svg>}
          />
          <div className="flex p-2 bg-slate-50 rounded-[2rem] border border-slate-100 min-w-max">
            {(['ALL', PaymentStatus.SUCCESS, PaymentStatus.PENDING, PaymentStatus.FAILED] as const).map((s) => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className={cn(
                  'px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all',
                  filter === s
                    ? 'bg-white text-slate-900 shadow-md border border-slate-100'
                    : 'text-slate-400 hover:text-slate-600'
                )}
              >
                {s === 'ALL' ? 'Tout' : s === PaymentStatus.SUCCESS ? 'Confirmées' : s === PaymentStatus.PENDING ? 'En attente' : 'Échecs'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-[3.5rem] border border-slate-100 shadow-sm overflow-hidden min-h-[400px]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] bg-slate-50/50 border-b border-slate-100">
                <th className="px-10 py-8">Référence / Date</th>
                <th className="px-10 py-8">Client / Motif</th>
                <th className="px-10 py-8">Méthode</th>
                <th className="px-10 py-8 text-right">Montant</th>
                <th className="px-10 py-8">Statut</th>
                <th className="px-10 py-8 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-10 py-7">
                    <span className="font-mono text-[11px] font-black text-blue-600 block tracking-widest">{tx.reference}</span>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1 block">{tx.createdAt}</span>
                  </td>
                  <td className="px-10 py-7">
                    <div className="flex flex-col">
                      <span className="font-black text-slate-900 block text-base tracking-tight">{(tx as any).customerName || 'Client Inconnu'}</span>
                      <span className="text-[10px] font-bold text-slate-400 truncate max-w-[180px] mt-0.5">{tx.description}</span>
                    </div>
                  </td>
                  <td className="px-10 py-7">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        'w-8 h-8 rounded-lg flex items-center justify-center font-black text-[10px]',
                        tx.provider === 'wave' ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600'
                      )}>
                        {tx.provider === 'wave' ? 'W' : 'OM'}
                      </div>
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{tx.provider}</span>
                    </div>
                  </td>
                  <td className="px-10 py-7 text-right">
                    <div className="flex items-baseline justify-end gap-1">
                      <span className="text-base font-black text-slate-900">{tx.amount.toLocaleString()}</span>
                      <span className="text-[9px] font-black text-slate-400 uppercase">FCFA</span>
                    </div>
                  </td>
                  <td className="px-10 py-7">
                    <Badge variant={tx.status === PaymentStatus.SUCCESS ? 'success' : tx.status === PaymentStatus.PENDING ? 'warning' : 'error'}>
                      {tx.status === PaymentStatus.SUCCESS ? 'Terminé' : tx.status === PaymentStatus.PENDING ? 'En cours' : 'Échoué'}
                    </Badge>
                  </td>
                  <td className="px-10 py-7 text-right">
                    <button
                      onClick={() => setSelectedTx(tx)}
                      className="w-10 h-10 rounded-xl border border-slate-100 text-slate-400 flex items-center justify-center hover:bg-slate-900 hover:text-white hover:border-slate-900 transition-all shadow-sm"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transaction Details Slide-over/Modal */}
      {selectedTx && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl flex items-center justify-center z-[200] p-6 animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-lg rounded-[3.5rem] shadow-2xl overflow-hidden animate-in zoom-in duration-400 border border-slate-100">
            <div className="p-8 border-b border-slate-50 flex justify-between items-start">
              <div>
                <h3 className="text-3xl font-black text-slate-900 tracking-tighter">Détails de la Transaction</h3>
                <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] mt-1">REF: {selectedTx.reference}</p>
              </div>
              <button onClick={() => setSelectedTx(null)} className="w-12 h-12 bg-slate-50 hover:bg-rose-50 hover:text-rose-500 rounded-2xl flex items-center justify-center transition-all">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-5 h-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-10 space-y-10">
              <div className="flex justify-center flex-col items-center">
                <div className={cn(
                  'w-24 h-24 rounded-[2rem] flex items-center justify-center text-3xl font-black mb-6 border-4 border-white shadow-xl',
                  selectedTx.status === PaymentStatus.SUCCESS ? 'bg-emerald-500 text-white shadow-emerald-100' :
                    selectedTx.status === PaymentStatus.PENDING ? 'bg-amber-500 text-white shadow-amber-100' :
                      'bg-rose-500 text-white shadow-rose-100'
                )}>
                  {selectedTx.status === PaymentStatus.SUCCESS ? '✓' : selectedTx.status === PaymentStatus.PENDING ? '…' : '!'}
                </div>
                <h4 className="text-4xl font-black text-slate-900 tracking-tighter">{selectedTx.amount.toLocaleString()} <span className="text-base text-slate-400">FCFA</span></h4>
                <Badge variant={selectedTx.status === PaymentStatus.SUCCESS ? 'success' : selectedTx.status === PaymentStatus.PENDING ? 'warning' : 'error'} className="mt-4 py-2 px-6 rounded-2xl">
                  Paiement {selectedTx.status === PaymentStatus.SUCCESS ? 'Réussi' : selectedTx.status === PaymentStatus.PENDING ? 'En Cours' : 'Échoué'}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-8 pt-6">
                <div className="space-y-1">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Client</p>
                  <p className="font-black text-slate-900">{(selectedTx as any).customerName || 'Client Inconnu'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Date & Heure</p>
                  <p className="font-black text-slate-900">{selectedTx.createdAt}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Opérateur</p>
                  <p className="font-black text-slate-900 uppercase">{selectedTx.provider}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Référence Réseau</p>
                  <p className="font-mono text-xs font-black text-blue-600">{selectedTx.reference}</p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-50">
                <Button variant="outline" className="w-full py-5 rounded-2xl">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5 mr-3">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0110.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0l.229 2.523a1.125 1.125 0 01-1.12 1.227H7.231a1.125 1.125 0 01-1.12-1.227L6.34 18m11.318-8.203a3.375 3.375 0 00-3.06-3.473L14.75 6.25l-.123-1.355a1.125 1.125 0 00-1.12-1.021H10.49a1.125 1.125 0 00-1.12 1.021L9.25 6.25l-.123-.07a3.375 3.375 0 00-3.06 3.473L6.34 14.348m11.318-4.471l-.123 1.355m-11.195-1.355l.123 1.355" />
                  </svg>
                  Télécharger le Reçu (PDF)
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
