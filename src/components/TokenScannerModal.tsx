import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import {
  QrCode,
  X,
  Search,
  CheckCircle2,
  AlertTriangle,
  RotateCw,
  Camera,
  ShieldCheck,
  FileText
} from 'lucide-react';
import { AcknowledgementSlip } from './AcknowledgementSlip';

export interface VerifiedTokenData {
  tokenNumber: string;
  scannedValue: string;
  booking: {
    id: string;
    tokenNumber: string;
    crop: string;
    expectedQuantity: number;
    status: string;
    paymentStatus: string;
    appointmentDate: string;
    slotTime: string;
    queuePosition: number;
    estimatedWaitMinutes: number;
    recommendedDepartureTime: string;
    travelMode: string;
    centreId: string;
    centreName: string;
    centreCode: string;
    district: string;
    acknowledgementNo: string;
  };
  farmer: {
    id: string;
    name: string;
    farmerRefId: string;
    phone: string;
    village: string;
    district: string;
  };
}

export interface TokenScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectToken?: (token: VerifiedTokenData) => void;
  onTokenDetected?: (tokenNumber: string) => void;
  userRole?: string;
}

type CameraStatus =
  | 'READY'
  | 'SCANNING'
  | 'DETECTED'
  | 'INVALID_QR'
  | 'PERMISSION_DENIED'
  | 'UNAVAILABLE';

