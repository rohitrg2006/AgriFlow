import React, { useState } from 'react';
import { AlertOctagon, ArrowUpRight, ShieldAlert, Cpu } from 'lucide-react';

interface StageDetail {
  stage: string;
  queueSize: number;
  activeCounters: number;
  totalCounters: number;
  avgTimeMinutes: number;
  capacityRatePerHour: number;
  workloadAhead: number;
  utilizationPercent: number;
  estimatedDelayMinutes: number;
  status: 'NORMAL' | 'MODERATE' | 'HIGH' | 'CRITICAL';
}

interface BottleneckRadarProps {
  primaryBottleneck: string;
  impactMinutes: number;
  recommendedAction: string;
  stages: Record<string, StageDetail>;
  onDeployStaff?: (stage: string) => void;
}

export const BottleneckRadar: React.FC<BottleneckRadarProps> = ({
  primaryBottleneck,
  impactMinutes,
  recommendedAction,
  stages,
  onDeployStaff,
}) => {
  const [selectedStage, setSelectedStage] = useState<string | null>(primaryBottleneck || 'QUALITY');

  const stageKeys = ['AUTHENTICATION', 'QUALITY', 'WEIGHMENT', 'DOCUMENTATION', 'LOADING'];
  const activeDetail = selectedStage ? stages[selectedStage] : stages[primaryBottleneck];

  return (
    <div className="bg-white dark:bg-[#131b2e] rounded-2xl p-5 border border-slate-200 dark:border-[#26334d] shadow-xs">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-200 dark:border-[#26334d]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-red-100 dark:bg-red-950/80 border border-red-300 dark:border-red-700/60 flex items-center justify-center text-red-600 dark:text-red-400">
            <AlertOctagon className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              BOTTLENECK RADAR
              <span className="text-[10px] bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-400 border border-red-300 dark:border-red-800 px-2 py-0.5 rounded uppercase font-mono font-bold">
                LIVE BOTTLENECK: {primaryBottleneck}
              </span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">Real-time multi-stage capacity & workload diagnostic engine</p>
          </div>
        </div>

        <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 rounded-xl px-3 py-1.5 flex items-center gap-2 shadow-2xs">
          <ShieldAlert className="w-4 h-4 text-red-600 dark:text-red-400" />
          <span className="text-xs font-semibold text-red-900 dark:text-red-300">
            Delay Impact: <strong className="text-red-700 dark:text-white text-sm font-mono">+{impactMinutes}m</strong>
          </span>
        </div>
      </div>

      {/* Stage Progress Bars */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3 mb-5">
        {stageKeys.map((key) => {
          const detail = stages[key] || {
            stage: key,
            queueSize: 5,
            utilizationPercent: 40,
            status: 'NORMAL',
            activeCounters: 2,
            totalCounters: 2,
          };

          const isPrimary = key === primaryBottleneck;
          const isSelected = selectedStage === key;

          let colorClass = 'bg-emerald-500';
          let borderClass = 'border-slate-200 dark:border-[#26334d] bg-slate-50 dark:bg-[#0b0f19]';
          if (detail.status === 'CRITICAL' || isPrimary) {
            colorClass = 'bg-red-500';
            borderClass = 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40';
          } else if (detail.status === 'HIGH' || detail.status === 'MODERATE') {
            colorClass = 'bg-amber-500';
            borderClass = 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30';
          }

          return (
            <button
              key={key}
              onClick={() => setSelectedStage(key)}
              className={`p-3 rounded-xl border text-left transition-all relative overflow-hidden cursor-pointer ${borderClass} ${
                isSelected ? 'ring-2 ring-emerald-500 shadow-xs' : 'hover:opacity-90'
              }`}
            >
              <div className="flex items-center justify-between text-xs mb-1 font-semibold text-slate-800 dark:text-slate-200">
                <span className="truncate">{key}</span>
                {isPrimary && <span className="text-[10px] text-red-700 dark:text-red-400 font-bold font-mono">BOTTLENECK</span>}
              </div>

              <div className="flex items-baseline justify-between mb-2">
                <span className="text-xl font-bold font-mono text-slate-900 dark:text-white">
                  {detail.queueSize} <span className="text-xs font-normal text-slate-500 dark:text-slate-400">waiting</span>
                </span>
                <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300">{detail.utilizationPercent}%</span>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-slate-200 dark:bg-[#1e293b] rounded-full h-2 overflow-hidden border border-slate-300 dark:border-[#26334d]">
                <div
                  className={`h-full transition-all duration-500 ${colorClass}`}
                  style={{ width: `${Math.min(detail.utilizationPercent, 100)}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Stage Detail Card */}
      {activeDetail && (
        <div className="bg-slate-50 dark:bg-[#0b0f19] rounded-xl p-4 border border-slate-200 dark:border-[#26334d] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 flex items-center justify-center text-emerald-700 dark:text-emerald-400 shrink-0">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                {activeDetail.stage} STAGE DIAGNOSTICS
                <span className="text-xs font-mono text-emerald-700 dark:text-emerald-400">({activeDetail.activeCounters}/{activeDetail.totalCounters} Active Stations)</span>
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Workload ahead: <strong className="text-slate-900 dark:text-white font-mono">{activeDetail.workloadAhead} units</strong> | Processing rate: <strong className="text-slate-900 dark:text-white font-mono">{activeDetail.capacityRatePerHour} batches/hr</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="bg-white dark:bg-[#131b2e] text-slate-700 dark:text-slate-300 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#26334d] text-xs shadow-2xs">
              <span className="text-emerald-800 dark:text-emerald-400 font-semibold">Recommendation:</span> <strong className="text-slate-900 dark:text-white">{recommendedAction}</strong>
            </div>

            {onDeployStaff && (
              <button
                onClick={() => onDeployStaff(activeDetail.stage)}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3.5 py-2 rounded-lg shadow-xs transition-all shrink-0 flex items-center gap-1 cursor-pointer"
              >
                + Deploy Inspector
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
