import express from 'express';
import cors from 'cors';
import { dbInMemory } from './dbInMemory.js';
import { QueueEngine } from './services/queueEngine.js';
import { SlotEngine, type IvrSessionState } from './services/slotEngine.js';
import { SimulationEngine } from './services/simulationEngine.js';
import { GovernmentIntegrationAdapter } from './services/governmentAdapters.js';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 5000;

// Helper: convert rupee amount to Indian words
function numberToIndianWords(num: number): string {
  const n = Math.round(Math.max(0, num));
  if (n === 0) return 'Zero Rupees Only';
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const twoDigits = (x: number): string => {
    if (x < 20) return ones[x];
    const t = tens[Math.floor(x / 10)];
    const o = ones[x % 10];
    return o ? `${t}-${o}` : t;
  };
  const threeDigits = (x: number): string => {
    const h = Math.floor(x / 100);
    const rem = x % 100;
    if (h && rem) return `${ones[h]} Hundred ${twoDigits(rem)}`;
    if (h) return `${ones[h]} Hundred`;
    return twoDigits(rem);
  };

  const parts: string[] = [];
  let rem = n;
  const crore = Math.floor(rem / 10000000);
  rem %= 10000000;
  const lakh = Math.floor(rem / 100000);
  rem %= 100000;
  const thousand = Math.floor(rem / 1000);
  rem %= 1000;
  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (rem) parts.push(threeDigits(rem));
  return `${parts.join(' ')} Rupees Only`;
}

// SSE Realtime Event Stream
let sseClients: any[] = [];

function broadcastRealtimeUpdate(type: string, payload: any) {
  const data = JSON.stringify({ type, payload, timestamp: new Date().toISOString() });
  sseClients.forEach((client) => {
    try {
      client.res.write(`data: ${data}\n\n`);
    } catch {
      // ignore client errors
    }
  });
}

// SSE Endpoint
app.get('/api/realtime/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const clientId = Date.now();
  const newClient = { id: clientId, res };
  sseClients.push(newClient);

  req.on('close', () => {
    sseClients = sseClients.filter((c) => c.id !== clientId);
  });
});

// AUTH ENDPOINTS
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = dbInMemory.users.find((u) => u.email === email);
  if (!user || user.passwordHash !== password) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  const farmer = dbInMemory.farmers.find((f) => f.userId === user.id);
  return res.json({
    token: `mock-jwt-token-${user.id}`,
    user: { id: user.id, email: user.email, name: user.name, role: user.role, farmerId: farmer?.id },
  });
});

app.post('/api/auth/register', (req, res) => {
  const { name, email, password, role, phone } = req.body;
  const existing = dbInMemory.users.find((u) => u.email === email);
  if (existing) return res.status(400).json({ error: 'User already exists' });

  const newUser = { id: `u_${Date.now()}`, email, passwordHash: password, name, role: role || 'FARMER', phone: phone || '+91 98000 11111' };
  dbInMemory.users.push(newUser);

  let farmerObj;
  if (role === 'FARMER' || !role) {
    farmerObj = { id: `f_${Date.now()}`, userId: newUser.id, farmerRefId: `FAR-REF-${Math.floor(10000 + Math.random() * 90000)}`, village: 'Kembhavi', district: 'Yadgir', state: 'Karnataka', bankRefId: 'BANK-REF-9012' };
    dbInMemory.farmers.push(farmerObj);
  }

  return res.json({
    token: `mock-jwt-token-${newUser.id}`,
    user: { id: newUser.id, email: newUser.email, name: newUser.name, role: newUser.role, farmerId: farmerObj?.id },
  });
});

// FARMER ENDPOINTS
app.get('/api/farmers/me', (req, res) => {
  const farmer = dbInMemory.farmers[0];
  const user = dbInMemory.users.find((u) => u.id === farmer.userId);
  return res.json({ ...farmer, user, bookings: dbInMemory.bookings });
});

app.get('/api/farmers/me/bookings', (req, res) => {
  return res.json(dbInMemory.bookings);
});

// CENTRES ENDPOINTS
app.get('/api/centres', (req, res) => {
  return res.json(dbInMemory.centres);
});

app.get('/api/centres/:id', (req, res) => {
  const centre = dbInMemory.centres.find((c) => c.id === req.params.id || c.code === req.params.id);
  if (!centre) return res.status(404).json({ error: 'Centre not found' });
  const resources = dbInMemory.resources.filter((r) => r.centreId === centre.id);
  const slots = dbInMemory.slots.filter((s) => s.centreId === centre.id);
  return res.json({ ...centre, resources, slots });
});

app.get('/api/centres/:id/queue', (req, res) => {
  const centre = dbInMemory.centres.find((c) => c.id === req.params.id || c.code === req.params.id);
  const resources = dbInMemory.resources.filter((r) => r.centreId === (centre?.id || 'c7'));

  const stageCounts: Record<string, { queueCount: number; workloadUnits: number }> = {
    AUTHENTICATION: { queueCount: 4, workloadUnits: 6 },
    QUALITY: { queueCount: 31, workloadUnits: 46.5 },
    WEIGHMENT: { queueCount: 4, workloadUnits: 8 },
    DOCUMENTATION: { queueCount: 8, workloadUnits: 12 },
    LOADING: { queueCount: 2, workloadUnits: 3 },
  };

  const bottleneckAnalysis = QueueEngine.analyzeCentreStages(stageCounts, resources);

  return res.json({
    centreId: centre?.id || 'c7',
    totalWaiting: 46,
    queue: dbInMemory.bookings,
    bottleneckAnalysis,
  });
});

