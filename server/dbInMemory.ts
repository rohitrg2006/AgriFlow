// In-memory Database Store for AGRI-FLOW Platform

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  role: 'FARMER' | 'CENTRE_OPERATOR' | 'DISTRICT_ADMIN' | 'SUPER_ADMIN';
  phone: string;
}

export interface Farmer {
  id: string;
  userId: string;
  farmerRefId: string;
  village: string;
  district: string;
  state: string;
  bankRefId: string;
}

export interface ProcurementCentre {
  id: string;
  code: string;
  name: string;
  district: string;
  state: string;
  latitude: number;
  longitude: number;
  status: 'NORMAL' | 'MODERATE' | 'HIGH_LOAD' | 'CRITICAL';
  totalCapacityQtl: number;
  workingHours: string;
  operatorUserId?: string;
}

export interface CentreResource {
  id: string;
  centreId: string;
  stage: string;
  totalCount: number;
  activeCount: number;
  avgProcessingTimeMinutes: number;
  isOnline: boolean;
}

export interface Slot {
  id: string;
  centreId: string;
  date: string;
  startTime: string;
  endTime: string;
  maxCapacityQtl: number;
  bookedCapacityQtl: number;
  maxFarmers: number;
  bookedFarmers: number;
}

export interface Booking {
  id: string;
  tokenNumber: string;
  farmerId: string;
  centreId: string;
  slotId: string;
  crop: string;
  expectedQuantity: number;
  workloadUnits: number;
  status: string;
  paymentStatus?: string;
  acknowledgementNo?: string;
  qrCode: string;
  travelMode: string;
  estimatedTravelTimeMinutes: number;
  recommendedDepartureTime: string;
  createdAt: string;
  bookingChannel?: 'APP' | 'CALL_IVR' | 'OPERATOR_DESK';
  language?: 'kn' | 'en' | 'hi';
  callerPhone?: string;
}

export interface PaymentTransaction {
  id: string;
  receiptNumber: string;
  tokenNumber: string;
  bookingId: string;
  farmerId: string;
  farmerName: string;
  farmerRefId: string;
  phone: string;
  crop: string;
  grossWeightQtl: number;
  tareWeightQtl: number;
  netWeightQtl: number;
  ratePerQtl: number;
  grossAmount: number;
  deductions: number;
  finalAmount: number;
  status: 'PAID' | 'PROCESSING' | 'PENDING' | 'FAILED';
  paymentMethod: string;
  bankName: string;
  bankAccountMasked: string;
  ifscCode: string;
  transactionRefId: string;
  date: string;
  timestamp: string;
  qualityGrade: string;
  moisturePercent: number;
  foreignMatterPercent: number;
  timeline: {
    procurementCompleted: boolean;
    amountCalculated: boolean;
    paymentInitiated: boolean;
    paymentProcessing: boolean;
    paymentCompleted: boolean;
    completedAt?: string;
  };
}

export interface QueueEntry {
  id: string;
  bookingId: string;
  centreId: string;
  currentStage: string;
  queuePosition: number;
  estimatedWaitMinutes: number;
  status: string;
}

class InMemoryDb {
  users: User[] = [];
  farmers: Farmer[] = [];
  centres: ProcurementCentre[] = [];
  resources: CentreResource[] = [];
  slots: Slot[] = [];
  bookings: Booking[] = [];
  queueEntries: QueueEntry[] = [];
  payments: PaymentTransaction[] = [];

  constructor() {
    this.seed();
  }

