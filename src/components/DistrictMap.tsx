import React, { useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, ArrowRight } from 'lucide-react';

const createCustomIcon = (status: string) => {
  let color = '#10b981';
  if (status === 'HIGH_LOAD' || status === 'CRITICAL') color = '#ef4444';
  else if (status === 'MODERATE') color = '#f59e0b';

  const svgIcon = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}" width="32" height="32">
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
    </svg>
  `;

  return L.divIcon({
    html: svgIcon,
    className: 'custom-map-marker',
    iconSize: [32, 32],
    iconAnchor: [16, 32],
  });
};

interface CentreMapData {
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
}

interface DistrictMapProps {
  centres: CentreMapData[];
  onSelectCentre: (centreId: string) => void;
}

export const DistrictMap: React.FC<DistrictMapProps> = ({ centres, onSelectCentre }) => {
  const [selectedCentre, setSelectedCentre] = useState<CentreMapData | null>(centres[0] || null);

  const defaultLat = 16.764;
  const defaultLng = 76.840;

  return (
    <div className="bg-white dark:bg-[#131b2e] rounded-2xl p-5 border border-slate-200 dark:border-[#26334d] shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-[#26334d]">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 font-mono">
            <MapPin className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            DISTRICT PROCUREMENT CONGESTION HEATMAP
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">Real-time geographical load monitoring across 20 Karnataka Procurement Centres</p>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono text-slate-700 dark:text-slate-300">
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Normal</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Moderate</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" /> Congested</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        <div className="lg:col-span-2 h-[420px] rounded-xl overflow-hidden border border-slate-300 dark:border-[#26334d] shadow-inner z-10">
          <MapContainer center={[defaultLat, defaultLng]} zoom={9} style={{ height: '100%', width: '100%' }}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {centres.map((c) => (
              <Marker
                key={c.id}
                position={[c.latitude, c.longitude]}
                icon={createCustomIcon(c.status)}
                eventHandlers={{
                  click: () => {
                    setSelectedCentre(c);
                    onSelectCentre(c.id);
                  }
                }}
              >
                <Popup>
                  <div className="p-1 font-sans">
                    <strong className="text-sm text-slate-900 block font-bold">{c.name} ({c.code})</strong>
                    <div className="text-xs text-slate-700 mt-1">
                      Queue: <strong>{c.queueCount} farmers</strong> | ETA: <strong>{c.etaMinutes}m</strong>
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>

        {selectedCentre ? (
          <div className="bg-slate-50 dark:bg-[#0b0f19] rounded-xl p-4 border border-slate-200 dark:border-[#26334d] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-mono font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-300 dark:border-emerald-800">
                  {selectedCentre.code}
                </span>
                <span className={`text-xs font-bold font-mono px-2 py-0.5 rounded ${
                  selectedCentre.status === 'HIGH_LOAD' || selectedCentre.status === 'CRITICAL'
                    ? 'bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-400 border border-red-300 dark:border-red-800 animate-pulse'
                    : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800'
                }`}>
                  {selectedCentre.status}
                </span>
              </div>

              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">{selectedCentre.name}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">{selectedCentre.district} District, Karnataka</p>

              <div className="grid grid-cols-2 gap-2 mb-4">
                <div className="bg-white dark:bg-[#131b2e] p-2.5 rounded-lg border border-slate-200 dark:border-[#26334d] shadow-2xs">
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-semibold">LIVE QUEUE</span>
                  <span className="text-xl font-bold font-mono text-slate-900 dark:text-white">{selectedCentre.queueCount}</span>
                </div>

                <div className="bg-white dark:bg-[#131b2e] p-2.5 rounded-lg border border-slate-200 dark:border-[#26334d] shadow-2xs">
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-semibold">ESTIMATED ETA</span>
                  <span className="text-xl font-bold font-mono text-slate-900 dark:text-white">{selectedCentre.etaMinutes}m</span>
                </div>
              </div>

              <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 rounded-lg p-3 mb-3">
                <span className="text-[11px] text-red-800 dark:text-red-300 block font-semibold">BOTTLENECK DETECTED:</span>
                <span className="text-xs font-bold font-mono text-red-900 dark:text-white uppercase">{selectedCentre.bottleneck} STAGE</span>
              </div>

              <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-lg p-3 text-xs text-emerald-900 dark:text-emerald-200">
                <span className="text-emerald-800 dark:text-emerald-400 font-bold block mb-1">Recommended Action:</span>
                {selectedCentre.recommendedAction}
              </div>
            </div>

            <button
              onClick={() => onSelectCentre(selectedCentre.id)}
              className="mt-4 w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2.5 rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              Open Operational Dashboard
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="bg-slate-50 dark:bg-[#0b0f19] rounded-xl p-4 border border-slate-200 dark:border-[#26334d] flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
            Click any marker on the map to inspect live centre metrics.
          </div>
        )}
      </div>
    </div>
  );
};
