import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Printer,
  Share2,
  ArrowLeft,
  User,
  Scale,
  CreditCard,
  ShieldCheck,
  Check
} from 'lucide-react';

export interface AcknowledgementData {
  acknowledgementNo: string;
  tokenNumber: string;
  issueDate: string;
  farmerName: string;
  farmerId: string;
  aadhaarMasked?: string;
  phone: string;
  village: string;
  district: string;
  state: string;
  bankRefId?: string;
  centreName: string;
  centreCode: string;
  appointmentDate: string;
  slotWindow: string;
  crop: string;
  quantityQtl: number;
  travelMode: string;
  recommendedDeparture: string;
  queuePosition?: number;
  status: string;
  paymentStatus: string;
  channel?: string;
}

export interface AcknowledgementSlipProps {
  data?: Partial<AcknowledgementData>;
  tokenNumber?: string;
  farmerName?: string;
  farmerPhone?: string;
  aadhaarMasked?: string;
  cropType?: string;
  quantityQtl?: number;
  centreName?: string;
  appointmentDate?: string;
  slotTime?: string;
  queuePosition?: number;
  status?: string;
  paymentStatus?: string;
  acknowledgementNo?: string;
  onBack?: () => void;
  onBackToDashboard?: () => void;
}

export const AcknowledgementSlip: React.FC<AcknowledgementSlipProps> = ({
  data,
  tokenNumber,
  farmerName,
  farmerPhone,
  aadhaarMasked,
  cropType,
  quantityQtl,
  centreName,
  appointmentDate,
  slotTime,
  queuePosition,
  status,
  paymentStatus,
  acknowledgementNo,
  onBack,
  onBackToDashboard
}) => {
  const [copied, setCopied] = useState(false);

  // Defaults based on active state or seeded booking
  const ack: AcknowledgementData = {
    acknowledgementNo: acknowledgementNo || data?.acknowledgementNo || `ACK-2026-${(tokenNumber || data?.tokenNumber || 'A124').replace(/\D/g, '')}`,
    tokenNumber: tokenNumber || data?.tokenNumber || 'A124',
    issueDate: data?.issueDate || new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    farmerName: farmerName || data?.farmerName || 'Ramesh Gowda',
    farmerId: data?.farmerId || 'FAR-KAR-89210',
    aadhaarMasked: aadhaarMasked || data?.aadhaarMasked || 'XXXX-XXXX-4321',
    phone: farmerPhone || data?.phone || '+91 98765 43210',
    village: data?.village || 'Kembhavi',
    district: data?.district || 'Yadgir',
    state: data?.state || 'Karnataka',
    bankRefId: data?.bankRefId || 'DBT-BANK-ACC-9021 (Canara Bank)',
    centreName: centreName || data?.centreName || 'Kembhavi Procurement Centre',
    centreCode: data?.centreCode || 'CENTRE-07',
    appointmentDate: appointmentDate || data?.appointmentDate || 'Today, 23 Sep 2026',
    slotWindow: slotTime || data?.slotWindow || '10:00 AM – 11:00 AM',
    crop: cropType || data?.crop || 'Wheat (Standard Milling Grade)',
    quantityQtl: quantityQtl !== undefined ? quantityQtl : (data?.quantityQtl || 35.0),
    travelMode: data?.travelMode || 'Motorcycle / Tractor',
    recommendedDeparture: data?.recommendedDeparture || '10:12 AM',
    queuePosition: queuePosition !== undefined ? queuePosition : (data?.queuePosition ?? 7),
    status: status || data?.status || 'WAITING',
    paymentStatus: paymentStatus || data?.paymentStatus || 'PAYMENT_PENDING',
    channel: data?.channel || 'APP',
  };

  const handlePrint = () => {
    window.print();
  };

  const handleShare = async () => {
    const textToShare = `AgriFlow Procurement Slip:\nToken: ${ack.tokenNumber}\nFarmer: ${ack.farmerName} (${ack.farmerId})\nCentre: ${ack.centreName}\nSlot: ${ack.slotWindow}\nRef No: ${ack.acknowledgementNo}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `AgriFlow Token Slip - ${ack.tokenNumber}`,
          text: textToShare,
          url: window.location.href,
        });
        return;
      } catch {
        // User cancelled or fallback to copy
      }
    }

    navigator.clipboard.writeText(textToShare);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const formatStatus = (s: string) => {
    switch (s?.toUpperCase()) {
      case 'BOOKED': return { label: 'Booked', color: 'badge-info' };
      case 'ARRIVED': return { label: 'Arrived at Gate', color: 'badge-normal' };
      case 'WAITING':
      case 'IN_QUEUE': return { label: 'In Virtual Queue', color: 'badge-warning' };
      case 'CALLED': return { label: 'Called to Counter', color: 'badge-critical' };
      case 'QUALITY_CHECK': return { label: 'Quality Inspection', color: 'badge-warning' };
      case 'WEIGHMENT': return { label: 'Weighbridge Active', color: 'badge-normal' };
      case 'COMPLETED': return { label: 'Procurement Completed', color: 'badge-normal' };
      default: return { label: s || 'Active', color: 'badge-info' };
    }
  };

  const statusInfo = formatStatus(ack.status);

  return (
    <div className="space-y-6">
      {/* Top Action Toolbar (Hidden during print) */}
      <div className="no-print flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-[#131b2e] p-3.5 rounded-2xl border border-slate-200 dark:border-[#26334d] shadow-xs">
        {(onBackToDashboard || onBack) ? (
          <button
            onClick={onBackToDashboard || onBack}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1e293b] transition-all border border-slate-200 dark:border-[#26334d] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
        ) : <div />}

        <div className="flex items-center justify-end gap-2 flex-wrap">
          <button
            onClick={handleShare}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-[#1e293b] dark:hover:bg-[#26334d] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#26334d] transition-all cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : <Share2 className="w-4 h-4" />}
            {copied ? 'Details Copied!' : 'Share Slip'}
          </button>

          <button
            onClick={handlePrint}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print / Download PDF (A4)
          </button>
        </div>
      </div>

      {/* Printable Receipt Paper (Formatted for standard A4 ratio) */}
      <div className="printable-slip-container max-w-3xl mx-auto bg-white dark:bg-[#131b2e] text-slate-900 dark:text-slate-100 rounded-2xl border-2 border-slate-300 dark:border-[#26334d] shadow-md p-6 sm:p-8 space-y-6">
        
        {/* Official Header */}
        <div className="border-b-2 border-slate-800 dark:border-slate-300 pb-5 text-center relative">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-left">
              <div className="w-11 h-11 rounded-xl bg-emerald-700 text-white flex items-center justify-center font-black text-lg">
                AF
              </div>
              <div>
                <span className="text-[11px] font-bold tracking-wider uppercase text-emerald-700 dark:text-emerald-400 block">
                  GOVERNMENT OF KARNATAKA
                </span>
                <span className="text-xs text-slate-600 dark:text-slate-400 font-medium block">
                  Department of Agriculture, Food & Civil Supplies
                </span>
              </div>
            </div>

            <div className="text-right">
              <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase">
                FRUITS / MSP VERIFIED
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-1">Ref: {ack.acknowledgementNo}</p>
            </div>
          </div>

          <div className="pt-2">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white uppercase font-mono">
              PROCUREMENT APPOINTMENT ACKNOWLEDGEMENT SLIP
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Smart Flow-Based Mandi Ingress & Capacity Booking Pass
            </p>
          </div>
        </div>

        {/* Hero Token & QR Code Block */}
        <div className="bg-slate-50 dark:bg-[#0b0f19] rounded-2xl p-5 border border-slate-200 dark:border-[#26334d] flex flex-col sm:flex-row items-center justify-between gap-5">
          <div className="space-y-1.5 text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <span className="text-xs font-bold font-mono text-emerald-700 dark:text-emerald-400 uppercase tracking-wide">
                CONFIRMED TOKEN NUMBER
              </span>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${statusInfo.color}`}>
                {statusInfo.label}
              </span>
            </div>

            <div className="text-5xl font-black text-slate-900 dark:text-white font-mono tracking-tight">
              {ack.tokenNumber}
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400">
              Allocated at: <strong className="text-slate-900 dark:text-white">{ack.centreName} ({ack.centreCode})</strong>
            </p>

            <div className="pt-1 flex items-center justify-center sm:justify-start gap-3 text-xs text-slate-600 dark:text-slate-400">
              <span>Queue Position: <strong className="text-slate-900 dark:text-white font-mono font-bold">#{ack.queuePosition}</strong></span>
              <span>•</span>
              <span>Leave Home: <strong className="text-emerald-600 dark:text-emerald-400 font-mono font-bold">{ack.recommendedDeparture}</strong></span>
            </div>
          </div>

          <div className="bg-white p-3 rounded-xl border-2 border-slate-800 shadow-xs flex flex-col items-center shrink-0">
            <QRCodeSVG value={`AGRIFLOW-TOKEN-${ack.tokenNumber}`} size={112} level="H" />
            <span className="text-[10px] font-mono font-bold text-slate-800 mt-1.5">
              SCAN AT MANDI GATE
            </span>
          </div>
        </div>

        {/* Detailed Two-Column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          
          {/* Column 1: Farmer & Registration Info */}
          <div className="border border-slate-200 dark:border-[#26334d] rounded-xl p-4 space-y-3 bg-white dark:bg-[#0b0f19]">
            <h3 className="font-bold font-mono text-slate-900 dark:text-white border-b border-slate-200 dark:border-[#26334d] pb-1.5 flex items-center gap-1.5 text-xs uppercase">
              <User className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Farmer & Beneficiary Details
            </h3>

            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Farmer Name:</span>
                <span className="font-bold text-slate-900 dark:text-white">{ack.farmerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">FRUITS / Farmer ID:</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">{ack.farmerId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Registered Mobile:</span>
                <span className="font-mono text-slate-900 dark:text-white">{ack.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Village / Taluk:</span>
                <span className="text-slate-900 dark:text-white">{ack.village}, {ack.district}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">DBT Bank Account:</span>
                <span className="font-mono text-emerald-700 dark:text-emerald-400 font-semibold">{ack.bankRefId}</span>
              </div>
            </div>
          </div>

          {/* Column 2: Consignment & Appointment Info */}
          <div className="border border-slate-200 dark:border-[#26334d] rounded-xl p-4 space-y-3 bg-white dark:bg-[#0b0f19]">
            <h3 className="font-bold font-mono text-slate-900 dark:text-white border-b border-slate-200 dark:border-[#26334d] pb-1.5 flex items-center gap-1.5 text-xs uppercase">
              <Scale className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Consignment & Slot Schedule
            </h3>

            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Crop / Produce:</span>
                <span className="font-bold text-slate-900 dark:text-white">{ack.crop}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Expected Quantity:</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">{ack.quantityQtl} Quintals</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Appointment Date:</span>
                <span className="font-semibold text-slate-900 dark:text-white">{ack.appointmentDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Allocated Window:</span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{ack.slotWindow}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Booking Channel:</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {ack.channel === 'CALL_IVR' ? 'Toll-Free Call (1800-425-AGRI)' : 'Farmer Mobile Portal'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Payment & Security Section */}
        <div className="border border-slate-200 dark:border-[#26334d] rounded-xl p-4 bg-slate-50/70 dark:bg-[#0b0f19]/70 text-xs space-y-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span className="font-bold text-slate-900 dark:text-white">PAYMENT ASSURANCE (DIRECT BENEFIT TRANSFER)</span>
            </div>
            <span className="font-mono text-xs font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 px-2 py-0.5 rounded">
              MSP RATE APPLICABLE: ₹2,275 / QTL
            </span>
          </div>

          <p className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
            Payout will be transferred directly via Aadhaar-linked DBT into your bank account ({ack.bankRefId}) within 48 to 72 hours of digital weighbridge completion and electronic quality clearance.
          </p>
        </div>

        {/* Mandatory Ingress Guidelines for Farmers */}
        <div className="border-t border-dashed border-slate-300 dark:border-slate-700 pt-4 text-[11px] text-slate-600 dark:text-slate-400 space-y-1.5">
          <div className="font-bold text-slate-900 dark:text-white uppercase font-mono flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            Mandatory Instructions for Farmer:
          </div>
          <ul className="list-disc pl-5 space-y-1">
            <li>Carry this printed slip or show the digital QR code on your mobile at the procurement centre security gate.</li>
            <li>Please carry original Aadhaar Card and bank passbook/cancelled cheque for initial biometric or FRUITS verification.</li>
            <li>Adhere to the recommended leave-home departure time ({ack.recommendedDeparture}) to prevent overcrowding and ensure fast weighbridge clearance.</li>
            <li>Ensure produce moisture content is below 12% to prevent quality re-test delays.</li>
          </ul>
        </div>

        {/* Verification Footer & Digital Signature */}
        <div className="border-t-2 border-slate-800 dark:border-slate-300 pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-[10px] text-slate-500 dark:text-slate-400 font-mono">
          <div>
            <span>SYSTEM-GENERATED ELECTRONIC SLIP • NO MANUAL SIGNATURE REQUIRED</span>
            <p>Generated: {ack.issueDate} • Verification ID: {ack.acknowledgementNo}</p>
          </div>

          <div className="text-center sm:text-right">
            <span className="text-emerald-700 dark:text-emerald-400 font-bold block">KARNATAKA STATE FOOD & CIVIL SUPPLIES CORP.</span>
            <span>Digital Mandi Orchestration Gateway (AgriFlow)</span>
          </div>
        </div>

      </div>
    </div>
  );
};
