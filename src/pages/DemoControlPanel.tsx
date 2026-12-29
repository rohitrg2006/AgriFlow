import React, { useState } from 'react';
import { Zap, PhoneCall, MessageSquare } from 'lucide-react';

export const DemoControlPanel: React.FC = () => {
  const [heroState, setHeroState] = useState<'NORMAL' | 'QUALITY_FAIL' | 'SIMULATED' | 'RECOVERED'>('NORMAL');
  const [queueCount, setQueueCount] = useState(48);
  const [etaMinutes, setEtaMinutes] = useState(165);

  const [smsLogs, setSmsLogs] = useState([
    { id: 'SMS-101', phone: '+91 98765 43210', msg: 'Your token A124 is approaching. 3 farmers are ahead of you.', time: '10:02 AM' },
    { id: 'SMS-102', phone: '+91 98765 43210', msg: 'Start travelling now. Recommended departure time is 10:12 AM.', time: '10:12 AM' },
    { id: 'SMS-103', phone: '+91 98765 43210', msg: 'Please proceed to Quality Station 2 for inspection.', time: '10:55 AM' },
  ]);

  const [ivrLogs] = useState([
    { id: 'IVR-501', phone: '+91 98765 43210', prompt: 'Namaskara! Your token is A124 at Kembhavi Procurement Centre. 7 farmers are ahead of you. Estimated wait is 38 minutes. Please start travelling at 10:12 AM.', time: '10:05 AM' }
  ]);

  const handleTriggerQualityFail = () => {
    setHeroState('QUALITY_FAIL');
    setQueueCount(67);
    setEtaMinutes(245);

    const newSms = {
      id: `SMS-${Date.now().toString().slice(-4)}`,
      phone: '+91 98765 43210',
      msg: 'ALERT: Kembhavi Procurement Centre experiencing high queue load due to quality station bottleneck. Recommended departure updated.',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setSmsLogs((prev) => [newSms, ...prev]);
  };

  const handleDeployInspector = () => {
    setHeroState('SIMULATED');
    setEtaMinutes(89);
  };

  const handleRerouteFarmers = () => {
    setHeroState('RECOVERED');
    setQueueCount(28);
    setEtaMinutes(42);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <div className="bg-white dark:bg-[#131b2e] rounded-2xl p-6 border border-amber-300 dark:border-amber-600/50 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-amber-100 dark:bg-amber-900/80 text-amber-900 dark:text-amber-300 text-xs px-2.5 py-0.5 rounded font-mono font-bold border border-amber-300 dark:border-amber-700">
                SIH PRESENTATION HERO DEMO MODE
              </span>
              <span className="bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-400 text-xs px-2.5 py-0.5 rounded font-mono border border-emerald-300 dark:border-emerald-800">
                URL: /demo
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white font-mono">HERO SCENARIO CONTROL PANEL</h1>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Execute live 5-minute SIH demonstration script showing bottleneck detection, simulation, and leave-home intelligence
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-[#0b0f19] px-4 py-2 rounded-xl border border-amber-300 dark:border-amber-800/60 font-mono text-xs shadow-2xs">
            <span className="text-amber-700 dark:text-amber-400 block font-bold">STATE: {heroState}</span>
            <span className="text-slate-700 dark:text-slate-300">ETA: {etaMinutes}m | Queue: {queueCount}</span>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-[#131b2e] rounded-2xl p-5 border border-slate-200 dark:border-[#26334d] shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white font-mono flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-500" />
          INTERACTIVE DEMO SCENARIO TRIGGERS
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            onClick={handleTriggerQualityFail}
            className="p-3.5 rounded-xl bg-red-50 hover:bg-red-100 dark:bg-red-950/60 dark:hover:bg-red-900/50 border border-red-200 dark:border-red-700/60 text-left transition-all text-xs cursor-pointer shadow-2xs"
          >
            <span className="font-bold text-red-800 dark:text-red-300 block mb-1">1. Quality Inspector Fail</span>
            <span className="text-[11px] text-red-700 dark:text-red-200/80 block">Simulates inspector unavailable &rarr; Queue spikes to 67 &rarr; ETA 245m</span>
          </button>

          <button
            onClick={handleDeployInspector}
            className="p-3.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-700/60 text-left transition-all text-xs cursor-pointer shadow-2xs"
          >
            <span className="font-bold text-emerald-800 dark:text-emerald-300 block mb-1">2. Deploy Backup Inspector</span>
            <span className="text-[11px] text-emerald-700 dark:text-emerald-200/80 block">Admin approves simulation &rarr; ETA drops from 245m to 89m</span>
          </button>

          <button
            onClick={handleRerouteFarmers}
            className="p-3.5 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/50 border border-amber-200 dark:border-amber-700/60 text-left transition-all text-xs cursor-pointer shadow-2xs"
          >
            <span className="font-bold text-amber-800 dark:text-amber-300 block mb-1">3. Reroute to Centre B</span>
            <span className="text-[11px] text-amber-700 dark:text-amber-200/80 block">Shift 15 bookings to Shorapur Hub &rarr; Centre returns to normal</span>
          </button>

          <button
            onClick={() => {
              setHeroState('NORMAL');
              setQueueCount(48);
              setEtaMinutes(165);
            }}
            className="p-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-[#1e293b] dark:hover:bg-[#28354f] border border-slate-300 dark:border-[#26334d] text-left transition-all text-xs cursor-pointer shadow-2xs"
          >
            <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">Reset Initial State</span>
            <span className="text-[11px] text-slate-600 dark:text-slate-400 block">Restore baseline values</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-[#131b2e] rounded-2xl p-4 border border-slate-200 dark:border-[#26334d] space-y-3 shadow-xs">
          <h3 className="text-xs font-bold text-slate-900 dark:text-white font-mono flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            LIVE SMS SIMULATION STREAM (MOCK PROVIDER)
          </h3>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {smsLogs.map((log) => (
              <div key={log.id} className="bg-slate-50 dark:bg-[#0b0f19] p-3 rounded-xl border border-slate-200 dark:border-[#26334d] text-xs">
                <div className="flex items-center justify-between font-mono text-[10px] text-emerald-700 dark:text-emerald-400 mb-1">
                  <span>TO: {log.phone}</span>
                  <span>{log.time}</span>
                </div>
                <p className="text-slate-800 dark:text-slate-200">{log.msg}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-[#131b2e] rounded-2xl p-4 border border-slate-200 dark:border-[#26334d] space-y-3 shadow-xs">
          <h3 className="text-xs font-bold text-slate-900 dark:text-white font-mono flex items-center gap-2">
            <PhoneCall className="w-4 h-4 text-amber-500" />
            LIVE IVR QUERY SIMULATION STREAM
          </h3>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {ivrLogs.map((log) => (
              <div key={log.id} className="bg-slate-50 dark:bg-[#0b0f19] p-3 rounded-xl border border-slate-200 dark:border-[#26334d] text-xs">
                <div className="flex items-center justify-between font-mono text-[10px] text-amber-700 dark:text-amber-400 mb-1">
                  <span>CALLER: {log.phone}</span>
                  <span>{log.time}</span>
                </div>
                <p className="text-slate-800 dark:text-slate-200 font-mono text-[11px]">{log.prompt}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
