export interface SimulationInput {
  centreId: string;
  inspectorsChange: number; // e.g. +1, -1
  scalesChange: number;     // e.g. +1, -1
  operatorsChange: number;  // e.g. +1, -1
  farmerArrivalShiftCount: number; // e.g. move 10 farmers to another centre
}

export interface SimulationResult {
  centreId: string;
  baseline: {
    etaMinutes: number;
    bottleneck: string;
    throughputPerHour: number;
    utilizationPercent: number;
  };
  simulated: {
    etaMinutes: number;
    bottleneck: string;
    throughputPerHour: number;
    utilizationPercent: number;
  };
  waitDeltaMinutes: number; // Negative means reduced wait time
  percentImprovement: number;
  summary: string;
  recommendedActions: string[];
}

export class SimulationEngine {
  /**
   * Evaluates operational changes in real-time
   */
  static runWhatIfSimulation(
    currentQueueCount: number,
    currentWorkloadUnits: number,
    baseResources: {
      inspectors: number;
      scales: number;
      operators: number;
    },
    input: SimulationInput
  ): SimulationResult {
    // Baseline calculations
    const baseInspectors = Math.max(baseResources.inspectors, 1);
    const baseScales = Math.max(baseResources.scales, 1);
    const baseOperators = Math.max(baseResources.operators, 1);

    // Throughput per hour (Quality is 12 mins per unit, Weighment is 8 mins per unit, Auth is 3 mins)
    const baseQualityRate = (baseInspectors * 60) / 12;
    const baseWeighRate = (baseScales * 60) / 8;
    const baseAuthRate = (baseOperators * 60) / 3;

    const baseThroughput = Math.min(baseQualityRate, baseWeighRate, baseAuthRate);
    const baseEtaMinutes = Math.round((currentWorkloadUnits / Math.max(baseThroughput, 1)) * 60);

    let baseBottleneck = 'QUALITY';
    if (baseWeighRate < baseQualityRate && baseWeighRate < baseAuthRate) baseBottleneck = 'WEIGHMENT';
    if (baseAuthRate < baseQualityRate && baseAuthRate < baseWeighRate) baseBottleneck = 'AUTHENTICATION';

    // Simulated calculations
    const simInspectors = Math.max(baseInspectors + input.inspectorsChange, 1);
    const simScales = Math.max(baseScales + input.scalesChange, 1);
    const simOperators = Math.max(baseOperators + input.operatorsChange, 1);
    const simWorkload = Math.max(currentWorkloadUnits - (input.farmerArrivalShiftCount * 1.5), 1);

    const simQualityRate = (simInspectors * 60) / 12;
    const simWeighRate = (simScales * 60) / 8;
    const simAuthRate = (simOperators * 60) / 3;

    const simThroughput = Math.min(simQualityRate, simWeighRate, simAuthRate);
    const simEtaMinutes = Math.round((simWorkload / Math.max(simThroughput, 1)) * 60);

    let simBottleneck = 'QUALITY';
    if (simWeighRate < simQualityRate && simWeighRate < simAuthRate) simBottleneck = 'WEIGHMENT';
    if (simAuthRate < simQualityRate && simAuthRate < simWeighRate) simBottleneck = 'AUTHENTICATION';

    const waitDeltaMinutes = simEtaMinutes - baseEtaMinutes;
    const percentImprovement = baseEtaMinutes > 0 ? Math.round(((baseEtaMinutes - simEtaMinutes) / baseEtaMinutes) * 100) : 0;

    const recommendedActions: string[] = [];
    if (simEtaMinutes < baseEtaMinutes) {
      recommendedActions.push(`Deploy ${input.inspectorsChange > 0 ? `+${input.inspectorsChange} inspector(s)` : ''} to save ${Math.abs(waitDeltaMinutes)} minutes.`);
    }
    if (input.farmerArrivalShiftCount > 0) {
      recommendedActions.push(`Shift ${input.farmerArrivalShiftCount} bookings to neighboring Centre B to relieve congestion.`);
    }

    return {
      centreId: input.centreId,
      baseline: {
        etaMinutes: baseEtaMinutes,
        bottleneck: baseBottleneck,
        throughputPerHour: Math.round(baseThroughput * 10) / 10,
        utilizationPercent: Math.min(Math.round((currentQueueCount / 40) * 100), 98),
      },
      simulated: {
        etaMinutes: simEtaMinutes,
        bottleneck: simBottleneck,
        throughputPerHour: Math.round(simThroughput * 10) / 10,
        utilizationPercent: Math.min(Math.round(((currentQueueCount - input.farmerArrivalShiftCount) / 40) * 100), 98),
      },
      waitDeltaMinutes,
      percentImprovement: Math.max(percentImprovement, 0),
      summary: waitDeltaMinutes < 0
        ? `Simulation predicts ETA drops from ${baseEtaMinutes}m to ${simEtaMinutes}m (${Math.abs(waitDeltaMinutes)} minutes saved!).`
        : `Operational adjustment completed. Expected ETA: ${simEtaMinutes}m.`,
      recommendedActions,
    };
  }
}
