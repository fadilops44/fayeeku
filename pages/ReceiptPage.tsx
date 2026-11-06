
import React, { useEffect, useState } from 'react';
import { api, errorMessage } from '../services/api';

// Page publique /recu/<jeton>, ouverte depuis le lien du reçu ou en scannant le QR code du PDF.
// Si le jeton existe, le paiement est authentique : il a été enregistré par Fayeeku.

interface Receipt {
  reference: string;
  amount: number;
  channelLabel: string;
  simulated: boolean;
  paidAt: string;
  merchant: { businessName: string; logo: string };
  customerName: string;
  planTitle: string;
  invoice: { reference: string; amount: number; dueAt: string };
  remainingAfter: number;
  cancelled: { at: string; reason: string | null } | null;
}

const fcfa = (n: number) => `${n.toLocaleString('fr-FR')} FCFA`;
const dateFr = (iso: string, withTime = false) =>
  new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', ...(withTime && { hour: '2-digit', minute: '2-digit' }) });

export const ReceiptPage: React.FC<{ token: string }> = ({ token }) => {
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api<Receipt>(`/receipts/${encodeURIComponent(token)}`, { auth: false })
      .then(setReceipt)
      .catch((e) => setError(errorMessage(e)));
  }, [token]);

  const rows: [string, string][] = receipt
    ? [
        ['Reçu de', receipt.customerName],
        ['Motif', receipt.planTitle],
        ['Échéance', `${receipt.invoice.reference} du ${dateFr(receipt.invoice.dueAt)}`],
        ['Mode de paiement', receipt.channelLabel],
        ['Date du paiement', dateFr(receipt.paidAt, true)],
        ['Reste à payer', receipt.remainingAfter ? fcfa(receipt.remainingAfter) : 'Échéance soldée'],
      ]
    : [];

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 font-sans">
      <div className="mb-10 flex items-center gap-3">
        <div className="w-8 h-8 bg-slate-900 rounded-lg flex items-center justify-center text-white font-black text-sm shadow-sm">F</div>
        <span className="text-sm font-black text-slate-900 tracking-tight uppercase">FAYEEKU <span className="text-slate-400">Reçu</span></span>
      </div>

      <div className="w-full max-w-[440px] bg-white rounded-[2.5rem] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.08)] overflow-hidden border border-slate-100">
        {!receipt && !error && (
          <div className="p-20 flex justify-center"><div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-100 border-t-slate-900" /></div>
        )}

        {error && (
          <div className="p-12 text-center space-y-4">
            <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto text-2xl font-black">✕</div>
            <h3 className="text-2xl font-black text-slate-900 tracking-tight">Reçu introuvable</h3>
            <p className="text-slate-500 text-sm">Ce reçu n’a pas été émis par Fayeeku. S’il vous a été présenté comme preuve de paiement, contactez l’établissement concerné.</p>
          </div>
        )}

        {receipt && (
          <div className="p-10 space-y-8">
            <div className="text-center space-y-3">
              {receipt.cancelled ? (
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-rose-50 rounded-full border border-rose-100">
                  <span className="text-rose-600 font-black text-xs">✕</span>
                  <span className="text-[10px] font-black text-rose-700 uppercase tracking-widest">Reçu annulé</span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 rounded-full border border-emerald-100">
                  <span className="text-emerald-600 font-black text-xs">✓</span>
                  <span className="text-[10px] font-black text-emerald-700 uppercase tracking-widest">Reçu authentique</span>
                </div>
              )}
              <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">{receipt.merchant.businessName}</p>
              <h3 className={`text-5xl font-black tracking-tighter ${receipt.cancelled ? 'text-slate-300 line-through' : 'text-slate-900'}`}>
                {receipt.amount.toLocaleString('fr-FR')} <span className="text-xl text-slate-300 font-medium">CFA</span>
              </h3>
              <p className="text-[10px] font-mono font-bold text-slate-400">{receipt.reference}</p>
            </div>

            {receipt.cancelled && (
              <p className="text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-100 rounded-2xl px-4 py-3 text-center">
                Ce paiement a été annulé par l’établissement le {dateFr(receipt.cancelled.at, true)}. Il n’est pas valable comme preuve de paiement.
                {receipt.cancelled.reason && <><br />Motif : {receipt.cancelled.reason}</>}
              </p>
            )}

            {receipt.simulated && (
              <p className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-100 rounded-2xl px-4 py-3 text-center">
                Démonstration : paiement simulé, aucun argent n’a été versé.
              </p>
            )}

            <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100 space-y-3">
              {rows.map(([label, value]) => (
                <div key={label} className="flex justify-between items-start gap-4">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest shrink-0 pt-0.5">{label}</span>
                  <span className="text-xs font-black text-slate-900 text-right">{value}</span>
                </div>
              ))}
            </div>

            <a
              href={`/api/receipts/${encodeURIComponent(token)}/pdf`}
              target="_blank"
              rel="noopener"
              className="block w-full py-5 bg-slate-900 text-white text-center font-black rounded-[2rem] hover:bg-slate-800 transition-all"
            >
              Télécharger le reçu (PDF)
            </a>
          </div>
        )}
      </div>

      <div className="mt-10 opacity-40 text-center">
        <span className="text-[9px] font-black uppercase tracking-widest">Les fonds sont versés directement au marchand • Fayeeku ne détient aucun fonds</span>
      </div>
    </div>
  );
};
