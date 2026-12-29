import React, { useState } from 'react';
import {
  UserCheck,
  ShieldCheck,
  Scale,
  QrCode,
  Wifi,
  WifiOff,
  Search,
  CheckCircle2,
  AlertCircle,
  Phone,
  Clock,
  FileText,
  RefreshCw,
  TrendingUp,
  Sparkles,
  MapPin,
  Zap,
  List
} from 'lucide-react';
import { TokenScannerModal } from '../components/TokenScannerModal';
import { ProcurementReceipt } from '../components/ProcurementReceipt';
import { DistrictDashboard } from './DistrictDashboard';
import { DemoControlPanel } from './DemoControlPanel';

interface QueueItem {
  token: string;
  farmer: string;
  phone?: string;
  aadhaar?: string;
  crop: string;
  qtl: number;
  stage: 'AUTHENTICATION' | 'QUALITY' | 'WEIGHMENT' | 'DOCUMENTATION' | 'COMPLETED';
  status: 'PENDING' | 'WAITING' | 'ARRIVED' | 'CALLED' | 'VERIFIED' | 'PROCESSING' | 'QUALITY_CHECK' | 'COMPLETED';
  wait: string;
  slot?: string;
  paymentStatus?: 'PENDING' | 'PROCESSING' | 'SUCCESS';
  timestamp?: string;
}

interface PendingOfflineAction {
  tokenNumber: string;
  status: string;
  stage?: string;
  stageData?: Record<string, unknown>;
}

interface ScanLog {
  id: string;
  token: string;
  farmer: string;
  action: string;
  timestamp: string;
  status: 'SUCCESS' | 'WARNING';
}

interface OperatorDashboardProps {
  operatorName?: string;
  externalToken?: string;
}

