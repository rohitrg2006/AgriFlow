import React from 'react';
import { Activity, ArrowRight, Smartphone, ShieldCheck, QrCode, Scale, MapPin, CreditCard } from 'lucide-react';

interface LandingPageProps {
  onOpenFarmer: () => void;
  onOpenOperator: () => void;
  onOpenScanner: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenFarmer,
  onOpenOperator,
  onOpenScanner,
}) => {
  return (
    <div className="space-y-12 pb-12">
      {/* Hero */}
      <div className="text-center space-y-5 pt-6 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 px-3.5 py-1.5 rounded-full text-xs font-mono font-semibold shadow-2xs">
          <Activity className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          Smart Agricultural Procurement Portal
        </div>

        <h1 className="text-4xl sm:text-5xl font-black text-slate-900 dark:text-white font-mono tracking-tight leading-tight">
          AGRI<span className="text-emerald-600 dark:text-emerald-400">-FLOW</span>
        </h1>

        <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-xl mx-auto">
          Simple procurement for farmers and one unified operator workspace for every mandi task.
        </p>
      </div>

      {/* Simple 2-Card Portal Choice */}
      <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#131b2e] p-6 sm:p-7 rounded-2xl border-2 border-emerald-200 dark:border-emerald-800/70 shadow-sm flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
              <Smartphone className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Farmer Portal</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Book slots by App or Phone Call, track your live token queue, check payment status, and download your official receipt.
            </p>
            <div className="flex flex-wrap gap-2 text-xs text-emerald-800 dark:text-emerald-300 pt-1">
              <span className="inline-flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800">
                <QrCode className="w-3.5 h-3.5" /> My Token
              </span>
              <span className="inline-flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800">
                <CreditCard className="w-3.5 h-3.5" /> Payments
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenFarmer}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-6 py-3.5 rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 text-sm cursor-pointer"
          >
            Open Farmer Portal
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-white dark:bg-[#131b2e] p-6 sm:p-7 rounded-2xl border-2 border-amber-200 dark:border-amber-800/70 shadow-sm flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Operator Console (All Tasks)</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              One login handles everything: scan tokens, manage queue, grade quality, weigh produce, issue receipts, view centres map, and run simulations.
            </p>
            <div className="flex flex-wrap gap-2 text-xs text-amber-800 dark:text-amber-300 pt-1">
              <span className="inline-flex items-center gap-1 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-1 rounded-lg border border-amber-200 dark:border-amber-800">
                <Scale className="w-3.5 h-3.5" /> Weigh &amp; Grade
              </span>
              <span className="inline-flex items-center gap-1 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-1 rounded-lg border border-amber-200 dark:border-amber-800">
                <MapPin className="w-3.5 h-3.5" /> Map &amp; Simulator
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenOperator}
            className="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold px-6 py-3.5 rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 text-sm cursor-pointer"
          >
            Open Operator Console
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Quick QR Scan Bar */}
      <div className="max-w-4xl mx-auto bg-white dark:bg-[#131b2e] border border-slate-200 dark:border-[#26334d] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3 text-center sm:text-left">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Quick Token Check</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">Scan a farmer QR code or enter a token number right away.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenScanner}
          className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:opacity-90 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
        >
          <QrCode className="w-4 h-4" />
          Scan Token
        </button>
      </div>

      {/* Compact Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
        <div className="bg-white dark:bg-[#131b2e] p-4 rounded-2xl text-center border border-slate-200 dark:border-[#26334d] shadow-xs">
          <span className="text-2xl font-black font-mono text-slate-900 dark:text-white">7</span>
          <span className="text-xs text-slate-500 dark:text-slate-400 block mt-1 font-medium">Yadgir Centres</span>
        </div>
        <div className="bg-white dark:bg-[#131b2e] p-4 rounded-2xl text-center border border-slate-200 dark:border-[#26334d] shadow-xs">
          <span className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">76m</span>
          <span className="text-xs text-slate-500 dark:text-slate-400 block mt-1 font-medium">Avg Wait Saved</span>
        </div>
        <div className="bg-white dark:bg-[#131b2e] p-4 rounded-2xl text-center border border-slate-200 dark:border-[#26334d] shadow-xs">
          <span className="text-2xl font-black font-mono text-slate-900 dark:text-white">1</span>
          <span className="text-xs text-slate-500 dark:text-slate-400 block mt-1 font-medium">Operator Login</span>
        </div>
        <div className="bg-white dark:bg-[#131b2e] p-4 rounded-2xl text-center border border-slate-200 dark:border-[#26334d] shadow-xs">
          <span className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">3</span>
          <span className="text-xs text-slate-500 dark:text-slate-400 block mt-1 font-medium">IVR Languages</span>
        </div>
      </div>
    </div>
  );
};