  seed() {
    // 1. Users
    this.users = [
      { id: 'u1', email: 'farmer@demo.com', passwordHash: 'password123', name: 'Ramesh Gowda', role: 'FARMER', phone: '+91 98765 43210' },
      { id: 'u2', email: 'operator@demo.com', passwordHash: 'password123', name: 'Suresh Patil (Operator)', role: 'CENTRE_OPERATOR', phone: '+91 98123 45678' },
      { id: 'u3', email: 'admin@demo.com', passwordHash: 'password123', name: 'Dr. Anita Rao (District Officer)', role: 'DISTRICT_ADMIN', phone: '+91 94455 66778' },
      { id: 'u4', email: 'superadmin@demo.com', passwordHash: 'password123', name: 'System Super Admin', role: 'SUPER_ADMIN', phone: '+91 99999 00000' },
      { id: 'u5', email: 'basavaraj@demo.com', passwordHash: 'password123', name: 'Basavaraj Patil', role: 'FARMER', phone: '+91 98451 22334' },
      { id: 'u6', email: 'chennappa@demo.com', passwordHash: 'password123', name: 'Chennappa Y', role: 'FARMER', phone: '+91 97412 55667' },
      { id: 'u7', email: 'siddappa@demo.com', passwordHash: 'password123', name: 'Siddappa K', role: 'FARMER', phone: '+91 99001 88990' },
    ];

    // 2. Farmers
    this.farmers = [
      { id: 'f1', userId: 'u1', farmerRefId: 'FAR-KAR-89210', village: 'Kembhavi', district: 'Yadgir', state: 'Karnataka', bankRefId: 'DBT-BANK-ACC-9021' },
      { id: 'f2', userId: 'u5', farmerRefId: 'FAR-KAR-89211', village: 'Hunasagi', district: 'Yadgir', state: 'Karnataka', bankRefId: 'DBT-BANK-ACC-9022' },
      { id: 'f3', userId: 'u6', farmerRefId: 'FAR-KAR-89212', village: 'Shorapur', district: 'Yadgir', state: 'Karnataka', bankRefId: 'DBT-BANK-ACC-9023' },
      { id: 'f4', userId: 'u7', farmerRefId: 'FAR-KAR-89213', village: 'Shahapur', district: 'Yadgir', state: 'Karnataka', bankRefId: 'DBT-BANK-ACC-9024' },
    ];

    // 3. 20 Procurement Centres
    this.centres = [
      { id: 'c7', code: 'CENTRE-07', name: 'Kembhavi Procurement Centre', district: 'Yadgir', state: 'Karnataka', latitude: 16.634, longitude: 76.532, status: 'HIGH_LOAD', totalCapacityQtl: 800, workingHours: '08:00 - 18:00', operatorUserId: 'u2' },
      { id: 'c1', code: 'CENTRE-01', name: 'Shorapur Hub', district: 'Yadgir', state: 'Karnataka', latitude: 16.518, longitude: 76.758, status: 'NORMAL', totalCapacityQtl: 500, workingHours: '08:00 - 18:00' },
      { id: 'c2', code: 'CENTRE-02', name: 'Shahapur Central Mandi', district: 'Yadgir', state: 'Karnataka', latitude: 16.702, longitude: 76.840, status: 'NORMAL', totalCapacityQtl: 500, workingHours: '08:00 - 18:00' },
      { id: 'c3', code: 'CENTRE-03', name: 'Yadgir Main Yard', district: 'Yadgir', state: 'Karnataka', latitude: 16.764, longitude: 77.135, status: 'MODERATE', totalCapacityQtl: 500, workingHours: '08:00 - 18:00' },
      { id: 'c4', code: 'CENTRE-04', name: 'Gurmatkal Sub-market', district: 'Yadgir', state: 'Karnataka', latitude: 16.865, longitude: 77.382, status: 'NORMAL', totalCapacityQtl: 500, workingHours: '08:00 - 18:00' },
      { id: 'c5', code: 'CENTRE-05', name: 'Hunasagi Grains Hub', district: 'Yadgir', state: 'Karnataka', latitude: 16.452, longitude: 76.512, status: 'NORMAL', totalCapacityQtl: 500, workingHours: '08:00 - 18:00' },
      { id: 'c6', code: 'CENTRE-06', name: 'Wadagara Procurement Yard', district: 'Yadgir', state: 'Karnataka', latitude: 16.680, longitude: 77.010, status: 'MODERATE', totalCapacityQtl: 500, workingHours: '08:00 - 18:00' },
    ];

    // Resources for Kembhavi
    this.resources = [
      { id: 'r1', centreId: 'c7', stage: 'AUTHENTICATION', totalCount: 4, activeCount: 4, avgProcessingTimeMinutes: 3, isOnline: true },
      { id: 'r2', centreId: 'c7', stage: 'QUALITY', totalCount: 3, activeCount: 1, avgProcessingTimeMinutes: 12, isOnline: true },
      { id: 'r3', centreId: 'c7', stage: 'WEIGHMENT', totalCount: 4, activeCount: 4, avgProcessingTimeMinutes: 8, isOnline: true },
      { id: 'r4', centreId: 'c7', stage: 'DOCUMENTATION', totalCount: 3, activeCount: 3, avgProcessingTimeMinutes: 5, isOnline: true },
      { id: 'r5', centreId: 'c7', stage: 'LOADING', totalCount: 2, activeCount: 2, avgProcessingTimeMinutes: 10, isOnline: true },
    ];

    // Slots for Kembhavi
    const today = new Date().toISOString().split('T')[0];
    this.slots = [
      { id: 's1', centreId: 'c7', date: today, startTime: '08:00', endTime: '09:00', maxCapacityQtl: 100, bookedCapacityQtl: 95, maxFarmers: 10, bookedFarmers: 9 },
      { id: 's2', centreId: 'c7', date: today, startTime: '09:00', endTime: '10:00', maxCapacityQtl: 100, bookedCapacityQtl: 100, maxFarmers: 10, bookedFarmers: 10 },
      { id: 's3', centreId: 'c7', date: today, startTime: '10:00', endTime: '11:00', maxCapacityQtl: 100, bookedCapacityQtl: 82, maxFarmers: 10, bookedFarmers: 8 },
      { id: 's4', centreId: 'c7', date: today, startTime: '11:00', endTime: '12:00', maxCapacityQtl: 100, bookedCapacityQtl: 40, maxFarmers: 10, bookedFarmers: 4 },
    ];

    // Seeded Bookings
    this.bookings = [
      {
        id: 'b124',
        tokenNumber: 'A124',
        farmerId: 'f1',
        centreId: 'c7',
        slotId: 's3',
        crop: 'Wheat',
        expectedQuantity: 35.0,
        workloadUnits: 2.5,
        status: 'WAITING',
        paymentStatus: 'PAYMENT_PENDING',
        acknowledgementNo: 'ACK-2026-89210',
        qrCode: 'AGRIFLOW-TOKEN-A124',
        travelMode: 'bike',
        estimatedTravelTimeMinutes: 25,
        recommendedDepartureTime: '10:12 AM',
        createdAt: new Date().toISOString(),
        bookingChannel: 'APP',
        language: 'kn',
        callerPhone: '+91 98765 43210'
      },
      {
        id: 'b121',
        tokenNumber: 'A121',
        farmerId: 'f2',
        centreId: 'c7',
        slotId: 's2',
        crop: 'Wheat',
        expectedQuantity: 18.0,
        workloadUnits: 1.5,
        status: 'ARRIVED',
        paymentStatus: 'PAYMENT_PENDING',
        acknowledgementNo: 'ACK-2026-89211',
        qrCode: 'AGRIFLOW-TOKEN-A121',
        travelMode: 'tractor',
        estimatedTravelTimeMinutes: 35,
        recommendedDepartureTime: '08:45 AM',
        createdAt: new Date().toISOString(),
        bookingChannel: 'APP',
        language: 'kn',
        callerPhone: '+91 98451 22334'
      },
      {
        id: 'b122',
        tokenNumber: 'A122',
        farmerId: 'f3',
        centreId: 'c7',
        slotId: 's2',
        crop: 'Soybean',
        expectedQuantity: 25.0,
        workloadUnits: 2.0,
        status: 'QUALITY_CHECK',
        paymentStatus: 'PAYMENT_PENDING',
        acknowledgementNo: 'ACK-2026-89212',
        qrCode: 'AGRIFLOW-TOKEN-A122',
        travelMode: 'car',
        estimatedTravelTimeMinutes: 20,
        recommendedDepartureTime: '09:05 AM',
        createdAt: new Date().toISOString(),
        bookingChannel: 'CALL_IVR',
        language: 'kn',
        callerPhone: '+91 97412 55667'
      },
      {
        id: 'b123',
        tokenNumber: 'A123',
        farmerId: 'f4',
        centreId: 'c7',
        slotId: 's1',
        crop: 'Wheat',
        expectedQuantity: 10.0,
        workloadUnits: 1.0,
        status: 'COMPLETED',
        paymentStatus: 'PAYMENT_COMPLETED',
        acknowledgementNo: 'ACK-2026-89213',
        qrCode: 'AGRIFLOW-TOKEN-A123',
        travelMode: 'bike',
        estimatedTravelTimeMinutes: 15,
        recommendedDepartureTime: '08:00 AM',
        createdAt: new Date().toISOString(),
        bookingChannel: 'APP',
        language: 'en',
        callerPhone: '+91 99001 88990'
      },
      {
        id: 'b199',
        tokenNumber: 'A199',
        farmerId: 'f1',
        centreId: 'c7',
        slotId: 's1',
        crop: 'Wheat',
        expectedQuantity: 20.0,
        workloadUnits: 1.5,
        status: 'EXPIRED',
        paymentStatus: 'PAYMENT_PENDING',
        acknowledgementNo: 'ACK-2026-89199',
        qrCode: 'AGRIFLOW-TOKEN-A199',
        travelMode: 'bike',
        estimatedTravelTimeMinutes: 20,
        recommendedDepartureTime: '07:30 AM',
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        bookingChannel: 'APP',
        language: 'en',
        callerPhone: '+91 98765 43210'
      }
    ];

    this.queueEntries = [
      { id: 'q124', bookingId: 'b124', centreId: 'c7', currentStage: 'QUALITY', queuePosition: 7, estimatedWaitMinutes: 38, status: 'WAITING' },
      { id: 'q121', bookingId: 'b121', centreId: 'c7', currentStage: 'AUTHENTICATION', queuePosition: 1, estimatedWaitMinutes: 5, status: 'ARRIVED' },
      { id: 'q122', bookingId: 'b122', centreId: 'c7', currentStage: 'QUALITY', queuePosition: 2, estimatedWaitMinutes: 12, status: 'QUALITY_CHECK' },
      { id: 'q123', bookingId: 'b123', centreId: 'c7', currentStage: 'DOCUMENTATION', queuePosition: 0, estimatedWaitMinutes: 0, status: 'COMPLETED' }
    ];

    // Seeded Payments & Procurement Receipts
    this.payments = [
      {
        id: 'pay_124',
        receiptNumber: 'RCP-2026-89210',
        tokenNumber: 'A124',
        bookingId: 'b124',
        farmerId: 'f1',
        farmerName: 'Ramesh Gowda',
        farmerRefId: 'FAR-KAR-89210',
        phone: '+91 98765 43210',
        crop: 'Wheat (Sharbati A-Grade)',
        grossWeightQtl: 42.0,
        tareWeightQtl: 7.0,
        netWeightQtl: 35.0,
        ratePerQtl: 2275,
        grossAmount: 79625,
        deductions: 0,
        finalAmount: 79625,
        status: 'PROCESSING',
        paymentMethod: 'Direct Benefit Transfer (DBT / PFMS)',
        bankName: 'Canara Bank',
        bankAccountMasked: 'XXXX XXXX 9021',
        ifscCode: 'CNRB0002491',
        transactionRefId: 'TXN-DBT-2026-89210',
        date: '23 Sep 2026',
        timestamp: '11:28 AM',
        qualityGrade: 'FAIR AVERAGE QUALITY (FAQ) — GRADE A',
        moisturePercent: 11.8,
        foreignMatterPercent: 0.8,
        timeline: {
          procurementCompleted: true,
          amountCalculated: true,
          paymentInitiated: true,
          paymentProcessing: true,
          paymentCompleted: false,
        }
      },
      {
        id: 'pay_123',
        receiptNumber: 'RCP-2026-89123',
        tokenNumber: 'A123',
        bookingId: 'b123',
        farmerId: 'f4',
        farmerName: 'Siddappa K',
        farmerRefId: 'FAR-KAR-89213',
        phone: '+91 99001 88990',
        crop: 'Wheat (Durum)',
        grossWeightQtl: 12.0,
        tareWeightQtl: 2.0,
        netWeightQtl: 10.0,
        ratePerQtl: 2275,
        grossAmount: 22750,
        deductions: 0,
        finalAmount: 22750,
        status: 'PAID',
        paymentMethod: 'Direct Benefit Transfer (DBT / PFMS)',
        bankName: 'State Bank of India',
        bankAccountMasked: 'XXXX XXXX 8890',
        ifscCode: 'SBIN0004123',
        transactionRefId: 'TXN-DBT-2026-89123',
        date: '23 Sep 2026',
        timestamp: '09:45 AM',
        qualityGrade: 'FAIR AVERAGE QUALITY (FAQ) — GRADE A',
        moisturePercent: 11.2,
        foreignMatterPercent: 0.5,
        timeline: {
          procurementCompleted: true,
          amountCalculated: true,
          paymentInitiated: true,
          paymentProcessing: true,
          paymentCompleted: true,
          completedAt: '23 Sep 2026, 10:15 AM'
        }
      },
      {
        id: 'pay_089',
        receiptNumber: 'RCP-2026-89089',
        tokenNumber: 'A089',
        bookingId: 'b089',
        farmerId: 'f1',
        farmerName: 'Ramesh Gowda',
        farmerRefId: 'FAR-KAR-89210',
        phone: '+91 98765 43210',
        crop: 'Wheat (Milling Standard)',
        grossWeightQtl: 34.0,
        tareWeightQtl: 6.0,
        netWeightQtl: 28.0,
        ratePerQtl: 2275,
        grossAmount: 63700,
        deductions: 0,
        finalAmount: 63700,
        status: 'PAID',
        paymentMethod: 'Direct Benefit Transfer (DBT / PFMS)',
        bankName: 'Canara Bank',
        bankAccountMasked: 'XXXX XXXX 9021',
        ifscCode: 'CNRB0002491',
        transactionRefId: 'TXN-DBT-2026-89089',
        date: '15 Sep 2026',
        timestamp: '02:14 PM',
        qualityGrade: 'GRADE A (FAQ)',
        moisturePercent: 12.0,
        foreignMatterPercent: 0.9,
        timeline: {
          procurementCompleted: true,
          amountCalculated: true,
          paymentInitiated: true,
          paymentProcessing: true,
          paymentCompleted: true,
          completedAt: '15 Sep 2026, 03:30 PM'
        }
      },
      {
        id: 'pay_121',
        receiptNumber: 'RCP-2026-89121',
        tokenNumber: 'A121',
        bookingId: 'b121',
        farmerId: 'f2',
        farmerName: 'Basavaraj Patil',
        farmerRefId: 'FAR-KAR-89211',
        phone: '+91 98451 22334',
        crop: 'Paddy (Grade A)',
        grossWeightQtl: 21.5,
        tareWeightQtl: 3.5,
        netWeightQtl: 18.0,
        ratePerQtl: 2183,
        grossAmount: 39294,
        deductions: 0,
        finalAmount: 39294,
        status: 'PENDING',
        paymentMethod: 'Direct Benefit Transfer (DBT / PFMS)',
        bankName: 'Union Bank of India',
        bankAccountMasked: 'XXXX XXXX 3344',
        ifscCode: 'UBIN0532101',
        transactionRefId: 'TXN-DBT-2026-89121',
        date: '23 Sep 2026',
        timestamp: '10:00 AM',
        qualityGrade: 'AWAITING INSPECTION',
        moisturePercent: 13.5,
        foreignMatterPercent: 1.1,
        timeline: {
          procurementCompleted: false,
          amountCalculated: false,
          paymentInitiated: false,
          paymentProcessing: false,
          paymentCompleted: false,
        }
      }
    ];
  }
}

export const dbInMemory = new InMemoryDb();
