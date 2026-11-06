
import React, { useState, useEffect } from 'react';
import { api, errorMessage } from '../services/api';

// Page publique ouverte par le membre depuis son lien personnel /pay/<jeton>.
// Le paiement lui-même se fait chez le fournisseur (application Wave, ou simulateur en démonstration) ;
// au retour, la page attend la confirmation envoyée au serveur par le fournisseur.

interface PayInfo {
  merchant: { businessName: string; logo: string };
  customer: { firstName: string };
  plan: { title: string; frequency: string; allowInstallments: boolean; minInstallment: number };
  subscriptionStatus: string;
  active: boolean;
  invoice: { reference: string; amount: number; amountPaid: number; remaining: number; dueAt: string; status: 'PENDING' | 'FAILED' } | null;
  providers: { channel: 'wave' | 'om'; simulated: boolean }[];
}

type Step = 'loading' | 'selection' | 'redirecting' | 'confirming' | 'success' | 'failed' | 'pending' | 'error';

const fcfa = (n: number) => n.toLocaleString('fr-FR');
const dateFr = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

const Check = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3"><path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" /></svg>
);

export const PaymentPage: React.FC<{ token: string }> = ({ token }) => {
  const [info, setInfo] = useState<PayInfo | null>(null);
  const [method, setMethod] = useState<'wave' | 'om' | null>(null);
  const [step, setStep] = useState<Step>('loading');
  const [message, setMessage] = useState('');
  const [receipt, setReceipt] = useState<{ reference: string; amount: number; receiptToken: string | null } | null>(null);
  // Montant choisi par le membre quand le plan autorise le paiement en plusieurs fois
  const [payAmount, setPayAmount] = useState('');

  const load = () =>
    api<PayInfo>(`/pay/${encodeURIComponent(token)}`, { auth: false }).then((data) => {
      setInfo(data);
      setPayAmount(data.invoice ? String(data.invoice.remaining) : '');
      return data;
    });

  useEffect(() => {
    const transactionId = new URLSearchParams(window.location.search).get('transaction');
    load()
      .then(() => {
        if (!transactionId) return setStep('selection');
        // Retour du fournisseur : on attend la confirmation (jusqu'à 1 minute)
        setStep('confirming');
        let tries = 0;
        const poll = async () => {
          try {
            const tx = await api<{ status: string; reference: string; amount: number; receiptToken: string | null; failureReason?: string }>(
              `/pay/${encodeURIComponent(token)}/transactions/${encodeURIComponent(transactionId)}`,
              { auth: false },
            );
            if (tx.status === 'SUCCESS') {
              setReceipt({ reference: tx.reference, amount: tx.amount, receiptToken: tx.receiptToken });
              await load(); // reste éventuel après un versement partiel
              return setStep('success');
            }
            if (tx.status === 'FAILED') {
              setMessage(tx.failureReason || 'Le paiement n’a pas abouti.');
              await load();
              return setStep('failed');
            }
            if (++tries < 30) setTimeout(poll, 2000);
            else setStep('pending');
          } catch (e) {
            setMessage(errorMessage(e));
            setStep('error');
          }
        };
        poll();
      })
      .catch((e) => {
        setMessage(errorMessage(e));
        setStep('error');
      });
  }, [token]);

  const handlePay = async () => {
    if (!method) return;
    setStep('redirecting');
    try {
      const body = installments ? { channel: method, amount: chosen } : { channel: method };
      const res = await api<{ redirectUrl: string }>(`/pay/${encodeURIComponent(token)}/checkout`, { method: 'POST', body, auth: false });
      window.location.href = res.redirectUrl;
    } catch (e) {
      setMessage(errorMessage(e));
      setStep('failed');
    }
  };

  const restart = () => {
    window.history.replaceState(null, '', `/pay/${encodeURIComponent(token)}`);
    setMessage('');
    setStep('selection');
  };

  const simulated = info?.providers.find((p) => p.channel === method)?.simulated ?? info?.providers.every((p) => p.simulated);
  const remaining = info?.invoice?.remaining ?? 0;
  const amount = step === 'success' ? receipt?.amount ?? 0 : remaining;
  const installments = !!info?.plan.allowInstallments && remaining > (info?.plan.minInstallment ?? 0);
  const chosen = installments ? Math.round(Number(payAmount)) : remaining;
  const minimum = Math.min(info?.plan.minInstallment ?? 0, remaining);
  const amountError = installments && (!chosen || chosen < minimum || chosen > remaining)
    ? `Entre ${fcfa(minimum)} et ${fcfa(remaining)} FCFA`
    : '';

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 font-sans selection:bg-blue-100">
      {/* Minimal Top Branding */}
      <div className="mb-10 flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-1000">
        <div className="w-8 h-8 bg-slate-900 rounded-lg flex items-center justify-center text-white font-black text-sm shadow-sm">F</div>
        <span className="text-sm font-black text-slate-900 tracking-tight uppercase">FAYEEKU <span className="text-slate-400">Pay</span></span>
      </div>

      <div className="w-full max-w-[440px] bg-white rounded-[2.5rem] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.08)] overflow-hidden border border-slate-100 relative">

        {step === 'loading' && (
          <div className="p-20 flex justify-center"><div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-100 border-t-slate-900" /></div>
        )}

        {step === 'error' && (
          <div className="p-12 text-center space-y-4">
            <h3 className="text-2xl font-black text-slate-900 tracking-tight">Lien indisponible</h3>
            <p className="text-slate-500 text-sm">{message || 'Ce lien de paiement est introuvable.'} Vérifiez le lien reçu ou contactez l’établissement.</p>
          </div>
        )}

        {info && step !== 'loading' && step !== 'error' && (
          <div className="p-10 pb-6 text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-50 rounded-full border border-slate-100 mb-6">
              <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Bonjour {info.customer.firstName}</span>
            </div>
            <div className="space-y-1">
              <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">{info.merchant.businessName}</p>
              {(info.invoice || receipt) && (
                <h3 className="text-5xl font-black text-slate-900 tracking-tighter">
                  {fcfa(amount)} <span className="text-xl text-slate-300 font-medium">CFA</span>
                </h3>
              )}
              <p className="text-slate-500 text-sm font-medium pt-2">{info.plan.title}</p>
              {info.invoice && step === 'selection' && (
                <p className={`text-xs font-bold pt-1 ${info.invoice.status === 'FAILED' ? 'text-rose-500' : 'text-slate-400'}`}>
                  {info.invoice.status === 'FAILED' ? 'Impayé — échéance du ' : 'Échéance du '}{dateFr(info.invoice.dueAt)}
                </p>
              )}
              {info.invoice && info.invoice.amountPaid > 0 && step === 'selection' && (
                <p className="text-xs font-bold text-emerald-600 pt-1">Déjà versé : {fcfa(info.invoice.amountPaid)} sur {fcfa(info.invoice.amount)} FCFA</p>
              )}
            </div>
          </div>
        )}

        {step === 'selection' && info && !info.active && (
          <div className="p-10 pt-2 text-center text-sm text-slate-500">Ce lien n’est plus actif. Contactez {info.merchant.businessName}.</div>
        )}

        {step === 'selection' && info?.active && !info.invoice && (
          <div className="p-10 pt-2 text-center space-y-3">
            <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto text-2xl font-black">✓</div>
            <p className="font-black text-slate-900">Vous êtes à jour</p>
            <p className="text-sm text-slate-500">Aucun paiement n’est attendu pour le moment. Vous recevrez un rappel avant la prochaine échéance.</p>
          </div>
        )}

        {step === 'selection' && info?.active && info.invoice && (
          <div className="p-10 pt-4 space-y-8">
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => setMethod('wave')}
                className={`group relative p-6 rounded-[2rem] border-2 transition-all duration-500 flex flex-col items-center gap-4 ${method === 'wave'
                    ? 'border-blue-600 bg-blue-50/30 ring-4 ring-blue-50'
                    : 'border-slate-50 bg-slate-50/50 hover:border-slate-200 hover:bg-white'
                  }`}
              >
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-lg transition-transform duration-500 group-hover:scale-110 ${method === 'wave' ? 'bg-[#1DA1F2] rotate-3' : 'bg-slate-300 grayscale opacity-50'
                  }`}>W</div>
                <span className={`text-xs font-black uppercase tracking-widest transition-colors ${method === 'wave' ? 'text-blue-600' : 'text-slate-400'}`}>Wave</span>
                {method === 'wave' && (
                  <div className="absolute top-3 right-3 w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center text-white shadow-sm animate-in zoom-in"><Check /></div>
                )}
              </button>

              <button
                onClick={() => setMethod('om')}
                className={`group relative p-6 rounded-[2rem] border-2 transition-all duration-500 flex flex-col items-center gap-4 ${method === 'om'
                    ? 'border-orange-500 bg-orange-50/30 ring-4 ring-orange-50'
                    : 'border-slate-50 bg-slate-50/50 hover:border-slate-200 hover:bg-white'
                  }`}
              >
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-lg transition-transform duration-500 group-hover:scale-110 ${method === 'om' ? 'bg-[#FF7900] -rotate-3' : 'bg-slate-300 grayscale opacity-50'
                  }`}>OM</div>
                <span className={`text-xs font-black uppercase tracking-widest transition-colors ${method === 'om' ? 'text-orange-600' : 'text-slate-400'}`}>Orange</span>
                {method === 'om' && (
                  <div className="absolute top-3 right-3 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center text-white shadow-sm animate-in zoom-in"><Check /></div>
                )}
              </button>
            </div>

            {method && (
              <div className="space-y-4 animate-in slide-in-from-bottom-8 duration-700">
                {installments && (
                  <div className="space-y-2">
                    <label htmlFor="payAmount" className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Montant à payer maintenant (FCFA)</label>
                    <input
                      id="payAmount"
                      type="number"
                      inputMode="numeric"
                      min={minimum}
                      max={remaining}
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-black text-lg text-slate-900 outline-none focus:border-slate-300"
                    />
                    <p className={`text-[11px] font-bold ${amountError ? 'text-rose-500' : 'text-slate-400'}`}>
                      {amountError || 'Vous pouvez régler en plusieurs fois : le reste sera à payer plus tard.'}
                    </p>
                  </div>
                )}
                {simulated && (
                  <p className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-100 rounded-2xl px-4 py-3 text-center">
                    Mode démonstration : aucun argent réel ne sera débité.
                  </p>
                )}
                <button
                  onClick={handlePay}
                  disabled={!!amountError}
                  className={`w-full py-6 disabled:opacity-40 disabled:cursor-not-allowed rounded-[2rem] font-black text-lg transition-all shadow-2xl active:scale-[0.98] flex items-center justify-center gap-3 ${method === 'wave'
                      ? 'bg-blue-600 text-white shadow-blue-200 hover:bg-blue-700'
                      : 'bg-orange-500 text-white shadow-orange-200 hover:bg-orange-600'
                    }`}
                >
                  Payer {fcfa(chosen || 0)} FCFA
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-5 h-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                  </svg>
                </button>
                <p className="text-[11px] text-slate-400 text-center">Vous validerez le paiement avec votre code secret dans l’application {method === 'wave' ? 'Wave' : 'Orange Money'}.</p>
              </div>
            )}
          </div>
        )}

        {(step === 'redirecting' || step === 'confirming') && (
          <div className="p-16 text-center space-y-8 animate-in fade-in zoom-in duration-500">
            <div className="relative w-24 h-24 mx-auto">
              <div className="absolute inset-0 border-[6px] border-slate-50 rounded-full"></div>
              <div className="absolute inset-0 border-[6px] border-slate-900 rounded-full border-t-transparent animate-spin"></div>
            </div>
            <div className="space-y-3">
              <h3 className="text-2xl font-black text-slate-900 tracking-tight">{step === 'redirecting' ? 'Ouverture du paiement…' : 'Confirmation en cours…'}</h3>
              <p className="text-slate-400 text-sm font-medium">{step === 'redirecting' ? 'Vous allez être redirigé vers votre application de paiement.' : 'Nous attendons la confirmation de l’opérateur.'}</p>
            </div>
          </div>
        )}

        {step === 'pending' && (
          <div className="p-12 text-center space-y-6">
            <h3 className="text-2xl font-black text-slate-900 tracking-tight">Paiement en attente</h3>
            <p className="text-slate-500 text-sm">La confirmation n’est pas encore arrivée. Si vous avez validé le paiement, il apparaîtra automatiquement : vous pouvez fermer cette page.</p>
          </div>
        )}

        {step === 'failed' && (
          <div className="p-12 pt-4 text-center space-y-6">
            <p className="text-sm font-bold text-rose-600 bg-rose-50 border border-rose-100 rounded-2xl px-4 py-3">{message}</p>
            <button onClick={restart} className="w-full py-5 bg-slate-900 text-white font-black rounded-[2rem] hover:bg-slate-800 transition-all">Réessayer</button>
          </div>
        )}

        {step === 'success' && receipt && (
          <div className="p-12 pt-4 text-center space-y-10 animate-in zoom-in duration-700">
            <div className="w-28 h-28 bg-emerald-500 text-white rounded-[3rem] flex items-center justify-center mx-auto shadow-[0_20px_40px_rgba(16,185,129,0.3)] rotate-6">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={4} stroke="currentColor" className="w-12 h-12">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
              </svg>
            </div>
            <div className="space-y-3">
              <h3 className="text-4xl font-black text-slate-900 tracking-tighter">Terminé !</h3>
              <p className="text-slate-400 font-medium">Paiement de <span className="text-slate-900 font-black">{fcfa(receipt.amount)} CFA</span> confirmé.</p>
            </div>
            <div className="bg-slate-50 p-8 rounded-[2.5rem] border border-slate-100 text-left space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Bénéficiaire</span>
                <span className="text-xs font-black text-slate-900">{info?.merchant.businessName}</span>
              </div>
              <div className="w-full h-px bg-slate-200/50"></div>
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Référence</span>
                <span className="text-[10px] font-mono font-bold text-slate-500">{receipt.reference}</span>
              </div>
              {info?.invoice && info.invoice.remaining > 0 && (
                <>
                  <div className="w-full h-px bg-slate-200/50"></div>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Reste à payer</span>
                    <span className="text-xs font-black text-amber-600">{fcfa(info.invoice.remaining)} CFA</span>
                  </div>
                </>
              )}
            </div>
            <div className="space-y-3">
              {receipt.receiptToken && (
                <a href={`/recu/${receipt.receiptToken}`} className="block w-full py-5 bg-slate-900 text-white font-black rounded-[2rem] hover:bg-slate-800 transition-all">
                  Voir mon reçu
                </a>
              )}
              {info?.active && info.invoice && info.invoice.remaining > 0 && (
                <button onClick={restart} className="w-full py-5 bg-slate-50 text-slate-900 font-black rounded-[2rem] border border-slate-100 hover:bg-slate-100 transition-all">
                  Payer le reste
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="mt-10 opacity-40">
        <span className="text-[9px] font-black uppercase tracking-widest">Paiement traité par Wave ou Orange Money • Fayeeku ne conserve aucune donnée bancaire</span>
      </div>
    </div>
  );
};
