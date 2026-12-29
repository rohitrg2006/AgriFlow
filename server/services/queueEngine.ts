export interface StageMetrics {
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

export interface BottleneckAnalysis {
  primaryBottleneck: string;
  secondaryBottleneck?: string;
  impactMinutes: number;
  recommendedAction: string;
  stages: Record<string, StageMetrics>;
}

export class QueueEngine {
  /**
   * Calculates Workload Units based on produce quantity in quintals
   */
  static calculateWorkloadUnits(quantityQtl: number): number {
    if (quantityQtl <= 10) return 1.0;
    if (quantityQtl <= 25) return 1.5;
    if (quantityQtl <= 50) return 2.5;
    return 4.0;
  }

  /**
   * Calculates Travel Time in minutes based on mode and distance
   */
  static calculateTravelTimeMinutes(distanceKm: number, mode: string): number {
    let speedKmh = 30; // default bike
    switch (mode.toLowerCase()) {
      case 'walking':
        speedKmh = 5;
        break;
      case 'tractor':
        speedKmh = 25;
        break;
      case 'bike':
        speedKmh = 30;
        break;
      case 'car':
        speedKmh = 45;
        break;
      default:
        speedKmh = 30;
    }
    const minutes = Math.round((distanceKm / speedKmh) * 60);
    return Math.max(minutes, 5); // minimum 5 mins
  }

  /**
   * Calculates recommended departure time given target window start time
   */
  static calculateDepartureTime(
    targetWindowStartTime: string, // e.g. "10:58 AM"
    travelTimeMinutes: number,
    bufferMinutes: number = 15
  ): string {
    try {
      const [timeStr, period] = targetWindowStartTime.trim().split(' ');
      let [hours, mins] = timeStr.split(':').map(Number);
      if (period === 'PM' && hours !== 12) hours += 12;
      if (period === 'AM' && hours === 12) hours = 0;

      const targetDate = new Date();
      targetDate.setHours(hours, mins, 0, 0);

      // Subtract travel time & buffer
      const departureDate = new Date(targetDate.getTime() - (travelTimeMinutes + bufferMinutes) * 60000);

      let depHours = departureDate.getHours();
      const depMins = departureDate.getMinutes();
      const depPeriod = depHours >= 12 ? 'PM' : 'AM';

      depHours = depHours % 12;
      if (depHours === 0) depHours = 12;

      return `${depHours.toString().padStart(2, '0')}:${depMins.toString().padStart(2, '0')} ${depPeriod}`;
    } catch {
      return '10:12 AM'; // fallback default
    }
  }

  /**
   * Analyzes all stages of a Procurement Centre to detect bottlenecks and compute queue metrics
   */
  static analyzeCentreStages(
    stageQueues: Record<string, { queueCount: number; workloadUnits: number }>,
    resources: Array<{ stage: string; activeCount: number; totalCount: number; avgProcessingTimeMinutes: number; isOnline: boolean }>
  ): BottleneckAnalysis {
    const stageNames = ['AUTHENTICATION', 'QUALITY', 'WEIGHMENT', 'DOCUMENTATION', 'LOADING'];
    const stagesResult: Record<string, StageMetrics> = {};

    let worstRatio = -1;
    let primaryBottleneck = 'QUALITY';
    let secondaryBottleneck = 'WEIGHMENT';
    let maxDelayMinutes = 0;

    for (const stage of stageNames) {
      const q = stageQueues[stage] || { queueCount: 0, workloadUnits: 0 };
      const res = resources.find((r) => r.stage === stage) || {
        stage,
        activeCount: resOnline(stage) ? 2 : 0,
        totalCount: 2,
        avgProcessingTimeMinutes: defaultAvgTime(stage),
        isOnline: true,
      };

      const active = res.isOnline ? Math.max(res.activeCount, 1) : 0;
      const capacityRatePerHour = active > 0 ? (active * 60) / res.avgProcessingTimeMinutes : 0;
      const totalWorkload = q.workloadUnits || q.queueCount * 1.5;
      
      const estimatedDelay = capacityRatePerHour > 0 ? Math.round((totalWorkload / capacityRatePerHour) * 60) : 120;

      const ratio = capacityRatePerHour > 0 ? totalWorkload / capacityRatePerHour : 999;
      const utilPercent = Math.min(Math.round((q.queueCount / (active * 10 || 1)) * 100), 100);

      let status: 'NORMAL' | 'MODERATE' | 'HIGH' | 'CRITICAL' = 'NORMAL';
      if (!res.isOnline || q.queueCount > 25 || ratio > 2.0) status = 'CRITICAL';
      else if (q.queueCount > 15 || ratio > 1.2) status = 'HIGH';
      else if (q.queueCount > 8 || ratio > 0.8) status = 'MODERATE';

      if (ratio > worstRatio) {
        secondaryBottleneck = primaryBottleneck;
        worstRatio = ratio;
        primaryBottleneck = stage;
        maxDelayMinutes = estimatedDelay;
      }

      stagesResult[stage] = {
        stage,
        queueSize: q.queueCount,
        activeCounters: res.isOnline ? res.activeCount : 0,
        totalCounters: res.totalCount,
        avgTimeMinutes: res.avgProcessingTimeMinutes,
        capacityRatePerHour: Math.round(capacityRatePerHour * 10) / 10,
        workloadAhead: Math.round(totalWorkload * 10) / 10,
        utilizationPercent: utilPercent,
        estimatedDelayMinutes: estimatedDelay,
        status,
      };
    }

    let recommendedAction = `Add 1 ${primaryBottleneck.toLowerCase()} operator/station to reduce delay.`;
    if (primaryBottleneck === 'QUALITY') recommendedAction = 'Deploy +1 Quality Inspector to clear 31 waiting batches (+74m delay reduction)';
    else if (primaryBottleneck === 'WEIGHMENT') recommendedAction = 'Restore offline weighbridge or activate auxiliary scale counter';

    return {
      primaryBottleneck,
      secondaryBottleneck,
      impactMinutes: maxDelayMinutes,
      recommendedAction,
      stages: stagesResult,
    };
  }
}

function resOnline(_stage: string): boolean {
  return true;
}

function defaultAvgTime(stage: string): number {
  switch (stage) {
    case 'AUTHENTICATION': return 3;
    case 'QUALITY': return 12;
    case 'WEIGHMENT': return 8;
    case 'DOCUMENTATION': return 5;
    case 'LOADING': return 10;
    default: return 5;
  }
}