// IVR Active Sessions Store
const ivrSessions = new Map<string, IvrSessionState>();

// BOOKING ENDPOINTS
app.post('/api/bookings', (req, res) => {
  const { farmerId, centreId, slotId, crop, expectedQuantity, travelMode, channel, language, phone, distanceKm, tokenNumber: requestedToken } = req.body;
  const slot = dbInMemory.slots.find((s) => s.id.toLowerCase() === (slotId || '').toLowerCase()) || dbInMemory.slots[0];
  const qtl = parseFloat(expectedQuantity || '35');
  const mode = travelMode || 'bike';
  const dist = parseFloat(distanceKm || '18');

  // Generate or sanitize tokenNumber
  let tokenNumber = requestedToken ? requestedToken.toString().trim().toUpperCase() : '';
  if (tokenNumber) {
    tokenNumber = tokenNumber.replace(/^AGRIFLOW-TOKEN-/i, '').replace(/^TOKEN-/i, '');
  }
  if (!tokenNumber) {
    let candidate = `A${Math.floor(150 + Math.random() * 850)}`;
    while (dbInMemory.bookings.some((b) => b.tokenNumber === candidate)) {
      candidate = `A${Math.floor(150 + Math.random() * 850)}`;
    }
    tokenNumber = candidate;
  }

  const workloadUnits = QueueEngine.calculateWorkloadUnits(qtl);
  const travelTime = QueueEngine.calculateTravelTimeMinutes(dist, mode);
  const recommendedDep = QueueEngine.calculateDepartureTime(`${slot.startTime} AM`, travelTime);
  const recipientPhone = phone || '+91 98765 43210';
  const ackNo = `ACK-2026-${tokenNumber.replace(/\D/g, '') || Math.floor(1000 + Math.random() * 9000)}`;

  // Avoid duplicate key if retried
  const existingIdx = dbInMemory.bookings.findIndex((b) => b.tokenNumber === tokenNumber);
  const newBooking = {
    id: existingIdx >= 0 ? dbInMemory.bookings[existingIdx].id : `b_${Date.now()}`,
    tokenNumber,
    farmerId: farmerId || 'f1',
    centreId: centreId || 'c7',
    slotId: slot.id,
    crop: crop || 'Wheat',
    expectedQuantity: qtl,
    workloadUnits,
    status: 'WAITING',
    paymentStatus: 'PAYMENT_PENDING',
    acknowledgementNo: ackNo,
    qrCode: `AGRIFLOW-TOKEN-${tokenNumber}`,
    travelMode: mode,
    estimatedTravelTimeMinutes: travelTime,
    recommendedDepartureTime: recommendedDep,
    createdAt: new Date().toISOString(),
    bookingChannel: (channel as any) || 'APP',
    language: (language as any) || 'kn',
    callerPhone: recipientPhone,
  };

  if (existingIdx >= 0) {
    dbInMemory.bookings[existingIdx] = newBooking;
  } else {
    dbInMemory.bookings.push(newBooking);
    slot.bookedCapacityQtl += qtl;
    slot.bookedFarmers += 1;
  }

  // Ensure Queue Entry exists
  let queueEntry = dbInMemory.queueEntries.find((q) => q.bookingId === newBooking.id);
  if (!queueEntry) {
    queueEntry = {
      id: `q_${Date.now()}`,
      bookingId: newBooking.id,
      centreId: newBooking.centreId,
      currentStage: 'ENTRY_GATE',
      queuePosition: dbInMemory.queueEntries.filter((q) => q.centreId === newBooking.centreId).length + 1,
      estimatedWaitMinutes: 20,
      status: 'WAITING',
    };
    dbInMemory.queueEntries.push(queueEntry);
  }

  // Ensure Payment Transaction exists for this token
  const existingPayment = dbInMemory.payments.find((p) => p.tokenNumber === tokenNumber);
  if (!existingPayment) {
    const ratePerQtl = crop?.toLowerCase().includes('soy') ? 4892 : (crop?.toLowerCase().includes('paddy') ? 2300 : 2275);
    const grossAmount = Math.round(qtl * ratePerQtl);
    const newPayment = {
      id: `pay_${Date.now()}`,
      receiptNumber: `RCP-2026-${tokenNumber.replace(/\D/g, '') || '9021'}`,
      tokenNumber,
      bookingId: newBooking.id,
      farmerId: farmerId || 'f1',
      farmerName: 'Ramesh Gowda',
      farmerRefId: 'FAR-KAR-89210',
      phone: recipientPhone,
      crop: crop || 'Wheat',
      grossWeightQtl: qtl + 7.0,
      tareWeightQtl: 7.0,
      netWeightQtl: qtl,
      ratePerQtl,
      grossAmount,
      deductions: 0,
      finalAmount: grossAmount,
      status: 'PENDING' as const,
      paymentMethod: 'Aadhaar Enabled Payment System (AePS) / Direct Benefit Transfer (DBT)',
      bankName: 'Canara Bank (Kembhavi Branch)',
      bankAccountMasked: 'XXXX XXXX 9021',
      ifscCode: 'CNRB0001234',
      transactionRefId: `TXN-DBT-2026-${tokenNumber}`,
      date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      qualityGrade: 'Grade-A Milling',
      moisturePercent: 11.8,
      foreignMatterPercent: 0.6,
      timeline: {
        procurementCompleted: false,
        amountCalculated: false,
        paymentInitiated: false,
        paymentProcessing: false,
        paymentCompleted: false,
      },
    };
    dbInMemory.payments.push(newPayment);
  }

  GovernmentIntegrationAdapter.sendMockSMS(
    recipientPhone,
    `Booking Confirmed (${channel || 'APP'})! Token ${tokenNumber}. Window: ${slot.startTime}-${slot.endTime}. Recommended departure: ${recommendedDep}.`
  );

  if (channel === 'CALL_IVR') {
    GovernmentIntegrationAdapter.simulateIVRQuery(
      recipientPhone,
      tokenNumber,
      5,
      travelTime,
      recommendedDep
    );
  }

  broadcastRealtimeUpdate('BOOKING_CREATED', newBooking);
  return res.json({
    success: true,
    ...newBooking,
  });
});

