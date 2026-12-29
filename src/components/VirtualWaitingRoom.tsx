import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Clock,
  Navigation,
  Bike,
  Car,
  Truck,
  Footprints,
  BellRing,
  CheckCircle2,
  FileText,
  User,
  Building
} from 'lucide-react';

interface VirtualWaitingRoomProps {
  tokenNumber: string;
  centreName: string;
  queuePosition: number;
  totalWaiting: number;
  estimatedWaitMinutes: number;
  recommendedDeparture: string;
  processingWindow: string;
  travelMode: string;
  onTravelModeChange: (mode: string) => void;
  onViewAcknowledgement?: () => void;
  farmerName?: string;
  farmerId?: string;
  crop?: string;
  quantity?: number;
  status?: string;
  paymentStatus?: string;
}

export const VirtualWaitingRoom: React.FC<VirtualWaitingRoomProps> = ({
  tokenNumber = 'A124',
  centreName = 'Kembhavi Procurement Centre',
  queuePosition = 7,
  totalWaiting = 46,
  estimatedWaitMinutes = 38,
  recommendedDeparture = '10:12 AM',
  processingWindow = '10:58 AM – 11:20 AM',
  travelMode = 'bike',
  onTravelModeChange,
  onViewAcknowledgement,
  farmerName = 'Ramesh Gowda',
  farmerId = 'FAR-KAR-89210',
  crop = 'Wheat',
  quantity = 35.0,
  status = 'WAITING',
  paymentStatus = 'PAYMENT_PENDING',
}) => {
  const [currentMode, setCurrentMode] = useState(travelMode);

  const travelModes = [
    { id: 'bike', label: 'Motorcycle', icon: Bike, timeMinutes: 25 },
    { id: 'tractor', label: 'Tractor (Trailer)', icon: Truck, timeMinutes: 36 },
    { id: 'car', label: 'Car / Pickup', icon: Car, timeMinutes: 18 },
    { id: 'walking', label: 'Walking', icon: Footprints, timeMinutes: 120 },
  ];

  const handleModeSelect = (id: string) => {
    setCurrentMode(id);
    onTravelModeChange(id);
  };

  return (
    <div className="space-y-4">
      {/* Main Hero Token Card */}
      <div className="bg-white dark:bg-[#131b2e] rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-[#26334d] shadow-md dark:shadow-2xl relative overflow-hidden transition-all">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="w-full md:w-auto text-center md:text-left space-y-2">
            
            {/* Badges Bar */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <span className="bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-xs px-2.5 py-0.5 rounded-lg font-mono font-bold border border-emerald-300 dark:border-emerald-700/50">
                ACTIVE PROCUREMENT TOKEN
              </span>
              <span className="bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-400 text-xs px-2.5 py-0.5 rounded-lg font-mono font-bold border border-amber-300 dark:border-amber-800">
                STATUS: {status}
              </span>
              <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs px-2.5 py-0.5 rounded-lg font-mono border border-slate-200 dark:border-slate-700">
                {paymentStatus}
              </span>
            </div>

            {/* Giant Token Display */}
            <div className="flex flex-col sm:flex-row items-center justify-center md:justify-start gap-3 my-2">
              <h2 className="text-5xl sm:text-6xl font-black text-slate-900 dark:text-white font-mono tracking-tight">
                {tokenNumber}
              </h2>
              <span className="text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
                <Building className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                {centreName}
              </span>
            </div>

            {/* Farmer details chip */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 text-xs text-slate-600 dark:text-slate-400">
              <span className="flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                Farmer: <strong className="text-slate-900 dark:text-white font-medium">{farmerName}</strong> ({farmerId})
              </span>
              <span>•</span>
              <span>
                Produce: <strong className="text-slate-900 dark:text-white">{crop}</strong> ({quantity} qtl)
              </span>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Current Position in Ingress Queue: <strong className="text-emerald-700 dark:text-white font-mono text-sm">#{queuePosition}</strong> of {totalWaiting} registered farmers
            </p>

            {onViewAcknowledgement && (
              <div className="pt-2">
                <button
                  onClick={onViewAcknowledgement}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:text-emerald-800 dark:hover:text-white bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 px-3.5 py-1.5 rounded-xl border border-emerald-300 dark:border-emerald-800 transition-all cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  View & Print Official Acknowledgement Slip (A4)
                </button>
              </div>
            )}
          </div>

          {/* QR Code Pass Box */}
          <div className="bg-white p-3.5 rounded-2xl shadow-md dark:shadow-xl border-2 border-slate-300 dark:border-slate-400 shrink-0 text-center">
            <QRCodeSVG value={`AGRIFLOW-TOKEN-${tokenNumber}`} size={118} level="H" />
            <p className="text-[11px] text-slate-900 font-mono font-bold mt-1.5">
              TOKEN {tokenNumber}
            </p>
            <span className="text-[9px] text-slate-500 font-mono block">
              Scan at Mandi Gate
            </span>
          </div>
        </div>

        {/* 3 Metric Cards */}
        <div className="mt-6 pt-5 border-t border-slate-200 dark:border-[#26334d] grid grid-cols-1 sm:grid-cols-3 gap-3">
          
          <div className="bg-amber-50/70 dark:bg-[#0b0f19] rounded-2xl p-3.5 border border-amber-200 dark:border-amber-800/60 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/80 border border-amber-300 dark:border-amber-700/60 flex items-center justify-center text-amber-700 dark:text-amber-400 shrink-0">
              <Navigation className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <span className="text-[11px] text-amber-800 dark:text-amber-300 font-medium">Leave-Home Departure</span>
              <p className="text-lg font-bold font-mono text-slate-900 dark:text-white">{recommendedDeparture}</p>
              <span className="text-[10px] text-amber-700 dark:text-amber-400/80 font-mono">Avoid physical waiting</span>
            </div>
          </div>

          <div className="bg-emerald-50/70 dark:bg-[#0b0f19] rounded-2xl p-3.5 border border-emerald-200 dark:border-emerald-800/60 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 flex items-center justify-center text-emerald-700 dark:text-emerald-400 shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-emerald-800 dark:text-emerald-300 font-medium">Estimated Wait Time</span>
              <p className="text-lg font-bold font-mono text-slate-900 dark:text-white">~{estimatedWaitMinutes} mins</p>
              <span className="text-[10px] text-emerald-700 dark:text-emerald-400/80 font-mono">Discharge: 8.2 farmers/hr</span>
            </div>
          </div>

          <div className="bg-sky-50/70 dark:bg-[#0b0f19] rounded-2xl p-3.5 border border-sky-200 dark:border-sky-800/60 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-100 dark:bg-sky-950/60 border border-sky-300 dark:border-sky-800 flex items-center justify-center text-sky-700 dark:text-sky-400 shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-sky-800 dark:text-sky-300 font-medium">Target Processing Window</span>
              <p className="text-sm font-bold font-mono text-slate-900 dark:text-white">{processingWindow}</p>
              <span className="text-[10px] text-sky-700 dark:text-sky-400/80 font-mono">Guaranteed slot window</span>
            </div>
          </div>
        </div>
      </div>

      {/* Transport Mode & Departure Recalculator */}
      <div className="bg-white dark:bg-[#131b2e] rounded-2xl p-4 border border-slate-200 dark:border-[#26334d] shadow-xs">
        <h3 className="text-xs font-bold text-slate-900 dark:text-white mb-2.5 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Navigation className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            TRANSPORT MODE & LEAVE-HOME CALCULATOR
          </span>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 font-normal">
            Distance to Mandi: ~18 km
          </span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {travelModes.map((mode) => {
            const Icon = mode.icon;
            const isSelected = currentMode === mode.id;

            return (
              <button
                key={mode.id}
                onClick={() => handleModeSelect(mode.id)}
                className={`p-3 rounded-xl border flex flex-col items-center justify-center text-center transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-50 dark:bg-emerald-600/30 border-emerald-500 text-emerald-900 dark:text-white shadow-xs ring-1 ring-emerald-500'
                    : 'bg-slate-50 dark:bg-[#0b0f19] border-slate-200 dark:border-[#26334d] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1a243d]'
                }`}
              >
                <Icon className={`w-5 h-5 mb-1 ${isSelected ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-400'}`} />
                <span className="text-xs font-semibold">{mode.label}</span>
                <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400/80 mt-0.5">~{mode.timeMinutes}m travel</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Advisory Alert Banner */}
      <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/60 rounded-2xl p-4 flex items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3">
          <BellRing className="w-5 h-5 text-amber-600 dark:text-amber-400 animate-bounce shrink-0" />
          <div>
            <h4 className="text-xs font-bold text-amber-900 dark:text-amber-300">VIRTUAL QUEUE INTELLIGENCE ACTIVE</h4>
            <p className="text-[11px] text-amber-800 dark:text-amber-200/80 mt-0.5">
              You do not need to wait physically under the sun at the mandi yard. We will dispatch an automated SMS alert when queue position reaches 3.
            </p>
          </div>
        </div>
        <span className="text-xs font-mono font-bold bg-amber-100 dark:bg-amber-900 text-amber-900 dark:text-amber-200 px-3 py-1 rounded-xl border border-amber-300 dark:border-amber-800 shrink-0">
          SMS ALERT: ACTIVE
        </span>
      </div>
    </div>
  );
};
