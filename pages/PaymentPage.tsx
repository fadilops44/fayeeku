
import React, { useState, useEffect } from 'react';

export const PaymentPage: React.FC = () => {
  const [method, setMethod] = useState<'wave' | 'om' | null>(null);
  const [phone, setPhone] = useState('');
  const [step, setStep] = useState<'selection' | 'processing' | 'ussd' | 'success'>('selection');
  const [paymentDetails, setPaymentDetails] = useState({
    amount: 25000,
    motif: 'Renouvellement Abonnement',
    merchant: 'Xarala Academy'
  });

  useEffect(() => {
    const path = window.location.pathname;
    const token = path.split('/pay/')[1];
    if (token) {
      setPaymentDetails({
        amount: 25000,
        motif: 'Renouvellement Abonnement',
        merchant: 'Xarala Academy'
      });
    }
  }, []);

  const handleSelectMethod = (m: 'wave' | 'om') => {
    setMethod(m);
    if (!phone) {
      setPhone('77 450 12 34');
    }
  };

  const handlePay = () => {
    if (!phone) return alert('Veuillez entrer votre numéro de téléphone.');
    setStep('processing');

    setTimeout(() => {
      setStep('ussd');
      setTimeout(() => {
        setStep('success');

        // Save transaction to localStorage for dashboard persistence
        const newTransaction = {
          id: Math.random().toString(36).substring(2, 10).toUpperCase(),
          reference: `FAY-${Math.floor(1000 + Math.random() * 9000)}`,
          customerName: 'Client Externe', // In a real app, this would be linked to the token
          amount: paymentDetails.amount,
          currency: 'FCFA',
          status: 'SUCCESS',
          provider: method,
          createdAt: new Date().toLocaleString('fr-FR'),
          description: paymentDetails.motif
        };

        const existingTransactions = JSON.parse(localStorage.getItem('fayekou_transactions') || '[]');
        localStorage.setItem('fayekou_transactions', JSON.stringify([newTransaction, ...existingTransactions]));

        // Also trigger a simulated notification for the merchant
        const existingNotifications = JSON.parse(localStorage.getItem('fayekou_notifications') || '[]');
        const newNotification = {
          id: Date.now().toString(),
          type: 'payment_success',
          title: 'Paiement Reçu',
          message: `Nouveau paiement de ${paymentDetails.amount.toLocaleString()} FCFA reçu via ${method === 'wave' ? 'Wave' : 'Orange Money'}.`,
          time: 'À l\'instant',
          read: false
        };
        localStorage.setItem('fayekou_notifications', JSON.stringify([newNotification, ...existingNotifications]));

      }, 4000);
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 font-sans selection:bg-blue-100">
      {/* Minimal Top Branding */}
      <div className="mb-10 flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-1000">
        <div className="w-8 h-8 bg-slate-900 rounded-lg flex items-center justify-center text-white font-black text-sm shadow-sm">F</div>
        <span className="text-sm font-black text-slate-900 tracking-tight uppercase">FAYEEKU <span className="text-slate-400">Pay</span></span>
      </div>

      <div className="w-full max-w-[440px] bg-white rounded-[2.5rem] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.08)] overflow-hidden border border-slate-100 relative">

        {/* Dynamic Header - Minimal & Elegant */}
        <div className="p-10 pb-6 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-50 rounded-full border border-slate-100 mb-6">
            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Paiement Sécurisé</span>
          </div>

          <div className="space-y-1">
            <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">{paymentDetails.merchant}</p>
            <h3 className="text-5xl font-black text-slate-900 tracking-tighter">
              {paymentDetails.amount.toLocaleString()} <span className="text-xl text-slate-300 font-medium">CFA</span>
            </h3>
            <p className="text-slate-500 text-sm font-medium pt-2">{paymentDetails.motif}</p>
          </div>
        </div>

        {step === 'selection' && (
          <div className="p-10 pt-4 space-y-8">
            {/* Method Selection - Premium Cards */}
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => handleSelectMethod('wave')}
                className={`group relative p-6 rounded-[2rem] border-2 transition-all duration-500 flex flex-col items-center gap-4 ${method === 'wave'
                    ? 'border-blue-600 bg-blue-50/30 ring-4 ring-blue-50'
                    : 'border-slate-50 bg-slate-50/50 hover:border-slate-200 hover:bg-white'
                  }`}
              >
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-lg transition-transform duration-500 group-hover:scale-110 ${method === 'wave' ? 'bg-[#1DA1F2] rotate-3' : 'bg-slate-300 grayscale opacity-50'
                  }`}>W</div>
                <span className={`text-xs font-black uppercase tracking-widest transition-colors ${method === 'wave' ? 'text-blue-600' : 'text-slate-400'}`}>Wave</span>
                {method === 'wave' && (
                  <div className="absolute top-3 right-3 w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center text-white shadow-sm animate-in zoom-in">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3"><path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" /></svg>
                  </div>
                )}
              </button>

              <button
                onClick={() => handleSelectMethod('om')}
                className={`group relative p-6 rounded-[2rem] border-2 transition-all duration-500 flex flex-col items-center gap-4 ${method === 'om'
                    ? 'border-orange-500 bg-orange-50/30 ring-4 ring-orange-50'
                    : 'border-slate-50 bg-slate-50/50 hover:border-slate-200 hover:bg-white'
                  }`}
              >
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-lg transition-transform duration-500 group-hover:scale-110 ${method === 'om' ? 'bg-[#FF7900] -rotate-3' : 'bg-slate-300 grayscale opacity-50'
                  }`}>OM</div>
                <span className={`text-xs font-black uppercase tracking-widest transition-colors ${method === 'om' ? 'text-orange-600' : 'text-slate-400'}`}>Orange</span>
                {method === 'om' && (
                  <div className="absolute top-3 right-3 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center text-white shadow-sm animate-in zoom-in">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3"><path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" /></svg>
                  </div>
                )}
              </button>
            </div>

            {method && (
              <div className="space-y-6 animate-in slide-in-from-bottom-8 duration-700">
                <div className="space-y-3">
                  <div className="flex justify-between items-center px-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Numéro de téléphone</label>
                    <span className="text-[9px] font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full uppercase tracking-widest">Préreimpli</span>
                  </div>
                  <div className="relative group">
                    <div className="absolute left-6 top-1/2 -translate-y-1/2 flex items-center gap-2">
                      <span className="text-slate-400 font-bold text-lg">+221</span>
                      <div className="w-px h-4 bg-slate-200"></div>
                    </div>
                    <input
                      type="tel"
                      className="w-full bg-slate-50 border-2 border-slate-50 rounded-3xl pl-20 pr-6 py-5 font-black text-xl tracking-widest focus:bg-white focus:border-slate-900 outline-none transition-all shadow-sm"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                </div>

                <button
                  onClick={handlePay}
                  className={`w-full py-6 rounded-[2rem] font-black text-lg transition-all shadow-2xl active:scale-[0.98] flex items-center justify-center gap-3 ${method === 'wave'
                      ? 'bg-blue-600 text-white shadow-blue-200 hover:bg-blue-700'
                      : 'bg-orange-500 text-white shadow-orange-200 hover:bg-orange-600'
                    }`}
                >
                  Confirmer le paiement
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-5 h-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                  </svg>
                </button>
              </div>
            )}

            <div className="flex flex-col items-center gap-6 pt-4">
              <div className="flex items-center gap-3">
                <div className="flex -space-x-2">
                  <div className="w-6 h-6 rounded-full bg-slate-100 border-2 border-white flex items-center justify-center text-[8px] font-black">W</div>
                  <div className="w-6 h-6 rounded-full bg-slate-100 border-2 border-white flex items-center justify-center text-[8px] font-black">OM</div>
                </div>
                <span className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">Partenaires Officiels</span>
              </div>

              <div className="flex items-center gap-2 opacity-30 hover:opacity-100 transition-opacity duration-500 cursor-default">
                <span className="text-[9px] font-black text-slate-900 tracking-tighter uppercase">Powered by FAYEEKU OS</span>
              </div>
            </div>
          </div>
        )}

        {step === 'processing' && (
          <div className="p-20 text-center space-y-10 animate-in fade-in zoom-in duration-500">
            <div className="relative w-28 h-28 mx-auto">
              <div className="absolute inset-0 border-[6px] border-slate-50 rounded-full"></div>
              <div className="absolute inset-0 border-[6px] border-slate-900 rounded-full border-t-transparent animate-spin"></div>
              <div className="absolute inset-4 bg-slate-50 rounded-full flex items-center justify-center">
                <span className="text-xl font-black text-slate-900">F</span>
              </div>
            </div>
            <div className="space-y-3">
              <h3 className="text-2xl font-black text-slate-900 tracking-tight">Sécurisation...</h3>
              <p className="text-slate-400 text-sm font-medium">Nous préparons votre transaction</p>
            </div>
          </div>
        )}

        {step === 'ussd' && (
          <div className="p-12 text-center space-y-10 animate-in slide-in-from-bottom-12 duration-700">
            <div className="w-32 h-32 bg-slate-900 text-white rounded-[3rem] flex items-center justify-center mx-auto shadow-2xl relative overflow-hidden group">
              <div className="absolute inset-0 bg-blue-600/20 animate-pulse"></div>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-12 h-12 relative z-10 animate-bounce">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3" />
              </svg>
            </div>
            <div className="space-y-4">
              <h3 className="text-3xl font-black text-slate-900 tracking-tight">Action requise</h3>
              <p className="text-slate-500 text-sm font-medium leading-relaxed px-4">
                Une notification de paiement a été envoyée au <br />
                <span className="inline-block mt-2 px-4 py-1 bg-slate-100 rounded-full font-black text-slate-900">+221 {phone}</span>
              </p>
            </div>
            <div className="p-6 bg-blue-50/50 rounded-[2rem] border border-blue-100/50">
              <p className="text-xs font-bold text-blue-900 leading-relaxed">
                Veuillez valider l'opération en saisissant votre <span className="font-black underline underline-offset-4">code secret</span> sur votre téléphone.
              </p>
            </div>
            <div className="flex justify-center gap-1.5">
              {[0, 1, 2].map(i => (
                <div key={i} className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: `${i * 150}ms` }}></div>
              ))}
            </div>
          </div>
        )}

        {step === 'success' && (
          <div className="p-12 text-center space-y-10 animate-in zoom-in duration-700">
            <div className="w-32 h-32 bg-emerald-500 text-white rounded-[3rem] flex items-center justify-center mx-auto shadow-[0_20px_40px_rgba(16,185,129,0.3)] rotate-6 hover:rotate-0 transition-all duration-500">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={4} stroke="currentColor" className="w-14 h-14">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
              </svg>
            </div>
            <div className="space-y-3">
              <h3 className="text-4xl font-black text-slate-900 tracking-tighter">Terminé !</h3>
              <p className="text-slate-400 font-medium">
                Paiement de <span className="text-slate-900 font-black">{paymentDetails.amount.toLocaleString()} CFA</span> confirmé.
              </p>
            </div>
            <div className="bg-slate-50 p-8 rounded-[2.5rem] border border-slate-100 text-left space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Marchand</span>
                <span className="text-xs font-black text-slate-900">{paymentDetails.merchant}</span>
              </div>
              <div className="w-full h-px bg-slate-200/50"></div>
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Référence</span>
                <span className="text-[10px] font-mono font-bold text-slate-500">#TX-{Math.random().toString(36).substring(2, 8).toUpperCase()}</span>
              </div>
            </div>
            <button
              onClick={() => window.location.href = '/'}
              className="w-full py-6 bg-slate-900 text-white font-black rounded-[2rem] hover:bg-slate-800 transition-all active:scale-95 shadow-xl shadow-slate-200"
            >
              Fermer
            </button>
          </div>
        )}
      </div>

      {/* Bottom Security Footer */}
      <div className="mt-10 flex items-center gap-6 opacity-40">
        <div className="flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><path fillRule="evenodd" d="M12 1.5a.75.75 0 01.75.75V4.5a.75.75 0 01-1.5 0V2.25A.75.75 0 0112 1.5zM5.636 4.136a.75.75 0 011.06 0l1.592 1.591a.75.75 0 01-1.061 1.06l-1.591-1.59a.75.75 0 010-1.061zm12.728 0a.75.75 0 010 1.06l-1.591 1.592a.75.75 0 01-1.06-1.061l1.591-1.591a.75.75 0 011.06 0zm-12.728 15.728a.75.75 0 010-1.06l1.591-1.592a.75.75 0 111.061 1.061l-1.592 1.591a.75.75 0 01-1.06 0zm12.728 0a.75.75 0 01-1.06 0l-1.591-1.591a.75.75 0 111.06-1.061l1.592 1.592a.75.75 0 010 1.061zM24 12a.75.75 0 01-.75.75H21a.75.75 0 010-1.5h2.25A.75.75 0 0124 12zM3 12a.75.75 0 01-.75.75H0a.75.75 0 010-1.5h2.25A.75.75 0 013 12z" clipRule="evenodd" /></svg>
          <span className="text-[9px] font-black uppercase tracking-widest">PCI-DSS Compliant</span>
        </div>
        <div className="flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><path fillRule="evenodd" d="M12 1.5a.75.75 0 01.75.75V4.5a.75.75 0 01-1.5 0V2.25A.75.75 0 0112 1.5zM5.636 4.136a.75.75 0 011.06 0l1.592 1.591a.75.75 0 01-1.061 1.06l-1.591-1.59a.75.75 0 010-1.061zm12.728 0a.75.75 0 010 1.06l-1.591 1.592a.75.75 0 01-1.06-1.061l1.591-1.591a.75.75 0 011.06 0zm-12.728 15.728a.75.75 0 010-1.06l1.591-1.592a.75.75 0 111.061 1.061l-1.592 1.591a.75.75 0 01-1.06 0zm12.728 0a.75.75 0 01-1.06 0l-1.591-1.591a.75.75 0 111.06-1.061l1.592 1.592a.75.75 0 010 1.061zM24 12a.75.75 0 01-.75.75H21a.75.75 0 010-1.5h2.25A.75.75 0 0124 12zM3 12a.75.75 0 01-.75.75H0a.75.75 0 010-1.5h2.25A.75.75 0 013 12z" clipRule="evenodd" /></svg>
          <span className="text-[9px] font-black uppercase tracking-widest">SSL Encryption</span>
        </div>
      </div>
    </div>
  );
};

