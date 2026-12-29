import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting AGRI-FLOW Database Seeding...');

  // Clean existing tables
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.procurement.deleteMany();
  await prisma.weighment.deleteMany();
  await prisma.qualityCheck.deleteMany();
  await prisma.queueEntry.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.slot.deleteMany();
  await prisma.centreResource.deleteMany();
  await prisma.centreEvent.deleteMany();
  await prisma.procurementCentre.deleteMany();
  await prisma.landHolding.deleteMany();
  await prisma.farmer.deleteMany();
  await prisma.user.deleteMany();
  await prisma.workloadRule.deleteMany();

  // 1. Seed Workload Rules
  await prisma.workloadRule.createMany({
    data: [
      { minQuantity: 0, maxQuantity: 10, workloadUnits: 1.0 },
      { minQuantity: 10.01, maxQuantity: 25, workloadUnits: 1.5 },
      { minQuantity: 25.01, maxQuantity: 50, workloadUnits: 2.5 },
      { minQuantity: 50.01, maxQuantity: 100, workloadUnits: 4.0 },
    ]
  });

  // 2. Create Users
  // Demo Password for all: password123
  const defaultPass = 'password123'; // In real app argon2/bcrypt hash

  const farmerUser = await prisma.user.create({
    data: {
      email: 'farmer@demo.com',
      passwordHash: defaultPass,
      name: 'Ramesh Gowda',
      role: 'FARMER',
      phone: '+91 98765 43210',
    }
  });

  const operatorUser = await prisma.user.create({
    data: {
      email: 'operator@demo.com',
      passwordHash: defaultPass,
      name: 'Suresh Patil (Operator)',
      role: 'CENTRE_OPERATOR',
      phone: '+91 98123 45678',
    }
  });

  await prisma.user.create({
    data: {
      email: 'admin@demo.com',
      passwordHash: defaultPass,
      name: 'Dr. Anita Rao (District Officer)',
      role: 'DISTRICT_ADMIN',
      phone: '+91 94455 66778',
    }
  });

  await prisma.user.create({
    data: {
      email: 'superadmin@demo.com',
      passwordHash: defaultPass,
      name: 'System Super Admin',
      role: 'SUPER_ADMIN',
      phone: '+91 99999 00000',
    }
  });

  // Create Farmer Record
  const farmerProfile = await prisma.farmer.create({
    data: {
      userId: farmerUser.id,
      farmerRefId: 'FAR-KAR-89210',
      village: 'Kembhavi',
      district: 'Yadgir',
      state: 'Karnataka',
      bankRefId: 'DBT-BANK-ACC-9021',
      landHoldings: {
        create: [
          {
            surveyNumber: 'SY-142/A',
            landAreaAcres: 8.5,
            crop: 'Wheat',
            season: 'Rabi 2026',
            expectedQuantity: 45.0,
          },
          {
            surveyNumber: 'SY-88/B',
            landAreaAcres: 4.0,
            crop: 'Organic Soy',
            season: 'Rabi 2026',
            expectedQuantity: 20.0,
          }
        ]
      }
    }
  });

  // 3. Create Procurement Centres (20 Karnataka Centres)
  const centresData = [
    { code: 'CENTRE-07', name: 'Kembhavi Procurement Centre', district: 'Yadgir', lat: 16.634, lng: 76.532, status: 'HIGH_LOAD', operatorId: operatorUser.id },
    { code: 'CENTRE-01', name: 'Shorapur Hub', district: 'Yadgir', lat: 16.518, lng: 76.758, status: 'NORMAL' },
    { code: 'CENTRE-02', name: 'Shahapur Central mandi', district: 'Yadgir', lat: 16.702, lng: 76.840, status: 'NORMAL' },
    { code: 'CENTRE-03', name: 'Yadgir Main Yard', district: 'Yadgir', lat: 16.764, lng: 77.135, status: 'MODERATE' },
    { code: 'CENTRE-04', name: 'Gurmatkal Sub-market', district: 'Yadgir', lat: 16.865, lng: 77.382, status: 'NORMAL' },
    { code: 'CENTRE-05', name: 'Hunasagi Grains Hub', district: 'Yadgir', lat: 16.452, lng: 76.512, status: 'NORMAL' },
    { code: 'CENTRE-06', name: 'Wadagara Procurement Yard', district: 'Yadgir', lat: 16.680, lng: 77.010, status: 'MODERATE' },
    
    // Kalaburagi District
    { code: 'CENTRE-08', name: 'Kalaburagi APMC Yard', district: 'Kalaburagi', lat: 17.329, lng: 76.834, status: 'NORMAL' },
    { code: 'CENTRE-09', name: 'Sedam Pulse Procurement', district: 'Kalaburagi', lat: 17.177, lng: 77.288, status: 'NORMAL' },
    { code: 'CENTRE-10', name: 'Jevargi Grains Centre', district: 'Kalaburagi', lat: 17.018, lng: 76.769, status: 'MODERATE' },
    { code: 'CENTRE-11', name: 'Aland APMC Centre', district: 'Kalaburagi', lat: 17.562, lng: 76.570, status: 'NORMAL' },
    
    // Raichur District
    { code: 'CENTRE-12', name: 'Raichur Cotton & Paddy Hub', district: 'Raichur', lat: 16.207, lng: 77.355, status: 'NORMAL' },
    { code: 'CENTRE-13', name: 'Sindhanur Sub-market', district: 'Raichur', lat: 15.776, lng: 76.758, status: 'NORMAL' },
    { code: 'CENTRE-14', name: 'Manvi Procurement Yard', district: 'Raichur', lat: 15.992, lng: 77.054, status: 'NORMAL' },
    { code: 'CENTRE-15', name: 'Devadurga Center', district: 'Raichur', lat: 16.425, lng: 76.938, status: 'MODERATE' },
    
    // Vijayapura District
    { code: 'CENTRE-16', name: 'Vijayapura Central Yard', district: 'Vijayapura', lat: 16.830, lng: 75.710, status: 'NORMAL' },
    { code: 'CENTRE-17', name: 'Indi Procurement Centre', district: 'Vijayapura', lat: 17.170, lng: 75.960, status: 'NORMAL' },
    { code: 'CENTRE-18', name: 'Basavana Bagewadi Yard', district: 'Vijayapura', lat: 16.570, lng: 75.960, status: 'NORMAL' },
    
    // Bidar District
    { code: 'CENTRE-19', name: 'Bidar Grain Terminal', district: 'Bidar', lat: 17.910, lng: 77.520, status: 'NORMAL' },
    { code: 'CENTRE-20', name: 'Bhalki Procurement Yard', district: 'Bidar', lat: 18.040, lng: 77.200, status: 'NORMAL' },
  ];

  const createdCentres: any[] = [];
  for (const c of centresData) {
    const centre = await prisma.procurementCentre.create({
      data: {
        code: c.code,
        name: c.name,
        district: c.district,
        state: 'Karnataka',
        latitude: c.lat,
        longitude: c.lng,
        status: c.status as any,
        totalCapacityQtl: c.code === 'CENTRE-07' ? 800 : 500,
        operatorUserId: c.operatorId || null,
        resources: {
          create: [
            { stage: 'AUTHENTICATION', totalCount: 4, activeCount: 4, avgProcessingTimeMinutes: 3.0 },
            { stage: 'QUALITY', totalCount: 3, activeCount: c.code === 'CENTRE-07' ? 1 : 3, avgProcessingTimeMinutes: 12.0 },
            { stage: 'WEIGHMENT', totalCount: 4, activeCount: 4, avgProcessingTimeMinutes: 8.0 },
            { stage: 'DOCUMENTATION', totalCount: 3, activeCount: 3, avgProcessingTimeMinutes: 5.0 },
            { stage: 'LOADING', totalCount: 2, activeCount: 2, avgProcessingTimeMinutes: 10.0 },
          ]
        }
      }
    });
    createdCentres.push(centre);
  }

  const kembhaviCentre = createdCentres.find(c => c.code === 'CENTRE-07');

  // 4. Create Slots for Kembhavi Centre today
  const timeSlots = [
    { start: '08:00', end: '09:00', cap: 100, bookedCap: 95, bookedF: 9 },
    { start: '09:00', end: '10:00', cap: 100, bookedCap: 100, bookedF: 10 },
    { start: '10:00', end: '11:00', cap: 100, bookedCap: 82, bookedF: 8 },
    { start: '11:00', end: '12:00', cap: 100, bookedCap: 40, bookedF: 4 },
    { start: '12:00', end: '13:00', cap: 100, bookedCap: 20, bookedF: 2 },
    { start: '14:00', end: '15:00', cap: 100, bookedCap: 10, bookedF: 1 },
    { start: '15:00', end: '16:00', cap: 100, bookedCap: 0, bookedF: 0 },
  ];

  const todayStr = new Date().toISOString().split('T')[0];
  const createdSlots: any[] = [];
  for (const ts of timeSlots) {
    const slot = await prisma.slot.create({
      data: {
        centreId: kembhaviCentre.id,
        date: todayStr,
        startTime: ts.start,
        endTime: ts.end,
        maxCapacityQtl: ts.cap,
        bookedCapacityQtl: ts.bookedCap,
        maxFarmers: 10,
        bookedFarmers: ts.bookedF,
      }
    });
    createdSlots.push(slot);
  }

  // Target 10:00-11:00 slot for Ramesh (hero booking A124)
  const targetSlot = createdSlots[2];

  // 5. Create Hero Booking A124 for Ramesh Gowda
  const heroBooking = await prisma.booking.create({
    data: {
      tokenNumber: 'A124',
      farmerId: farmerProfile.id,
      centreId: kembhaviCentre.id,
      slotId: targetSlot.id,
      crop: 'Wheat',
      expectedQuantity: 35.0,
      workloadUnits: 2.5,
      status: 'WAITING',
      qrCode: 'AGRIFLOW-TOKEN-A124-RAMESH-GOWDA',
      travelMode: 'bike',
      estimatedTravelTimeMinutes: 25,
      recommendedDepartureTime: '10:12 AM',
      queueEntry: {
        create: {
          centreId: kembhaviCentre.id,
          currentStage: 'QUALITY',
          queuePosition: 7,
          estimatedWaitMinutes: 38,
          status: 'WAITING',
        }
      }
    }
  });

  // Seed 45 additional bookings for Kembhavi to simulate realistic queue
  for (let i = 101; i <= 145; i++) {
    if (i === 124) continue; // skip A124
    const token = `A${i}`;
    let stage: any = 'QUALITY';
    let status: any = 'WAITING';
    if (i < 115) {
      stage = 'AUTHENTICATION';
    } else if (i > 135) {
      stage = 'WEIGHMENT';
    }

    await prisma.booking.create({
      data: {
        tokenNumber: token,
        farmerId: farmerProfile.id,
        centreId: kembhaviCentre.id,
        slotId: targetSlot.id,
        crop: i % 2 === 0 ? 'Wheat' : 'Organic Soy',
        expectedQuantity: 15 + (i % 30),
        workloadUnits: 1.5 + (i % 2),
        status,
        qrCode: `AGRIFLOW-TOKEN-${token}`,
        travelMode: 'bike',
        estimatedTravelTimeMinutes: 20,
        queueEntry: {
          create: {
            centreId: kembhaviCentre.id,
            currentStage: stage,
            queuePosition: Math.abs(i - 117),
            estimatedWaitMinutes: Math.abs(i - 110) * 4,
            status,
          }
        }
      }
    });
  }

  // 6. Create Audit Logs & Notifications
  await prisma.auditLog.create({
    data: {
      userId: farmerUser.id,
      role: 'FARMER',
      action: 'SLOT_BOOKING_CONFIRMED',
      entity: 'Booking',
      entityId: heroBooking.id,
      newValue: 'Token A124 booked for 10:00-11:00 AM window.',
    }
  });

  await prisma.notification.create({
    data: {
      userId: farmerUser.id,
      title: 'Token A124 Confirmed',
      message: 'Your slot at Kembhavi Procurement Centre is confirmed for today 10:00 AM.',
      type: 'INFO',
      channel: 'SMS',
    }
  });

  console.log('✅ AGRI-FLOW Database Seeding Complete!');
  console.log('------------------------------------------------');
  console.log('Demo Credentials:');
  console.log('👤 Farmer: farmer@demo.com / password123');
  console.log('🏭 Centre Operator: operator@demo.com / password123');
  console.log('🏛️ District Admin: admin@demo.com / password123');
  console.log('⚡ Super Admin: superadmin@demo.com / password123');
  console.log('------------------------------------------------');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
