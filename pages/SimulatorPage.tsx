import React, { useEffect, useState } from 'react';
import { api, errorMessage } from '../services/api';

// Simulateur de fournisseur de paiement (mode démonstration).
// Il remplace l'écran de l'application Wave ou Orange Money : le « client » valide ou refuse,
// le serveur envoie alors une notification signée au format Wave, traitée comme une vraie.

interface SimTx {
  reference: string;
  amount: number;
  channel: 'wave' | 'om';
  status: string;
  merchant: string;
  motif: string;
  returnUrl: string;
}

export const SimulatorPage: React.FC<{ transactionId: string }> = ({ transactionId }) => {
  const [tx, setTx] = useState<SimTx | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<SimTx>(`/simulator/${encodeURIComponent(transactionId)}`, { auth: false }).then(setTx).catch((e) => setError(errorMessage(e)));
  }, [transactionId]);

  const decide = async (outcome: 'succeed' | 'fail') => {
    if (!tx) return;
    setBusy(true);
    try {
      await api(`/simulator/${encodeURIComponent(transactionId)}/${outcome}`, { method: 'POST', auth: false });
      window.location.href = tx.returnUrl;
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  const brand = tx?.channel === 'om' ? { name: 'Orange Money', color: 'bg-[#FF7900]', ring: 'hover:bg-orange-600' } : { name: 'Wave', color: 'bg-[#1DA1F2]', ring: 'hover:bg-sky-600' };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-6">
      <div className="mb-6 px-4 py-2 rounded-full bg-amber-100 border border-amber-200 text-amber-800 text-[11px] font-black uppercase tracking-widest">
        Simulateur de paiement — démonstration
      </div>
      <div className="w-full max-w-sm bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-200">
        <div className={`${brand.color} p-8 text-white text-center`}>
          <p className="text-xs font-black uppercase tracking-[0.3em] opacity-80">{brand.name} (simulé)</p>
          {tx && <p className="text-4xl font-black mt-4 tracking-tight">{tx.amount.toLocaleString('fr-FR')} F</p>}
        </div>
        <div className="p-8 space-y-6">
          {error && <p role="alert" className="text-sm font-bold text-rose-600">{error}</p>}
          {tx && (
            <>
              <dl className="text-sm space-y-2">
                <div className="flex justify-between"><dt className="text-slate-400">Bénéficiaire</dt><dd className="font-black text-slate-900">{tx.merchant}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-400">Motif</dt><dd className="font-bold text-slate-700">{tx.motif}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-400">Référence</dt><dd className="font-mono text-xs text-slate-500">{tx.reference}</dd></div>
              </dl>
              {tx.status === 'SUCCESS' ? (
                <p className="text-center font-black text-emerald-600">Paiement déjà validé.</p>
              ) : (
                <div className="space-y-3">
                  <button disabled={busy} onClick={() => decide('succeed')} className={`w-full py-4 rounded-2xl text-white font-black ${brand.color} ${brand.ring} disabled:opacity-60`}>
                    Valider le paiement
                  </button>
                  <button disabled={busy} onClick={() => decide('fail')} className="w-full py-4 rounded-2xl font-black text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-60">
                    Refuser (solde insuffisant)
                  </button>
                </div>
              )}
              <p className="text-[11px] text-slate-400 text-center leading-relaxed">
                Dans la réalité, le client confirme avec son code secret dans l’application {brand.name}. Aucun argent n’est débité ici.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
