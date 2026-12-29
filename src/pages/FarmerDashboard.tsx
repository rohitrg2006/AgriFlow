import React, { useState, useEffect } from 'react';
import { VirtualWaitingRoom } from '../components/VirtualWaitingRoom';
import { CapacitySlotBooker, type BookingSuccessData } from '../components/CapacitySlotBooker';
import { ProcurementReceipt } from '../components/ProcurementReceipt';
import { PaymentStatusView } from '../components/PaymentStatusView';
import {
  MapPin,
  FileText,
  CheckCircle2,
  Clock,
  User,
  CreditCard,
  Building2,
  Ticket,
  RefreshCw,
  Download,
  AlertTriangle,
  ShieldCheck,
  Check,
  XCircle
} from 'lucide-react';

interface FarmerDashboardProps {
  initialTab?: 'TOKEN' | 'BOOK' | 'PAYMENT' | 'RECEIPT' | 'CENTRES' | 'PROFILE';
  initialToken?: string;
  currentUser?: { name: string; email: string } | null;
}

export const FarmerDashboard: React.FC<FarmerDashboardProps> = ({
  initialTab = 'TOKEN',
  initialToken = 'A124',
  currentUser,
}) => {
  const [activeTab, setActiveTab] = useState<'TOKEN' | 'BOOK' | 'PAYMENT' | 'RECEIPT' | 'CENTRES' | 'PROFILE'>(initialTab);
  const [prevInitialTab, setPrevInitialTab] = useState(initialTab);
  const [activeToken, setActiveToken] = useState(initialToken);
  const [prevInitialToken, setPrevInitialToken] = useState(initialToken);
  const [selectedCentreId, setSelectedCentreId] = useState('c7');
  const [autoPrintReceipt, setAutoPrintReceipt] = useState(false);

  if (initialTab !== prevInitialTab) {
    setPrevInitialTab(initialTab);
    setActiveTab(initialTab);
  }

  if (initialToken && initialToken !== prevInitialToken) {
    setPrevInitialToken(initialToken);
    setActiveToken(initialToken);
  }

  const [travelMode, setTravelMode] = useState('bike');
  const [centreName, setCentreName] = useState('Kembhavi Procurement Centre');
  const [recommendedDeparture, setRecommendedDeparture] = useState('10:12 AM');
  const [processingWindow, setProcessingWindow] = useState('10:00 AM – 11:00 AM');
  const [lastBookingInfo, setLastBookingInfo] = useState<BookingSuccessData | null>(null);

  // Farmer & Consignment state
  const farmerName = currentUser?.name || 'Ramesh Gowda';
  const farmerId = 'FAR-KAR-89210';
  const mobileNumber = '+91 98765 43210';
  const [crop, setCrop] = useState('Wheat');
  const [quantityQtl, setQuantityQtl] = useState(35.0);
  const [procurementStatus, setProcurementStatus] = useState<
    'BOOKED' | 'WAITING' | 'ARRIVED' | 'IN_QUEUE' | 'CALLED' | 'QUALITY_CHECK' | 'WEIGHMENT' | 'COMPLETED' | 'CANCELLED'
  >('WAITING');
  const [paymentStatus, setPaymentStatus] = useState<
    'PAYMENT_PENDING' | 'PROCESSING' | 'DBT_VERIFIED' | 'PAYMENT_COMPLETED' | 'PAID'
  >('PROCESSING');
  const [queuePosition, setQueuePosition] = useState(7);
  const [totalWaiting, setTotalWaiting] = useState(46);
  const [estimatedWaitMinutes, setEstimatedWaitMinutes] = useState(38);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshNotice, setRefreshNotice] = useState('');
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);

  // Calculate live payable amount
  const ratePerQtl = 2275;
  const calculatedPayable = Math.round(quantityQtl * ratePerQtl);

  // Load token data on mount or when activeToken changes
  useEffect(() => {
    const loadTokenDetails = async () => {
      try {
        const res = await fetch(`/api/tokens/validate/${encodeURIComponent(activeToken)}`);
        if (res.ok) {
          const json = await res.json();
          if (json.booking) {
            setProcurementStatus(json.booking.status);
            if (json.booking.paymentStatus) setPaymentStatus(json.booking.paymentStatus);
            if (json.booking.crop) setCrop(json.booking.crop);
            if (json.booking.expectedQuantity) setQuantityQtl(json.booking.expectedQuantity);
            if (json.booking.centreName) setCentreName(json.booking.centreName);
            if (json.booking.slotTime) setProcessingWindow(json.booking.slotTime);
            if (json.booking.recommendedDepartureTime) setRecommendedDeparture(json.booking.recommendedDepartureTime);
            if (json.booking.queuePosition !== undefined) setQueuePosition(json.booking.queuePosition);
            if (json.booking.estimatedWaitMinutes !== undefined) setEstimatedWaitMinutes(json.booking.estimatedWaitMinutes);
            if (json.booking.travelMode) setTravelMode(json.booking.travelMode);
          }
        }
      } catch {
        // ignore offline error
      }
    };
    loadTokenDetails();
  }, [activeToken]);

  // Real-time synchronization with SSE
  useEffect(() => {
    if (typeof window === 'undefined' || !window.EventSource) return;

    try {
      const eventSource = new EventSource('/api/realtime/stream');
      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'TOKEN_STATUS_UPDATED') {
            if (data.payload.tokenNumber === activeToken) {
              setProcurementStatus(data.payload.status);
              if (data.payload.paymentStatus) {
                setPaymentStatus(data.payload.paymentStatus);
              }
              if (data.payload.status === 'CALLED') {
                setQueuePosition(1);
                setEstimatedWaitMinutes(2);
              } else if (data.payload.status === 'COMPLETED') {
                setQueuePosition(0);
                setEstimatedWaitMinutes(0);
                setPaymentStatus('PAID');
                setTotalWaiting((prev) => Math.max(prev - 1, 0));
              }
            }
          }
        } catch {
          // ignore parse errors
        }
      };

      return () => {
        eventSource.close();
      };
    } catch {
      // EventSource unavailable
    }
  }, [activeToken]);

  // Recalculate departure time when farmer switches transport mode
  const recalculateDeparture = (windowStr: string, mode: string, distanceKm = 18) => {
    const speedMap: Record<string, number> = { walking: 5, tractor: 25, bike: 30, car: 45 };
    const travelMins = Math.max(5, Math.round((distanceKm / (speedMap[mode] || 30)) * 60));
    try {
      const startPart = windowStr.split(/[–-]/)[0].trim();
      const match = startPart.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
      if (!match) return recommendedDeparture;
      let h = parseInt(match[1], 10);
      const m = parseInt(match[2], 10);
      const period = match[3]?.toUpperCase();
      if (period === 'PM' && h !== 12) h += 12;
      if (period === 'AM' && h === 12) h = 0;
      const target = new Date();
      target.setHours(h, m, 0, 0);
      const dep = new Date(target.getTime() - (travelMins + 15) * 60000);
      let depH = dep.getHours();
      const depM = dep.getMinutes();
      const ampm = depH >= 12 ? 'PM' : 'AM';
      depH = depH % 12 || 12;
      return `${depH.toString().padStart(2, '0')}:${depM.toString().padStart(2, '0')} ${ampm}`;
    } catch {
      return recommendedDeparture;
    }
  };

  // Refresh status from API
  const handleRefreshStatus = async () => {
    setIsRefreshing(true);
    setRefreshNotice('');
    try {
      const res = await fetch(`/api/tokens/validate/${encodeURIComponent(activeToken)}`);
      if (res.ok) {
        const json = await res.json();
        if (json.booking) {
          setProcurementStatus(json.booking.status);
          if (json.booking.paymentStatus) setPaymentStatus(json.booking.paymentStatus);
          if (json.booking.crop) setCrop(json.booking.crop);
          if (json.booking.expectedQuantity) setQuantityQtl(json.booking.expectedQuantity);
          if (json.booking.centreName) setCentreName(json.booking.centreName);
          if (json.booking.slotTime) setProcessingWindow(json.booking.slotTime);
          if (json.booking.recommendedDepartureTime) setRecommendedDeparture(json.booking.recommendedDepartureTime);
          if (json.booking.travelMode) setTravelMode(json.booking.travelMode);
          if (json.booking.queuePosition !== undefined) setQueuePosition(json.booking.queuePosition);
          if (json.booking.estimatedWaitMinutes !== undefined) setEstimatedWaitMinutes(json.booking.estimatedWaitMinutes);
          setRefreshNotice('Status refreshed with latest Mandi queue data!');
          setTimeout(() => setRefreshNotice(''), 3000);
        }
      }
    } catch {
      setRefreshNotice('Using cached offline data.');
      setTimeout(() => setRefreshNotice(''), 3000);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Handle Token Cancellation
  const handleConfirmCancelToken = async () => {
    try {
      await fetch('/api/tokens/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tokenNumber: activeToken, status: 'CANCELLED' }),
      });
      setProcurementStatus('CANCELLED');
      setQueuePosition(0);
      setEstimatedWaitMinutes(0);
    } catch {
      setProcurementStatus('CANCELLED');
    } finally {
      setIsCancelModalOpen(false);
    }
  };

  const handleBookingComplete = (booking: BookingSuccessData) => {
    setActiveToken(booking.tokenNumber);
    setRecommendedDeparture(booking.recommendedDeparture);
    setProcessingWindow(`${booking.slotTime} Window`);
    setTravelMode(booking.travelMode);
    setCrop(booking.crop);
    setQuantityQtl(booking.quantity);
    if (booking.centreName) setCentreName(booking.centreName);
    setLastBookingInfo(booking);
    setProcurementStatus('WAITING');
    setPaymentStatus('PROCESSING');
    setQueuePosition(6);
    setEstimatedWaitMinutes(32);

    // Switch to My Token view
    setTimeout(() => {
      setActiveTab('TOKEN');
    }, 600);
  };

  const centres = [
    { id: 'c7', name: 'Kembhavi Procurement Centre', code: 'CENTRE-07', distance: '18 km', queue: 46, eta: '38m', cap: '86%', status: 'HIGH_LOAD' },
    { id: 'c1', name: 'Shorapur Hub', code: 'CENTRE-01', distance: '24 km', queue: 14, eta: '28m', cap: '38%', status: 'NORMAL' },
    { id: 'c2', name: 'Shahapur Central Mandi', code: 'CENTRE-02', distance: '31 km', queue: 31, eta: '1h 06m', cap: '64%', status: 'MODERATE' },
  ];

  const mockSlots = [
    { id: 'S1', startTime: '08:00', endTime: '09:00', maxCapacityQtl: 100, bookedCapacityQtl: 95 },
    { id: 'S2', startTime: '09:00', endTime: '10:00', maxCapacityQtl: 100, bookedCapacityQtl: 100 },
    { id: 'S3', startTime: '10:00', endTime: '11:00', maxCapacityQtl: 100, bookedCapacityQtl: 82 },
    { id: 'S4', startTime: '11:00', endTime: '12:00', maxCapacityQtl: 100, bookedCapacityQtl: 40 },
  ];

  // Visual Token Timeline (BOOKED -> WAITING -> CALLED -> PROCUREMENT -> COMPLETED -> PAYMENT)
  const tokenLifecycle = [
    {
      id: 'BOOKED',
      label: '1. BOOKED',
      subtitle: 'Slot Confirmed',
      desc: 'Capacity window reserved',
      isCompleted: procurementStatus !== 'CANCELLED',
      isActive: procurementStatus === 'BOOKED',
    },
    {
      id: 'WAITING',
      label: '2. WAITING',
      subtitle: 'Virtual Queue',
      desc: `Position #${queuePosition} in Mandi stream`,
      isCompleted: ['ARRIVED', 'CALLED', 'QUALITY_CHECK', 'WEIGHMENT', 'COMPLETED'].includes(procurementStatus),
      isActive: procurementStatus === 'WAITING' || procurementStatus === 'ARRIVED',
    },
    {
      id: 'CALLED',
      label: '3. CALLED',
      subtitle: 'Ingress Priority',
      desc: 'Proceed to gate / counter',
      isCompleted: ['QUALITY_CHECK', 'WEIGHMENT', 'COMPLETED'].includes(procurementStatus),
      isActive: procurementStatus === 'CALLED',
    },
    {
      id: 'PROCUREMENT',
      label: '4. PROCUREMENT',
      subtitle: 'Inspection & Scale',
      desc: 'Moisture test & tare/gross',
      isCompleted: procurementStatus === 'COMPLETED',
      isActive: procurementStatus === 'QUALITY_CHECK' || procurementStatus === 'WEIGHMENT',
    },
    {
      id: 'COMPLETED',
      label: '5. COMPLETED',
      subtitle: 'Consignment Done',
      desc: 'Receipt & DBT mandate issued',
      isCompleted: procurementStatus === 'COMPLETED',
      isActive: procurementStatus === 'COMPLETED' && paymentStatus !== 'PAID' && paymentStatus !== 'PAYMENT_COMPLETED',
    },
    {
      id: 'PAYMENT',
      label: '6. PAYMENT',
      subtitle: 'Bank DBT Credited',
      desc: 'Direct credit to Canara Bank',
      isCompleted: paymentStatus === 'PAID' || paymentStatus === 'PAYMENT_COMPLETED',
      isActive: paymentStatus === 'PROCESSING',
    },
  ];

  // Status Chip Formatter
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'BOOKED':
        return <span className="bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800 px-2 py-0.5 rounded text-[11px] font-mono font-bold">BOOKED</span>;
      case 'WAITING':
        return <span className="bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded text-[11px] font-mono font-bold">WAITING IN QUEUE</span>;
      case 'ARRIVED':
        return <span className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded text-[11px] font-mono font-bold">ARRIVED AT GATE</span>;
      case 'CALLED':
        return <span className="bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 border border-red-300 dark:border-red-800 px-2 py-0.5 rounded text-[11px] font-mono font-bold animate-pulse">CALLED TO COUNTER</span>;
      case 'QUALITY_CHECK':
        return <span className="bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border border-purple-200 dark:border-purple-800 px-2 py-0.5 rounded text-[11px] font-mono font-bold">QUALITY INSPECTION</span>;
      case 'WEIGHMENT':
        return <span className="bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300 border border-sky-200 dark:border-sky-800 px-2 py-0.5 rounded text-[11px] font-mono font-bold">WEIGHBRIDGE SCALE</span>;
      case 'COMPLETED':
        return <span className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 px-2 py-0.5 rounded text-[11px] font-mono font-bold">PROCUREMENT COMPLETED</span>;
      case 'CANCELLED':
        return <span className="bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-400 px-2 py-0.5 rounded text-[11px] font-mono font-bold">CANCELLED</span>;
      default:
        return <span className="bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 px-2 py-0.5 rounded text-[11px] font-mono">{status}</span>;
    }
  };

  const getPaymentBadge = (payStatus: string) => {
    switch (payStatus) {
      case 'PAYMENT_COMPLETED':
      case 'PAID':
        return <span className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 px-2 py-0.5 rounded text-[11px] font-mono font-bold">🟢 PAID / CREDITED</span>;
      case 'PROCESSING':
        return <span className="bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 px-2 py-0.5 rounded text-[11px] font-mono font-bold">🟡 PROCESSING VIA DBT</span>;
      case 'FAILED':
        return <span className="bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 border border-red-300 px-2 py-0.5 rounded text-[11px] font-mono font-bold">🔴 ACTION REQUIRED</span>;
      default:
        return <span className="bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300 border border-orange-300 px-2 py-0.5 rounded text-[11px] font-mono font-bold">🟠 PENDING WEIGHMENT</span>;
    }
  };

  return (
    <div className="space-y-6 pb-12">
      
      {/* ================= SECTION 3: TOP WELCOME BANNER ================= */}
      <div className="bg-white dark:bg-[#131b2e] p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-[#26334d] shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-bold text-lg shadow-xs shrink-0">
            RG
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Welcome, {farmerName}
              </h1>
              <span className="bg-emerald-50 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-mono font-bold px-2 py-0.5 rounded-md">
                Verified Farmer
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono flex items-center gap-2 flex-wrap mt-0.5">
              <span>Farmer ID: <strong className="text-slate-900 dark:text-white">{farmerId}</strong></span>
              <span>•</span>
              <span>Mobile: <strong className="text-slate-900 dark:text-white">{mobileNumber}</strong></span>
              <span>•</span>
              <span>Village: <strong>Kembhavi (Yadgir)</strong></span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center">
          <button
            onClick={() => setActiveTab('BOOK')}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Ticket className="w-3.5 h-3.5" />
            Book New Slot
          </button>
        </div>
      </div>

      {/* Confirmation Alert on New Booking */}
      {lastBookingInfo && (
        <div className="bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-500 rounded-2xl p-4 text-xs text-emerald-900 dark:text-emerald-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>
              Booking Confirmed: <strong>Token {lastBookingInfo.tokenNumber}</strong> for {lastBookingInfo.crop} ({lastBookingInfo.quantity} qtl) via{' '}
              <strong className="text-amber-700 dark:text-amber-400 font-mono">
                {lastBookingInfo.channel === 'CALL_IVR' ? 'Toll-Free Call (1800-425-AGRI)' : 'Farmer Mobile Portal'}
              </strong>.
            </span>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <button
              onClick={() => setActiveTab('RECEIPT')}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3 py-1.5 rounded-xl shadow-xs transition-all flex items-center gap-1 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              View Receipt
            </button>
            <button
              onClick={() => setLastBookingInfo(null)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-white px-2 py-1"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* ================= 4 DISTINCT SUMMARY CARDS (SECTION 4) ================= */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        
        {/* Card 1: Token Card */}
        <div
          onClick={() => setActiveTab('TOKEN')}
          className="bg-white dark:bg-[#131b2e] p-4 rounded-2xl border border-slate-200 dark:border-[#26334d] shadow-xs space-y-1.5 cursor-pointer hover:border-emerald-400 transition-all"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px] font-semibold">
            <span>TOKEN CARD</span>
            <Ticket className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <span className="text-xl sm:text-2xl font-black font-mono text-slate-900 dark:text-white block">
              {activeToken}
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
              {centreName.split(' ')[0]} Centre
            </span>
          </div>
          <div className="pt-0.5">{getStatusBadge(procurementStatus)}</div>
        </div>

        {/* Card 2: Queue Card */}
        <div
          onClick={() => setActiveTab('TOKEN')}
          className="bg-white dark:bg-[#131b2e] p-4 rounded-2xl border border-slate-200 dark:border-[#26334d] shadow-xs space-y-1.5 cursor-pointer hover:border-amber-400 transition-all"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px] font-semibold">
            <span>QUEUE CARD</span>
            <Clock className="w-4 h-4 text-amber-500 dark:text-amber-400" />
          </div>
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl sm:text-2xl font-black font-mono text-emerald-700 dark:text-emerald-400">
                #{queuePosition}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                of {totalWaiting}
              </span>
            </div>
            <span className="text-[11px] font-mono text-amber-700 dark:text-amber-400 block font-semibold">
              Est. Wait: ~{estimatedWaitMinutes} mins
            </span>
          </div>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
            Advisory Departure: {recommendedDeparture}
          </span>
        </div>

        {/* Card 3: Procurement Card */}
        <div
          onClick={() => setActiveTab('TOKEN')}
          className="bg-white dark:bg-[#131b2e] p-4 rounded-2xl border border-slate-200 dark:border-[#26334d] shadow-xs space-y-1.5 cursor-pointer hover:border-emerald-400 transition-all"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px] font-semibold">
            <span>PROCUREMENT CARD</span>
            <Building2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <span className="text-xl sm:text-2xl font-black font-mono text-slate-900 dark:text-white block">
              {quantityQtl} <span className="text-xs font-normal">qtl</span>
            </span>
            <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 block">
              ({quantityQtl * 100} kg load)
            </span>
          </div>
          <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 block truncate">
            {crop} (FAQ Grade A)
          </span>
        </div>

        {/* Card 4: Payment Card */}
        <div
          onClick={() => setActiveTab('PAYMENT')}
          className="bg-white dark:bg-[#131b2e] p-4 rounded-2xl border border-slate-200 dark:border-[#26334d] shadow-xs space-y-1.5 cursor-pointer hover:border-emerald-400 transition-all"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px] font-semibold">
            <span>PAYMENT (DBT)</span>
            <CreditCard className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <span className="text-xl sm:text-2xl font-black font-mono text-emerald-700 dark:text-emerald-400 block">
              ₹{calculatedPayable.toLocaleString('en-IN')}
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
              Canara Bank (XXXX 9021)
            </span>
          </div>
          <div className="pt-0.5">{getPaymentBadge(paymentStatus)}</div>
        </div>
      </div>

      {/* Navigation Tabs Header */}
      <div className="bg-slate-100 dark:bg-[#0b0f19] p-1.5 rounded-2xl border border-slate-200 dark:border-[#26334d] flex items-center justify-between text-xs font-semibold gap-1 overflow-x-auto">
        <button
          onClick={() => setActiveTab('TOKEN')}
          className={`flex-1 min-w-[130px] py-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTab === 'TOKEN'
              ? 'bg-emerald-600 text-white shadow-xs font-bold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Ticket className="w-3.5 h-3.5" />
          My Token & Timeline
        </button>

        <button
          onClick={() => setActiveTab('BOOK')}
          className={`flex-1 min-w-[120px] py-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTab === 'BOOK'
              ? 'bg-emerald-600 text-white shadow-xs font-bold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          Book Slot
        </button>

        <button
          onClick={() => setActiveTab('PAYMENT')}
          className={`flex-1 min-w-[130px] py-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTab === 'PAYMENT'
              ? 'bg-emerald-600 text-white shadow-xs font-bold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          Payment Status
        </button>

        <button
          onClick={() => setActiveTab('RECEIPT')}
          className={`flex-1 min-w-[140px] py-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTab === 'RECEIPT'
              ? 'bg-emerald-600 text-white shadow-xs font-bold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          Official Receipt
        </button>

        <button
          onClick={() => setActiveTab('CENTRES')}
          className={`flex-1 min-w-[100px] py-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTab === 'CENTRES'
              ? 'bg-emerald-600 text-white shadow-xs font-bold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" />
          Centres
        </button>

        <button
          onClick={() => setActiveTab('PROFILE')}
          className={`flex-1 min-w-[100px] py-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTab === 'PROFILE'
              ? 'bg-emerald-600 text-white shadow-xs font-bold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          Profile
        </button>
      </div>

      {/* ================= TAB 1: DEDICATED "MY TOKEN" PAGE (SECTION 5) ================= */}
      {activeTab === 'TOKEN' && (
        <div className="space-y-6">
          
          {/* Visual Status Timeline (6 Stages) */}
          <div className="bg-white dark:bg-[#131b2e] rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-[#26334d] shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-[#26334d]">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 font-mono">
                  <Ticket className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  TOKEN LIFECYCLE TIMELINE — TOKEN {activeToken}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Real-time status progression from slot reservation to final bank disbursement
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleRefreshStatus}
                  disabled={isRefreshing}
                  className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#0b0f19] dark:hover:bg-[#1a243d] text-slate-700 dark:text-slate-200 transition-all cursor-pointer border border-slate-200 dark:border-[#26334d] flex items-center gap-1.5"
                  title="Refresh latest token and queue status"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-emerald-600' : ''}`} />
                  <span>Refresh Status</span>
                </button>
              </div>
            </div>

            {refreshNotice && (
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 font-mono">
                {refreshNotice}
              </div>
            )}

            {/* Visual Timeline Blocks */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {tokenLifecycle.map((step, idx) => (
                <div
                  key={step.id}
                  className={`p-3 rounded-xl border text-xs space-y-1 relative transition-all ${
                    step.isActive
                      ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-400 dark:border-amber-600 text-amber-900 dark:text-amber-200 shadow-xs ring-1 ring-amber-400'
                      : step.isCompleted
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                      : 'bg-slate-50 dark:bg-[#0b0f19] border-slate-200 dark:border-[#26334d] text-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold">Stage {idx + 1}</span>
                    {step.isActive ? (
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
                    ) : step.isCompleted ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 font-bold" />
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-700" />
                    )}
                  </div>

                  <strong className="text-xs block font-bold truncate">{step.label}</strong>
                  <span className="text-[11px] block font-medium opacity-90 truncate">{step.subtitle}</span>
                  <p className="text-[10px] opacity-75 leading-tight">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Token Details & Quick Actions Panel */}
          <div className="bg-white dark:bg-[#131b2e] rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-[#26334d] shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-[#26334d]">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white font-mono flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  TOKEN SPECIFICATION & SCHEDULE
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Full consignment information and assigned gate appointment window
                </p>
              </div>

              {/* Quick Action Buttons */}
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => setActiveTab('RECEIPT')}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5" />
                  View Receipt
                </button>

                <button
                  onClick={() => {
                    setAutoPrintReceipt(true);
                    setActiveTab('RECEIPT');
                  }}
                  className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-[#0b0f19] dark:hover:bg-[#1a243d] text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl border border-slate-200 dark:border-[#26334d] transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </button>

                {procurementStatus !== 'COMPLETED' && procurementStatus !== 'CANCELLED' && (
                  <button
                    onClick={() => setIsCancelModalOpen(true)}
                    className="px-3 py-1.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/60 dark:hover:bg-red-900/60 text-red-700 dark:text-red-300 font-bold text-xs rounded-xl border border-red-200 dark:border-red-800 transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Cancel Token
                  </button>
                )}
              </div>
            </div>

            {/* Token Particulars Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
              <div className="p-3 bg-slate-50 dark:bg-[#0b0f19] rounded-xl border border-slate-200 dark:border-[#26334d]">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-sans font-semibold">
                  Token Number
                </span>
                <strong className="text-base font-black text-slate-900 dark:text-white block">
                  {activeToken}
                </strong>
                <span className="text-[10px] text-emerald-700 dark:text-emerald-400">
                  ACK-2026-{activeToken.replace(/\D/g, '') || '89210'}
                </span>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-[#0b0f19] rounded-xl border border-slate-200 dark:border-[#26334d]">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-sans font-semibold">
                  Assigned Centre
                </span>
                <strong className="text-slate-900 dark:text-white block truncate">
                  {centreName}
                </strong>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                  CENTRE-07 • Yadgir Dist
                </span>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-[#0b0f19] rounded-xl border border-slate-200 dark:border-[#26334d]">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-sans font-semibold">
                  Slot Date & Window
                </span>
                <strong className="text-slate-900 dark:text-white block">
                  Today, 23 Sep 2026
                </strong>
                <span className="text-[10px] text-emerald-700 dark:text-emerald-400">
                  {processingWindow}
                </span>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-[#0b0f19] rounded-xl border border-slate-200 dark:border-[#26334d]">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-sans font-semibold">
                  Produce & Load
                </span>
                <strong className="text-slate-900 dark:text-white block truncate">
                  {crop}
                </strong>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                  {quantityQtl} Quintals ({quantityQtl * 100} kg)
                </span>
              </div>
            </div>
          </div>

          {/* Virtual Waiting Room Ingress Component */}
          <VirtualWaitingRoom
            tokenNumber={activeToken}
            centreName={centreName}
            queuePosition={queuePosition}
            totalWaiting={totalWaiting}
            estimatedWaitMinutes={estimatedWaitMinutes}
            recommendedDeparture={recommendedDeparture}
            processingWindow={processingWindow}
            travelMode={travelMode}
            onTravelModeChange={(mode) => {
              setTravelMode(mode);
              setRecommendedDeparture(recalculateDeparture(processingWindow, mode));
            }}
            onViewAcknowledgement={() => setActiveTab('RECEIPT')}
            farmerName={farmerName}
            farmerId={farmerId}
            crop={crop}
            quantity={quantityQtl}
            status={procurementStatus}
            paymentStatus={paymentStatus}
          />
        </div>
      )}

      {/* ================= TAB 2: CAPACITY SLOT BOOKER ================= */}
      {activeTab === 'BOOK' && (
        <div className="space-y-4">
          <CapacitySlotBooker
            slots={mockSlots}
            expectedQuantityQtl={quantityQtl}
            initialCentreId={selectedCentreId}
            onSelectSlot={(slotId) => console.log('Selected slot:', slotId)}
            onBookingComplete={handleBookingComplete}
          />
        </div>
      )}

      {/* ================= TAB 3: DEDICATED PAYMENT STATUS & HISTORY (SECTION 6) ================= */}
      {activeTab === 'PAYMENT' && (
        <PaymentStatusView
          farmerId={farmerId}
          defaultToken={activeToken}
          onViewReceipt={(tk) => {
            setActiveToken(tk);
            setActiveTab('RECEIPT');
          }}
        />
      )}

      {/* ================= TAB 4: OFFICIAL PROCUREMENT RECEIPT (SECTION 5) ================= */}
      {activeTab === 'RECEIPT' && (
        <ProcurementReceipt
          tokenNumber={activeToken}
          autoPrint={autoPrintReceipt}
          onAutoPrintDone={() => setAutoPrintReceipt(false)}
          onBackToDashboard={() => setActiveTab('TOKEN')}
        />
      )}

      {/* ================= TAB 5: PROCUREMENT CENTRES ================= */}
      {activeTab === 'CENTRES' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              AUTHORIZED PROCUREMENT CENTRES (YADGIR DISTRICT)
            </h3>
            <span className="text-xs text-slate-500 dark:text-emerald-300">Karnataka Food & Civil Supplies</span>
          </div>

          <div className="space-y-3">
            {centres.map((c, idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-[#131b2e] p-4 rounded-2xl border border-slate-200 dark:border-[#26334d] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">{c.name}</h4>
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 font-bold">
                      {c.code}
                    </span>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                        c.status === 'HIGH_LOAD'
                          ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-400 border border-red-200 dark:border-red-800'
                          : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                    Distance: <strong className="text-slate-900 dark:text-white">{c.distance}</strong> | Live Queue:{' '}
                    <strong className="text-slate-900 dark:text-white">{c.queue} farmers</strong>
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 text-right">
                  <div>
                    <span className="text-xs text-emerald-700 dark:text-emerald-400 font-mono block font-bold">
                      ETA ~{c.eta}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                      Cap: {c.cap}
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      setSelectedCentreId(c.id);
                      setCentreName(c.name);
                      setActiveTab('BOOK');
                    }}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3.5 py-1.5 rounded-xl shadow-xs transition-all cursor-pointer"
                  >
                    Select Centre
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= TAB 6: FARMER PROFILE (SECTION 8) ================= */}
      {activeTab === 'PROFILE' && (
        <div className="bg-white dark:bg-[#131b2e] rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-[#26334d] shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#26334d]">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white font-mono flex items-center gap-2">
                <User className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                FARMER PROFILE & DIRECT BENEFIT TRANSFER REGISTRATION
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Government FRUITS and Aadhaar Payment Bridge verified details
              </p>
            </div>

            <span className="inline-flex items-center gap-1 bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-xs font-bold font-mono px-2.5 py-1 rounded-full border border-emerald-300 dark:border-emerald-700">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              e-KYC VERIFIED
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
            <div className="p-4 bg-slate-50 dark:bg-[#0b0f19] rounded-xl border border-slate-200 dark:border-[#26334d] space-y-2">
              <h4 className="font-bold text-slate-900 dark:text-white font-sans text-sm flex items-center gap-2">
                <User className="w-4 h-4 text-emerald-600" />
                Personal Information
              </h4>
              <div className="divide-y divide-slate-200 dark:divide-[#26334d] pt-1">
                <div className="py-1.5 flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Full Name</span>
                  <strong className="text-slate-900 dark:text-white">{farmerName}</strong>
                </div>
                <div className="py-1.5 flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">FRUITS Farmer ID</span>
                  <strong className="text-emerald-700 dark:text-emerald-400">{farmerId}</strong>
                </div>
                <div className="py-1.5 flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Mobile Number</span>
                  <strong className="text-slate-900 dark:text-white">{mobileNumber}</strong>
                </div>
                <div className="py-1.5 flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Aadhaar (Masked)</span>
                  <strong className="text-slate-900 dark:text-white">XXXX-XXXX-4321</strong>
                </div>
                <div className="py-1.5 flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Location</span>
                  <span className="text-slate-900 dark:text-white">Kembhavi, Yadgir, Karnataka</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-[#0b0f19] rounded-xl border border-slate-200 dark:border-[#26334d] space-y-2">
              <h4 className="font-bold text-slate-900 dark:text-white font-sans text-sm flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                Aadhaar DBT Banking Details
              </h4>
              <div className="divide-y divide-slate-200 dark:divide-[#26334d] pt-1">
                <div className="py-1.5 flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Mandate Bank</span>
                  <strong className="text-slate-900 dark:text-white">Canara Bank</strong>
                </div>
                <div className="py-1.5 flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Account (Masked)</span>
                  <strong className="text-slate-900 dark:text-white">XXXX XXXX 9021</strong>
                </div>
                <div className="py-1.5 flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">IFSC Code</span>
                  <strong className="text-slate-900 dark:text-white">CNRB0002491</strong>
                </div>
                <div className="py-1.5 flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">PFMS Verification</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold">ACTIVE & SEEDED</span>
                </div>
                <div className="py-1.5 flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Verified Land Area</span>
                  <span className="text-slate-900 dark:text-white">4.5 Acres (Survey 142/2A)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Token Confirmation Modal */}
      {isCancelModalOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131b2e] border border-slate-200 dark:border-[#26334d] rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Cancel Token {activeToken}?
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  This will release your booked capacity slot and remove your position from the queue.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setIsCancelModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                No, Keep Token
              </button>
              <button
                onClick={handleConfirmCancelToken}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
              >
                Yes, Cancel Token
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
