export interface SlotAvailabilityResult {
  slotId: string;
  isAvailable: boolean;
  timeWindow: string;
  maxCapacityQtl: number;
  bookedCapacityQtl: number;
  remainingCapacityQtl: number;
  vehicleTurnaroundWeight: number;
  recommendationReason?: string;
  alternativeSlot?: {
    slotId: string;
    timeWindow: string;
    remainingCapacityQtl: number;
    reason: string;
  };
}

export interface IvrSessionState {
  sessionId: string;
  callerPhone: string;
  step: 'LANGUAGE' | 'CROP' | 'QUANTITY' | 'TRANSPORT' | 'CONFIRM_SLOT' | 'COMPLETED';
  language: 'en' | 'kn' | 'hi';
  crop?: string;
  quantityQtl?: number;
  transportMode?: string;
  centreId?: string;
  selectedSlotId?: string;
  recommendedSlotId?: string;
  tokenNumber?: string;
  recommendedDepartureTime?: string;
  spokenPrompt: string;
  phoneticPrompt?: string;
  spokenPromptKn?: string;
  spokenPromptHi?: string;
  availableChoices: Array<{ key: string; label: string; labelKn?: string; labelHi?: string }>;
}

export class SlotEngine {
  /**
   * Calculates vehicle weighbridge turnaround weight factor
   */
  static getVehicleTurnaroundWeight(mode: string): number {
    switch (mode?.toLowerCase()) {
      case 'tractor':
        return 1.5; // Heavy vehicle, slower scale positioning & tare weighing
      case 'car':
      case 'pickup':
        return 1.2;
      case 'walking':
        return 0.9;
      case 'bike':
      default:
        return 0.8;
    }
  }

  /**
   * Evaluates slot capacity against expected farmer crop quantity & transport mode
   */
  static evaluateSlotCapacity(
    requestedSlot: { id: string; startTime: string; endTime: string; maxCapacityQtl: number; bookedCapacityQtl: number },
    allCentreSlots: Array<{ id: string; startTime: string; endTime: string; maxCapacityQtl: number; bookedCapacityQtl: number }>,
    requestedQuantityQtl: number,
    transportMode: string = 'bike',
    isSmallholder: boolean = false
  ): SlotAvailabilityResult {
    const vehicleWeight = this.getVehicleTurnaroundWeight(transportMode);
    const remaining = requestedSlot.maxCapacityQtl - requestedSlot.bookedCapacityQtl;
    const timeWindow = `${requestedSlot.startTime} – ${requestedSlot.endTime}`;

    // Smallholder priority: if produce <= 15 qtl, allow flexible buffer
    const buffer = isSmallholder ? 5.0 : 0.0;
    const isFit = (remaining + buffer) >= requestedQuantityQtl;

    if (isFit) {
      return {
        slotId: requestedSlot.id,
        isAvailable: true,
        timeWindow,
        maxCapacityQtl: requestedSlot.maxCapacityQtl,
        bookedCapacityQtl: requestedSlot.bookedCapacityQtl,
        remainingCapacityQtl: Math.round(remaining * 10) / 10,
        vehicleTurnaroundWeight: vehicleWeight,
        recommendationReason: `Slot has sufficient capacity for ${requestedQuantityQtl} qtl (transport turnaround factor: ${vehicleWeight}x).`
      };
    }

    // Find best alternative slot in the centre with sufficient capacity
    const alternative = allCentreSlots.find(
      (s) => s.id !== requestedSlot.id && (s.maxCapacityQtl - s.bookedCapacityQtl) >= requestedQuantityQtl
    );

    return {
      slotId: requestedSlot.id,
      isAvailable: false,
      timeWindow,
      maxCapacityQtl: requestedSlot.maxCapacityQtl,
      bookedCapacityQtl: requestedSlot.bookedCapacityQtl,
      remainingCapacityQtl: Math.round(remaining * 10) / 10,
      vehicleTurnaroundWeight: vehicleWeight,
      recommendationReason: `Requested quantity (${requestedQuantityQtl} qtl) exceeds remaining slot capacity (${Math.round(remaining)} qtl).`,
      alternativeSlot: alternative
        ? {
            slotId: alternative.id,
            timeWindow: `${alternative.startTime} – ${alternative.endTime}`,
            remainingCapacityQtl: Math.round((alternative.maxCapacityQtl - alternative.bookedCapacityQtl) * 10) / 10,
            reason: 'Recommended because this window has optimal throughput and weighbridge clearance.'
          }
        : undefined
    };
  }

