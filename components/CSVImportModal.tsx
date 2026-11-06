
import React, { useState, useRef } from 'react';
import { Customer } from '../types';

interface CSVImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (customers: Omit<Customer, 'id' | 'status' | 'merchantId'>[]) => void;
}

export const CSVImportModal: React.FC<CSVImportModalProps> = ({ isOpen, onClose, onImport }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const processFile = (file: File) => {
    if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
      setError('Veuillez sélectionner un fichier CSV valide.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const lines = text.split('\n');
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      
      const nameIdx = headers.indexOf('nom');
      const phoneIdx = headers.indexOf('téléphone') !== -1 ? headers.indexOf('téléphone') : headers.indexOf('telephone');
      const emailIdx = headers.indexOf('email');

      if (nameIdx === -1 || phoneIdx === -1) {
        setError('Le fichier CSV doit contenir au moins les colonnes "nom" et "téléphone".');
        return;
      }

      const importedCustomers: Omit<Customer, 'id' | 'status' | 'merchantId'>[] = [];
      
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].split(',').map(item => item.trim());
        if (line.length < 2) continue;

        importedCustomers.push({
          name: line[nameIdx] || '',
          phone: line[phoneIdx] || '',
          email: emailIdx !== -1 ? line[emailIdx] : ''
        });
      }

      if (importedCustomers.length === 0) {
        setError('Aucun client trouvé dans le fichier.');
      } else {
        onImport(importedCustomers);
        onClose();
      }
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const downloadTemplate = () => {
    const csvContent = "nom,téléphone,email\nJean Dupont,+221770000000,jean@example.com\nMarie Fall,+221780000000,marie@example.com";
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "modele_clients_fayekou.csv");
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl flex items-center justify-center z-[250] p-6">
      <div className="bg-white w-full max-w-2xl rounded-[3rem] shadow-2xl overflow-hidden animate-in zoom-in duration-300">
        <div className="p-10 space-y-8">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-3xl font-black text-slate-900 tracking-tight">Importation Massive</h3>
              <p className="text-slate-500 mt-2">Importez votre répertoire client en quelques secondes.</p>
            </div>
            <button onClick={onClose} className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center hover:bg-rose-50 hover:text-rose-600 transition-all">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-6">
              <div className="space-y-4">
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Instructions</h4>
                <ul className="space-y-3">
                  <li className="flex items-start gap-3 text-sm text-slate-600">
                    <div className="w-5 h-5 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 font-black text-[10px]">1</div>
                    <span>Utilisez un fichier au format <strong>.CSV</strong> uniquement.</span>
                  </li>
                  <li className="flex items-start gap-3 text-sm text-slate-600">
                    <div className="w-5 h-5 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 font-black text-[10px]">2</div>
                    <span>Colonnes requises : <strong>nom</strong>, <strong>téléphone</strong>.</span>
                  </li>
                  <li className="flex items-start gap-3 text-sm text-slate-600">
                    <div className="w-5 h-5 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 font-black text-[10px]">3</div>
                    <span>Colonne optionnelle : <strong>email</strong>.</span>
                  </li>
                </ul>
              </div>

              <button 
                onClick={downloadTemplate}
                className="w-full py-4 px-6 border-2 border-dashed border-slate-200 rounded-2xl text-slate-500 font-bold text-sm hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50/30 transition-all flex items-center justify-center gap-3"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                </svg>
                Télécharger le modèle (.csv)
              </button>
            </div>

            <div 
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`relative h-full min-h-[240px] border-4 border-dashed rounded-[2.5rem] flex flex-col items-center justify-center p-8 transition-all cursor-pointer ${
                isDragging ? 'border-blue-600 bg-blue-50/50 scale-[0.98]' : 'border-slate-100 bg-slate-50 hover:border-blue-200 hover:bg-white'
              }`}
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileSelect} 
                accept=".csv" 
                className="hidden" 
              />
              <div className={`w-20 h-20 rounded-[2rem] flex items-center justify-center mb-6 transition-all ${
                isDragging ? 'bg-blue-600 text-white shadow-2xl shadow-blue-200' : 'bg-white text-slate-300 shadow-sm'
              }`}>
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z" />
                </svg>
              </div>
              <p className="text-slate-900 font-black text-center">Glissez-déposez votre fichier</p>
              <p className="text-slate-400 text-xs mt-2 font-bold uppercase tracking-widest">ou cliquez pour parcourir</p>
              
              {error && (
                <div className="absolute bottom-4 left-4 right-4 p-3 bg-rose-50 text-rose-600 text-[10px] font-black uppercase tracking-widest text-center rounded-xl border border-rose-100 animate-bounce">
                  {error}
                </div>
              )}
            </div>
          </div>
        </div>
        
        <div className="bg-slate-50 p-8 flex justify-end gap-4">
          <button onClick={onClose} className="px-8 py-4 text-slate-500 font-black text-sm uppercase tracking-widest hover:text-slate-900 transition-colors">Annuler</button>
        </div>
      </div>
    </div>
  );
};
