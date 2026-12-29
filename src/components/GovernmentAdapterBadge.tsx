import React from 'react';
import { ShieldCheck } from 'lucide-react';

export const GovernmentAdapterBadge: React.FC = () => {
  return (
    <div className="bg-emerald-50 dark:bg-[#131b2e] border-b border-emerald-200 dark:border-[#26334d] py-1.5 px-4 text-center transition-colors">
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-[11px] text-emerald-800 dark:text-emerald-300 font-mono">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
        <span className="font-bold text-slate-900 dark:text-white uppercase">Government Integration Adapter — Prototype</span>
        <span className="hidden md:inline text-emerald-600/50 dark:text-emerald-400/70">|</span>
        <span className="hidden md:inline text-slate-600 dark:text-slate-400">Simulated FRUITS, FAPSS, DBT, PFMS, Aadhaar Vault & SMS API Gateways</span>
      </div>
    </div>
  );
};
