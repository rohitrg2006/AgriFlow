export interface MockSMSLog {
  id: string;
  recipientPhone: string;
  message: string;
  timestamp: string;
  status: 'SENT' | 'DELIVERED';
}

export interface MockIVRLog {
  id: string;
  farmerPhone: string;
  tokenNumber: string;
  audioPromptText: string;
  timestamp: string;
}

export class GovernmentIntegrationAdapter {
  private static smsLogs: MockSMSLog[] = [
    {
      id: 'SMS-101',
      recipientPhone: '+91 98765 43210',
      message: 'Your token A124 is approaching. 3 farmers are ahead of you.',
      timestamp: '10:02 AM',
      status: 'DELIVERED',
    },
    {
      id: 'SMS-102',
      recipientPhone: '+91 98765 43210',
      message: 'Start travelling now. Recommended departure time is 10:12 AM.',
      timestamp: '10:12 AM',
      status: 'DELIVERED',
    },
    {
      id: 'SMS-103',
      recipientPhone: '+91 98765 43210',
      message: 'Please proceed to Quality Station 2 for inspection.',
      timestamp: '10:55 AM',
      status: 'DELIVERED',
    }
  ];

  private static ivrLogs: MockIVRLog[] = [
    {
      id: 'IVR-501',
      farmerPhone: '+91 98765 43210',
      tokenNumber: 'A124',
      audioPromptText: 'Namaskara! Your token is A124 at Kembhavi Procurement Centre. 7 farmers are ahead of you. Estimated wait is 38 minutes. Please start travelling at 10:12 AM.',
      timestamp: '10:05 AM'
    }
  ];

  // Mock FRUITS (Farmer Registration and Unified Beneficiary Information System)
  static async verifyFruitsFarmerId(farmerRefId: string) {
    return {
      success: true,
      adapter: 'Government Integration Adapter — Prototype (FRUITS Karnataka)',
      verifiedAt: new Date().toISOString(),
      data: {
        fruitsId: farmerRefId,
        landVerificationStatus: 'VERIFIED_DBT',
        totalRegisteredAcres: 12.5,
        allowedCrops: ['Wheat', 'Rice', 'Maize', 'Organic Soy', 'Cotton'],
      }
    };
  }

  // Mock FAPSS / Procurement Gateway
  static async syncProcurementReceiptToFapss(_procurementData: any) {
    return {
      success: true,
      adapter: 'Government Integration Adapter — Prototype (FAPSS Procurement Engine)',
      receiptReference: `FAPSS-ACK-${Math.floor(100000 + Math.random() * 900000)}`,
      syncedAt: new Date().toISOString()
    };
  }

  // Mock DBT / PFMS Payment Gateway
  static async initiateDbtDirectTransfer(farmerId: string, amount: number) {
    const paymentRef = `DBT-PFMS-${Math.floor(10000000 + Math.random() * 90000000)}`;
    return {
      success: true,
      adapter: 'Government Integration Adapter — Prototype (DBT / PFMS Gateway)',
      paymentRef,
      amount,
      status: 'PAYMENT_SUBMITTED',
      estimatedCreditHours: 24,
      timestamp: new Date().toISOString()
    };
  }

  // Send SMS (Mock Provider)
  static sendMockSMS(phone: string, message: string): MockSMSLog {
    const log: MockSMSLog = {
      id: `SMS-${Date.now().toString().slice(-4)}`,
      recipientPhone: phone,
      message,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'DELIVERED',
    };
    this.smsLogs.unshift(log);
    if (this.smsLogs.length > 50) this.smsLogs.pop();
    return log;
  }

  // IVR Query Simulation
  static simulateIVRQuery(phone: string, token: string, queueAhead: number, waitMinutes: number, depTime: string): MockIVRLog {
    const log: MockIVRLog = {
      id: `IVR-${Date.now().toString().slice(-4)}`,
      farmerPhone: phone,
      tokenNumber: token,
      audioPromptText: `Welcome to Agri-Flow IVR. Your token is ${token}. There are ${queueAhead} farmers ahead of you. Estimated waiting time is ${waitMinutes} minutes. Recommended departure time is ${depTime}.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    this.ivrLogs.unshift(log);
    return log;
  }

  static getSmsLogs(): MockSMSLog[] {
    return this.smsLogs;
  }

  static getIvrLogs(): MockIVRLog[] {
    return this.ivrLogs;
  }
}