// IVR CALL BOOKING ENDPOINTS
app.post('/api/bookings/call/session', (req, res) => {
  const { callerPhone, centreId } = req.body;
  const phone = callerPhone || '+91 98765 43210';
  const session = SlotEngine.startIvrSession(phone, centreId || 'c7');
  ivrSessions.set(session.sessionId, session);
  return res.json(session);
});

app.post('/api/bookings/call/step', (req, res) => {
  const { sessionId, inputKey } = req.body;
  const session = ivrSessions.get(sessionId);
  if (!session) {
    return res.status(404).json({ error: 'Call session expired or invalid' });
  }

  const updatedSession = SlotEngine.processIvrStep(session, inputKey?.toString() || '1', dbInMemory.slots);
  ivrSessions.set(sessionId, updatedSession);

  // If completed, register booking automatically
  if (updatedSession.step === 'COMPLETED' && updatedSession.tokenNumber) {
    const slot = dbInMemory.slots.find((s) => s.id === updatedSession.selectedSlotId) || dbInMemory.slots[2] || dbInMemory.slots[0];
    const qtl = updatedSession.quantityQtl || 35;
    const mode = updatedSession.transportMode || 'bike';
    const travelTime = QueueEngine.calculateTravelTimeMinutes(18, mode);
    const recommendedDep = QueueEngine.calculateDepartureTime(`${slot.startTime} AM`, travelTime);

    const callBooking = {
      id: `b_${Date.now()}`,
      tokenNumber: updatedSession.tokenNumber,
      farmerId: 'f1',
      centreId: updatedSession.centreId || 'c7',
      slotId: slot.id,
      crop: updatedSession.crop || 'Wheat',
      expectedQuantity: qtl,
      workloadUnits: QueueEngine.calculateWorkloadUnits(qtl),
      status: 'WAITING',
      paymentStatus: 'PAYMENT_PENDING',
      acknowledgementNo: `ACK-2026-${updatedSession.tokenNumber.replace(/\D/g, '') || '9021'}`,
      qrCode: `AGRIFLOW-TOKEN-${updatedSession.tokenNumber}`,
      travelMode: mode,
      estimatedTravelTimeMinutes: travelTime,
      recommendedDepartureTime: recommendedDep,
      createdAt: new Date().toISOString(),
      bookingChannel: 'CALL_IVR' as const,
      language: updatedSession.language,
      callerPhone: updatedSession.callerPhone,
    };

    dbInMemory.bookings.push(callBooking);
    slot.bookedCapacityQtl += qtl;
    slot.bookedFarmers += 1;

    // Ensure Queue Entry exists
    const callQueueEntry = {
      id: `q_${Date.now()}`,
      bookingId: callBooking.id,
      centreId: callBooking.centreId,
      currentStage: 'ENTRY_GATE',
      queuePosition: dbInMemory.queueEntries.filter((q) => q.centreId === callBooking.centreId).length + 1,
      estimatedWaitMinutes: 20,
      status: 'WAITING',
    };
    dbInMemory.queueEntries.push(callQueueEntry);

    // Ensure Payment Transaction exists
    const ratePerQtl = (callBooking.crop || '').toLowerCase().includes('soy') ? 4892 : ((callBooking.crop || '').toLowerCase().includes('paddy') ? 2300 : 2275);
    const grossAmount = Math.round(qtl * ratePerQtl);
    const callPayment = {
      id: `pay_${Date.now()}`,
      receiptNumber: `RCP-2026-${updatedSession.tokenNumber.replace(/\D/g, '') || '9021'}`,
      tokenNumber: updatedSession.tokenNumber,
      bookingId: callBooking.id,
      farmerId: 'f1',
      farmerName: 'Ramesh Gowda',
      farmerRefId: 'FAR-KAR-89210',
      phone: updatedSession.callerPhone,
      crop: callBooking.crop,
      grossWeightQtl: qtl + 7.0,
      tareWeightQtl: 7.0,
      netWeightQtl: qtl,
      ratePerQtl,
      grossAmount,
      deductions: 0,
      finalAmount: grossAmount,
      status: 'PENDING' as const,
      paymentMethod: 'Aadhaar Enabled Payment System (AePS) / Direct Benefit Transfer (DBT)',
      bankName: 'Canara Bank (Kembhavi Branch)',
      bankAccountMasked: 'XXXX XXXX 9021',
      ifscCode: 'CNRB0001234',
      transactionRefId: `TXN-DBT-2026-${updatedSession.tokenNumber}`,
      date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      qualityGrade: 'Grade-A Milling',
      moisturePercent: 11.8,
      foreignMatterPercent: 0.6,
      timeline: {
        procurementCompleted: false,
        amountCalculated: false,
        paymentInitiated: false,
        paymentProcessing: false,
        paymentCompleted: false,
      },
    };
    dbInMemory.payments.push(callPayment);

    GovernmentIntegrationAdapter.sendMockSMS(
      updatedSession.callerPhone,
      `[IVR Toll-Free 1800] Token ${updatedSession.tokenNumber} Confirmed. Crop: ${updatedSession.crop} (${qtl} qtl). Departure: ${recommendedDep}.`
    );

    GovernmentIntegrationAdapter.simulateIVRQuery(
      updatedSession.callerPhone,
      updatedSession.tokenNumber,
      4,
      travelTime,
      recommendedDep
    );

    broadcastRealtimeUpdate('BOOKING_CREATED', callBooking);
    return res.json({ session: updatedSession, booking: callBooking });
  }

  return res.json({ session: updatedSession });
});

