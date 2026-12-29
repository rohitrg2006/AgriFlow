import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileText,
  RefreshCw,
  Check
} from 'lucide-react';
import type { PaymentTransaction } from '../../server/dbInMemory';

interface PaymentStatusViewProps {
  farmerId?: string;
  defaultToken?: string;
  onViewReceipt?: (tokenNumber: string) => void;
}

export const PaymentStatusView: React.FC<PaymentStatusViewProps> = ({
  farmerId = 'FAR-KAR-89210',
  defaultToken = 'A124',
  onViewReceipt,
}) => {
  const [searchQuery, setSearchQuery] = useState(defaultToken);
  const [isSearching, setIsSearching] = useState(false);
  const [searchedPayment, setSearchedPayment] = useState<PaymentTransaction | null>(null);
  const [searchError, setSearchError] = useState('');
  const [myPayments, setMyPayments] = useState<PaymentTransaction[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  // Fetch farmer's payment history on mount
  useEffect(() => {
    let isMounted = true;
    async function loadPayments() {
      try {
        const res = await fetch(`/api/payments/farmer/${encodeURIComponent(farmerId)}`);
        if (res.ok) {
          const list = await res.json();
          if (isMounted) {
            setMyPayments(list);
            // Default select the active token's payment or the first one
            const active = list.find((p: PaymentTransaction) => p.tokenNumber === defaultToken) || list[0];
            if (active) setSearchedPayment(active);
          }
        }
      } catch (err) {
        console.error('Error fetching payments:', err);
      } finally {
        if (isMounted) setLoadingHistory(false);
      }
    }
    loadPayments();
    return () => {
      isMounted = false;
    };
  }, [farmerId, defaultToken]);

  // Handle Search
  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = searchQuery.trim().toUpperCase();
    if (!query) return;

    setIsSearching(true);
    setSearchError('');

    try {
      const res = await fetch(`/api/payments/search?q=${encodeURIComponent(query)}`);
      if (res.ok) {
        const data = await res.json();
        setSearchedPayment(data);
      } else {
        const err = await res.json();
        setSearchError(err.error || `No payment record found for "${query}"`);
      }
    } catch {
      setSearchError('Network error connecting to payment gateway. Please retry.');
    } finally {
      setIsSearching(false);
    }
  };

  const getStatusCardStyle = (status: string) => {
    switch (status) {
      case 'PAID':
        return {
          bg: 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800',
          badgeBg: 'bg-emerald-600 text-white',
          textColor: 'text-emerald-900 dark:text-emerald-200',
          icon: <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />,
          title: 'PAYMENT COMPLETED (PAID)',
          desc: 'Direct Benefit Transfer (DBT) has been successfully credited to the registered bank account.',
        };
      case 'PROCESSING':
        return {
          bg: 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-800',
          badgeBg: 'bg-amber-500 text-white',
          textColor: 'text-amber-900 dark:text-amber-200',
          icon: <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400 animate-spin" />,
          title: 'PAYMENT IN PROCESS',
          desc: 'Procurement verified. Payment mandate is processing via Public Financial Management System (PFMS).',
        };
      case 'FAILED':
        return {
          bg: 'bg-red-50 dark:bg-red-950/60 border-red-300 dark:border-red-800',
          badgeBg: 'bg-red-600 text-white',
          textColor: 'text-red-900 dark:text-red-200',
          icon: <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />,
          title: 'PAYMENT DISBURSEMENT FAILED',
          desc: 'Bank account validation rejected by clearing bank. Please authenticate details at the centre desk.',
        };
      default:
        return {
          bg: 'bg-slate-50 dark:bg-[#131b2e] border-slate-300 dark:border-[#26334d]',
          badgeBg: 'bg-slate-600 text-white',
          textColor: 'text-slate-800 dark:text-slate-200',
          icon: <Clock className="w-5 h-5 text-slate-500" />,
          title: 'PAYMENT PENDING',
          desc: 'Weighment or quality approval pending. Payment will be initiated immediately upon completion.',
        };
    }
  };

  const currentDisplay = searchedPayment || (myPayments.length > 0 ? myPayments[0] : null);
  const cardStyle = currentDisplay ? getStatusCardStyle(currentDisplay.status) : getStatusCardStyle('PROCESSING');

  // Timeline steps builder
  const timelineSteps = [
    {
      title: 'Procurement Completed',
      desc: 'Quality verified & weighbridge weight locked',
      done: currentDisplay?.timeline?.procurementCompleted ?? true,
      current: false,
    },
    {
      title: 'Amount Calculated',
      desc: `Net weight × MSP rate calculated (₹${currentDisplay?.finalAmount?.toLocaleString('en-IN') || '79,625'})`,
      done: currentDisplay?.timeline?.amountCalculated ?? true,
      current: false,
    },
    {
      title: 'Payment Initiated',
      desc: 'DBT mandate generated and signed by Procurement Officer',
      done: currentDisplay?.timeline?.paymentInitiated ?? true,
      current: currentDisplay?.status === 'PROCESSING' && !currentDisplay?.timeline?.paymentProcessing,
    },
    {
      title: 'Payment Processing',
      desc: 'Aadhaar Payment Bridge / PFMS processing clearing cycle',
      done: currentDisplay?.timeline?.paymentCompleted ?? false,
      current: currentDisplay?.status === 'PROCESSING',
    },
    {
      title: 'Payment Completed',
      desc: `Credited to ${currentDisplay?.bankName || 'Registered Bank'} (${currentDisplay?.bankAccountMasked || 'XXXX XXXX 9021'})`,
      done: currentDisplay?.status === 'PAID',
      current: false,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner / Search bar */}
      <div className="bg-white dark:bg-[#131b2e] p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-[#26334d] shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 font-mono">
              <CreditCard className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              DIRECT BENEFIT TRANSFER (DBT) PAYMENT TRACKER
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Track government Minimum Support Price (MSP) disbursements directly to your Aadhaar-linked bank account
            </p>
          </div>

          <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/80 px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800">
            Aadhaar DBT Enabled
          </span>
        </div>

        {/* Search input form */}
        <form onSubmit={handleSearch} className="flex items-center gap-2 max-w-xl">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Token Number (e.g. A124) or Receipt No (e.g. RCP-2026-89210)..."
              className="w-full bg-slate-50 dark:bg-[#0b0f19] border border-slate-300 dark:border-[#26334d] rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white font-mono placeholder:text-slate-400 focus:outline-emerald-600"
            />
          </div>

          <button
            type="submit"
            disabled={isSearching}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
          >
            {isSearching ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
            <span>Track Payment</span>
          </button>
        </form>

        {searchError && (
          <div className="p-3 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
            {searchError}
          </div>
        )}
      </div>

      {/* 4 Status Indicator Highlights (Section 6 Requirement) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div
          onClick={() => {
            const paid = myPayments.find((p) => p.status === 'PAID');
            if (paid) {
              setSearchError('');
              setSearchedPayment(paid);
            } else {
              setSearchError('No PAID payments found for your account.');
            }
          }}
          className={`p-3 rounded-2xl border transition-all cursor-pointer ${
            currentDisplay?.status === 'PAID'
              ? 'bg-emerald-50 dark:bg-emerald-950/80 border-emerald-400 dark:border-emerald-600 shadow-xs'
              : 'bg-white dark:bg-[#131b2e] border-slate-200 dark:border-[#26334d] hover:border-emerald-300'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-emerald-700 dark:text-emerald-400">
            <span>🟢 PAID</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
            Transferred directly to bank account via DBT.
          </p>
        </div>

        <div
          onClick={() => {
            const proc = myPayments.find((p) => p.status === 'PROCESSING');
            if (proc) {
              setSearchError('');
              setSearchedPayment(proc);
            } else {
              setSearchError('No PROCESSING payments found for your account.');
            }
          }}
          className={`p-3 rounded-2xl border transition-all cursor-pointer ${
            currentDisplay?.status === 'PROCESSING'
              ? 'bg-amber-50 dark:bg-amber-950/80 border-amber-400 dark:border-amber-600 shadow-xs'
              : 'bg-white dark:bg-[#131b2e] border-slate-200 dark:border-[#26334d] hover:border-amber-300'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-amber-700 dark:text-amber-400">
            <span>🟡 PROCESSING</span>
            <Clock className="w-4 h-4" />
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
            Mandate generated, in PFMS banking cycle.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const pend = myPayments.find((p) => p.status === 'PENDING');
            if (pend) {
              setSearchError('');
              setSearchedPayment(pend);
            } else {
              setSearchError('No PENDING payments found for your account.');
            }
          }}
          className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
            currentDisplay?.status === 'PENDING'
              ? 'bg-orange-50 dark:bg-orange-950/60 border-orange-400 dark:border-orange-600 shadow-xs'
              : 'bg-white dark:bg-[#131b2e] border-slate-200 dark:border-[#26334d] hover:border-orange-300'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-orange-600 dark:text-orange-400">
            <span>🟠 PENDING</span>
            <Clock className="w-4 h-4" />
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
            Awaiting digital weighment or grade approval.
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            const failed = myPayments.find((p) => p.status === 'FAILED');
            if (failed) {
              setSearchError('');
              setSearchedPayment(failed);
            } else {
              setSearchError('No FAILED payments found for your account.');
            }
          }}
          className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
            currentDisplay?.status === 'FAILED'
              ? 'bg-red-50 dark:bg-red-950/60 border-red-400 dark:border-red-600 shadow-xs'
              : 'bg-white dark:bg-[#131b2e] border-slate-200 dark:border-[#26334d] hover:border-red-300'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-red-600 dark:text-red-400">
            <span>🔴 FAILED</span>
            <AlertCircle className="w-4 h-4" />
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
            Account mismatch. Requires desk rectification.
          </p>
        </button>
      </div>

      {/* Inline filter feedback right below the 4 status cards */}
      {searchError && (
        <div className="p-3 bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 rounded-xl text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
            {searchError}
          </span>
          <button type="button" onClick={() => setSearchError('')} className="font-bold px-2 cursor-pointer">✕</button>
        </div>
      )}

      {/* Main Payment Status Card & Visual Payment Timeline */}
      {currentDisplay && (
        <div className={`p-5 sm:p-6 rounded-2xl border-2 ${cardStyle.bg} shadow-xs space-y-6 transition-all`}>
          
          {/* Card Header: Amount & Status Badge */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-[#26334d]">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-bold ${cardStyle.badgeBg}`}>
                  {currentDisplay.status}
                </span>
                <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400">
                  Token: {currentDisplay.tokenNumber} • Receipt: {currentDisplay.receiptNumber}
                </span>
              </div>
              <h3 className={`text-base font-bold ${cardStyle.textColor} flex items-center gap-2`}>
                {cardStyle.icon}
                {cardStyle.title}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {cardStyle.desc}
              </p>
            </div>

            <div className="text-left sm:text-right">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 uppercase font-mono block">
                Total Payable Amount
              </span>
              <span className="text-2xl sm:text-3xl font-black font-mono text-emerald-700 dark:text-emerald-400">
                ₹{currentDisplay.finalAmount.toLocaleString('en-IN')}.00
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-mono">
                Net Weight: {currentDisplay.netWeightQtl} qtl @ ₹{currentDisplay.ratePerQtl}/qtl MSP
              </span>
            </div>
          </div>

          {/* Masked Banking Details Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-white/70 dark:bg-[#0b0f19]/70 p-4 rounded-xl border border-slate-200 dark:border-[#26334d] font-mono">
            <div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-sans font-semibold">
                Credited Bank
              </span>
              <strong className="text-slate-900 dark:text-white block truncate">
                {currentDisplay.bankName}
              </strong>
            </div>

            <div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-sans font-semibold">
                Account (Masked)
              </span>
              <strong className="text-slate-900 dark:text-white block">
                {currentDisplay.bankAccountMasked}
              </strong>
            </div>

            <div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-sans font-semibold">
                Transaction ID
              </span>
              <strong className="text-emerald-700 dark:text-emerald-400 block truncate">
                {currentDisplay.transactionRefId}
              </strong>
            </div>

            <div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-sans font-semibold">
                Settlement Date
              </span>
              <span className="text-slate-800 dark:text-slate-200 block">
                {currentDisplay.date}, {currentDisplay.timestamp}
              </span>
            </div>
          </div>

          {/* ================= 5-STAGE PAYMENT TIMELINE ================= */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold font-mono uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Direct Benefit Transfer Lifecycle Timeline:
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 relative">
              {timelineSteps.map((step, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-xl border text-xs space-y-1 relative ${
                    step.done
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                      : step.current
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 animate-pulse'
                      : 'bg-white dark:bg-[#0b0f19] border-slate-200 dark:border-[#26334d] text-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold">Step {idx + 1}</span>
                    {step.done ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 font-bold" />
                    ) : step.current ? (
                      <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 animate-spin" />
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-700" />
                    )}
                  </div>

                  <strong className="text-[11px] block font-semibold truncate">{step.title}</strong>
                  <p className="text-[10px] leading-tight opacity-80">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Receipt Action Button */}
          {onViewReceipt && (
            <div className="flex justify-end pt-2">
              <button
                onClick={() => onViewReceipt(currentDisplay.tokenNumber)}
                className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                View Procurement Receipt ({currentDisplay.receiptNumber})
              </button>
            </div>
          )}
        </div>
      )}

      {/* ================= PAYMENT HISTORY SECTION (TABLE / CARDS) ================= */}
      <div className="bg-white dark:bg-[#131b2e] rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-[#26334d] shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#26334d]">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 font-mono">
              <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              MY PROCUREMENT PAYMENT HISTORY
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Historical records of all MSP procurements and bank credits for Farmer ID: {farmerId}
            </p>
          </div>

          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
            {myPayments.length} records
          </span>
        </div>

        {loadingHistory ? (
          <div className="text-center py-8 text-xs text-slate-500 font-mono">
            Loading payment records...
          </div>
        ) : myPayments.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-500 font-mono">
            No procurement payments recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs font-mono border-collapse">
              <thead>
                <tr className="bg-slate-100 dark:bg-[#0b0f19] border-b border-slate-200 dark:border-[#26334d] text-left text-slate-600 dark:text-slate-300">
                  <th className="py-2.5 px-3">Receipt No</th>
                  <th className="py-2.5 px-3">Token</th>
                  <th className="py-2.5 px-3">Crop / Produce</th>
                  <th className="py-2.5 px-3 text-right">Net Wt</th>
                  <th className="py-2.5 px-3 text-right">Final Amount</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Txn Reference</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-[#26334d]">
                {myPayments.map((p) => (
                  <tr
                    key={p.id}
                    className={`hover:bg-slate-50 dark:hover:bg-[#1a243d]/60 transition-colors ${
                      searchedPayment?.id === p.id ? 'bg-emerald-50/50 dark:bg-emerald-950/20' : ''
                    }`}
                  >
                    <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">
                      {p.receiptNumber}
                    </td>
                    <td className="py-3 px-3 font-bold text-emerald-700 dark:text-emerald-400">
                      {p.tokenNumber}
                    </td>
                    <td className="py-3 px-3 font-sans font-medium text-slate-800 dark:text-slate-200">
                      {p.crop}
                    </td>
                    <td className="py-3 px-3 text-right font-bold">
                      {p.netWeightQtl} qtl
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-emerald-700 dark:text-emerald-400">
                      ₹{p.finalAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          p.status === 'PAID'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-400 text-[11px] truncate max-w-[120px]">
                      {p.transactionRefId}
                    </td>
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-400">
                      {p.date}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setSearchedPayment(p)}
                          className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-[#0b0f19] dark:hover:bg-[#26334d] text-slate-700 dark:text-slate-300 text-[11px] font-semibold cursor-pointer"
                        >
                          Track
                        </button>
                        {onViewReceipt && (
                          <button
                            onClick={() => onViewReceipt(p.tokenNumber)}
                            className="p-1 rounded bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold cursor-pointer"
                            title="View Receipt"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