  /**
   * Starts a new Call/IVR Booking Session
   * Starts in English greeting and invites the caller to select their preferred language.
   */
  static startIvrSession(callerPhone: string, centreId: string = 'c7'): IvrSessionState {
    const sessionId = `ivr_${Date.now()}`;
    return {
      sessionId,
      callerPhone,
      step: 'LANGUAGE',
      language: 'en',
      centreId,
      spokenPrompt: 'Welcome to Agri-Flow Kisan Voice Booking. For English, press 1. ಕನ್ನಡಕ್ಕಾಗಿ 2 ಒತ್ತಿ. हिंदी के लिए 3 दबाएं.',
      phoneticPrompt: 'Welcome to Agri-Flow Kisan Voice Booking. For English, press 1. Kannadakkaagi 2 otti. Hindi ke liye 3 dabayein.',
      availableChoices: [
        { key: '1', label: 'English', labelKn: 'ಇಂಗ್ಲಿಷ್', labelHi: 'अंग्रेजी' },
        { key: '2', label: 'Kannada (ಕನ್ನಡ)', labelKn: 'ಕನ್ನಡ', labelHi: 'कन्नड़' },
        { key: '3', label: 'Hindi (हिंदी)', labelKn: 'ಹಿಂದಿ', labelHi: 'हिंदी' },
      ]
    };
  }

