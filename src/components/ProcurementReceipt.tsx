import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Printer,
  Share2,
  ArrowLeft,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Scale,
  CreditCard,
  Building2,
  Check
} from 'lucide-react';

export interface ProcurementReceiptData {
  government?: {
    department: string;
    kannadaDept?: string;
    state: string;
    kannadaState?: string;
    scheme: string;
  };
  centre?: {
    id: string;
    code: string;
    name: string;
    kannadaName?: string;
    address: string;
    district: string;
    state: string;
    pincode: string;
    contact: string;
    officerInCharge: string;
  };
  receiptNumber: string;
  tokenNumber: string;
  bookingId?: string;
  acknowledgementNo?: string;
  issueDate: string;
  issueTime?: string;
  farmer: {
    name: string;
    farmerRefId: string;
    aadhaarMasked?: string;
    mobile: string;
    village: string;
    district: string;
    state: string;
  };
  tokenDetails: {
    tokenNumber: string;
    bookingDate: string;
    appointmentDate: string;
    slotWindow: string;
    centreName: string;
    centreCode: string;
    queueNumber?: string;
    verificationStatus: string;
  };
  produce: {
    crop: string;
    variety: string;
    expectedQuantityQtl: number;
    actualWeighedQuantityQtl: number;
    expectedQuantityKg?: number;
    actualWeighedQuantityKg?: number;
    qualityGrade: string;
    moisturePercent: number;
    foreignMatterPercent?: number;
    damagedGrainsPercent?: number;
    qualityApprovalCode?: string;
  };
  weightBreakdown: {
    grossWeightKg: number;
    grossWeightQtl: number;
    tareWeightKg: number;
    tareWeightQtl: number;
    netWeightKg: number;
    netWeightQtl: number;
    formula?: string;
    weighbridgeScaleId?: string;
  };
  financials: {
    ratePerQtl: number;
    ratePerKg: string;
    grossAmount: number;
    deductions: number;
    deductionReason?: string;
    finalPayableAmount: number;
    finalPayableAmountInWords?: string;
  };
  payment: {
    status: 'PAID' | 'PROCESSING' | 'PENDING' | 'FAILED' | string;
    paymentMethod: string;
    bankName: string;
    bankAccountMasked: string;
    ifscCode: string;
    transactionRefId: string;
    disbursementDate: string;
  };
  security: {
    qrCodeData: string;
    digitalSignatureHash: string;
    officerSealText: string;
    statutoryNotice: string;
  };
}

interface ProcurementReceiptProps {
  tokenNumber?: string;
  initialData?: ProcurementReceiptData;
  autoPrint?: boolean;
  onAutoPrintDone?: () => void;
  onBackToDashboard?: () => void;
}

