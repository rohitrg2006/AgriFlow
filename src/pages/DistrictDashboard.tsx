import React, { useState, useEffect } from 'react';
import { DistrictMap } from '../components/DistrictMap';
import { BottleneckRadar } from '../components/BottleneckRadar';
import { DigitalTwin2D } from '../components/DigitalTwin2D';
import { SimulationLab } from '../components/SimulationLab';
import { Clock, Play, Pause, CheckCircle2 } from 'lucide-react';

interface DistrictDashboardProps {
  onSelectCentreForOperations?: (centreName: string) => void;
}

export const DistrictDashboard: React.FC<DistrictDashboardProps> = ({
  onSelectCentreForOperations,
}) => {
  const [activeCentreId, setActiveCentreId] = useState('c7');
  const [replayHour, setReplayHour] = useState(12);
  const [isPlayingReplay, setIsPlayingReplay] = useState(false);
  const [inspectorCount, setInspectorCount] = useState(1);
  const [actionNotice, setActionNotice] = useState('');

  const [simulationResult, setSimulationResult] = useState({
    baseline: { etaMinutes: 165, bottleneck: 'QUALITY', throughputPerHour: 7.8, utilizationPercent: 86 },
    simulated: { etaMinutes: 165, bottleneck: 'QUALITY', throughputPerHour: 7.8, utilizationPercent: 86 },
    waitDeltaMinutes: 0,
    percentImprovement: 0,
    summary: 'Adjust inspector, weighbridge, or reroute controls to preview the impact on wait time.',
    recommendedActions: ['Deploy +1 Quality Inspector to reduce quality bottleneck', 'Shift 10 farmers to Shorapur Hub'],
  });

  const centresMapData: Array<{
    id: string;
    code: string;
    name: string;
    district: string;
    latitude: number;
    longitude: number;
    status: 'NORMAL' | 'MODERATE' | 'HIGH_LOAD' | 'CRITICAL';
    queueCount: number;
    etaMinutes: number;
    capacityPercent: number;
    bottleneck: string;
    recommendedAction: string;
  }> = [
    { id: 'c7', code: 'CENTRE-07', name: 'Kembhavi Procurement Centre', district: 'Yadgir', latitude: 16.634, longitude: 76.532, status: inspectorCount > 1 ? 'MODERATE' : 'HIGH_LOAD', queueCount: inspectorCount > 1 ? 28 : 46, etaMinutes: inspectorCount > 1 ? 89 : 165, capacityPercent: inspectorCount > 1 ? 62 : 86, bottleneck: inspectorCount > 1 ? 'WEIGHMENT' : 'QUALITY', recommendedAction: inspectorCount > 1 ? 'Backup inspector active — wait time reduced' : 'Deploy +1 Quality Inspector to reduce wait time by 76 mins' },
    { id: 'c1', code: 'CENTRE-01', name: 'Shorapur Hub', district: 'Yadgir', latitude: 16.518, longitude: 76.758, status: 'NORMAL', queueCount: 14, etaMinutes: 28, capacityPercent: 38, bottleneck: 'WEIGHMENT', recommendedAction: 'Capacity optimal' },
    { id: 'c2', code: 'CENTRE-02', name: 'Shahapur Central Mandi', district: 'Yadgir', latitude: 16.702, longitude: 76.840, status: 'NORMAL', queueCount: 18, etaMinutes: 34, capacityPercent: 42, bottleneck: 'AUTHENTICATION', recommendedAction: 'Capacity optimal' },
    { id: 'c3', code: 'CENTRE-03', name: 'Yadgir Main Yard', district: 'Yadgir', latitude: 16.764, longitude: 77.135, status: 'MODERATE', queueCount: 31, etaMinutes: 66, capacityPercent: 64, bottleneck: 'QUALITY', recommendedAction: 'Monitor quality queue' },
    { id: 'c4', code: 'CENTRE-04', name: 'Gurmatkal Sub-market', district: 'Yadgir', latitude: 16.865, longitude: 77.382, status: 'NORMAL', queueCount: 10, etaMinutes: 20, capacityPercent: 25, bottleneck: 'WEIGHMENT', recommendedAction: 'Capacity optimal' },
  ];

  const activeCentre = centresMapData.find((c) => c.id === activeCentreId) || centresMapData[0];

  const qualityQueue = inspectorCount > 1 ? Math.max(31 - (inspectorCount - 1) * 14, 6) : 31;
  const qualityDelay = inspectorCount > 1 ? Math.max(74 - (inspectorCount - 1) * 35, 12) : 74;
  const qualityUtil = inspectorCount > 1 ? Math.max(91 - (inspectorCount - 1) * 28, 35) : 91;

  const bottleneckData: {
    primaryBottleneck: string;
    impactMinutes: number;
    recommendedAction: string;
    stages: Record<string, {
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
    }>;
  } = {
    primaryBottleneck: inspectorCount > 1 ? 'WEIGHMENT' : 'QUALITY',
    impactMinutes: inspectorCount > 1 ? Math.max(25, qualityDelay) : 74,
    recommendedAction:
      inspectorCount > 1
        ? `Backup inspector deployed (${inspectorCount}/3 active). Flow stabilized.`
        : 'Deploy +1 Quality Inspector to clear 31 waiting batches (+74m delay reduction)',
    stages: {
      AUTHENTICATION: { stage: 'AUTHENTICATION', queueSize: 4, activeCounters: 4, totalCounters: 4, avgTimeMinutes: 3, capacityRatePerHour: 80, workloadAhead: 6, utilizationPercent: 35, estimatedDelayMinutes: 5, status: 'NORMAL' },
      QUALITY: { stage: 'QUALITY', queueSize: qualityQueue, activeCounters: Math.min(inspectorCount, 3), totalCounters: 3, avgTimeMinutes: 12, capacityRatePerHour: 5 * Math.min(inspectorCount, 3), workloadAhead: qualityQueue * 1.5, utilizationPercent: qualityUtil, estimatedDelayMinutes: qualityDelay, status: inspectorCount > 1 ? 'MODERATE' : 'CRITICAL' },
      WEIGHMENT: { stage: 'WEIGHMENT', queueSize: 4, activeCounters: 4, totalCounters: 4, avgTimeMinutes: 8, capacityRatePerHour: 30, workloadAhead: 8, utilizationPercent: 42, estimatedDelayMinutes: 15, status: 'NORMAL' },
      DOCUMENTATION: { stage: 'DOCUMENTATION', queueSize: 8, activeCounters: 3, totalCounters: 3, avgTimeMinutes: 5, capacityRatePerHour: 36, workloadAhead: 12, utilizationPercent: 61, estimatedDelayMinutes: 20, status: 'MODERATE' },
      LOADING: { stage: 'LOADING', queueSize: 2, activeCounters: 2, totalCounters: 2, avgTimeMinutes: 10, capacityRatePerHour: 12, workloadAhead: 3, utilizationPercent: 32, estimatedDelayMinutes: 10, status: 'NORMAL' },
    },
  };

  const replayTimeline = [
    { hour: '09:00 AM', queue: 15, bottleneck: 'AUTHENTICATION', status: 'NORMAL' },
    { hour: '10:00 AM', queue: 42, bottleneck: 'QUALITY', status: 'HIGH_LOAD' },
    { hour: '11:00 AM', queue: 67, bottleneck: 'QUALITY', status: 'HIGH_LOAD' },
    { hour: '12:00 PM', queue: 85, bottleneck: 'QUALITY (Inspector Away)', status: 'CRITICAL' },
    { hour: '01:00 PM', queue: 92, bottleneck: 'QUALITY', status: 'CRITICAL' },
    { hour: '02:00 PM', queue: 48, bottleneck: 'WEIGHMENT (Backup Inspector Deployed)', status: 'MODERATE' },
    { hour: '03:00 PM', queue: 22, bottleneck: 'DOCUMENTATION', status: 'NORMAL' },
  ];

  // Animate replay slider when Play is active
  useEffect(() => {
    if (!isPlayingReplay) return;
    const timer = window.setInterval(() => {
      setReplayHour((prev) => (prev >= 15 ? 9 : prev + 1));
    }, 900);
    return () => window.clearInterval(timer);
  }, [isPlayingReplay]);

  const handleDeployStaff = (stage: string) => {
    if (stage === 'QUALITY') {
      setInspectorCount((prev) => {
        const next = Math.min(prev + 1, 3);
        setActionNotice(`Deployed Quality Inspector (${next}/3 active at ${activeCentre.name}).`);
        return next;
      });
    } else {
      setActionNotice(`Additional support assigned to ${stage} stage at ${activeCentre.name}.`);
    }
    window.setTimeout(() => setActionNotice(''), 4000);
  };

  const handleRunSimulation = async (params: {
    inspectorsChange: number;
    scalesChange: number;
    operatorsChange: number;
    farmerArrivalShiftCount: number;
  }) => {
    try {
      const res = await fetch('/api/simulation/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ centreId: activeCentreId, ...params }),
      });
      if (res.ok) {
        const json = await res.json();
        setSimulationResult(json);
        return;
      }
    } catch {
      // Offline fallback calculation below
    }

    // Fallback instant local estimate
    const baseEta = activeCentre.etaMinutes || 165;
    const inspFactor = Math.max(0.4, 1 - params.inspectorsChange * 0.35);
    const scaleFactor = Math.max(0.6, 1 - params.scalesChange * 0.12);
    const shiftFactor = Math.max(0.5, 1 - params.farmerArrivalShiftCount * 0.015);
    const simEta = Math.max(15, Math.round(baseEta * inspFactor * scaleFactor * shiftFactor));
    const delta = simEta - baseEta;
    const pct = baseEta > 0 ? Math.round(((baseEta - simEta) / baseEta) * 100) : 0;

    setSimulationResult({
      baseline: { etaMinutes: baseEta, bottleneck: activeCentre.bottleneck, throughputPerHour: 7.8, utilizationPercent: activeCentre.capacityPercent },
      simulated: { etaMinutes: simEta, bottleneck: params.inspectorsChange > 0 ? 'WEIGHMENT' : activeCentre.bottleneck, throughputPerHour: Math.round((7.8 / inspFactor) * 10) / 10, utilizationPercent: Math.max(25, Math.round(activeCentre.capacityPercent * inspFactor)) },
      waitDeltaMinutes: delta,
      percentImprovement: pct,
      summary: delta <= 0 ? `Simulation predicts ETA drops from ${baseEta}m to ${simEta}m (${Math.abs(delta)} minutes saved!).` : `Simulation predicts ETA increases by ${delta} minutes (${baseEta}m → ${simEta}m).`,
      recommendedActions: ['Apply changes to clear peak queues faster'],
    });
  };

  return (
    <div className="space-y-6 pb-8">
      {actionNotice && (
        <div className="bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-700 rounded-xl p-3 text-xs text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            {actionNotice}
          </span>
          <button type="button" onClick={() => setActionNotice('')} className="font-bold px-2 cursor-pointer">✕</button>
        </div>
      )}

      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        <div className="bg-white dark:bg-[#131b2e] p-3.5 rounded-xl border border-slate-200 dark:border-[#26334d] shadow-xs">
          <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-semibold">TOTAL CENTRES</span>
          <span className="text-xl font-bold font-mono text-slate-900 dark:text-white">7</span>
        </div>
        <div className="bg-white dark:bg-[#131b2e] p-3.5 rounded-xl border border-slate-200 dark:border-[#26334d] shadow-xs">
          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block font-semibold">ACTIVE</span>
          <span className="text-xl font-bold font-mono text-emerald-700 dark:text-emerald-400">7</span>
        </div>
        <div className="bg-white dark:bg-[#131b2e] p-3.5 rounded-xl border border-slate-200 dark:border-[#26334d] shadow-xs">
          <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-semibold">FARMERS TODAY</span>
          <span className="text-xl font-bold font-mono text-slate-900 dark:text-white">500</span>
        </div>
        <div className="bg-white dark:bg-[#131b2e] p-3.5 rounded-xl border border-slate-200 dark:border-[#26334d] shadow-xs">
          <span className="text-[10px] text-amber-700 dark:text-amber-400 block font-semibold">WAITING QUEUE</span>
          <span className="text-xl font-bold font-mono text-amber-700 dark:text-amber-400">{centresMapData.reduce((s, c) => s + c.queueCount, 0)}</span>
        </div>
        <div className="bg-white dark:bg-[#131b2e] p-3.5 rounded-xl border border-slate-200 dark:border-[#26334d] shadow-xs">
          <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-semibold">SELECTED ETA</span>
          <span className="text-xl font-bold font-mono text-slate-900 dark:text-white">{activeCentre.etaMinutes}m</span>
        </div>
        <div className="bg-white dark:bg-[#131b2e] p-3.5 rounded-xl border border-slate-200 dark:border-[#26334d] shadow-xs">
          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block font-semibold">PROCURED LOAD</span>
          <span className="text-xl font-bold font-mono text-emerald-700 dark:text-emerald-400">12,450 qtl</span>
        </div>
        <div className="bg-red-50 dark:bg-red-950/30 p-3.5 rounded-xl border border-red-200 dark:border-red-900/60 col-span-2 sm:col-span-1 shadow-xs">
          <span className="text-[10px] text-red-700 dark:text-red-400 block font-semibold">CONGESTED</span>
          <span className="text-xl font-bold font-mono text-red-700 dark:text-red-400">
            {centresMapData.filter((c) => c.status === 'HIGH_LOAD' || c.status === 'CRITICAL').length} Centre
          </span>
        </div>
      </div>

      <DistrictMap
        centres={centresMapData}
        onSelectCentre={(id) => {
          setActiveCentreId(id);
          const found = centresMapData.find((c) => c.id === id);
          if (found) {
            setActionNotice(`Viewing live metrics for ${found.name} (${found.code}).`);
            if (onSelectCentreForOperations) {
              onSelectCentreForOperations(found.name);
            }
          }
        }}
      />

      <BottleneckRadar
        primaryBottleneck={bottleneckData.primaryBottleneck}
        impactMinutes={bottleneckData.impactMinutes}
        recommendedAction={bottleneckData.recommendedAction}
        stages={bottleneckData.stages}
        onDeployStaff={handleDeployStaff}
      />

      <DigitalTwin2D
        centreName={activeCentre.name}
        activeToken="A124"
        qualityInspectorOnline={true}
        weighbridgeOnline={true}
        stageQueues={{ AUTHENTICATION: 4, QUALITY: qualityQueue, WEIGHMENT: 4, DOCUMENTATION: 8, LOADING: 2 }}
      />

      <SimulationLab
        centreName={activeCentre.name}
        onRunSimulation={handleRunSimulation}
        simulationResult={simulationResult}
      />

      <div className="bg-white dark:bg-[#131b2e] rounded-2xl p-5 border border-slate-200 dark:border-[#26334d] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-[#26334d]">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 font-mono">
              <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              HISTORICAL DIGITAL TWIN REPLAY
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Scrub or press Play to see morning bottleneck formation and queue recovery
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPlayingReplay((p) => !p)}
              className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3.5 py-1.5 rounded-lg shadow-xs cursor-pointer transition-all"
            >
              {isPlayingReplay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlayingReplay ? 'Pause Replay' : 'Play Replay'}
            </button>
          </div>
        </div>

        <div className="bg-slate-50 dark:bg-[#0b0f19] p-4 rounded-xl border border-slate-200 dark:border-[#26334d] space-y-3">
          <div className="flex items-center justify-between font-mono text-xs text-slate-600 dark:text-slate-300">
            <span>09:00 AM</span>
            <span className="text-amber-700 dark:text-amber-400 font-bold">
              Current Replay Frame: {replayTimeline[replayHour - 9]?.hour || '12:00 PM'}
            </span>
            <span>03:00 PM</span>
          </div>

          <input
            type="range"
            min="9"
            max="15"
            value={replayHour}
            onChange={(e) => {
              setIsPlayingReplay(false);
              setReplayHour(parseInt(e.target.value, 10));
            }}
            className="w-full accent-emerald-600 cursor-pointer"
          />

          <div className="bg-white dark:bg-[#131b2e] p-3 rounded-lg border border-slate-200 dark:border-[#26334d] flex items-center justify-between text-xs shadow-2xs">
            <span className="text-slate-700 dark:text-slate-300">
              Queue snapshot: <strong className="text-slate-900 dark:text-white font-mono">{replayTimeline[replayHour - 9]?.queue} farmers</strong>
            </span>
            <span className="text-amber-700 dark:text-amber-400 font-mono">
              Bottleneck: <strong>{replayTimeline[replayHour - 9]?.bottleneck}</strong>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