  /**
   * Advances the multi-turn Call/IVR Booking State Machine
   */
  static processIvrStep(
    session: IvrSessionState,
    inputKey: string,
    allSlots: Array<{ id: string; startTime: string; endTime: string; maxCapacityQtl: number; bookedCapacityQtl: number }>
  ): IvrSessionState {
    const nextSession: IvrSessionState = { ...session };

    switch (session.step) {
      case 'LANGUAGE': {
        if (inputKey === '2') {
          nextSession.language = 'kn';
          nextSession.spokenPrompt = 'ರೈತ ಬಾಂಧವರೇ, ದಯವಿಟ್ಟು ನಿಮ್ಮ ಬೆಳೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ. ಗೋಧಿಗಾಗಿ 1, ಭತ್ತಕ್ಕಾಗಿ 2, ಸೋಯಾಬೀನ್‌ಗಾಗಿ 3, ಹತ್ತಿಗಾಗಿ 4 ಒತ್ತಿ.';
          nextSession.phoneticPrompt = 'Raita baandhavare, dayavittu nimma bele aayke maadi. Godhigaagi 1, bhattakkaagi 2, soyabean gaagi 3, hattigaagi 4 otti.';
        } else if (inputKey === '3') {
          nextSession.language = 'hi';
          nextSession.spokenPrompt = 'किसान भाइयों, कृपया अपनी फसल चुनें। गेहूं के लिए 1, धान के लिए 2, सोयाबीन के लिए 3, कपास के लिए 4 दबाएं।';
          nextSession.phoneticPrompt = 'Kisan bhaiyon, kripya apni fasal chunein. Gehun ke liye 1, dhaan ke liye 2, soybean ke liye 3, kapaas ke liye 4 dabayein.';
        } else {
          nextSession.language = 'en';
          nextSession.spokenPrompt = 'Please select your produce crop. Press 1 for Wheat, 2 for Rice, 3 for Soybean, 4 for Cotton.';
          nextSession.phoneticPrompt = nextSession.spokenPrompt;
        }
        nextSession.step = 'CROP';
        nextSession.availableChoices = [
          { key: '1', label: 'Wheat', labelKn: 'ಗೋಧಿ', labelHi: 'गेहूं' },
          { key: '2', label: 'Rice', labelKn: 'ಭತ್ತ', labelHi: 'धान' },
          { key: '3', label: 'Soybean', labelKn: 'ಸೋಯಾಬೀನ್', labelHi: 'सोयाबीन' },
          { key: '4', label: 'Cotton', labelKn: 'ಹತ್ತಿ', labelHi: 'कपास' },
        ];
        break;
      }

      case 'CROP': {
        const cropMap: Record<string, string> = {
          '1': 'Wheat',
          '2': 'Rice',
          '3': 'Soybean',
          '4': 'Cotton',
        };
        const cropKnPhonetic: Record<string, string> = { Wheat: 'Godhi', Rice: 'Bhatta', Soybean: 'Soyabean', Cotton: 'Hatti' };
        const cropHiPhonetic: Record<string, string> = { Wheat: 'Gehun', Rice: 'Dhaan', Soybean: 'Soybean', Cotton: 'Kapaas' };
        nextSession.crop = cropMap[inputKey] || 'Wheat';
        nextSession.step = 'QUANTITY';

        if (nextSession.language === 'kn') {
          nextSession.spokenPrompt = `${nextSession.crop} ಆಯ್ಕೆಮಾಡಲಾಗಿದೆ. ನಿಮ್ಮ ಅಂದಾಜು ತೂಕವನ್ನು ಆಯ್ಕೆಮಾಡಿ: 15 ಕ್ವಿಂಟಾಲ್‌ಗಾಗಿ 1, 35 ಕ್ವಿಂಟಾಲ್‌ಗಾಗಿ 2, 75 ಕ್ವಿಂಟಾಲ್‌ಗಾಗಿ 3 ಒತ್ತಿ.`;
          nextSession.phoneticPrompt = `${cropKnPhonetic[nextSession.crop] || nextSession.crop} aayke maadalaagide. Nimma andaaju thooka aayke maadi: Hadinaidu quintal-gaagi 1, mooravath-aiydu quintal-gaagi 2, eppath-aiydu quintal-gaagi 3 otti.`;
        } else if (nextSession.language === 'hi') {
          nextSession.spokenPrompt = `${nextSession.crop} चयनित। कृपया उपज का वजन चुनें: 15 क्विंटल के लिए 1, 35 क्विंटल के लिए 2, 75 क्विंटल के लिए 3 दबाएं।`;
          nextSession.phoneticPrompt = `${cropHiPhonetic[nextSession.crop] || nextSession.crop} chayanit. Kripya upaj ka vajan chunein: 15 quintal ke liye 1, 35 quintal ke liye 2, 75 quintal ke liye 3 dabayein.`;
        } else {
          nextSession.spokenPrompt = `${nextSession.crop} selected. Choose your produce quantity: Press 1 for 15 quintals, 2 for 35 quintals, 3 for 75 quintals.`;
          nextSession.phoneticPrompt = nextSession.spokenPrompt;
        }

        nextSession.availableChoices = [
          { key: '1', label: '15 Quintals (Smallholder)', labelKn: '15 ಕ್ವಿಂಟಾಲ್ (ಸಣ್ಣ ರೈತರು)', labelHi: '15 क्विंटल (छोटे किसान)' },
          { key: '2', label: '35 Quintals (Standard)', labelKn: '35 ಕ್ವಿಂಟಾಲ್ (ಸಾಮಾನ್ಯ)', labelHi: '35 क्विंटल (मानक)' },
          { key: '3', label: '75 Quintals (Bulk Load)', labelKn: '75 ಕ್ವಿಂಟಾಲ್ (ಹೆಚ್ಚಿನ ತೂಕ)', labelHi: '75 क्विंटल (थोक)' },
        ];
        break;
      }

      case 'QUANTITY': {
        let qtl = 35;
        if (inputKey === '1') qtl = 15;
        else if (inputKey === '3') qtl = 75;
        else if (parseInt(inputKey) > 0) qtl = parseInt(inputKey);

        nextSession.quantityQtl = qtl;
        nextSession.step = 'TRANSPORT';

        if (nextSession.language === 'kn') {
          nextSession.spokenPrompt = `ತೂಕ: ${qtl} ಕ್ವಿಂಟಾಲ್. ಸಾರಿಗೆ ವಾಹನ ಆಯ್ಕೆಮಾಡಿ: ಮೋಟಾರ್‌ಸೈಕಲ್‌ಗಾಗಿ 1, ಟ್ರ್ಯಾಕ್ಟರ್‌ ಟ್ರಾಲಿಗೆ 2, ಪಿಕಪ್ ವಾಹನಕ್ಕಾಗಿ 3 ಒತ್ತಿ.`;
          nextSession.phoneticPrompt = `Thooka: ${qtl} quintal. Saarige vaahana aayke maadi: Motorcycle-gaagi 1, Tractor trailer-ge 2, Pickup gaadigaagi 3 otti.`;
        } else if (nextSession.language === 'hi') {
          nextSession.spokenPrompt = `वजन: ${qtl} क्विंटल। वाहन का चयन करें: मोटरसाइकिल के लिए 1, ट्रैक्टर-ट्रॉली के लिए 2, पिकअप गाड़ी के लिए 3 दबाएं।`;
          nextSession.phoneticPrompt = `Vajan: ${qtl} quintal. Vaahan ka chayan karein: Motorcycle ke liye 1, Tractor-trolley ke liye 2, Pickup gaadi ke liye 3 dabayein.`;
        } else {
          nextSession.spokenPrompt = `Quantity: ${qtl} quintals. Select transport mode: Press 1 for Motorcycle, 2 for Tractor trailer, 3 for Pickup/Car.`;
          nextSession.phoneticPrompt = nextSession.spokenPrompt;
        }

        nextSession.availableChoices = [
          { key: '1', label: 'Motorcycle', labelKn: 'ಮೋಟಾರ್‌ಸೈಕಲ್ / ಬೈಕ್', labelHi: 'मोटरसाइकिल' },
          { key: '2', label: 'Tractor (Trailer)', labelKn: 'ಟ್ರ್ಯಾಕ್ಟರ್ (ಟ್ರಾಲಿಯೊಂದಿಗೆ)', labelHi: 'ट्रैक्टर (ट्रॉली)' },
          { key: '3', label: 'Pickup / Car', labelKn: 'ಪಿಕಪ್ / ಜೀಪ್', labelHi: 'पिकअप / गाड़ी' },
        ];
        break;
      }

      case 'TRANSPORT': {
        const modeMap: Record<string, string> = {
          '1': 'bike',
          '2': 'tractor',
          '3': 'car',
        };
        const mode = modeMap[inputKey] || 'bike';
        nextSession.transportMode = mode;
        nextSession.step = 'CONFIRM_SLOT';

        // Check capacity for requested first slot
        const qtl = nextSession.quantityQtl || 35;
        const requestedSlot = allSlots[2] || allSlots[0]; // 10:00 - 11:00 AM
        const capResult = this.evaluateSlotCapacity(requestedSlot, allSlots, qtl, mode, qtl <= 15);

        if (capResult.isAvailable) {
          nextSession.selectedSlotId = requestedSlot.id;
          if (nextSession.language === 'kn') {
            nextSession.spokenPrompt = `ಖರೀದಿ ಕೇಂದ್ರದಲ್ಲಿ ಸಮಯದ ಕಿಟಕಿ ${requestedSlot.startTime} ರಿಂದ ${requestedSlot.endTime} ಲಭ್ಯವಿದೆ. ಬುಕಿಂಗ್ ಖಚಿತಪಡಿಸಲು 1 ಒತ್ತಿ.`;
            nextSession.phoneticPrompt = `Khareedi kendradalli samayada kitaki ${requestedSlot.startTime} rinda ${requestedSlot.endTime} labhyavide. Booking khachitapadisalu 1 otti.`;
          } else if (nextSession.language === 'hi') {
            nextSession.spokenPrompt = `खरीद केंद्र पर समय स्लॉट ${requestedSlot.startTime} से ${requestedSlot.endTime} उपलब्ध है। बुकिंग पक्की करने के लिए 1 दबाएं।`;
            nextSession.phoneticPrompt = `Kharid kendra par samay slot ${requestedSlot.startTime} se ${requestedSlot.endTime} uplabdh hai. Booking pakki karne ke liye 1 dabayein.`;
          } else {
            nextSession.spokenPrompt = `Slot window ${requestedSlot.startTime} to ${requestedSlot.endTime} is available with optimal clearance. Press 1 to confirm.`;
            nextSession.phoneticPrompt = nextSession.spokenPrompt;
          }
          nextSession.availableChoices = [
            { key: '1', label: `Confirm (${requestedSlot.startTime} – ${requestedSlot.endTime})`, labelKn: 'ಖಚಿತಪಡಿಸಿ', labelHi: 'पुष्टि करें' }
          ];
        } else {
          const alt = capResult.alternativeSlot || { slotId: allSlots[3]?.id || 's4', timeWindow: '11:00 – 12:00' };
          nextSession.selectedSlotId = alt.slotId;
          nextSession.recommendedSlotId = alt.slotId;

          if (nextSession.language === 'kn') {
            nextSession.spokenPrompt = `ಗಮನಿಸಿ: ${requestedSlot.startTime} ಗಂಟೆಯ ಸ್ಲಾಟ್ ಸಾಮರ್ಥ್ಯ ಮೀರಿದೆ. ಶಿಫಾರಸು ಮಾಡಿದ ಪರ್ಯಾಯ ಸ್ಲಾಟ್ ${alt.timeWindow}. ಒಪ್ಪಿಕೊಳ್ಳಲು 1 ಒತ್ತಿ.`;
            nextSession.phoneticPrompt = `Gamanisi: ${requestedSlot.startTime} ganteya slot saamarthya meeride. Shifaarasu maadida paryaaya slot ${alt.timeWindow}. Oppikollalu 1 otti.`;
          } else if (nextSession.language === 'hi') {
            nextSession.spokenPrompt = `सूचना: ${requestedSlot.startTime} बजे का स्लॉट लगभग भर चुका है। सुझाई गई वैकल्पिक विंडो ${alt.timeWindow} है। स्वीकार करने के लिए 1 दबाएं।`;
            nextSession.phoneticPrompt = `Soochna: ${requestedSlot.startTime} baje ka slot lagbhag bhar chuka hai. Sujhayi gayi vaikalpik window ${alt.timeWindow} hai. Sweekar karne ke liye 1 dabayein.`;
          } else {
            nextSession.spokenPrompt = `Notice: Window ${requestedSlot.startTime} is near full capacity. Recommended alternative slot is ${alt.timeWindow}. Press 1 to confirm.`;
            nextSession.phoneticPrompt = nextSession.spokenPrompt;
          }
          nextSession.availableChoices = [
            { key: '1', label: `Accept Alternative (${alt.timeWindow})`, labelKn: 'ಪರ್ಯಾಯ ಸ್ಲಾಟ್ ಒಪ್ಪಿಕೊಳ್ಳಿ', labelHi: 'वैकल्पिक स्लॉट स्वीकारें' }
          ];
        }
        break;
      }

      case 'CONFIRM_SLOT': {
        nextSession.step = 'COMPLETED';
        const tokenNumber = `A${Math.floor(150 + Math.random() * 850)}`;
        nextSession.tokenNumber = tokenNumber;
        nextSession.recommendedDepartureTime = '10:12 AM';

        if (nextSession.language === 'kn') {
          nextSession.spokenPrompt = `ಧನ್ಯವಾದಗಳು! ನಿಮ್ಮ ಖರೀದಿ ಸ್ಲಾಟ್ ಖಚಿತವಾಗಿದೆ. ನಿಮ್ಮ ಟೋಕನ್ ಸಂಖ್ಯೆ ${tokenNumber}. ಮನೆಯಿಂದ ಹೊರಡಲು ಶಿಫಾರಸು ಮಾಡಿದ ಸಮಯ ಬೆಳಗ್ಗೆ 10:12. ನಿಮ್ಮ ಮೊಬೈಲ್‌ಗೆ ದೃಢೀಕರಣ SMS ಕಳುಹಿಸಲಾಗಿದೆ.`;
          nextSession.phoneticPrompt = `Dhanyavaadagalu! Nimma khareedi slot khachitavaagide. Nimma token sankhye ${tokenNumber}. Maneyinda horadalu shifaarasu maadida samaya 10:12 AM. Nimma mobile-ge SMS kaluhisalaagide.`;
        } else if (nextSession.language === 'hi') {
          nextSession.spokenPrompt = `धन्यवाद! आपकी स्लॉट बुकिंग पक्की हो गई है। आपका टोकन नंबर ${tokenNumber} है। घर से निकलने का अनुशंसित समय 10:12 AM है। आपके मोबाइल पर पुष्टि SMS भेज दिया गया है।`;
          nextSession.phoneticPrompt = `Dhanyavaad! Aapki slot booking pakki ho gayi hai. Aapka token number ${tokenNumber} hai. Ghar se nikalne ka samay 10:12 AM hai. Aapke mobile par pushti SMS bhej diya gaya hai.`;
        } else {
          nextSession.spokenPrompt = `Thank you! Your slot booking is confirmed. Your Token number is ${tokenNumber}. Recommended departure time is 10:12 AM. A confirmation SMS has been dispatched to your phone.`;
          nextSession.phoneticPrompt = nextSession.spokenPrompt;
        }
        nextSession.availableChoices = [];
        break;
      }

      case 'COMPLETED':
      default:
        break;
    }

    return nextSession;
  }
}