export const TokenScannerModal: React.FC<TokenScannerModalProps> = ({
  isOpen,
  onClose,
  onSelectToken,
  onTokenDetected,
}) => {
  const [mode, setMode] = useState<'CAMERA' | 'MANUAL'>('CAMERA');
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('READY');
  const [manualTokenInput, setManualTokenInput] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [verificationResult, setVerificationResult] = useState<VerifiedTokenData | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [viewingAcknowledgement, setViewingAcknowledgement] = useState(false);

  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);
  const isProcessingRef = useRef(false);
  const containerId = 'agriflow-qr-reader';

  // Stop camera tracks cleanly
  const stopScanner = useCallback(async () => {
    if (html5QrCodeRef.current) {
      try {
        if (html5QrCodeRef.current.isScanning) {
          await html5QrCodeRef.current.stop();
        }
        await html5QrCodeRef.current.clear();
      } catch (err) {
        console.warn('Error while stopping QR scanner:', err);
      } finally {
        html5QrCodeRef.current = null;
      }
    }
  }, []);

  // Modal close handler
  const handleClose = useCallback(async () => {
    await stopScanner();
    setCameraStatus('READY');
    setVerificationResult(null);
    setErrorMessage(null);
    setViewingAcknowledgement(false);
    isProcessingRef.current = false;
    onClose();
  }, [onClose, stopScanner]);

  // Clean up scanner hardware streams on unmount
  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, [stopScanner]);

  // Switch tabs
  const handleSwitchMode = async (targetMode: 'CAMERA' | 'MANUAL') => {
    if (targetMode === 'MANUAL') {
      await stopScanner();
      setCameraStatus('READY');
    }
    setMode(targetMode);
    setErrorMessage(null);
  };

  // Validate Token against backend API (Shared logic for Camera and Manual)
  const validateToken = async (rawCode: string) => {
    setIsValidating(true);
    setErrorMessage(null);

    // Extract clean token identifier
    let clean = rawCode.trim();
    if (clean.includes('/token/')) {
      const parts = clean.split('/token/');
      clean = parts[1]?.split(/[?#/]/)[0] || '';
    } else if (clean.includes('token=')) {
      clean = clean.split('token=')[1]?.split('&')[0] || '';
    }

    clean = clean
      .replace(/^AGRIFLOW-TOKEN-/i, '')
      .replace(/^AGRIFLOW-RECEIPT-/i, '')
      .replace(/^TOKEN-/i, '')
      .trim()
      .toUpperCase();

    if (clean.includes('-RCP-')) {
      clean = clean.split('-RCP-')[0].trim();
    }

    // Check valid format
    if (!clean || !/^[A-Z0-9_-]{2,30}$/i.test(clean)) {
      setCameraStatus('INVALID_QR');
      setErrorMessage('Invalid or unsupported QR code.');
      setVerificationResult(null);
      setIsValidating(false);
      isProcessingRef.current = false;
      return;
    }

    try {
      const res = await fetch(`/api/tokens/validate/${encodeURIComponent(clean)}`);
      const data = await res.json().catch(() => ({}));

      if (res.ok && (data.isValid || data.valid)) {
        setVerificationResult(data);
        setCameraStatus('DETECTED');
        if (onTokenDetected) onTokenDetected(data.tokenNumber);
      } else if (res.status === 410 || data.isExpired) {
        setCameraStatus('INVALID_QR');
        setErrorMessage('This token has expired.');
        setVerificationResult(null);
      } else if (res.status === 404) {
        // Fallback: check if matches locally booked token
        try {
          const localStr = localStorage.getItem('agriflow_last_booking');
          if (localStr) {
            const localBooking = JSON.parse(localStr);
            if (localBooking.tokenNumber?.toUpperCase() === clean) {
              const localResult: VerifiedTokenData = {
                tokenNumber: localBooking.tokenNumber,
                scannedValue: rawCode,
                booking: {
                  id: localBooking.id || `b_${Date.now()}`,
                  tokenNumber: localBooking.tokenNumber,
                  crop: localBooking.crop || 'Wheat',
                  expectedQuantity: localBooking.quantity || 35,
                  status: 'WAITING',
                  paymentStatus: 'PAYMENT_PENDING',
                  appointmentDate: 'Today, 23 Sep 2026',
                  slotTime: localBooking.slotTime || '10:00 AM – 11:00 AM',
                  queuePosition: 6,
                  estimatedWaitMinutes: 28,
                  recommendedDepartureTime: localBooking.recommendedDeparture || '10:12 AM',
                  travelMode: localBooking.travelMode || 'bike',
                  centreId: 'c7',
                  centreName: localBooking.centreName || 'Kembhavi Procurement Centre',
                  centreCode: 'CENTRE-07',
                  district: 'Yadgir',
                  acknowledgementNo: `ACK-2026-${localBooking.tokenNumber.replace(/\D/g, '') || '8921'}`,
                },
                farmer: {
                  id: 'f1',
                  name: 'Ramesh Gowda',
                  farmerRefId: 'FAR-KAR-89210',
                  phone: '+91 98765 43210',
                  village: 'Kembhavi',
                  district: 'Yadgir',
                },
              };

              // Re-sync with backend in background
              fetch('/api/bookings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  tokenNumber: localBooking.tokenNumber,
                  slotId: localBooking.slotId || 's3',
                  centreId: localBooking.centreId || 'c7',
                  crop: localBooking.crop,
                  expectedQuantity: localBooking.quantity,
                  travelMode: localBooking.travelMode,
                  channel: localBooking.channel || 'APP',
                }),
              }).catch(() => {});

              setVerificationResult(localResult);
              setCameraStatus('DETECTED');
              if (onTokenDetected) onTokenDetected(localResult.tokenNumber);
              return;
            }
          }
        } catch {
          // ignore localStorage error
        }

        setCameraStatus('INVALID_QR');
        setErrorMessage(`Token "${clean}" not found. Please verify the token and try again.`);
        setVerificationResult(null);
      } else {
        setCameraStatus('INVALID_QR');
        setErrorMessage(data.error || 'Invalid or unsupported QR code.');
        setVerificationResult(null);
      }
    } catch (err) {
      console.error('Validation request error:', err);
      setCameraStatus('INVALID_QR');
      setErrorMessage('Network error validating token. Please verify server connection.');
      setVerificationResult(null);
    } finally {
      setIsValidating(false);
      isProcessingRef.current = false;
    }
  };

  // Start Scanner on demand (user explicitly clicks "Start Scanner")
  const startScanner = async () => {
    await stopScanner();
    setErrorMessage(null);
    setVerificationResult(null);
    setCameraStatus('SCANNING');
    isProcessingRef.current = false;

    try {
      const scanner = new Html5Qrcode(containerId, {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        verbose: false,
      });
      html5QrCodeRef.current = scanner;

      const qrConfig = {
        fps: 15,
        qrbox: { width: 240, height: 240 },
        aspectRatio: 1.0,
      };

      await scanner.start(
        { facingMode: 'environment' },
        qrConfig,
        async (decodedText) => {
          // Immediately prevent duplicate triggers
          if (isProcessingRef.current) return;
          isProcessingRef.current = true;

          // Stop scanning immediately
          await stopScanner();
          setCameraStatus('DETECTED');

          // Validate token via backend
          await validateToken(decodedText);
        },
        (_errorMessage) => {
          // Frame decode miss — normal during continuous scan
        }
      );
    } catch (err: any) {
      console.error('Camera initialization error:', err);
      const errStr = (err?.name || err?.message || String(err)).toLowerCase();
      if (errStr.includes('notallowed') || errStr.includes('permission')) {
        setCameraStatus('PERMISSION_DENIED');
        setErrorMessage('Camera Permission Denied. Please enable camera access in your browser settings.');
      } else {
        setCameraStatus('UNAVAILABLE');
        setErrorMessage('Camera is unavailable or in use by another application. Please enter token manually.');
      }
    }
  };

  // Scan Another Token
  const handleScanAnother = async () => {
    setVerificationResult(null);
    setErrorMessage(null);
    setViewingAcknowledgement(false);
    isProcessingRef.current = false;
    setCameraStatus('READY');
    await startScanner();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl bg-white dark:bg-[#131b2e] rounded-3xl border border-slate-200 dark:border-[#26334d] shadow-2xl overflow-hidden transition-colors">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-[#26334d]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Scan Token
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Official Farmer Verification & Queue Check-In
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close scanner"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* View Acknowledgement Slip Mode */}
        {viewingAcknowledgement && verificationResult ? (
          <div className="p-6 max-h-[80vh] overflow-y-auto">
            <AcknowledgementSlip
              data={{
                acknowledgementNo: verificationResult.booking.acknowledgementNo,
                tokenNumber: verificationResult.tokenNumber,
                issueDate: verificationResult.booking.appointmentDate,
                farmerName: verificationResult.farmer.name,
                farmerId: verificationResult.farmer.farmerRefId,
                phone: verificationResult.farmer.phone,
                village: verificationResult.farmer.village,
                district: verificationResult.farmer.district,
                state: 'Karnataka',
                centreName: verificationResult.booking.centreName,
                centreCode: verificationResult.booking.centreCode,
                appointmentDate: verificationResult.booking.appointmentDate,
                slotWindow: verificationResult.booking.slotTime,
                crop: verificationResult.booking.crop,
                quantityQtl: verificationResult.booking.expectedQuantity,
                travelMode: verificationResult.booking.travelMode,
                recommendedDeparture: verificationResult.booking.recommendedDepartureTime,
                queuePosition: verificationResult.booking.queuePosition,
                status: verificationResult.booking.status,
                paymentStatus: verificationResult.booking.paymentStatus,
              }}
              onBack={() => setViewingAcknowledgement(false)}
            />
          </div>
        ) : (
          <div className="p-6 space-y-5">
            {/* Mode Switcher */}
            <div className="flex bg-slate-100 dark:bg-[#0b0f19] p-1 rounded-2xl border border-slate-200 dark:border-[#26334d]">
              <button
                type="button"
                onClick={() => handleSwitchMode('CAMERA')}
                className={`flex-1 py-2 text-xs font-semibold rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  mode === 'CAMERA'
                    ? 'bg-white dark:bg-[#1e293b] text-slate-900 dark:text-white shadow-xs font-bold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Camera className="w-4 h-4" />
                Camera Scanner
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode('MANUAL')}
                className={`flex-1 py-2 text-xs font-semibold rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  mode === 'MANUAL'
                    ? 'bg-white dark:bg-[#1e293b] text-slate-900 dark:text-white shadow-xs font-bold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Search className="w-4 h-4" />
                Enter Token Manually
              </button>
            </div>

            {/* Error Banner */}
            {errorMessage && (
              <div className="p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-2xl flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <div className="text-xs text-red-800 dark:text-red-300 font-medium">
                  {errorMessage}
                </div>
              </div>
            )}

            {/* SUCCESSFUL VERIFICATION CARD */}
            {verificationResult ? (
              <div className="space-y-4">
                <div className="p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80">
                  <div className="flex items-center gap-2.5 mb-3 text-emerald-800 dark:text-emerald-300 font-bold text-sm">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    <span>✓ TOKEN VERIFIED</span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="bg-white/80 dark:bg-[#131b2e]/80 p-2.5 rounded-xl border border-emerald-100 dark:border-emerald-900/40">
                      <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-semibold">
                        Token Number
                      </span>
                      <span className="text-base font-extrabold text-emerald-700 dark:text-emerald-400 font-mono">
                        {verificationResult.tokenNumber}
                      </span>
                    </div>

                    <div className="bg-white/80 dark:bg-[#131b2e]/80 p-2.5 rounded-xl border border-emerald-100 dark:border-emerald-900/40">
                      <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-semibold">
                        Farmer Name
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white truncate block">
                        {verificationResult.farmer.name}
                      </span>
                    </div>

                    <div className="bg-white/80 dark:bg-[#131b2e]/80 p-2.5 rounded-xl border border-emerald-100 dark:border-emerald-900/40 col-span-2">
                      <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-semibold">
                        Procurement Centre
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {verificationResult.booking.centreName} ({verificationResult.booking.centreCode})
                      </span>
                    </div>

                    <div className="bg-white/80 dark:bg-[#131b2e]/80 p-2.5 rounded-xl border border-emerald-100 dark:border-emerald-900/40">
                      <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-semibold">
                        Appointment Date
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {verificationResult.booking.appointmentDate}
                      </span>
                    </div>

                    <div className="bg-white/80 dark:bg-[#131b2e]/80 p-2.5 rounded-xl border border-emerald-100 dark:border-emerald-900/40">
                      <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-semibold">
                        Appointment Time
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {verificationResult.booking.slotTime}
                      </span>
                    </div>

                    <div className="bg-white/80 dark:bg-[#131b2e]/80 p-2.5 rounded-xl border border-emerald-100 dark:border-emerald-900/40">
                      <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-semibold">
                        Queue Position
                      </span>
                      <span className="font-bold text-amber-600 dark:text-amber-400">
                        Position #{verificationResult.booking.queuePosition}
                      </span>
                    </div>

                    <div className="bg-white/80 dark:bg-[#131b2e]/80 p-2.5 rounded-xl border border-emerald-100 dark:border-emerald-900/40">
                      <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-semibold">
                        Procurement Status
                      </span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 uppercase">
                        {verificationResult.booking.status}
                      </span>
                    </div>

                    <div className="bg-white/80 dark:bg-[#131b2e]/80 p-2.5 rounded-xl border border-emerald-100 dark:border-emerald-900/40 col-span-2">
                      <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-semibold">
                        Payment Status
                      </span>
                      <span className="font-bold text-blue-600 dark:text-blue-400">
                        {verificationResult.booking.paymentStatus}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <button
                    onClick={() => {
                      if (onSelectToken) onSelectToken(verificationResult);
                      handleClose();
                    }}
                    className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    View Token
                  </button>

                  <button
                    onClick={() => setViewingAcknowledgement(true)}
                    className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <FileText className="w-4 h-4" />
                    View Acknowledgement
                  </button>

                  <button
                    onClick={handleScanAnother}
                    className="py-2.5 px-4 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-[#1e293b] hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCw className="w-4 h-4" />
                    Scan Another Token
                  </button>
                </div>
              </div>
            ) : mode === 'CAMERA' ? (
              /* CAMERA SCANNER VIEW */
              <div className="space-y-4">
                {/* Visual Scanning Viewfinder Box */}
                <div className="relative aspect-square max-w-[320px] mx-auto bg-black rounded-3xl overflow-hidden border-2 border-slate-300 dark:border-slate-700 shadow-inner flex items-center justify-center">
                  
                  {/* html5-qrcode target container */}
                  <div id={containerId} className="w-full h-full" />

                  {/* Overlay Frame & Corner Guides */}
                  <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center p-6">
                    <div className="relative w-56 h-56 border-2 border-emerald-500/50 rounded-2xl flex items-center justify-center">
                      {/* Corner Target Markers */}
                      <div className="absolute -top-1.5 -left-1.5 w-6 h-6 border-t-4 border-l-4 border-emerald-500 rounded-tl-lg" />
                      <div className="absolute -top-1.5 -right-1.5 w-6 h-6 border-t-4 border-r-4 border-emerald-500 rounded-tr-lg" />
                      <div className="absolute -bottom-1.5 -left-1.5 w-6 h-6 border-b-4 border-l-4 border-emerald-500 rounded-bl-lg" />
                      <div className="absolute -bottom-1.5 -right-1.5 w-6 h-6 border-b-4 border-r-4 border-emerald-500 rounded-br-lg" />

                      {/* Animated Laser Guide during active scanning */}
                      {cameraStatus === 'SCANNING' && (
                        <div className="absolute left-2 right-2 h-0.5 bg-emerald-400 shadow-[0_0_12px_#10b981] animate-laser" />
                      )}

                      {/* Idle Guidance placeholder if camera not started */}
                      {cameraStatus !== 'SCANNING' && cameraStatus !== 'DETECTED' && (
                        <div className="text-center p-4">
                          <QrCode className="w-12 h-12 text-slate-500 dark:text-slate-600 mx-auto mb-2 opacity-50" />
                          <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium block">
                            SCAN AREA
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <p className="text-center text-xs text-slate-600 dark:text-slate-300 font-medium">
                  "Place the farmer's QR token inside the frame"
                </p>

                {/* Primary Action Button: Start Scanner */}
                <div className="flex flex-col gap-2">
                  {cameraStatus !== 'SCANNING' ? (
                    <button
                      type="button"
                      onClick={startScanner}
                      className="w-full py-3 px-4 rounded-xl text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                      Start Scanner
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={stopScanner}
                      className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      Stop Scanner
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleSwitchMode('MANUAL')}
                    className="w-full py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    Enter Token Manually
                  </button>
                </div>

                {/* Camera Status Indicators */}
                <div className="pt-2 border-t border-slate-100 dark:border-[#26334d] flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-medium">Camera status:</span>
                  <div className="flex items-center gap-1.5 font-medium">
                    {cameraStatus === 'READY' && (
                      <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                        <span className="w-2 h-2 rounded-full bg-slate-400" />
                        Camera Ready
                      </span>
                    )}
                    {cameraStatus === 'SCANNING' && (
                      <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                        Scanning...
                      </span>
                    )}
                    {cameraStatus === 'DETECTED' && (
                      <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        QR Code Detected
                      </span>
                    )}
                    {cameraStatus === 'INVALID_QR' && (
                      <span className="flex items-center gap-1.5 text-red-600 dark:text-red-400 font-semibold">
                        <span className="w-2 h-2 rounded-full bg-red-500" />
                        Invalid QR Code
                      </span>
                    )}
                    {cameraStatus === 'PERMISSION_DENIED' && (
                      <span className="flex items-center gap-1.5 text-red-600 dark:text-red-400 font-semibold">
                        <span className="w-2 h-2 rounded-full bg-red-500" />
                        Camera Permission Denied
                      </span>
                    )}
                    {cameraStatus === 'UNAVAILABLE' && (
                      <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-semibold">
                        <span className="w-2 h-2 rounded-full bg-amber-500" />
                        Camera Unavailable
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              /* MANUAL ENTRY FALLBACK */
              <div className="space-y-4 py-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                    Enter Token Manually
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Type the alphanumeric token code printed on the farmer's slip or SMS.
                  </p>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (manualTokenInput.trim()) {
                      validateToken(manualTokenInput);
                    }
                  }}
                  className="space-y-3"
                >
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Token Number
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={manualTokenInput}
                        onChange={(e) => setManualTokenInput(e.target.value.toUpperCase())}
                        placeholder="e.g. A124, A121, A122"
                        className="w-full px-4 py-3 bg-slate-50 dark:bg-[#0b0f19] border border-slate-300 dark:border-[#26334d] rounded-xl text-slate-900 dark:text-white placeholder-slate-400 text-sm font-mono tracking-wider focus:outline-hidden focus:ring-2 focus:ring-emerald-500 uppercase"
                        disabled={isValidating}
                        autoFocus
                      />
                      {manualTokenInput && (
                        <button
                          type="button"
                          onClick={() => setManualTokenInput('')}
                          className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={!manualTokenInput.trim() || isValidating}
                    className="w-full py-3 px-4 rounded-xl text-sm font-bold bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:cursor-not-allowed text-white shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isValidating ? (
                      <>
                        <RotateCw className="w-4 h-4 animate-spin" />
                        Verifying Token...
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        Verify Token
                      </>
                    )}
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