// ================= TOKEN VALIDATION & SCANNER APIS =================

app.get('/api/tokens/validate/:tokenNumber', (req, res) => {
  const rawToken = req.params.tokenNumber ? decodeURIComponent(req.params.tokenNumber).trim() : '';

  // 1. Check for invalid format
  if (!rawToken || rawToken.length < 2) {
    return res.status(400).json({
      isValid: false,
      valid: false,
      error: 'Invalid or unsupported QR code.',
      scannedValue: rawToken,
    });
  }

  let cleanToken = rawToken.trim();
  if (cleanToken.includes('/token/')) {
    cleanToken = cleanToken.split('/token/')[1]?.split(/[?#/]/)[0] || cleanToken;
  } else if (cleanToken.includes('token=')) {
    cleanToken = cleanToken.split('token=')[1]?.split('&')[0] || cleanToken;
  }

  cleanToken = cleanToken
    .replace(/^AGRIFLOW-TOKEN-/i, '')
    .replace(/^AGRIFLOW-RECEIPT-/i, '')
    .replace(/^TOKEN-/i, '')
    .trim()
    .toUpperCase();

  if (cleanToken.includes('-RCP-')) {
    cleanToken = cleanToken.split('-RCP-')[0].trim();
  }

  // Basic alphanumeric check for token identifier
  if (!/^[A-Z0-9_-]{2,30}$/i.test(cleanToken)) {
    return res.status(400).json({
      isValid: false,
      valid: false,
      error: 'Invalid or unsupported QR code.',
      scannedValue: rawToken,
    });
  }

  const booking = dbInMemory.bookings.find(
    (b) =>
      b.tokenNumber.toUpperCase() === cleanToken ||
      b.tokenNumber.toUpperCase() === rawToken.toUpperCase() ||
      b.qrCode.toUpperCase() === rawToken.toUpperCase()
  );

  if (!booking) {
    return res.status(404).json({
      isValid: false,
      valid: false,
      error: `Token "${cleanToken}" not found. Please verify the token and try again.`,
      scannedValue: rawToken,
    });
  }

  // Check if token has expired
  if (booking.status === 'EXPIRED') {
    return res.status(410).json({
      isValid: false,
      valid: false,
      isExpired: true,
      error: 'This token has expired.',
      tokenNumber: booking.tokenNumber,
      scannedValue: rawToken,
    });
  }

  const farmer = dbInMemory.farmers.find((f) => f.id === booking.farmerId) || dbInMemory.farmers[0];
  const user = dbInMemory.users.find((u) => u.id === farmer?.userId) || { name: 'Ramesh Gowda', phone: '+91 98765 43210' };
  const centre = dbInMemory.centres.find((c) => c.id === booking.centreId) || dbInMemory.centres[0];
  const slot = dbInMemory.slots.find((s) => s.id === booking.slotId) || dbInMemory.slots[0];
  const queueEntry = dbInMemory.queueEntries.find((q) => q.bookingId === booking.id);

  return res.json({
    isValid: true,
    valid: true,
    tokenNumber: booking.tokenNumber,
    scannedValue: rawToken,
    booking: {
      id: booking.id,
      tokenNumber: booking.tokenNumber,
      crop: booking.crop,
      cropType: booking.crop,
      expectedQuantity: booking.expectedQuantity,
      quantityQtl: booking.expectedQuantity,
      status: booking.status,
      currentStage: queueEntry?.currentStage || 'ENTRY_GATE',
      paymentStatus: booking.paymentStatus || 'PAYMENT_PENDING',
      appointmentDate: 'Today, 23 Sep 2026',
      slotTime: `${slot.startTime} – ${slot.endTime}`,
      queuePosition: queueEntry?.queuePosition ?? 4,
      estimatedWaitMinutes: queueEntry?.estimatedWaitMinutes ?? 28,
      recommendedDepartureTime: booking.recommendedDepartureTime || '10:12 AM',
      travelMode: booking.travelMode,
      centreId: centre.id,
      centreName: centre.name,
      centreCode: centre.code,
      district: centre.district,
      state: centre.state,
      qrCode: booking.qrCode,
      acknowledgementNo: booking.acknowledgementNo || `ACK-2026-${booking.tokenNumber.replace(/\D/g, '') || '8921'}`,
      createdAt: booking.createdAt,
    },
    farmer: {
      id: farmer?.id || 'f1',
      name: user.name,
      farmerRefId: farmer?.farmerRefId || 'FAR-KAR-89210',
      phone: farmer && user ? user.phone : booking.callerPhone || '+91 98765 43210',
      village: farmer?.village || 'Kembhavi',
      district: farmer?.district || 'Yadgir',
      state: farmer?.state || 'Karnataka',
      bankRefId: farmer?.bankRefId || 'DBT-BANK-ACC-9021',
      aadhaarMasked: 'XXXX-XXXX-4321',
    },
  });
});

app.post('/api/tokens/update-status', (req, res) => {
  const { tokenNumber, status, stage } = req.body;
  if (!tokenNumber || !status) {
    return res.status(400).json({ error: 'tokenNumber and status are required' });
  }

  const cleanToken = tokenNumber.replace(/^AGRIFLOW-TOKEN-/i, '').replace(/^TOKEN-/i, '').trim().toUpperCase();
  const booking = dbInMemory.bookings.find((b) => b.tokenNumber.toUpperCase() === cleanToken);

  if (!booking) {
    return res.status(404).json({ error: `Token "${tokenNumber}" not found` });
  }

  booking.status = status;
  if (status === 'COMPLETED') {
    booking.paymentStatus = 'PAYMENT_COMPLETED';
  } else if (status === 'WEIGHMENT' || status === 'DOCUMENTATION') {
    booking.paymentStatus = 'DBT_VERIFIED';
  }

  // Update queue entry
  const queueEntry = dbInMemory.queueEntries.find((q) => q.bookingId === booking.id);
  if (queueEntry) {
    queueEntry.status = status;
    if (stage) queueEntry.currentStage = stage;
    if (status === 'COMPLETED') queueEntry.queuePosition = 0;
  }

  // Send contextual SMS
  const phone = booking.callerPhone || '+91 98765 43210';
  if (status === 'ARRIVED') {
    GovernmentIntegrationAdapter.sendMockSMS(
      phone,
      `Token ${booking.tokenNumber} Verified! Gate check-in confirmed at Kembhavi Procurement Centre. Proceed to Quality Inspection Bay.`
    );
  } else if (status === 'CALLED') {
    GovernmentIntegrationAdapter.sendMockSMS(
      phone,
      `PRIORITY CALL: Token ${booking.tokenNumber}, please proceed immediately to Quality Inspection Counter 2.`
    );
  } else if (status === 'COMPLETED') {
    GovernmentIntegrationAdapter.sendMockSMS(
      phone,
      `Procurement Complete! Token ${booking.tokenNumber}. Consignment: ${booking.crop} (${booking.expectedQuantity} qtl). DBT payout of Rs. ${(booking.expectedQuantity * 2275).toLocaleString()} processed.`
    );
  }

  broadcastRealtimeUpdate('TOKEN_STATUS_UPDATED', {
    tokenNumber: booking.tokenNumber,
    status,
    stage: stage || queueEntry?.currentStage,
    paymentStatus: booking.paymentStatus,
    booking,
  });

  return res.json({
    success: true,
    message: `Token ${booking.tokenNumber} status updated to ${status}`,
    booking,
    queueEntry,
  });
});

app.get('/api/tokens/:tokenNumber/acknowledgement', (req, res) => {
  const rawToken = req.params.tokenNumber ? decodeURIComponent(req.params.tokenNumber).trim() : '';
  let cleanToken = rawToken;
  if (cleanToken.includes('/token/')) {
    cleanToken = cleanToken.split('/token/')[1]?.split(/[?#/]/)[0] || cleanToken;
  } else if (cleanToken.includes('token=')) {
    cleanToken = cleanToken.split('token=')[1]?.split('&')[0] || cleanToken;
  }

  cleanToken = cleanToken
    .replace(/^AGRIFLOW-TOKEN-/i, '')
    .replace(/^AGRIFLOW-RECEIPT-/i, '')
    .replace(/^TOKEN-/i, '')
    .trim()
    .toUpperCase();

  if (cleanToken.includes('-RCP-')) {
    cleanToken = cleanToken.split('-RCP-')[0].trim();
  }

  const booking = dbInMemory.bookings.find(
    (b) =>
      b.tokenNumber.toUpperCase() === cleanToken ||
      b.tokenNumber.toUpperCase() === rawToken.toUpperCase() ||
      b.qrCode.toUpperCase() === rawToken.toUpperCase()
  );

  if (!booking) {
    return res.status(404).json({ error: `Acknowledgement not found for token ${rawToken}` });
  }

  const farmer = dbInMemory.farmers.find((f) => f.id === booking.farmerId) || dbInMemory.farmers[0];
  const user = dbInMemory.users.find((u) => u.id === farmer?.userId) || { name: 'Ramesh Gowda', phone: '+91 98765 43210' };
  const centre = dbInMemory.centres.find((c) => c.id === booking.centreId) || dbInMemory.centres[0];
  const slot = dbInMemory.slots.find((s) => s.id === booking.slotId) || dbInMemory.slots[0];

  return res.json({
    acknowledgementNo: booking.acknowledgementNo || `ACK-2026-${booking.tokenNumber.replace(/\D/g, '') || '8921'}`,
    tokenNumber: booking.tokenNumber,
    issueDate: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    farmerName: user.name,
    farmerId: farmer.farmerRefId,
    phone: user.phone || booking.callerPhone,
    village: farmer.village,
    district: farmer.district,
    state: farmer.state,
    bankRefId: farmer.bankRefId,
    centreName: centre.name,
    centreCode: centre.code,
    appointmentDate: '23 Sep 2026',
    slotWindow: `${slot.startTime} – ${slot.endTime}`,
    crop: booking.crop,
    quantityQtl: booking.expectedQuantity,
    travelMode: booking.travelMode,
    recommendedDeparture: booking.recommendedDepartureTime,
    status: booking.status,
    paymentStatus: booking.paymentStatus || 'PAYMENT_PENDING',
    qrData: booking.qrCode,
  });
});

// ================= PAYMENT & PROCUREMENT RECEIPT APIS =================

// Search payments by tokenNumber or receiptNumber
app.get('/api/payments/search', (req, res) => {
  const query = (req.query.q || req.query.token || req.query.receipt || '').toString().trim().toUpperCase();
  if (!query) {
    return res.status(400).json({ error: 'Search query (token or receipt number) is required' });
  }

  const cleanQuery = query.replace(/^AGRIFLOW-TOKEN-/i, '').replace(/^TOKEN-/i, '').trim();

  const match = dbInMemory.payments.find(
    (p) =>
      p.tokenNumber.toUpperCase() === cleanQuery ||
      p.receiptNumber.toUpperCase() === cleanQuery ||
      p.transactionRefId.toUpperCase() === cleanQuery
  );

  if (!match) {
    return res.status(404).json({ error: `No payment transaction found for "${query}"` });
  }

  return res.json(match);
});

// Get payment history for a farmer
app.get('/api/payments/farmer/:farmerId', (req, res) => {
  const farmerId = req.params.farmerId;
  const payments = dbInMemory.payments.filter((p) => p.farmerId === farmerId || p.farmerRefId === farmerId);
  return res.json(payments);
});

// Authorized operator records weighment and issues procurement receipt
app.post('/api/procurement/weigh', (req, res) => {
  const {
    tokenNumber,
    grossWeightQtl,
    tareWeightQtl,
    ratePerQtl = 2275,
    deductions = 0,
    qualityGrade = 'FAIR AVERAGE QUALITY (FAQ) — GRADE A',
    moisturePercent = 11.8,
    foreignMatterPercent = 0.8
  } = req.body;

  if (!tokenNumber) {
    return res.status(400).json({ error: 'tokenNumber is required' });
  }

  const cleanToken = tokenNumber.replace(/^AGRIFLOW-TOKEN-/i, '').replace(/^TOKEN-/i, '').trim().toUpperCase();
  const booking = dbInMemory.bookings.find((b) => b.tokenNumber.toUpperCase() === cleanToken);

  if (!booking) {
    return res.status(404).json({ error: `Token "${tokenNumber}" not found` });
  }

  const gross = parseFloat(grossWeightQtl) || booking.expectedQuantity + 7.0;
  const tare = parseFloat(tareWeightQtl) || 7.0;
  const net = Math.max(gross - tare, 0);
  const rate = parseFloat(ratePerQtl) || 2275;
  const deduct = parseFloat(deductions) || 0;
  const grossAmt = Math.round(net * rate);
  const finalAmt = Math.max(grossAmt - deduct, 0);

  // Update booking
  booking.status = 'COMPLETED';
  booking.paymentStatus = 'PAYMENT_COMPLETED';
  booking.expectedQuantity = net;

  // Update queue
  const queueEntry = dbInMemory.queueEntries.find((q) => q.bookingId === booking.id);
  if (queueEntry) {
    queueEntry.status = 'COMPLETED';
    queueEntry.queuePosition = 0;
    queueEntry.estimatedWaitMinutes = 0;
    queueEntry.currentStage = 'DOCUMENTATION';
  }

  const farmer = dbInMemory.farmers.find((f) => f.id === booking.farmerId) || dbInMemory.farmers[0];
  const user = dbInMemory.users.find((u) => u.id === farmer?.userId) || { name: 'Ramesh Gowda', phone: '+91 98765 43210' };
  const receiptNo = `RCP-2026-${booking.tokenNumber.replace(/\D/g, '') || Math.floor(10000 + Math.random() * 90000)}`;
  const txnId = `TXN-DBT-2026-${booking.tokenNumber.replace(/\D/g, '') || Math.floor(10000 + Math.random() * 90000)}`;

  // Update or insert Payment record
  let payment = dbInMemory.payments.find((p) => p.tokenNumber === booking.tokenNumber);
  if (!payment) {
    payment = {
      id: `pay_${Date.now()}`,
      receiptNumber: receiptNo,
      tokenNumber: booking.tokenNumber,
      bookingId: booking.id,
      farmerId: farmer.id,
      farmerName: user.name,
      farmerRefId: farmer.farmerRefId,
      phone: user.phone || booking.callerPhone || '+91 98765 43210',
      crop: booking.crop,
      grossWeightQtl: gross,
      tareWeightQtl: tare,
      netWeightQtl: net,
      ratePerQtl: rate,
      grossAmount: grossAmt,
      deductions: deduct,
      finalAmount: finalAmt,
      status: 'PAID',
      paymentMethod: 'Direct Benefit Transfer (DBT / PFMS)',
      bankName: 'Canara Bank',
      bankAccountMasked: 'XXXX XXXX 9021',
      ifscCode: 'CNRB0002491',
      transactionRefId: txnId,
      date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      qualityGrade,
      moisturePercent: parseFloat(moisturePercent) || 11.8,
      foreignMatterPercent: parseFloat(foreignMatterPercent) || 0.8,
      timeline: {
        procurementCompleted: true,
        amountCalculated: true,
        paymentInitiated: true,
        paymentProcessing: true,
        paymentCompleted: true,
        completedAt: `${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}, ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`
      }
    };
    dbInMemory.payments.unshift(payment);
  } else {
    payment.grossWeightQtl = gross;
    payment.tareWeightQtl = tare;
    payment.netWeightQtl = net;
    payment.ratePerQtl = rate;
    payment.grossAmount = grossAmt;
    payment.deductions = deduct;
    payment.finalAmount = finalAmt;
    payment.status = 'PAID';
    payment.timeline.procurementCompleted = true;
    payment.timeline.amountCalculated = true;
    payment.timeline.paymentInitiated = true;
    payment.timeline.paymentProcessing = true;
    payment.timeline.paymentCompleted = true;
    payment.timeline.completedAt = `${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}, ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;
  }

  // Broadcast Realtime SSE update
  broadcastRealtimeUpdate('TOKEN_STATUS_UPDATED', {
    tokenNumber: booking.tokenNumber,
    status: 'COMPLETED',
    stage: 'DOCUMENTATION',
    paymentStatus: 'PAYMENT_COMPLETED',
    booking,
    payment,
  });

  // Send Mock SMS
  const phone = user.phone || booking.callerPhone || '+91 98765 43210';
  GovernmentIntegrationAdapter.sendMockSMS(
    phone,
    `Procurement Weighed & Receipt Issued! Token ${booking.tokenNumber}. Net Wt: ${net} qtl (${net * 100} kg). Amount Payable: Rs. ${finalAmt.toLocaleString()} credited to bank A/C ending in 9021. Receipt: ${receiptNo}.`
  );

  return res.json({
    success: true,
    message: `Weighment completed and receipt ${receiptNo} issued successfully.`,
    receiptNumber: receiptNo,
    payment,
    booking,
  });
});

// Comprehensive official procurement receipt
app.get('/api/tokens/:tokenNumber/receipt', (req, res) => {
  const rawToken = req.params.tokenNumber ? decodeURIComponent(req.params.tokenNumber).trim() : '';
  let cleanToken = rawToken;
  if (cleanToken.includes('/token/')) {
    cleanToken = cleanToken.split('/token/')[1]?.split(/[?#/]/)[0] || cleanToken;
  } else if (cleanToken.includes('token=')) {
    cleanToken = cleanToken.split('token=')[1]?.split('&')[0] || cleanToken;
  }

  cleanToken = cleanToken
    .replace(/^AGRIFLOW-TOKEN-/i, '')
    .replace(/^AGRIFLOW-RECEIPT-/i, '')
    .replace(/^TOKEN-/i, '')
    .trim()
    .toUpperCase();

  if (cleanToken.includes('-RCP-')) {
    cleanToken = cleanToken.split('-RCP-')[0].trim();
  }

  const booking = dbInMemory.bookings.find(
    (b) =>
      b.tokenNumber.toUpperCase() === cleanToken ||
      b.tokenNumber.toUpperCase() === rawToken.toUpperCase() ||
      b.qrCode.toUpperCase() === rawToken.toUpperCase()
  );

  if (!booking) {
    return res.status(404).json({ error: `Receipt not found for token ${rawToken}` });
  }

  const farmer = dbInMemory.farmers.find((f) => f.id === booking.farmerId) || dbInMemory.farmers[0];
  const user = dbInMemory.users.find((u) => u.id === farmer?.userId) || { name: 'Ramesh Gowda', phone: '+91 98765 43210' };
  const centre = dbInMemory.centres.find((c) => c.id === booking.centreId) || dbInMemory.centres[0];
  const slot = dbInMemory.slots.find((s) => s.id === booking.slotId) || dbInMemory.slots[0];
  const payment = dbInMemory.payments.find((p) => p.tokenNumber === booking.tokenNumber);

  const netWeightQtl = payment?.netWeightQtl || booking.expectedQuantity;
  const grossWeightQtl = payment?.grossWeightQtl || (netWeightQtl + 7.0);
  const tareWeightQtl = payment?.tareWeightQtl || 7.0;
  const ratePerQtl = payment?.ratePerQtl || 2275;
  const grossAmount = payment?.grossAmount || Math.round(netWeightQtl * ratePerQtl);
  const deductions = payment?.deductions || 0;
  const finalPayableAmount = payment?.finalAmount || Math.max(grossAmount - deductions, 0);

  const rawAmountInWords = numberToIndianWords(finalPayableAmount);

  return res.json({
    government: {
      department: 'Department of Food, Civil Supplies & Consumer Affairs',
      kannadaDept: 'ಆಹಾರ, ನಾಗರಿಕ ಸರಬರಾಜು ಮತ್ತು ಗ್ರಾಹಕರ ವ್ಯವಹಾರಗಳ ಇಲಾಖೆ',
      state: 'Government of Karnataka',
      kannadaState: 'ಕರ್ನಾಟಕ ಸರ್ಕಾರ',
      scheme: 'Minimum Support Price (MSP) Direct Procurement Operations 2026',
    },
    centre: {
      id: centre.id,
      code: centre.code,
      name: centre.name,
      kannadaName: centre.id === 'c7' ? 'ಕೆಂಭಾವಿ ಖರೀದಿ ಕೇಂದ್ರ' : centre.name,
      address: `APMC Yard, ${centre.name.replace(' Procurement Centre', '')}, ${centre.district}`,
      district: centre.district,
      state: centre.state,
      pincode: '585216',
      contact: '1800-425-AGRI / 08472-234567',
      officerInCharge: 'Suresh Patil (Procurement Officer ID: KAR-PO-7712)',
    },
    receiptNumber: payment?.receiptNumber || `RCP-2026-${booking.tokenNumber.replace(/\D/g, '') || '89210'}`,
    tokenNumber: booking.tokenNumber,
    bookingId: booking.id,
    acknowledgementNo: booking.acknowledgementNo || `ACK-2026-${booking.tokenNumber.replace(/\D/g, '') || '89210'}`,
    issueDate: payment?.date || new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    issueTime: payment?.timestamp || '11:28 AM',
    farmer: {
      name: user.name,
      farmerRefId: farmer.farmerRefId,
      aadhaarMasked: 'XXXX-XXXX-4321',
      mobile: user.phone || booking.callerPhone || '+91 98765 43210',
      village: farmer.village,
      district: farmer.district,
      state: farmer.state,
    },
    tokenDetails: {
      tokenNumber: booking.tokenNumber,
      bookingDate: '23 Sep 2026',
      appointmentDate: '23 Sep 2026',
      slotWindow: `${slot.startTime} – ${slot.endTime}`,
      centreName: centre.name,
      centreCode: centre.code,
      queueNumber: '#7',
      verificationStatus: booking.status === 'COMPLETED' ? 'COMPLETED & VERIFIED' : 'ACTIVE / IN-PROCESS',
    },
    produce: {
      crop: booking.crop,
      variety: 'Fair Average Quality (FAQ) Grade A',
      expectedQuantityQtl: booking.expectedQuantity,
      actualWeighedQuantityQtl: netWeightQtl,
      expectedQuantityKg: booking.expectedQuantity * 100,
      actualWeighedQuantityKg: netWeightQtl * 100,
      qualityGrade: payment?.qualityGrade || 'GRADE A (FAQ)',
      moisturePercent: payment?.moisturePercent || 11.8,
      foreignMatterPercent: payment?.foreignMatterPercent || 0.8,
      damagedGrainsPercent: 1.2,
      qualityApprovalCode: `QC-${centre.code.replace(/[^A-Z0-9]/gi, '')}-${booking.tokenNumber}-PASS`,
    },
    weightBreakdown: {
      grossWeightKg: Math.round(grossWeightQtl * 100),
      grossWeightQtl: grossWeightQtl,
      tareWeightKg: Math.round(tareWeightQtl * 100),
      tareWeightQtl: tareWeightQtl,
      netWeightKg: Math.round(netWeightQtl * 100),
      netWeightQtl: netWeightQtl,
      formula: `Net Weight (${netWeightQtl} qtl) = Gross Weight (${grossWeightQtl} qtl) - Tare Weight (${tareWeightQtl} qtl)`,
      weighbridgeScaleId: `WB-SCALE-${centre.code.replace(/[^A-Z0-9]/gi, '')}-04 (Digital NIST Synced)`,
    },
    financials: {
      ratePerQtl: ratePerQtl,
      ratePerKg: (ratePerQtl / 100).toFixed(2),
      grossAmount: grossAmount,
      deductions: deductions,
      deductionReason: deductions > 0 ? 'Moisture/Foreign matter deduction' : 'NIL (Standard FAQ Grade)',
      finalPayableAmount: finalPayableAmount,
      finalPayableAmountInWords: rawAmountInWords,
    },
    payment: {
      status: payment?.status || (booking.status === 'COMPLETED' ? 'PAID' : 'PROCESSING'),
      paymentMethod: payment?.paymentMethod || 'Direct Benefit Transfer (DBT / PFMS)',
      bankName: payment?.bankName || 'Canara Bank',
      bankAccountMasked: payment?.bankAccountMasked || 'XXXX XXXX 9021',
      ifscCode: payment?.ifscCode || 'CNRB0002491',
      transactionRefId: payment?.transactionRefId || `TXN-DBT-2026-${booking.tokenNumber.replace(/\D/g, '') || '89210'}`,
      disbursementDate: payment?.date || '23 Sep 2026',
      timeline: payment?.timeline || {
        procurementCompleted: true,
        amountCalculated: true,
        paymentInitiated: true,
        paymentProcessing: true,
        paymentCompleted: booking.status === 'COMPLETED',
      }
    },
    security: {
      qrCodeData: `AGRIFLOW-RECEIPT-${booking.tokenNumber}-${payment?.receiptNumber || 'RCP-89210'}`,
      digitalSignatureHash: `SHA256:7c9e8d4a1b023f54817a9410${booking.tokenNumber.toLowerCase()}2026`,
      officerSealText: `Authorized Procurement Officer — ${centre.name}`,
      statutoryNotice: 'This is a computer-generated statutory receipt under the Karnataka Agriculture Procurement Act 2026. No physical signature required.',
    }
  });
});

// SIMULATION & DEMO CONTROLS
app.post('/api/simulation/run', (req, res) => {
  const { centreId, inspectorsChange, scalesChange, operatorsChange, farmerArrivalShiftCount } = req.body;
  const result = SimulationEngine.runWhatIfSimulation(
    48,
    85.0,
    { inspectors: 1, scales: 4, operators: 4 },
    {
      centreId: centreId || 'c7',
      inspectorsChange: parseInt(inspectorsChange) || 0,
      scalesChange: parseInt(scalesChange) || 0,
      operatorsChange: parseInt(operatorsChange) || 0,
      farmerArrivalShiftCount: parseInt(farmerArrivalShiftCount) || 0,
    }
  );
  return res.json(result);
});

// MOCK GOVERNMENT API LOGS
app.get('/api/government/sms-logs', (req, res) => {
  return res.json(GovernmentIntegrationAdapter.getSmsLogs());
});

app.get('/api/government/ivr-logs', (req, res) => {
  return res.json(GovernmentIntegrationAdapter.getIvrLogs());
});

app.listen(PORT, () => {
  console.log(`🚀 AGRI-FLOW API Server running on http://localhost:${PORT}`);
});