export const ProcurementReceipt: React.FC<ProcurementReceiptProps> = ({
  tokenNumber = 'A124',
  initialData,
  autoPrint = false,
  onAutoPrintDone,
  onBackToDashboard,
}) => {
  const [data, setData] = useState<ProcurementReceiptData | null>(initialData || null);
  const [loading, setLoading] = useState(!initialData);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function fetchReceipt() {
      try {
        const cleanToken = tokenNumber.replace(/^AGRIFLOW-TOKEN-/i, '').replace(/^TOKEN-/i, '').trim();
        const res = await fetch(`/api/tokens/${encodeURIComponent(cleanToken)}/receipt`);
        if (res.ok) {
          const json = await res.json();
          if (isMounted) setData(json);
        }
      } catch (err) {
        console.error('Failed to load receipt:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    if (!initialData) {
      fetchReceipt();
    }
    return () => {
      isMounted = false;
    };
  }, [tokenNumber, initialData]);

  useEffect(() => {
    if (autoPrint && !loading) {
      const timer = window.setTimeout(() => {
        window.print();
        onAutoPrintDone?.();
      }, 150);
      return () => window.clearTimeout(timer);
    }
  }, [autoPrint, loading, onAutoPrintDone]);

  const handlePrint = () => {
    window.print();
  };

  const handleShare = async () => {
    if (!data) return;
    const textToShare = `AgriFlow Procurement Receipt:\nReceipt No: ${data.receiptNumber}\nToken: ${data.tokenNumber}\nFarmer: ${data.farmer.name} (${data.farmer.farmerRefId})\nProduce: ${data.produce.crop} - Net Wt: ${data.weightBreakdown.netWeightQtl} qtl\nPayable Amount: ₹${data.financials.finalPayableAmount.toLocaleString('en-IN')}\nStatus: ${data.payment.status}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `AgriFlow Receipt - ${data.receiptNumber}`,
          text: textToShare,
          url: window.location.href,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }

    if (navigator.clipboard) {
      await navigator.clipboard.writeText(textToShare);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-[#131b2e] rounded-2xl p-12 text-center border border-slate-200 dark:border-[#26334d]">
        <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs text-slate-600 dark:text-slate-400 font-mono">
          Loading Official Procurement Receipt...
        </p>
      </div>
    );
  }

  // Fallback defaults if receipt not found
  const r: ProcurementReceiptData = data || {
    government: {
      department: 'Department of Food, Civil Supplies & Consumer Affairs',
      kannadaDept: 'ಆಹಾರ, ನಾಗರಿಕ ಸರಬರಾಜು ಮತ್ತು ಗ್ರಾಹಕರ ವ್ಯವಹಾರಗಳ ಇಲಾಖೆ',
      state: 'Government of Karnataka',
      kannadaState: 'ಕರ್ನಾಟಕ ಸರ್ಕಾರ',
      scheme: 'Minimum Support Price (MSP) Direct Procurement Operations 2026',
    },
    centre: {
      id: 'c7',
      code: 'CENTRE-07',
      name: 'Kembhavi Procurement Centre',
      kannadaName: 'ಕೆಂಭಾವಿ ಖರೀದಿ ಕೇಂದ್ರ',
      address: 'APMC Yard, Near Bus Stand, Kembhavi',
      district: 'Yadgir',
      state: 'Karnataka',
      pincode: '585216',
      contact: '1800-425-AGRI / 08472-234567',
      officerInCharge: 'Suresh Patil (Procurement Officer ID: KAR-PO-7712)',
    },
    receiptNumber: `RCP-2026-${tokenNumber.replace(/\D/g, '') || '89210'}`,
    tokenNumber,
    bookingId: `b${tokenNumber.toLowerCase()}`,
    acknowledgementNo: `ACK-2026-${tokenNumber.replace(/\D/g, '') || '89210'}`,
    issueDate: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    issueTime: '11:28 AM',
    farmer: {
      name: 'Ramesh Gowda',
      farmerRefId: 'FAR-KAR-89210',
      aadhaarMasked: 'XXXX-XXXX-4321',
      mobile: '+91 98765 43210',
      village: 'Kembhavi',
      district: 'Yadgir',
      state: 'Karnataka',
    },
    tokenDetails: {
      tokenNumber,
      bookingDate: '23 Sep 2026',
      appointmentDate: '23 Sep 2026',
      slotWindow: '10:00 AM – 11:00 AM',
      centreName: 'Kembhavi Procurement Centre',
      centreCode: 'CENTRE-07',
      queueNumber: '#7',
      verificationStatus: 'COMPLETED & VERIFIED',
    },
    produce: {
      crop: 'Wheat (Sharbati A-Grade)',
      variety: 'Fair Average Quality (FAQ) Grade A',
      expectedQuantityQtl: 35.0,
      actualWeighedQuantityQtl: 35.0,
      expectedQuantityKg: 3500,
      actualWeighedQuantityKg: 3500,
      qualityGrade: 'FAIR AVERAGE QUALITY (FAQ) — GRADE A',
      moisturePercent: 11.8,
      foreignMatterPercent: 0.8,
      damagedGrainsPercent: 1.2,
      qualityApprovalCode: `QC-KMB-${tokenNumber}-PASS`,
    },
    weightBreakdown: {
      grossWeightKg: 4200,
      grossWeightQtl: 42.0,
      tareWeightKg: 700,
      tareWeightQtl: 7.0,
      netWeightKg: 3500,
      netWeightQtl: 35.0,
      formula: 'Net Weight (35.0 qtl) = Gross Weight (42.0 qtl) - Tare Weight (7.0 qtl)',
      weighbridgeScaleId: 'WB-SCALE-KMB-04 (Digital NIST Synced)',
    },
    financials: {
      ratePerQtl: 2275,
      ratePerKg: '22.75',
      grossAmount: 79625,
      deductions: 0,
      deductionReason: 'NIL (Standard FAQ Grade)',
      finalPayableAmount: 79625,
      finalPayableAmountInWords: 'Seventy-Nine Thousand Six Hundred Twenty-Five Rupees Only',
    },
    payment: {
      status: 'PROCESSING',
      paymentMethod: 'Direct Benefit Transfer (DBT / PFMS)',
      bankName: 'Canara Bank',
      bankAccountMasked: 'XXXX XXXX 9021',
      ifscCode: 'CNRB0002491',
      transactionRefId: `TXN-DBT-2026-${tokenNumber.replace(/\D/g, '') || '89210'}`,
      disbursementDate: '23 Sep 2026',
    },
    security: {
      qrCodeData: `AGRIFLOW-RECEIPT-${tokenNumber}-RCP-2026-89210`,
      digitalSignatureHash: `SHA256:7c9e8d4a1b023f54817a9410${tokenNumber.toLowerCase()}2026`,
      officerSealText: 'Authorized Procurement Officer — APMC Kembhavi',
      statutoryNotice:
        'This is a computer-generated statutory receipt under the Karnataka Agriculture Procurement Act 2026. No physical signature required.',
    },
  };

  const getPaymentStatusBadge = (status: string) => {
    switch (status) {
      case 'PAID':
        return (
          <span className="inline-flex items-center gap-1 bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 px-3 py-1 rounded-full text-xs font-bold font-mono">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            PAID / DBT CREDITED
          </span>
        );
      case 'PROCESSING':
        return (
          <span className="inline-flex items-center gap-1 bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 px-3 py-1 rounded-full text-xs font-bold font-mono">
            <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 animate-spin" />
            PROCESSING VIA DBT
          </span>
        );
      case 'FAILED':
        return (
          <span className="inline-flex items-center gap-1 bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-700 px-3 py-1 rounded-full text-xs font-bold font-mono">
            FAILED / RETRY
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-300 border border-slate-300 dark:border-slate-700 px-3 py-1 rounded-full text-xs font-bold font-mono">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      {/* Action Toolbar (Hidden in Print) */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#131b2e] p-3 sm:p-4 rounded-2xl border border-slate-200 dark:border-[#26334d] shadow-xs print:hidden">
        <div className="flex items-center gap-2">
          {onBackToDashboard && (
            <button
              onClick={onBackToDashboard}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#0b0f19] dark:hover:bg-[#1a243d] text-slate-700 dark:text-slate-200 transition-all cursor-pointer border border-slate-200 dark:border-[#26334d]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Dashboard
            </button>
          )}
          <span className="text-xs font-bold text-slate-900 dark:text-white font-mono hidden sm:inline">
            Receipt: {r.receiptNumber}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleShare}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#0b0f19] dark:hover:bg-[#1a243d] text-slate-700 dark:text-slate-200 transition-all cursor-pointer border border-slate-200 dark:border-[#26334d]"
            title="Share or Copy Receipt Info"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                Copied!
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                Share
              </>
            )}
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-all cursor-pointer"
            title="Print or Save as PDF"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / PDF
          </button>
        </div>
      </div>

      {/* ================= OFFICIAL PROCUREMENT RECEIPT (A4 COMPATIBLE) ================= */}
      <div className="printable-slip-container bg-white dark:bg-[#131b2e] rounded-2xl border-2 border-slate-300 dark:border-[#26334d] p-5 sm:p-8 text-slate-900 dark:text-slate-100 shadow-sm print:p-0 print:border-none print:shadow-none print:bg-white print:text-black">
        
        {/* Government Top Header */}
        <div className="text-center pb-4 border-b-2 border-slate-800 dark:border-slate-300 print:border-black space-y-1">
          <div className="flex items-center justify-center gap-3">
            <div className="w-9 h-9 rounded-full bg-emerald-700 text-white font-black text-sm flex items-center justify-center border-2 border-emerald-800 print:border-black shrink-0">
              KA
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black tracking-wide uppercase font-serif text-slate-900 dark:text-white print:text-black">
                {r.government?.state || 'GOVERNMENT OF KARNATAKA'}
              </h2>
              <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 print:text-black">
                {r.government?.kannadaState} — {r.government?.kannadaDept}
              </p>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400 print:text-black">
                {r.government?.department || 'Department of Food, Civil Supplies & Consumer Affairs'}
              </p>
            </div>
          </div>

          <div className="pt-2">
            <h1 className="text-base sm:text-lg font-black tracking-tight uppercase bg-slate-100 dark:bg-[#0b0f19] print:bg-transparent py-1 px-3 rounded-lg inline-block border border-slate-300 dark:border-[#26334d] print:border-black text-slate-900 dark:text-white print:text-black font-mono">
              OFFICIAL PROCUREMENT RECEIPT / ಅಧಿಕೃತ ಖರೀದಿ ರಸೀದಿ
            </h1>
          </div>

          <p className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black font-mono">
            {r.government?.scheme}
          </p>
        </div>

        {/* Centre & Reference Meta Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 border-b border-slate-200 dark:border-[#26334d] print:border-black text-xs font-mono">
          <div>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black block uppercase font-sans font-semibold">
              Receipt Number
            </span>
            <span className="font-black text-slate-900 dark:text-white print:text-black text-sm">
              {r.receiptNumber}
            </span>
          </div>

          <div>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black block uppercase font-sans font-semibold">
              Token Number
            </span>
            <span className="font-black text-emerald-700 dark:text-emerald-400 print:text-black text-sm">
              {r.tokenNumber}
            </span>
          </div>

          <div>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black block uppercase font-sans font-semibold">
              Procurement Centre
            </span>
            <span className="font-bold text-slate-800 dark:text-white print:text-black truncate block">
              {r.centre?.name}
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black">
              ({r.centre?.code})
            </span>
          </div>

          <div>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black block uppercase font-sans font-semibold">
              Date & Time Issued
            </span>
            <span className="font-bold text-slate-900 dark:text-white print:text-black">
              {r.issueDate}, {r.issueTime}
            </span>
          </div>
        </div>

        {/* Section 1: Farmer & Consignment Booking Details */}
        <div className="py-4 border-b border-slate-200 dark:border-[#26334d] print:border-black">
          <h3 className="text-xs font-bold text-slate-900 dark:text-white print:text-black uppercase tracking-wider mb-2.5 font-mono flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-emerald-600 print:text-black" />
            1. Farmer & Consignment Particulars
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 dark:bg-[#0b0f19] print:bg-transparent p-3 rounded-xl border border-slate-200 dark:border-[#26334d] print:border-black">
            <div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black block font-semibold">
                Farmer Name
              </span>
              <strong className="text-slate-900 dark:text-white print:text-black text-sm">
                {r.farmer.name}
              </strong>
            </div>

            <div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black block font-semibold">
                Farmer Registration ID
              </span>
              <strong className="font-mono text-emerald-800 dark:text-emerald-400 print:text-black">
                {r.farmer.farmerRefId}
              </strong>
            </div>

            <div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black block font-semibold">
                Aadhaar (Masked) / Phone
              </span>
              <span className="font-mono text-slate-800 dark:text-slate-200 print:text-black">
                {r.farmer.aadhaarMasked || 'XXXX-XXXX-4321'} • {r.farmer.mobile}
              </span>
            </div>

            <div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black block font-semibold">
                Village / District / State
              </span>
              <span className="text-slate-800 dark:text-slate-200 print:text-black">
                {r.farmer.village}, {r.farmer.district}, {r.farmer.state}
              </span>
            </div>
          </div>
        </div>

        {/* Section 2: Quality Inspection Assessment */}
        <div className="py-4 border-b border-slate-200 dark:border-[#26334d] print:border-black">
          <h3 className="text-xs font-bold text-slate-900 dark:text-white print:text-black uppercase tracking-wider mb-2.5 font-mono flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 print:text-black" />
            2. Produce & Quality Inspection Assessment
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 dark:bg-[#0b0f19] print:bg-transparent p-3 rounded-xl border border-slate-200 dark:border-[#26334d] print:border-black">
            <div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black block font-semibold">
                Crop & Variety
              </span>
              <strong className="text-slate-900 dark:text-white print:text-black">
                {r.produce.crop}
              </strong>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black block">
                {r.produce.variety}
              </span>
            </div>

            <div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black block font-semibold">
                Quality Grade
              </span>
              <span className="bg-emerald-100 dark:bg-emerald-950 print:bg-transparent text-emerald-800 dark:text-emerald-300 print:text-black font-bold font-mono px-2 py-0.5 rounded text-[11px] border border-emerald-300 dark:border-emerald-700 print:border-none">
                {r.produce.qualityGrade}
              </span>
            </div>

            <div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black block font-semibold">
                Moisture Level (%)
              </span>
              <strong className="font-mono text-slate-900 dark:text-white print:text-black">
                {r.produce.moisturePercent}%
              </strong>{' '}
              <span className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black">
                (Max permissible: 14.0%)
              </span>
            </div>

            <div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black block font-semibold">
                QC Verification Code
              </span>
              <span className="font-mono font-bold text-slate-700 dark:text-slate-300 print:text-black">
                {r.produce.qualityApprovalCode || `QC-${(r.centre?.code || 'CENTRE07').replace(/[^A-Z0-9]/gi, '')}-${r.tokenNumber}-PASS`}
              </span>
            </div>
          </div>
        </div>

        {/* Section 3: Official Weighbridge Weight Breakdown */}
        <div className="py-4 border-b border-slate-200 dark:border-[#26334d] print:border-black">
          <h3 className="text-xs font-bold text-slate-900 dark:text-white print:text-black uppercase tracking-wider mb-2.5 font-mono flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5 text-emerald-600 print:text-black" />
            3. Digital Weighbridge Scale Measurements (NIST / Legal Metrology)
          </h3>

          <div className="grid grid-cols-3 gap-3 text-center mb-3">
            <div className="p-3 bg-slate-50 dark:bg-[#0b0f19] print:bg-transparent rounded-xl border border-slate-200 dark:border-[#26334d] print:border-black">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 print:text-black block font-semibold">
                Gross Weight (Loaded)
              </span>
              <strong className="text-base sm:text-lg font-mono font-black text-slate-900 dark:text-white print:text-black">
                {r.weightBreakdown.grossWeightQtl} Quintals
              </strong>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black font-mono block">
                ({r.weightBreakdown.grossWeightKg} kg)
              </span>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-[#0b0f19] print:bg-transparent rounded-xl border border-slate-200 dark:border-[#26334d] print:border-black">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 print:text-black block font-semibold">
                Tare Weight (Empty Vehicle)
              </span>
              <strong className="text-base sm:text-lg font-mono font-black text-slate-900 dark:text-white print:text-black">
                {r.weightBreakdown.tareWeightQtl} Quintals
              </strong>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black font-mono block">
                ({r.weightBreakdown.tareWeightKg} kg)
              </span>
            </div>

            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 print:bg-transparent rounded-xl border-2 border-emerald-500 dark:border-emerald-600 print:border-black">
              <span className="text-[11px] text-emerald-800 dark:text-emerald-300 print:text-black block font-bold">
                Net Accepted Weight
              </span>
              <strong className="text-base sm:text-lg font-mono font-black text-emerald-700 dark:text-emerald-400 print:text-black">
                {r.weightBreakdown.netWeightQtl} Quintals
              </strong>
              <span className="text-[10px] text-emerald-700 dark:text-emerald-400 print:text-black font-mono block">
                ({r.weightBreakdown.netWeightKg} kg)
              </span>
            </div>
          </div>

          {/* Formula Display */}
          <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-[#0b0f19] print:bg-transparent border border-slate-200 dark:border-[#26334d] print:border-black text-xs font-mono flex items-center justify-between flex-wrap gap-2">
            <div>
              <span className="text-slate-500 dark:text-slate-400 print:text-black font-sans font-semibold mr-2">
                Weighment Formula:
              </span>
              <strong className="text-slate-900 dark:text-white print:text-black">
                Net Weight = Gross ({r.weightBreakdown.grossWeightQtl} qtl) - Tare ({r.weightBreakdown.tareWeightQtl} qtl) = {r.weightBreakdown.netWeightQtl} Quintals
              </strong>
            </div>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black">
              {r.weightBreakdown.weighbridgeScaleId || 'Digital Scale NIST Validated'}
            </span>
          </div>
        </div>

        {/* Section 4: Minimum Support Price (MSP) Financial Valuation */}
        <div className="py-4 border-b border-slate-200 dark:border-[#26334d] print:border-black">
          <h3 className="text-xs font-bold text-slate-900 dark:text-white print:text-black uppercase tracking-wider mb-2.5 font-mono flex items-center gap-1.5">
            <CreditCard className="w-3.5 h-3.5 text-emerald-600 print:text-black" />
            4. Minimum Support Price (MSP) Valuation & Payable Summary
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-xs font-mono border-collapse">
              <thead>
                <tr className="bg-slate-100 dark:bg-[#0b0f19] print:bg-transparent border-b border-slate-300 dark:border-[#26334d] print:border-black text-left text-slate-600 dark:text-slate-300 print:text-black">
                  <th className="py-2 px-3">Description</th>
                  <th className="py-2 px-3 text-right">Net Weight</th>
                  <th className="py-2 px-3 text-right">MSP Rate / Quintal</th>
                  <th className="py-2 px-3 text-right">Gross Amount</th>
                  <th className="py-2 px-3 text-right">Deductions</th>
                  <th className="py-2 px-3 text-right font-bold text-slate-900 dark:text-white print:text-black">
                    Final Payable Amount
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-[#26334d] print:divide-black">
                <tr>
                  <td className="py-3 px-3">
                    <strong className="text-slate-900 dark:text-white print:text-black font-sans">
                      {r.produce.crop}
                    </strong>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black block">
                      Grade A FAQ Procurement Rate ₹{r.financials.ratePerKg}/kg
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-bold">
                    {r.weightBreakdown.netWeightQtl} qtl
                  </td>
                  <td className="py-3 px-3 text-right">
                    ₹{r.financials.ratePerQtl.toLocaleString('en-IN')}.00
                  </td>
                  <td className="py-3 px-3 text-right">
                    ₹{r.financials.grossAmount.toLocaleString('en-IN')}.00
                  </td>
                  <td className="py-3 px-3 text-right text-emerald-700 dark:text-emerald-400 print:text-black">
                    ₹{r.financials.deductions.toLocaleString('en-IN')}.00
                  </td>
                  <td className="py-3 px-3 text-right font-black text-base sm:text-lg text-emerald-700 dark:text-emerald-400 print:text-black">
                    ₹{r.financials.finalPayableAmount.toLocaleString('en-IN')}.00
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-2 p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 print:bg-transparent border border-emerald-200 dark:border-emerald-800 print:border-black flex items-center justify-between text-xs flex-wrap gap-2">
            <div>
              <span className="text-slate-600 dark:text-slate-400 print:text-black font-sans font-semibold">
                Amount in Words:
              </span>{' '}
              <strong className="text-emerald-900 dark:text-emerald-200 print:text-black font-serif italic">
                {r.financials.finalPayableAmountInWords || 'Seventy-Nine Thousand Six Hundred Twenty-Five Rupees Only'}
              </strong>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black font-sans font-semibold uppercase">
                Payment Status:
              </span>
              {getPaymentStatusBadge(r.payment.status)}
            </div>
          </div>
        </div>

        {/* Section 5: Direct Benefit Transfer (DBT) & Banking Particulars */}
        <div className="py-4 border-b border-slate-200 dark:border-[#26334d] print:border-black">
          <h3 className="text-xs font-bold text-slate-900 dark:text-white print:text-black uppercase tracking-wider mb-2.5 font-mono flex items-center gap-1.5">
            <CreditCard className="w-3.5 h-3.5 text-emerald-600 print:text-black" />
            5. Direct Benefit Transfer (DBT) & Account Settlement Details
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 dark:bg-[#0b0f19] print:bg-transparent p-3 rounded-xl border border-slate-200 dark:border-[#26334d] print:border-black font-mono">
            <div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black block font-sans font-semibold">
                Disbursement Mode
              </span>
              <strong className="text-slate-900 dark:text-white print:text-black">
                {r.payment.paymentMethod}
              </strong>
            </div>

            <div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black block font-sans font-semibold">
                Bank & Account (Masked)
              </span>
              <strong className="text-slate-900 dark:text-white print:text-black">
                {r.payment.bankName}
              </strong>
              <span className="text-[10px] text-slate-600 dark:text-slate-400 print:text-black block">
                A/C: {r.payment.bankAccountMasked}
              </span>
            </div>

            <div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black block font-sans font-semibold">
                IFSC Code / Mandate
              </span>
              <span className="text-slate-800 dark:text-slate-200 print:text-black">
                {r.payment.ifscCode} (PFMS Verified)
              </span>
            </div>

            <div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black block font-sans font-semibold">
                Transaction Reference ID
              </span>
              <strong className="text-emerald-800 dark:text-emerald-400 print:text-black truncate block">
                {r.payment.transactionRefId}
              </strong>
            </div>
          </div>
        </div>

        {/* Section 6: Security Verification, QR Code & Officer Signatures */}
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="bg-white p-2 rounded-xl border border-slate-300 dark:border-slate-700 print:border-black shrink-0">
              <QRCodeSVG
                value={r.security.qrCodeData}
                size={84}
                level="M"
                bgColor="#ffffff"
                fgColor="#000000"
              />
            </div>
            <div className="text-xs space-y-1">
              <span className="font-mono font-bold text-slate-900 dark:text-white print:text-black block">
                QR Verification Authentic
              </span>
              <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 print:text-black break-all max-w-xs">
                {r.security.digitalSignatureHash}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black max-w-sm">
                {r.security.statutoryNotice}
              </p>
            </div>
          </div>

          <div className="text-center sm:text-right border-t sm:border-t-0 sm:border-l border-slate-200 dark:border-[#26334d] print:border-black pt-3 sm:pt-0 sm:pl-6 shrink-0 space-y-2">
            <div className="inline-block px-3 py-1 rounded border border-dashed border-emerald-600 dark:border-emerald-400 print:border-black text-[10px] font-mono text-emerald-800 dark:text-emerald-400 print:text-black uppercase font-bold">
              DIGITALLY VERIFIED & APPROVED
            </div>
            <div>
              <strong className="text-xs font-mono block text-slate-900 dark:text-white print:text-black">
                {r.centre?.officerInCharge || 'Authorized Procurement Officer'}
              </strong>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 print:text-black block">
                {r.centre?.address || `${r.centre?.name || 'Procurement Centre'} • ${r.centre?.district || 'Yadgir'} District`}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