export const OperatorDashboard: React.FC<OperatorDashboardProps> = ({
  operatorName = 'Suresh Patil (Operator)',
  externalToken,
}) => {
  const [activeWorkspace, setActiveWorkspace] = useState<'OPERATIONS' | 'QUEUE' | 'CENTRES' | 'DEMO'>('OPERATIONS');
  const [activeCentreName, setActiveCentreName] = useState('KEMBHAVI PROCUREMENT CENTRE (CENTRE-07)');
  const [isOffline, setIsOffline] = useState(false);
  const [pendingQueue, setPendingQueue] = useState<PendingOfflineAction[]>([]);
  const pendingSync = pendingQueue.length;

  // Scanner Modal state
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  // Search input state
  const [tokenInput, setTokenInput] = useState(externalToken || 'A124');
  const [prevExternalToken, setPrevExternalToken] = useState(externalToken);
  if (externalToken && externalToken !== prevExternalToken) {
    setPrevExternalToken(externalToken);
    setTokenInput(externalToken);
  }
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  // Selected Booking state for processing
  const [selectedBooking, setSelectedBooking] = useState<QueueItem | null>({
    token: 'A124',
    farmer: 'Ramesh Gowda',
    phone: '+91 98450 12345',
    aadhaar: 'XXXX-XXXX-4321',
    crop: 'Wheat (Sharbati A-Grade)',
    qtl: 35.0,
    stage: 'QUALITY',
    status: 'WAITING',
    wait: '14 min',
    slot: '10:30 AM - 11:30 AM',
    paymentStatus: 'PENDING'
  });

  // Action status message
  const [actionSuccess, setActionSuccess] = useState('');

  // Inspection Modals
  const [activeModal, setActiveModal] = useState<'QUALITY' | 'WEIGH' | 'ACK' | null>(null);

  // Quality Inspection form
  const [moisture, setMoisture] = useState('12.5');
  const [foreignMatter, setForeignMatter] = useState('1.2');
  const [damagedGrains, setDamagedGrains] = useState('1.5');

  // Weighbridge scale form
  const [grossWeight, setGrossWeight] = useState('42.5');
  const [tareWeight, setTareWeight] = useState('7.5');
  const [ratePerQtl, setRatePerQtl] = useState('2275');
  const [deductions, setDeductions] = useState('0');
  const [isWeighConfirmOpen, setIsWeighConfirmOpen] = useState(false);
  const [issuedReceiptNumber, setIssuedReceiptNumber] = useState('');

  // Queue table filter
  const [queueFilter, setQueueFilter] = useState<'ALL' | 'WAITING' | 'QUALITY' | 'WEIGHMENT' | 'COMPLETED'>('ALL');

  // Live station processing queue
  const [queue, setQueue] = useState<QueueItem[]>([
    { token: 'A124', farmer: 'Ramesh Gowda', phone: '+91 98450 12345', aadhaar: 'XXXX-XXXX-4321', crop: 'Wheat (Sharbati A-Grade)', qtl: 35.0, stage: 'QUALITY', wait: '14 min', status: 'WAITING', slot: '10:30 AM - 11:30 AM', paymentStatus: 'PENDING' },
    { token: 'A121', farmer: 'Basavaraj Patil', phone: '+91 98451 23456', aadhaar: 'XXXX-XXXX-8910', crop: 'Paddy (Grade A)', qtl: 18.0, stage: 'AUTHENTICATION', wait: '8 min', status: 'VERIFIED', slot: '09:30 AM - 10:30 AM', paymentStatus: 'PENDING' },
    { token: 'A122', farmer: 'Chennappa Y', phone: '+91 98452 34567', aadhaar: 'XXXX-XXXX-1122', crop: 'Organic Soybean', qtl: 25.0, stage: 'WEIGHMENT', wait: '22 min', status: 'PROCESSING', slot: '11:00 AM - 12:00 PM', paymentStatus: 'PENDING' },
    { token: 'A123', farmer: 'Siddappa K', phone: '+91 98453 45678', aadhaar: 'XXXX-XXXX-3344', crop: 'Wheat (Durum)', qtl: 10.0, stage: 'WEIGHMENT', wait: '5 min', status: 'PROCESSING', slot: '11:30 AM - 12:30 PM', paymentStatus: 'PENDING' },
    { token: 'A125', farmer: 'Mallikarjun Hiremath', phone: '+91 98454 56789', aadhaar: 'XXXX-XXXX-5566', crop: 'Cotton (Bunny)', qtl: 42.0, stage: 'COMPLETED', wait: '0 min', status: 'COMPLETED', slot: '08:30 AM - 09:30 AM', paymentStatus: 'SUCCESS' },
  ]);

  // Recent scans activity log
  const [recentScans, setRecentScans] = useState<ScanLog[]>([
    { id: '1', token: 'A124', farmer: 'Ramesh Gowda', action: 'Token scanned & arrived at counter', timestamp: 'Just now', status: 'SUCCESS' },
    { id: '2', token: 'A121', farmer: 'Basavaraj Patil', action: 'Aadhaar e-KYC authenticated', timestamp: '8 min ago', status: 'SUCCESS' },
    { id: '3', token: 'A125', farmer: 'Mallikarjun Hiremath', action: 'Direct Benefit Transfer ₹95,340 initiated', timestamp: '34 min ago', status: 'SUCCESS' }
  ]);

  // Validate token via API or fallback to local list
  const handleValidateToken = async (tokenToSearch: string) => {
    const cleanToken = tokenToSearch.trim().toUpperCase();
    if (!cleanToken) return;

    setIsSearching(true);
    setSearchError('');
    setActionSuccess('');

    try {
      const response = await fetch(`/api/tokens/validate/${encodeURIComponent(cleanToken)}`);
      if (response.ok) {
        const data = await response.json();
        if ((data.isValid || data.valid) && data.booking) {
          const item: QueueItem = {
            token: data.booking.tokenNumber,
            farmer: data.farmer?.name || 'Farmer',
            phone: data.farmer?.phone || '+91 98450 12345',
            aadhaar: data.farmer?.aadhaarMasked || 'XXXX-XXXX-1234',
            crop: data.booking.crop || data.booking.cropType || 'Wheat',
            qtl: data.booking.expectedQuantity || data.booking.quantityQtl || 35,
            stage: data.booking.currentStage || 'QUALITY',
            status: data.booking.status || 'WAITING',
            wait: `${data.booking.estimatedWaitMinutes || 15} min`,
            slot: data.booking.slotTime || '10:30 AM - 11:30 AM',
            paymentStatus: data.booking.paymentStatus || 'PENDING'
          };
          setSelectedBooking(item);
          // Prepend to recent scans if not duplicate
          setRecentScans((prev) => [
            {
              id: Date.now().toString(),
              token: cleanToken,
              farmer: item.farmer,
              action: 'Token validated via Central Registry',
              timestamp: 'Just now',
              status: 'SUCCESS'
            },
            ...prev.slice(0, 7)
          ]);
          return;
        }
      }

      // Fallback search in local queue
      const foundInQueue = queue.find((q) => q.token.toUpperCase() === cleanToken);
      if (foundInQueue) {
        setSelectedBooking(foundInQueue);
      } else {
        setSearchError(`Token "${cleanToken}" not found in current operational registry.`);
      }
    } catch {
      // Local fallback
      const foundInQueue = queue.find((q) => q.token.toUpperCase() === cleanToken);
      if (foundInQueue) {
        setSelectedBooking(foundInQueue);
      } else {
        setSearchError(`Could not reach verification server. Token "${cleanToken}" not in local cache.`);
      }
    } finally {
      setIsSearching(false);
    }
  };

  // Push status update to server (or queue locally when offline)
  const updateTokenStatusOnServer = async (
    tokenNumber: string,
    newStatus: string,
    newStage?: string,
    stageData?: Record<string, unknown>
  ) => {
    if (isOffline) {
      setPendingQueue((prev) => [...prev, { tokenNumber, status: newStatus, stage: newStage, stageData }]);
      return true;
    }

    try {
      const res = await fetch('/api/tokens/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tokenNumber,
          status: newStatus,
          stage: newStage,
          stageData,
          stationId: 'STA-KEM-01',
          operatorId: 'OPR-8921'
        })
      });
      return res.ok;
    } catch {
      setPendingQueue((prev) => [...prev, { tokenNumber, status: newStatus, stage: newStage, stageData }]);
      return false;
    }
  };

  // Flush queued offline actions
  const handleSyncOfflineQueue = async () => {
    if (pendingQueue.length === 0) return;
    const toSync = [...pendingQueue];
    let syncedCount = 0;
    for (const item of toSync) {
      try {
        const res = await fetch('/api/tokens/update-status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...item, stationId: 'STA-KEM-01', operatorId: 'OPR-8921' }),
        });
        if (res.ok) syncedCount++;
      } catch {
        // leave unsynced
      }
    }
    setPendingQueue((prev) => prev.slice(syncedCount));
    setIsOffline(false);
    setActionSuccess(`Synced ${syncedCount} offline update${syncedCount === 1 ? '' : 's'} to central server.`);
  };

  // Station Action: Mark Arrived (matches backend SMS trigger 'ARRIVED')
  const handleMarkArrived = async () => {
    if (!selectedBooking) return;
    const token = selectedBooking.token;
    await updateTokenStatusOnServer(token, 'ARRIVED', 'AUTHENTICATION');

    setQueue((prev) =>
      prev.map((q) => (q.token === token ? { ...q, status: 'ARRIVED', stage: 'AUTHENTICATION' } : q))
    );
    setSelectedBooking((prev) => (prev ? { ...prev, status: 'ARRIVED', stage: 'AUTHENTICATION' } : null));

    setRecentScans((prev) => [
      {
        id: Date.now().toString(),
        token,
        farmer: selectedBooking.farmer,
        action: 'Marked ARRIVED in waiting queue',
        timestamp: 'Just now',
        status: 'SUCCESS'
      },
      ...prev.slice(0, 7)
    ]);
    setActionSuccess(`Token ${token} confirmed ARRIVED. Farmer notified via SMS.`);
  };

  // Station Action: Call Farmer (matches backend SMS trigger 'CALLED' & Farmer timeline)
  const handleCallFarmer = async () => {
    if (!selectedBooking) return;
    const token = selectedBooking.token;
    await updateTokenStatusOnServer(token, 'CALLED', 'QUALITY');

    setQueue((prev) =>
      prev.map((q) => (q.token === token ? { ...q, status: 'CALLED', stage: 'QUALITY' } : q))
    );
    setSelectedBooking((prev) => (prev ? { ...prev, status: 'CALLED', stage: 'QUALITY' } : null));

    setRecentScans((prev) => [
      {
        id: Date.now().toString(),
        token,
        farmer: selectedBooking.farmer,
        action: 'Called to Station Counter 2 (Quality Inspection)',
        timestamp: 'Just now',
        status: 'SUCCESS'
      },
      ...prev.slice(0, 7)
    ]);
    setActionSuccess(`Farmer ${selectedBooking.farmer} (${token}) called to counter!`);
  };

  // Complete Quality Form
  const handleCompleteQuality = async () => {
    if (!selectedBooking) return;
    const token = selectedBooking.token;
    const qualityData = {
      moisture: parseFloat(moisture),
      foreignMatter: parseFloat(foreignMatter),
      damagedGrains: parseFloat(damagedGrains),
      grade: 'Grade-A (Export Quality)',
      approvedBy: 'OPR-8921'
    };

    await updateTokenStatusOnServer(token, 'QUALITY_CHECK', 'WEIGHMENT', qualityData);

    setQueue((prev) =>
      prev.map((q) => (q.token === token ? { ...q, stage: 'WEIGHMENT', status: 'QUALITY_CHECK' } : q))
    );
    setSelectedBooking((prev) => (prev ? { ...prev, stage: 'WEIGHMENT', status: 'QUALITY_CHECK' } : null));

    setRecentScans((prev) => [
      {
        id: Date.now().toString(),
        token,
        farmer: selectedBooking.farmer,
        action: `Quality Grade-A Certified (Moisture: ${moisture}%)`,
        timestamp: 'Just now',
        status: 'SUCCESS'
      },
      ...prev.slice(0, 7)
    ]);
    setActionSuccess(`Quality inspection approved for Token ${token}. Directed to Weighbridge.`);
    setActiveModal(null);
  };

  // Complete Weighment Form & Trigger DBT
  const handleCompleteWeighment = async () => {
    if (!selectedBooking) return;
    const token = selectedBooking.token;
    const netWeight = Math.max(parseFloat(grossWeight || '0') - parseFloat(tareWeight || '0'), 0);
    const rate = parseFloat(ratePerQtl || '2275') || 2275;
    const deduct = parseFloat(deductions || '0') || 0;
    const finalAmt = Math.max(Math.round(netWeight * rate) - deduct, 0);

    let generatedReceipt = `RCP-2026-${token.replace(/\D/g, '') || '89210'}`;

    if (isOffline) {
      setPendingQueue((prev) => [
        ...prev,
        { tokenNumber: token, status: 'COMPLETED', stage: 'COMPLETED' },
      ]);
      setIssuedReceiptNumber(generatedReceipt);
    } else {
      try {
        const res = await fetch('/api/procurement/weigh', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tokenNumber: token,
            grossWeightQtl: parseFloat(grossWeight),
            tareWeightQtl: parseFloat(tareWeight),
            ratePerQtl: rate,
            deductions: deduct,
            moisturePercent: parseFloat(moisture) || 11.8,
          }),
        });

        if (res.ok) {
          const json = await res.json();
          if (json.receiptNumber) {
            generatedReceipt = json.receiptNumber;
            setIssuedReceiptNumber(json.receiptNumber);
          }
        }
      } catch {
        setPendingQueue((prev) => [
          ...prev,
          { tokenNumber: token, status: 'COMPLETED', stage: 'COMPLETED' },
        ]);
        setIssuedReceiptNumber(generatedReceipt);
      }
    }

    setQueue((prev) =>
      prev.map((q) =>
        q.token === token ? { ...q, stage: 'COMPLETED', status: 'COMPLETED', paymentStatus: 'SUCCESS', qtl: netWeight } : q
      )
    );
    setSelectedBooking((prev) =>
      prev ? { ...prev, stage: 'COMPLETED', status: 'COMPLETED', paymentStatus: 'SUCCESS', qtl: netWeight } : null
    );

    setRecentScans((prev) => [
      {
        id: Date.now().toString(),
        token,
        farmer: selectedBooking.farmer,
        action: `Weighment verified ${netWeight} qtl — Receipt ${generatedReceipt} issued & DBT ₹${finalAmt.toLocaleString()} disbursed`,
        timestamp: 'Just now',
        status: 'SUCCESS'
      },
      ...prev.slice(0, 7)
    ]);
    setActionSuccess(`Procurement verified for Token ${token}! Receipt ${generatedReceipt} issued & DBT payout of ₹${finalAmt.toLocaleString()} initiated.`);
    setIsWeighConfirmOpen(false);
    setActiveModal(null);
  };

  // Filtered queue items
  const filteredQueue = queue.filter((item) => {
    if (queueFilter === 'ALL') return true;
    if (queueFilter === 'WAITING') return item.status === 'WAITING' || item.stage === 'AUTHENTICATION';
    if (queueFilter === 'QUALITY') return item.stage === 'QUALITY';
    if (queueFilter === 'WEIGHMENT') return item.stage === 'WEIGHMENT';
    if (queueFilter === 'COMPLETED') return item.status === 'COMPLETED' || item.stage === 'COMPLETED';
    return true;
  });

  return (
    <div className="space-y-6 pb-16">
      {/* Station Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-[#131b2e] p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-[#26334d] shadow-xs">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white font-mono tracking-tight">
              {activeCentreName}
            </h1>
            <span className="text-xs bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 px-2 py-0.5 rounded font-sans font-semibold">
              ALL-IN-ONE OPERATOR
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
            Signed in as <strong>{operatorName}</strong> — scan tokens, manage queue, grade, weigh, view map, and run simulations
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setIsOffline(!isOffline)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              isOffline
                ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                : 'bg-emerald-50 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
            }`}
          >
            {isOffline ? <WifiOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> : <Wifi className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
            {isOffline ? 'OFFLINE MODE (LOCAL)' : 'CENTRAL SYNC ONLINE'}
          </button>

          {pendingSync > 0 && (
            <button
              type="button"
              onClick={handleSyncOfflineQueue}
              className="flex items-center gap-1.5 text-xs font-mono font-bold text-white bg-amber-600 hover:bg-amber-500 px-3 py-1.5 rounded-xl cursor-pointer shadow-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sync Now ({pendingSync})
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsScannerOpen(true)}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <QrCode className="w-4 h-4" />
            Scan QR Token
          </button>
        </div>
      </div>

      {/* Unified Operator Task Tabs */}
      <div className="bg-slate-100 dark:bg-[#0b0f19] p-1.5 rounded-2xl border border-slate-200 dark:border-[#26334d] grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setActiveWorkspace('OPERATIONS')}
          className={`py-2.5 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeWorkspace === 'OPERATIONS'
              ? 'bg-emerald-600 text-white shadow-xs font-bold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <QrCode className="w-3.5 h-3.5" />
          Scan &amp; Process
        </button>

        <button
          type="button"
          onClick={() => setActiveWorkspace('QUEUE')}
          className={`py-2.5 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeWorkspace === 'QUEUE'
              ? 'bg-emerald-600 text-white shadow-xs font-bold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <List className="w-3.5 h-3.5" />
          Live Queue ({queue.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveWorkspace('CENTRES')}
          className={`py-2.5 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeWorkspace === 'CENTRES'
              ? 'bg-amber-600 text-white shadow-xs font-bold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" />
          Centres &amp; Simulator
        </button>

        <button
          type="button"
          onClick={() => setActiveWorkspace('DEMO')}
          className={`py-2.5 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeWorkspace === 'DEMO'
              ? 'bg-amber-600 text-white shadow-xs font-bold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          Demo Controls
        </button>
      </div>

      {/* Embedded All-Tasks Panels */}
      {activeWorkspace === 'CENTRES' && (
        <DistrictDashboard
          onSelectCentreForOperations={(name) => {
            setActiveCentreName(name.toUpperCase());
          }}
        />
      )}

      {activeWorkspace === 'DEMO' && <DemoControlPanel />}

      {/* KPI Stats Overview Cards */}
      {(activeWorkspace === 'OPERATIONS' || activeWorkspace === 'QUEUE') && (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-[#131b2e] p-4 rounded-2xl border border-slate-200 dark:border-[#26334d] shadow-xs">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-semibold mb-1">
            <span>TOTAL FARMERS TODAY</span>
            <UserCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white">62</div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" /> 16 completed batches
          </div>
        </div>

        <div className="bg-white dark:bg-[#131b2e] p-4 rounded-2xl border border-slate-200 dark:border-[#26334d] shadow-xs">
          <div className="flex items-center justify-between text-[11px] text-amber-700 dark:text-amber-400 font-semibold mb-1">
            <span>CURRENTLY WAITING</span>
            <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-amber-700 dark:text-amber-400">46</div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">4 batches at stations</div>
        </div>

        <div className="bg-white dark:bg-[#131b2e] p-4 rounded-2xl border border-slate-200 dark:border-[#26334d] shadow-xs">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-semibold mb-1">
            <span>AVERAGE WAIT TIME</span>
            <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white">38m</div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">Down 76m vs unmanaged</div>
        </div>

        <div className="bg-white dark:bg-[#131b2e] p-4 rounded-2xl border border-slate-200 dark:border-[#26334d] shadow-xs">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-semibold mb-1">
            <span>THROUGHPUT RATE</span>
            <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-400">7.8 / hr</div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Capacity: 9.0 / hr</div>
        </div>
      </div>
      )}

      {/* Action Success Alert */}
      {actionSuccess && (
        <div className="bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-700 rounded-xl p-3.5 text-xs text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span className="font-medium">{actionSuccess}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveModal('ACK')}
              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xs flex items-center gap-1 cursor-pointer transition-all shadow-2xs"
            >
              <FileText className="w-3.5 h-3.5" />
              View Official Receipt {issuedReceiptNumber ? `(${issuedReceiptNumber})` : ''}
            </button>
            <button
              onClick={() => setActionSuccess('')}
              className="text-emerald-700 dark:text-emerald-400 hover:text-emerald-900 dark:hover:text-white font-bold px-1"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Token Verification & Station Processing Card */}
      {activeWorkspace === 'OPERATIONS' && (
      <div className="bg-white dark:bg-[#131b2e] rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-[#26334d] shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-emerald-800/50">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white font-mono flex items-center gap-2">
              <QrCode className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              FARMER TOKEN SCANNER & STATION VALIDATION
            </h2>
            <p className="text-xs text-slate-600 dark:text-emerald-300/80">
              Scan barcode via webcam/device camera or enter Token ID directly
            </p>
          </div>

          <button
            onClick={() => setIsScannerOpen(true)}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <QrCode className="w-4 h-4" />
            Launch Camera Scanner
          </button>
        </div>

        {/* Manual Search & Quick Tokens */}
        <div className="space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleValidateToken(tokenInput);
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-3.5 text-slate-400 dark:text-slate-400" />
              <input
                type="text"
                placeholder="Enter Token ID (e.g., A124, A121, A122, A123)..."
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value.toUpperCase())}
                className="w-full bg-slate-50 dark:bg-[#0b0f19] border border-slate-300 dark:border-[#26334d] rounded-xl pl-9 pr-4 py-2.5 text-sm font-mono font-bold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-all shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
            >
              {isSearching ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              {isSearching ? 'Validating...' : 'Validate Token'}
            </button>
          </form>

          {/* Quick Demo Tokens */}
          <div className="flex items-center gap-2 flex-wrap text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-semibold">Demo Tokens:</span>
            {['A124', 'A121', 'A122', 'A123', 'A125'].map((tk) => (
              <button
                key={tk}
                type="button"
                onClick={() => {
                  setTokenInput(tk);
                  handleValidateToken(tk);
                }}
                className={`px-2.5 py-1 rounded-lg font-mono font-bold border transition-all cursor-pointer ${
                  selectedBooking?.token === tk
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 dark:bg-[#0b0f19] dark:hover:bg-[#1a243d] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#26334d]'
                }`}
              >
                {tk}
              </button>
            ))}
          </div>

          {searchError && (
            <div className="bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800/80 rounded-xl p-3 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
              {searchError}
            </div>
          )}
        </div>

        {/* Verified Token Detail & Station Actions */}
        {selectedBooking && (
          <div className="mt-4 p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-[#0b0f19] border border-slate-200 dark:border-[#26334d] space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-[#26334d]">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white font-mono font-black text-xl flex items-center justify-center shadow-xs">
                  {selectedBooking.token}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {selectedBooking.farmer}
                    </h3>
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                      selectedBooking.status === 'COMPLETED'
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800'
                        : selectedBooking.status === 'WAITING'
                        ? 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800'
                        : 'bg-sky-100 text-sky-800 border-sky-300 dark:bg-sky-950 dark:text-sky-300 dark:border-sky-800'
                    }`}>
                      {selectedBooking.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-emerald-400/80 font-mono">
                    Aadhaar: {selectedBooking.aadhaar} • Contact: {selectedBooking.phone}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveModal('ACK')}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#26334d] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#26334d] transition-all cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  View Acknowledgement Slip
                </button>
              </div>
            </div>

            {/* Consignment Info Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-white dark:bg-[#0b0f19] border border-slate-200 dark:border-[#26334d]">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Crop Type</span>
                <span className="font-bold text-slate-800 dark:text-white font-sans">{selectedBooking.crop}</span>
              </div>
              <div className="p-3 rounded-xl bg-white dark:bg-[#0b0f19] border border-slate-200 dark:border-[#26334d]">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Consignment Load</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">{selectedBooking.qtl} Quintals</span>
              </div>
              <div className="p-3 rounded-xl bg-white dark:bg-[#0b0f19] border border-slate-200 dark:border-[#26334d]">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Current Stage</span>
                <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">{selectedBooking.stage}</span>
              </div>
              <div className="p-3 rounded-xl bg-white dark:bg-[#0b0f19] border border-slate-200 dark:border-[#26334d]">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">DBT Payout Status</span>
                <span className={`font-mono font-bold ${
                  selectedBooking.paymentStatus === 'SUCCESS'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-400'
                }`}>
                  {selectedBooking.paymentStatus || 'PENDING'}
                </span>
              </div>
            </div>

            {/* Operator Station Action Buttons */}
            <div>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-2 font-mono uppercase tracking-wider">
                Authorized Operator Actions for Token {selectedBooking.token}:
              </span>
              <div className="flex flex-wrap gap-2.5">
                <button
                  onClick={handleMarkArrived}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white dark:bg-[#1e293b] border border-slate-300 dark:border-[#26334d] hover:bg-slate-100 dark:hover:bg-[#26334d] text-slate-800 dark:text-white transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <UserCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  Mark Arrived
                </button>

                <button
                  onClick={handleCallFarmer}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white dark:bg-[#1e293b] border border-slate-300 dark:border-[#26334d] hover:bg-slate-100 dark:hover:bg-[#26334d] text-slate-800 dark:text-white transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  Call Farmer
                </button>

                <button
                  onClick={() => setActiveModal('QUALITY')}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Quality Form
                </button>

                <button
                  onClick={() => setActiveModal('WEIGH')}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Scale className="w-3.5 h-3.5" />
                  Digital Scale Weighbridge
                </button>

                <button
                  onClick={() => setIsWeighConfirmOpen(true)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-green-700 hover:bg-green-600 text-white transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Submit Weight & Issue Receipt
                </button>
              </div>
            </div>

            {/* Dedicated Staff Weight Entry Section (Section 7) */}
            <div className="p-4 rounded-xl bg-white dark:bg-[#0f1626] border border-slate-200 dark:border-[#26334d] space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-[#26334d]">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white font-mono flex items-center gap-1.5 uppercase">
                  <Scale className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  Staff Weighbridge Entry & Live MSP Auto-Calculation
                </h4>
                <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800 font-bold">
                  Scale: WB-SCALE-04
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="text-slate-600 dark:text-slate-400 block mb-1 font-semibold text-[11px]">
                    Gross Weight (Quintals)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={grossWeight}
                    onChange={(e) => setGrossWeight(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#0b0f19] border border-slate-300 dark:border-[#26334d] rounded-lg p-2 text-slate-900 dark:text-white font-mono font-bold text-sm"
                  />
                  <span className="text-[10px] text-slate-500 font-mono">
                    = {(parseFloat(grossWeight || '0') * 100).toFixed(0)} kg
                  </span>
                </div>

                <div>
                  <label className="text-slate-600 dark:text-slate-400 block mb-1 font-semibold text-[11px]">
                    Tare Weight (Quintals)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={tareWeight}
                    onChange={(e) => setTareWeight(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#0b0f19] border border-slate-300 dark:border-[#26334d] rounded-lg p-2 text-slate-900 dark:text-white font-mono font-bold text-sm"
                  />
                  <span className="text-[10px] text-slate-500 font-mono">
                    = {(parseFloat(tareWeight || '0') * 100).toFixed(0)} kg
                  </span>
                </div>

                <div>
                  <label className="text-slate-600 dark:text-slate-400 block mb-1 font-semibold text-[11px]">
                    MSP Rate / Quintal (₹)
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={ratePerQtl}
                    onChange={(e) => setRatePerQtl(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#0b0f19] border border-slate-300 dark:border-[#26334d] rounded-lg p-2 text-slate-900 dark:text-white font-mono font-bold text-sm"
                  />
                  <span className="text-[10px] text-slate-500 font-mono">
                    ₹{(parseFloat(ratePerQtl || '0') / 100).toFixed(2)}/kg
                  </span>
                </div>

                <div>
                  <label className="text-slate-600 dark:text-slate-400 block mb-1 font-semibold text-[11px]">
                    Deductions (₹)
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={deductions}
                    onChange={(e) => setDeductions(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#0b0f19] border border-slate-300 dark:border-[#26334d] rounded-lg p-2 text-slate-900 dark:text-white font-mono font-bold text-sm"
                  />
                  <span className="text-[10px] text-slate-500 font-mono">
                    Quality/moisture cut
                  </span>
                </div>
              </div>

              {/* Real-time Calculation Result Banner */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 rounded-xl bg-slate-100 dark:bg-[#0b0f19] border border-slate-200 dark:border-[#26334d] text-xs font-mono">
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-sans">
                    Live Net Weight (Gross - Tare):
                  </span>
                  <strong className="text-base text-emerald-700 dark:text-emerald-400 font-black">
                    {Math.max(parseFloat(grossWeight || '0') - parseFloat(tareWeight || '0'), 0).toFixed(1)} Quintals
                  </strong>
                  <span className="text-[10px] text-slate-500 block">
                    ({(Math.max(parseFloat(grossWeight || '0') - parseFloat(tareWeight || '0'), 0) * 100).toFixed(0)} kg)
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-sans">
                    Gross Mandi Value:
                  </span>
                  <strong className="text-base text-slate-900 dark:text-white font-black">
                    ₹{(Math.max(parseFloat(grossWeight || '0') - parseFloat(tareWeight || '0'), 0) * (parseFloat(ratePerQtl || '0') || 2275)).toLocaleString('en-IN')}.00
                  </strong>
                  <span className="text-[10px] text-slate-500 block">
                    Before deductions
                  </span>
                </div>

                <div className="sm:text-right">
                  <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-sans">
                    Final Payable Amount (Net × Rate - Deduct):
                  </span>
                  <strong className="text-lg text-emerald-700 dark:text-emerald-400 font-black">
                    ₹{Math.max(Math.round(Math.max(parseFloat(grossWeight || '0') - parseFloat(tareWeight || '0'), 0) * (parseFloat(ratePerQtl || '0') || 2275)) - (parseFloat(deductions || '0') || 0), 0).toLocaleString('en-IN')}.00
                  </strong>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 flex-wrap gap-2">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                  Formula: Net Weight ({Math.max(parseFloat(grossWeight || '0') - parseFloat(tareWeight || '0'), 0).toFixed(1)} qtl) = Gross ({grossWeight} qtl) - Tare ({tareWeight} qtl)
                </span>

                <button
                  onClick={() => setIsWeighConfirmOpen(true)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Submit Weight & Issue Receipt
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      )}

      {/* Live Station Processing Queue */}
      {(activeWorkspace === 'OPERATIONS' || activeWorkspace === 'QUEUE') && (
      <div className="bg-white dark:bg-[#131b2e] rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-[#26334d] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-[#26334d]">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white font-mono flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              LIVE STATION PROCESSING QUEUE
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Active consignments at inspection stations and digital scales
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#0b0f19] p-1 rounded-xl border border-slate-200 dark:border-[#26334d] text-xs">
            {(['ALL', 'WAITING', 'QUALITY', 'WEIGHMENT', 'COMPLETED'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setQueueFilter(tab)}
                className={`px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                  queueFilter === tab
                    ? 'bg-emerald-600 text-white shadow-xs font-bold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 dark:bg-[#0b0f19] text-slate-600 dark:text-slate-300 font-mono text-[11px] uppercase border-b border-slate-200 dark:border-[#26334d]">
              <tr>
                <th className="p-3">Token</th>
                <th className="p-3">Farmer Name</th>
                <th className="p-3">Crop</th>
                <th className="p-3">Quantity</th>
                <th className="p-3">Current Stage</th>
                <th className="p-3">Wait Time</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#26334d]">
              {filteredQueue.map((row) => {
                const isSelected = selectedBooking?.token === row.token;
                return (
                  <tr
                    key={row.token}
                    onClick={() => setSelectedBooking(row)}
                    className={`hover:bg-slate-50 dark:hover:bg-[#1e293b] transition-all cursor-pointer ${
                      isSelected ? 'bg-emerald-50/70 dark:bg-emerald-950/40 font-semibold' : ''
                    }`}
                  >
                    <td className="p-3 font-mono font-bold text-slate-900 dark:text-white">
                      <span className="inline-block bg-slate-200 dark:bg-[#1e293b] px-2 py-0.5 rounded text-xs border border-slate-300 dark:border-[#26334d]">
                        {row.token}
                      </span>
                    </td>
                    <td className="p-3 font-medium text-slate-800 dark:text-white">
                      {row.farmer}
                      <span className="text-[10px] text-slate-400 dark:text-slate-400 block font-mono">
                        {row.phone || row.slot}
                      </span>
                    </td>
                    <td className="p-3 text-slate-600 dark:text-slate-300">{row.crop}</td>
                    <td className="p-3 font-mono text-slate-900 dark:text-white font-bold">{row.qtl} qtl</td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                          row.stage === 'QUALITY'
                            ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-400 border border-amber-300 dark:border-amber-800'
                            : row.stage === 'WEIGHMENT'
                            ? 'bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-400 border border-sky-300 dark:border-sky-800'
                            : row.stage === 'COMPLETED'
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        {row.stage}
                      </span>
                    </td>
                    <td className="p-3 font-mono text-slate-500 dark:text-slate-400">{row.wait}</td>
                    <td className="p-3 text-right space-x-1.5">
                      {row.stage === 'QUALITY' && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedBooking(row);
                            setActiveModal('QUALITY');
                          }}
                          className="bg-amber-600 hover:bg-amber-500 text-white font-bold text-[11px] px-2.5 py-1 rounded shadow-xs cursor-pointer"
                        >
                          Grade Form
                        </button>
                      )}
                      {row.stage === 'WEIGHMENT' && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedBooking(row);
                            setActiveModal('WEIGH');
                          }}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] px-2.5 py-1 rounded shadow-xs cursor-pointer"
                        >
                          Scale Weigh
                        </button>
                      )}
                      {row.stage === 'COMPLETED' && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedBooking(row);
                            setActiveModal('ACK');
                          }}
                          className="bg-slate-200 dark:bg-[#1e293b] text-slate-700 dark:text-slate-200 hover:bg-slate-300 font-bold text-[11px] px-2.5 py-1 rounded shadow-xs cursor-pointer border border-transparent dark:border-[#26334d]"
                        >
                          Slip
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Station Activity Log & Recent Scans */}
      {(activeWorkspace === 'OPERATIONS' || activeWorkspace === 'QUEUE') && (
      <div className="bg-white dark:bg-[#131b2e] rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-[#26334d] shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white font-mono flex items-center gap-2">
          <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          RECENT TOKEN SCANS & STATION AUDIT TRAIL
        </h3>

        <div className="divide-y divide-slate-100 dark:divide-[#26334d] text-xs">
          {recentScans.map((log) => (
            <div key={log.id} className="py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                  {log.token}
                </span>
                <div>
                  <span className="font-medium text-slate-800 dark:text-white">{log.farmer}</span>
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px]">{log.action}</span>
                </div>
              </div>
              <span className="text-slate-400 dark:text-slate-400 font-mono text-[11px] whitespace-nowrap">
                {log.timestamp}
              </span>
            </div>
          ))}
        </div>
      </div>
      )}

      {/* Quality Grading Inspection Modal */}
      {activeModal === 'QUALITY' && selectedBooking && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131b2e] border border-slate-200 dark:border-[#26334d] rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 font-mono">
              <ShieldCheck className="w-5 h-5 text-amber-500" />
              QUALITY GRADING INSPECTION — TOKEN {selectedBooking.token}
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-700 dark:text-slate-300 block mb-1 font-semibold">
                  Moisture Level (%) [Permissible Max 14.0%]
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={moisture}
                  onChange={(e) => setMoisture(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[#0b0f19] border border-slate-300 dark:border-[#26334d] rounded-lg p-2.5 text-slate-900 dark:text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-700 dark:text-slate-300 block mb-1 font-semibold">
                  Foreign Matter (%) [Permissible Max 2.0%]
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={foreignMatter}
                  onChange={(e) => setForeignMatter(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[#0b0f19] border border-slate-300 dark:border-[#26334d] rounded-lg p-2.5 text-slate-900 dark:text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-700 dark:text-slate-300 block mb-1 font-semibold">
                  Damaged Grains (%) [Permissible Max 3.0%]
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={damagedGrains}
                  onChange={(e) => setDamagedGrains(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[#0b0f19] border border-slate-300 dark:border-[#26334d] rounded-lg p-2.5 text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-[11px] text-emerald-800 dark:text-emerald-300">
                Grade Assessment: <strong>FAIR AVERAGE QUALITY (FAQ) — GRADE A</strong>. Eligible for 100% Minimum Support Price.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleCompleteQuality}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow cursor-pointer"
              >
                Approve Quality Grade
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Digital Weighbridge Scale Modal */}
      {/* Digital Weighbridge Scale Modal */}
      {activeModal === 'WEIGH' && selectedBooking && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131b2e] border border-slate-200 dark:border-[#26334d] rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 font-mono">
              <Scale className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              DIGITAL WEIGHBRIDGE SCALE INTERFACE — TOKEN {selectedBooking.token}
            </h3>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 dark:text-slate-300 block mb-1 font-semibold">
                    Gross Weight (Quintals)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={grossWeight}
                    onChange={(e) => setGrossWeight(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#0b0f19] border border-slate-300 dark:border-[#26334d] rounded-lg p-2.5 text-slate-900 dark:text-white font-mono font-bold text-lg"
                  />
                  <span className="text-[10px] text-slate-500 font-mono">
                    {(parseFloat(grossWeight || '0') * 100).toFixed(0)} kg
                  </span>
                </div>
                <div>
                  <label className="text-slate-700 dark:text-slate-300 block mb-1 font-semibold">
                    Tare Weight (Trailer / Bags)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={tareWeight}
                    onChange={(e) => setTareWeight(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#0b0f19] border border-slate-300 dark:border-[#26334d] rounded-lg p-2.5 text-slate-900 dark:text-white font-mono font-bold text-lg"
                  />
                  <span className="text-[10px] text-slate-500 font-mono">
                    {(parseFloat(tareWeight || '0') * 100).toFixed(0)} kg
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 dark:text-slate-300 block mb-1 font-semibold">
                    MSP Rate / Quintal (₹)
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={ratePerQtl}
                    onChange={(e) => setRatePerQtl(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#0b0f19] border border-slate-300 dark:border-[#26334d] rounded-lg p-2 text-slate-900 dark:text-white font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-slate-700 dark:text-slate-300 block mb-1 font-semibold">
                    Quality Deductions (₹)
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={deductions}
                    onChange={(e) => setDeductions(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#0b0f19] border border-slate-300 dark:border-[#26334d] rounded-lg p-2 text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="bg-emerald-50 dark:bg-emerald-950/60 p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-700 dark:text-slate-300 font-medium">Net Accepted Weight:</span>
                  <span className="text-lg font-bold font-mono text-emerald-700 dark:text-emerald-400">
                    {Math.max(parseFloat(grossWeight || '0') - parseFloat(tareWeight || '0'), 0).toFixed(1)} quintals ({(Math.max(parseFloat(grossWeight || '0') - parseFloat(tareWeight || '0'), 0) * 100).toFixed(0)} kg)
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-emerald-200 dark:border-emerald-800/80 pt-1.5">
                  <span className="text-slate-700 dark:text-slate-300 font-medium">Calculated Payable Amount:</span>
                  <span className="text-lg font-black font-mono text-emerald-700 dark:text-emerald-400">
                    ₹{Math.max(Math.round(Math.max(parseFloat(grossWeight || '0') - parseFloat(tareWeight || '0'), 0) * (parseFloat(ratePerQtl || '0') || 2275)) - (parseFloat(deductions || '0') || 0), 0).toLocaleString('en-IN')}.00
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setActiveModal(null);
                  setIsWeighConfirmOpen(true);
                }}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow cursor-pointer flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Review & Confirm Weighment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Weighment Confirmation Dialog Modal */}
      {isWeighConfirmOpen && selectedBooking && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131b2e] border border-slate-200 dark:border-[#26334d] rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#26334d]">
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white font-mono">
                  CONFIRM WEIGHMENT & ISSUE RECEIPT — TOKEN {selectedBooking.token}
                </h3>
              </div>
              <button
                onClick={() => setIsWeighConfirmOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300">
              Please verify all weighbridge measurements and financial calculations before finalizing. Once submitted, the official procurement receipt will be generated and the DBT payment mandate dispatched to PFMS.
            </p>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0b0f19] border border-slate-200 dark:border-[#26334d] text-xs font-mono space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Farmer:</span>
                <strong className="text-slate-900 dark:text-white">{selectedBooking.farmer}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Crop / Produce:</span>
                <span className="text-slate-900 dark:text-white">{selectedBooking.crop}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Gross Weight:</span>
                <span>{grossWeight} Quintals ({(parseFloat(grossWeight || '0') * 100).toFixed(0)} kg)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tare Weight:</span>
                <span>{tareWeight} Quintals ({(parseFloat(tareWeight || '0') * 100).toFixed(0)} kg)</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 dark:border-[#26334d] pt-1.5 font-bold">
                <span className="text-emerald-700 dark:text-emerald-400">Net Accepted Weight:</span>
                <strong className="text-emerald-700 dark:text-emerald-400 text-sm">
                  {Math.max(parseFloat(grossWeight || '0') - parseFloat(tareWeight || '0'), 0).toFixed(1)} Quintals
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">MSP Rate / Quintal:</span>
                <span>₹{parseFloat(ratePerQtl || '0').toLocaleString('en-IN')}.00</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Deductions:</span>
                <span>₹{parseFloat(deductions || '0').toLocaleString('en-IN')}.00</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 dark:border-[#26334d] pt-2 text-sm font-black">
                <span className="text-slate-900 dark:text-white">Final Payable Amount:</span>
                <strong className="text-emerald-700 dark:text-emerald-400 text-base">
                  ₹{Math.max(Math.round(Math.max(parseFloat(grossWeight || '0') - parseFloat(tareWeight || '0'), 0) * (parseFloat(ratePerQtl || '0') || 2275)) - (parseFloat(deductions || '0') || 0), 0).toLocaleString('en-IN')}.00
                </strong>
              </div>
              <div className="flex justify-between text-[11px] text-slate-500 pt-1">
                <span>Direct Bank Transfer:</span>
                <span>Canara Bank (XXXX XXXX 9021)</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setIsWeighConfirmOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                Modify / Cancel
              </button>
              <button
                onClick={handleCompleteWeighment}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Confirm & Disburse DBT
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Official Procurement Receipt Modal */}
      {activeModal === 'ACK' && selectedBooking && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white dark:bg-[#131b2e] rounded-2xl max-w-4xl w-full p-4 sm:p-6 shadow-2xl relative border border-slate-200 dark:border-[#26334d]">
            <div className="flex justify-between items-center pb-3 mb-4 border-b border-slate-200 dark:border-[#26334d] print:hidden">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white font-mono">
                OFFICIAL PROCUREMENT RECEIPT — TOKEN {selectedBooking.token}
              </h3>
              <button
                onClick={() => setActiveModal(null)}
                className="text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white font-bold px-2 py-1 text-sm rounded-lg cursor-pointer"
              >
                ✕ Close
              </button>
            </div>

            <ProcurementReceipt
              tokenNumber={selectedBooking.token}
              onBackToDashboard={() => setActiveModal(null)}
            />
          </div>
        </div>
      )}

      {/* Global Camera Token Scanner Modal */}
      <TokenScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onTokenDetected={(tk: string) => {
          setTokenInput(tk);
          handleValidateToken(tk);
        }}
      />
    </div>
  );
};
