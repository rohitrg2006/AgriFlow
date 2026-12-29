import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Calendar,
  CheckCircle,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  Smartphone,
  PhoneCall,
  PhoneOff,
  Volume2,
  VolumeX,
  Clock,
  Sparkles,
  MessageSquare,
  Wheat,
  RotateCcw,
  MapPin,
  Map as MapIcon,
  List
} from 'lucide-react';

export interface SlotData {
  id: string;
  startTime: string;
  endTime: string;
  maxCapacityQtl: number;
  bookedCapacityQtl: number;
}

export interface BookingSuccessData {
  tokenNumber: string;
  slotTime: string;
  recommendedDeparture: string;
  crop: string;
  quantity: number;
  channel: 'APP' | 'CALL_IVR';
  travelMode: string;
  centreName?: string;
}

export interface ProcurementCentreItem {
  id: string;
  code: string;
  name: string;
  district: string;
  latitude: number;
  longitude: number;
  status: 'NORMAL' | 'MODERATE' | 'HIGH_LOAD' | 'CRITICAL';
  distanceKm: number;
  queue: number;
  eta: string;
}

interface CapacitySlotBookerProps {
  slots: SlotData[];
  expectedQuantityQtl?: number;
  initialCentreId?: string;
  onSelectSlot?: (slotId: string) => void;
  onBookingComplete?: (data: BookingSuccessData) => void;
}

interface IvrDialogState {
  step: 'IDLE' | 'LANGUAGE' | 'CROP' | 'QUANTITY' | 'TRANSPORT' | 'CONFIRM_SLOT' | 'COMPLETED';
  language: 'en' | 'kn' | 'hi';
  crop: string;
  quantityQtl: number;
  transportMode: string;
  selectedSlotId: string;
  tokenNumber?: string;
  spokenPrompt: string;
  phoneticPrompt?: string;
  choices: Array<{ key: string; label: string; labelKn?: string; labelHi?: string }>;
}

const defaultCentres: ProcurementCentreItem[] = [
  { id: 'c7', code: 'CENTRE-07', name: 'Kembhavi Procurement Centre', district: 'Yadgir', latitude: 16.634, longitude: 76.532, status: 'HIGH_LOAD', distanceKm: 18, queue: 46, eta: '38m' },
  { id: 'c1', code: 'CENTRE-01', name: 'Shorapur Hub', district: 'Yadgir', latitude: 16.518, longitude: 76.758, status: 'NORMAL', distanceKm: 24, queue: 14, eta: '28m' },
  { id: 'c2', code: 'CENTRE-02', name: 'Shahapur Central Mandi', district: 'Yadgir', latitude: 16.702, longitude: 76.840, status: 'NORMAL', distanceKm: 31, queue: 18, eta: '34m' },
  { id: 'c3', code: 'CENTRE-03', name: 'Yadgir Main Yard', district: 'Yadgir', latitude: 16.764, longitude: 77.135, status: 'MODERATE', distanceKm: 48, queue: 31, eta: '66m' },
  { id: 'c4', code: 'CENTRE-04', name: 'Gurmatkal Sub-market', district: 'Yadgir', latitude: 16.865, longitude: 77.382, status: 'NORMAL', distanceKm: 62, queue: 10, eta: '20m' },
  { id: 'c5', code: 'CENTRE-05', name: 'Hunasagi Grains Hub', district: 'Yadgir', latitude: 16.452, longitude: 76.512, status: 'NORMAL', distanceKm: 29, queue: 12, eta: '24m' },
  { id: 'c6', code: 'CENTRE-06', name: 'Wadagara Procurement Yard', district: 'Yadgir', latitude: 16.680, longitude: 77.010, status: 'MODERATE', distanceKm: 42, queue: 20, eta: '45m' },
];

const createCustomMapIcon = (status: string, isSelected: boolean) => {
  let color = '#10b981';
  if (status === 'HIGH_LOAD' || status === 'CRITICAL') color = '#ef4444';
  else if (status === 'MODERATE') color = '#f59e0b';

  const stroke = isSelected ? 'stroke="#ffffff" stroke-width="2"' : '';
  const svgIcon = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}" width="${isSelected ? 36 : 28}" height="${isSelected ? 36 : 28}" ${stroke}>
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
    </svg>
  `;

  return L.divIcon({
    html: svgIcon,
    className: 'custom-booking-marker',
    iconSize: isSelected ? [36, 36] : [28, 28],
    iconAnchor: isSelected ? [18, 36] : [14, 28],
  });
};

export const CapacitySlotBooker: React.FC<CapacitySlotBookerProps> = ({
  slots,
  expectedQuantityQtl = 35,
  initialCentreId,
  onSelectSlot,
  onBookingComplete,
}) => {
  const [activeChannel, setActiveChannel] = useState<'APP' | 'CALL'>('APP');

  // Centre Selection state
  const [selectedCentre, setSelectedCentre] = useState<ProcurementCentreItem>(
    defaultCentres.find((c) => c.id === initialCentreId) || defaultCentres[0]
  );
  const [prevInitialCentreId, setPrevInitialCentreId] = useState(initialCentreId);
  const [showMapPicker, setShowMapPicker] = useState(true);

  // App booking state
  const [crop, setCrop] = useState('Wheat');
  const [quantityQtl, setQuantityQtl] = useState(expectedQuantityQtl);
  const [travelMode, setTravelMode] = useState('bike');
  const [distanceKm, setDistanceKm] = useState(selectedCentre.distanceKm);

  if (initialCentreId !== prevInitialCentreId) {
    setPrevInitialCentreId(initialCentreId);
    const matched = defaultCentres.find((c) => c.id === initialCentreId);
    if (matched) {
      setSelectedCentre(matched);
      setDistanceKm(matched.distanceKm);
    }
  }
  const [selectedSlotId, setSelectedSlotId] = useState<string>(slots[2]?.id || slots[0]?.id);
  const [isSubmittingApp, setIsSubmittingApp] = useState(false);
  const [appBookingSuccess, setAppBookingSuccess] = useState<BookingSuccessData | null>(null);

  // Call / IVR simulation state
  const [isCallActive, setIsCallActive] = useState(false);
  const [callDurationSeconds, setCallDurationSeconds] = useState(0);
  const [isVoiceMuted, setIsVoiceMuted] = useState(false);
  const [ivrState, setIvrState] = useState<IvrDialogState>({
    step: 'IDLE',
    language: 'en',
    crop: 'Wheat',
    quantityQtl: 35,
    transportMode: 'bike',
    selectedSlotId: slots[2]?.id || slots[0]?.id,
    spokenPrompt: '',
    choices: []
  });
  const [transcriptLogs, setTranscriptLogs] = useState<Array<{ sender: 'IVR' | 'FARMER'; text: string; time: string }>>([]);

  const timerRef = useRef<any>(null);

  // When selected centre changes, update distance
  const handleSelectCentre = (centre: ProcurementCentreItem) => {
    setSelectedCentre(centre);
    setDistanceKm(centre.distanceKm);
  };

  const getVehicleFactor = (mode: string) => {
    switch (mode) {
      case 'tractor': return 1.5;
      case 'car': return 1.2;
      case 'walking': return 0.9;
      default: return 0.8;
    }
  };

  const selectedSlot = slots.find((s) => s.id === selectedSlotId) || slots[0];
  const remainingCap = selectedSlot ? selectedSlot.maxCapacityQtl - selectedSlot.bookedCapacityQtl : 0;
  const isSmallholder = quantityQtl <= 15;
  const isCapSufficient = (remainingCap + (isSmallholder ? 5 : 0)) >= quantityQtl;

  const alternativeSlot = slots.find((s) => (s.maxCapacityQtl - s.bookedCapacityQtl) >= quantityQtl);

  // Calculate leave-home departure preview
  const speedMap: Record<string, number> = { walking: 5, tractor: 25, bike: 30, car: 45 };
  const travelMinutes = Math.round((distanceKm / (speedMap[travelMode] || 30)) * 60);

  const calculateDepartureTime = (startTimeStr: string, minutesTravel: number) => {
    try {
      const [hStr, mStr] = startTimeStr.split(':');
      let h = parseInt(hStr);
      const m = parseInt(mStr);
      const d = new Date();
      d.setHours(h, m, 0, 0);
      const dep = new Date(d.getTime() - (minutesTravel + 15) * 60000);
      let depH = dep.getHours();
      const depM = dep.getMinutes();
      const ampm = depH >= 12 ? 'PM' : 'AM';
      depH = depH % 12 || 12;
      return `${depH.toString().padStart(2, '0')}:${depM.toString().padStart(2, '0')} ${ampm}`;
    } catch {
      return '10:12 AM';
    }
  };

  const recommendedDeparture = calculateDepartureTime(selectedSlot?.startTime || '10:00', travelMinutes);

  // Play DTMF telephone tone for keypad feedback
  const playDtmfTone = (key: string) => {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const dtmfFreqs: Record<string, [number, number]> = {
        '1': [697, 1209], '2': [697, 1336], '3': [697, 1477],
        '4': [770, 1209], '5': [770, 1336], '6': [770, 1477],
        '7': [852, 1209], '8': [852, 1336], '9': [852, 1477],
        '*': [941, 1209], '0': [941, 1336], '#': [941, 1477],
      };
      const freqs = dtmfFreqs[key];
      if (!freqs) return;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gainNode = ctx.createGain();
      gainNode.gain.value = 0.08;
      osc1.frequency.value = freqs[0];
      osc2.frequency.value = freqs[1];
      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc1.start();
      osc2.start();
      setTimeout(() => {
        gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.08);
        setTimeout(() => {
          osc1.stop();
          osc2.stop();
          ctx.close();
        }, 90);
      }, 110);
    } catch {
      // AudioContext unavailable or blocked by autoplay policy
    }
  };

  // Detect installed voices on user device
  const [detectedVoices, setDetectedVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    const updateVoices = () => {
      const v = window.speechSynthesis.getVoices();
      if (v && v.length > 0) {
        setDetectedVoices(v);
      }
    };
    updateVoices();
    window.speechSynthesis.onvoiceschanged = updateVoices;
  }, []);

  const hasNativeKn = detectedVoices.some(
    (v) => v.lang.toLowerCase().startsWith('kn') || v.name.toLowerCase().includes('kannada')
  );

  // Speech synthesis for IVR with dual-engine phonetic clarity
  const speakText = (displayPrompt: string, phoneticPrompt: string | undefined, lang: 'en' | 'kn' | 'hi') => {
    if (isVoiceMuted || typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();

    const voices = window.speechSynthesis.getVoices().length > 0 ? window.speechSynthesis.getVoices() : detectedVoices;
    const nativeKnVoice = voices.find(
      (v) => v.lang.toLowerCase().startsWith('kn') || v.name.toLowerCase().includes('kannada')
    );
    const nativeHiVoice = voices.find(
      (v) => v.lang.toLowerCase().startsWith('hi') || v.name.toLowerCase().includes('hindi')
    );
    const indianAccentVoice = voices.find(
      (v) =>
        v.lang.toLowerCase().includes('in') ||
        v.name.toLowerCase().includes('india') ||
        v.name.toLowerCase().includes('ravi') ||
        v.name.toLowerCase().includes('heera') ||
        v.name.toLowerCase().includes('swara') ||
        v.name.toLowerCase().includes('kalpana') ||
        v.name.toLowerCase().includes('veena')
    );
    const englishVoice = voices.find((v) => v.lang.toLowerCase().startsWith('en'));

    let textToSpeak = displayPrompt;
    let chosenVoice: SpeechSynthesisVoice | undefined;
    let chosenLang = 'en-IN';

    if (lang === 'kn') {
      if (nativeKnVoice) {
        // Native Kannada engine available on system: speak authentic script
        textToSpeak = displayPrompt;
        chosenVoice = nativeKnVoice;
        chosenLang = 'kn-IN';
      } else {
        // High-clarity fallback: Windows/Chrome lack native kn-IN voice.
        // Use phonetically tuned Kannada transliteration with Indian accent voice
        // to produce crisp, audible, authentic pronunciation without robotic garble.
        textToSpeak = phoneticPrompt || displayPrompt;
        chosenVoice = indianAccentVoice || englishVoice;
        chosenLang = indianAccentVoice ? indianAccentVoice.lang : 'en-IN';
      }
    } else if (lang === 'hi') {
      if (nativeHiVoice) {
        textToSpeak = displayPrompt;
        chosenVoice = nativeHiVoice;
        chosenLang = 'hi-IN';
      } else {
        textToSpeak = phoneticPrompt || displayPrompt;
        chosenVoice = indianAccentVoice || englishVoice;
        chosenLang = indianAccentVoice ? indianAccentVoice.lang : 'en-IN';
      }
    } else {
      textToSpeak = displayPrompt;
      chosenVoice = indianAccentVoice || englishVoice;
      chosenLang = 'en-IN';
    }

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = chosenLang;
    if (chosenVoice) {
      utterance.voice = chosenVoice;
    }
    // Calibrated rate: 0.82 ensures clear articulation of long syllables
    utterance.rate = 0.82;
    utterance.pitch = 1.02;
    utterance.volume = 1.0;

    window.speechSynthesis.speak(utterance);
  };

  // Handle call timer
  useEffect(() => {
    if (isCallActive) {
      timerRef.current = setInterval(() => {
        setCallDurationSeconds((s) => s + 1);
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isCallActive]);

  // Start Toll-Free Call (Begins with English greeting to choose language)
  const handleStartCall = () => {
    setCallDurationSeconds(0);
    setIsCallActive(true);
    const initialPrompt = 'Welcome to Agri-Flow Kisan Voice Booking. For English, press 1. ಕನ್ನಡಕ್ಕಾಗಿ 2 ಒತ್ತಿ. हिंदी के लिए 3 दबाएं.';
    const initialPhonetic = 'Welcome to Agri-Flow Kisan Voice Booking. For English, press 1. Kannadakkaagi 2 otti. Hindi ke liye 3 dabayein.';
    setIvrState({
      step: 'LANGUAGE',
      language: 'en',
      crop: 'Wheat',
      quantityQtl: 35,
      transportMode: 'bike',
      selectedSlotId: slots[2]?.id || slots[0]?.id,
      spokenPrompt: initialPrompt,
      phoneticPrompt: initialPhonetic,
      choices: [
        { key: '1', label: 'English', labelKn: 'ಇಂಗ್ಲಿಷ್', labelHi: 'अंग्रेजी' },
        { key: '2', label: 'Kannada (ಕನ್ನಡ)', labelKn: 'ಕನ್ನಡ', labelHi: 'कन्नड़' },
        { key: '3', label: 'Hindi (हिंदी)', labelKn: 'ಹಿಂದಿ', labelHi: 'हिंदी' },
      ]
    });
    setTranscriptLogs([
      { sender: 'IVR', text: initialPrompt, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) }
    ]);
    speakText(initialPrompt, initialPhonetic, 'en');
  };

  // End Call
  const handleEndCall = () => {
    setIsCallActive(false);
    setCallDurationSeconds(0);
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  };

  // Process IVR Keypress
  const handleIvrKeyPress = (key: string) => {
    if (!isCallActive) return;

    // Play DTMF tone feedback on keypress
    playDtmfTone(key);

    let nextStep: IvrDialogState['step'] = ivrState.step;
    let nextLang = ivrState.language;
    let nextCrop = ivrState.crop;
    let nextQty = ivrState.quantityQtl;
    let nextMode = ivrState.transportMode;
    let nextSlotId = ivrState.selectedSlotId;
    let nextPrompt = '';
    let nextPhoneticPrompt = '';
    let nextChoices: Array<{ key: string; label: string; labelKn?: string; labelHi?: string }> = [];
    let tokenNumber = ivrState.tokenNumber;

    // Log farmer keypress
    const farmerText = `[DTMF Key: ${key}]`;
    setTranscriptLogs((prev) => [
      ...prev,
      { sender: 'FARMER', text: farmerText, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) }
    ]);

    if (ivrState.step === 'LANGUAGE') {
      if (key === '2') {
        nextLang = 'kn';
        nextPrompt = 'ರೈತ ಬಾಂಧವರೇ, ದಯವಿಟ್ಟು ನಿಮ್ಮ ಬೆಳೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ. ಗೋಧಿಗಾಗಿ 1, ಭತ್ತಕ್ಕಾಗಿ 2, ಸೋಯಾಬೀನ್‌ಗಾಗಿ 3, ಹತ್ತಿಗಾಗಿ 4 ಒತ್ತಿ.';
        nextPhoneticPrompt = 'Raita baandhavare, dayavittu nimma bele aayke maadi. Godhigaagi 1, bhattakkaagi 2, soyabean gaagi 3, hattigaagi 4 otti.';
      } else if (key === '3') {
        nextLang = 'hi';
        nextPrompt = 'किसान भाइयों, कृपया अपनी फसल चुनें। गेहूं के लिए 1, धान के लिए 2, सोयाबीन के लिए 3, कपास के लिए 4 दबाएं।';
        nextPhoneticPrompt = 'Kisan bhaiyon, kripya apni fasal chunein. Gehun ke liye 1, dhaan ke liye 2, soybean ke liye 3, kapaas ke liye 4 dabayein.';
      } else {
        nextLang = 'en';
        nextPrompt = 'Please select your produce crop. Press 1 for Wheat, 2 for Rice, 3 for Soybean, 4 for Cotton.';
        nextPhoneticPrompt = nextPrompt;
      }
      nextStep = 'CROP';
      nextChoices = [
        { key: '1', label: 'Wheat', labelKn: 'ಗೋಧಿ', labelHi: 'गेहूं' },
        { key: '2', label: 'Rice', labelKn: 'ಭತ್ತ', labelHi: 'धान' },
        { key: '3', label: 'Soybean', labelKn: 'ಸೋಯಾಬೀನ್', labelHi: 'सोयाबीन' },
        { key: '4', label: 'Cotton', labelKn: 'ಹತ್ತಿ', labelHi: 'कपास' },
      ];
    } else if (ivrState.step === 'CROP') {
      const cropNames: Record<string, string> = { '1': 'Wheat', '2': 'Rice', '3': 'Soybean', '4': 'Cotton' };
      const cropKnPhonetic: Record<string, string> = { Wheat: 'Godhi', Rice: 'Bhatta', Soybean: 'Soyabean', Cotton: 'Hatti' };
      const cropHiPhonetic: Record<string, string> = { Wheat: 'Gehun', Rice: 'Dhaan', Soybean: 'Soybean', Cotton: 'Kapaas' };
      nextCrop = cropNames[key] || 'Wheat';
      nextStep = 'QUANTITY';

      if (nextLang === 'kn') {
        nextPrompt = `${nextCrop} ಆಯ್ಕೆಮಾಡಲಾಗಿದೆ. ನಿಮ್ಮ ಅಂದಾಜು ತೂಕವನ್ನು ಆಯ್ಕೆಮಾಡಿ: 15 ಕ್ವಿಂಟಾಲ್‌ಗಾಗಿ 1, 35 ಕ್ವಿಂಟಾಲ್‌ಗಾಗಿ 2, 75 ಕ್ವಿಂಟಾಲ್‌ಗಾಗಿ 3 ಒತ್ತಿ.`;
        nextPhoneticPrompt = `${cropKnPhonetic[nextCrop] || nextCrop} aayke maadalaagide. Nimma andaaju thooka aayke maadi: Hadinaidu quintal-gaagi 1, mooravath-aiydu quintal-gaagi 2, eppath-aiydu quintal-gaagi 3 otti.`;
      } else if (nextLang === 'hi') {
        nextPrompt = `${nextCrop} चयनित। कृपया उपज का वजन चुनें: 15 क्विंटल के लिए 1, 35 क्विंटल के लिए 2, 75 क्विंटल के लिए 3 दबाएं।`;
        nextPhoneticPrompt = `${cropHiPhonetic[nextCrop] || nextCrop} chayanit. Kripya upaj ka vajan chunein: 15 quintal ke liye 1, 35 quintal ke liye 2, 75 quintal ke liye 3 dabayein.`;
      } else {
        nextPrompt = `${nextCrop} selected. Choose produce quantity: Press 1 for 15 quintals, 2 for 35 quintals, 3 for 75 quintals.`;
        nextPhoneticPrompt = nextPrompt;
      }

      nextChoices = [
        { key: '1', label: '15 Quintals (Smallholder)', labelKn: '15 ಕ್ವಿಂಟಾಲ್ (ಸಣ್ಣ ರೈತರು)', labelHi: '15 क्विंटल (छोटे किसान)' },
        { key: '2', label: '35 Quintals (Standard)', labelKn: '35 ಕ್ವಿಂಟಾಲ್ (ಸಾಮಾನ್ಯ)', labelHi: '35 क्विंटल (मानक)' },
        { key: '3', label: '75 Quintals (Bulk Load)', labelKn: '75 ಕ್ವಿಂಟಾಲ್ (ಹೆಚ್ಚಿನ ತೂಕ)', labelHi: '75 क्विंटल (थोक)' },
      ];
    } else if (ivrState.step === 'QUANTITY') {
      if (key === '1') nextQty = 15;
      else if (key === '3') nextQty = 75;
      else nextQty = 35;

      nextStep = 'TRANSPORT';

      if (nextLang === 'kn') {
        nextPrompt = `ತೂಕ: ${nextQty} ಕ್ವಿಂಟಾಲ್. ಸಾರಿಗೆ ವಾಹನ ಆಯ್ಕೆಮಾಡಿ: ಮೋಟಾರ್‌ಸೈಕಲ್‌ಗಾಗಿ 1, ಟ್ರ್ಯಾಕ್ಟರ್‌ ಟ್ರಾಲಿಗೆ 2, ಪಿಕಪ್ ವಾಹನಕ್ಕಾಗಿ 3 ಒತ್ತಿ.`;
        nextPhoneticPrompt = `Thooka: ${nextQty} quintal. Saarige vaahana aayke maadi: Motorcycle-gaagi 1, Tractor trailer-ge 2, Pickup gaadigaagi 3 otti.`;
      } else if (nextLang === 'hi') {
        nextPrompt = `वजन: ${nextQty} क्विंटल। वाहन का चयन करें: मोटरसाइकिल के लिए 1, ट्रैक्टर-ट्रॉली के लिए 2, पिकअप गाड़ी के लिए 3 दबाएं।`;
        nextPhoneticPrompt = `Vajan: ${nextQty} quintal. Vaahan ka chayan karein: Motorcycle ke liye 1, Tractor-trolley ke liye 2, Pickup gaadi ke liye 3 dabayein.`;
      } else {
        nextPrompt = `Quantity: ${nextQty} quintals. Select transport mode: Press 1 for Motorcycle, 2 for Tractor trailer, 3 for Pickup/Car.`;
        nextPhoneticPrompt = nextPrompt;
      }

      nextChoices = [
        { key: '1', label: 'Motorcycle', labelKn: 'ಮೋಟಾರ್‌ಸೈಕಲ್ / ಬೈಕ್', labelHi: 'मोटरसाइकिल' },
        { key: '2', label: 'Tractor (Trailer)', labelKn: 'ಟ್ರ್ಯಾಕ್ಟರ್ (ಟ್ರಾಲಿಯೊಂದಿಗೆ)', labelHi: 'ट्रैक्टर (ट्रॉली)' },
        { key: '3', label: 'Pickup / Car', labelKn: 'ಪಿಕಪ್ / ಜೀಪ್', labelHi: 'पिकअप / गाड़ी' },
      ];
    } else if (ivrState.step === 'TRANSPORT') {
      const modeMap: Record<string, string> = { '1': 'bike', '2': 'tractor', '3': 'car' };
      nextMode = modeMap[key] || 'bike';
      nextStep = 'CONFIRM_SLOT';

      const testSlot = slots[2] || slots[0];
      const testRem = testSlot.maxCapacityQtl - testSlot.bookedCapacityQtl;
      const fit = (testRem + (nextQty <= 15 ? 5 : 0)) >= nextQty;

      if (fit) {
        nextSlotId = testSlot.id;
        if (nextLang === 'kn') {
          nextPrompt = `ಖರೀದಿ ಕೇಂದ್ರದಲ್ಲಿ ಸಮಯದ ಕಿಟಕಿ ${testSlot.startTime} ರಿಂದ ${testSlot.endTime} ಲಭ್ಯವಿದೆ. ಬುಕಿಂಗ್ ಖಚಿತಪಡಿಸಲು 1 ಒತ್ತಿ.`;
          nextPhoneticPrompt = `Khareedi kendradalli samayada kitaki ${testSlot.startTime} rinda ${testSlot.endTime} labhyavide. Booking khachitapadisalu 1 otti.`;
        } else if (nextLang === 'hi') {
          nextPrompt = `खरीद केंद्र पर समय स्लॉट ${testSlot.startTime} से ${testSlot.endTime} उपलब्ध है। बुकिंग पक्की करने के लिए 1 दबाएं।`;
          nextPhoneticPrompt = `Kharid kendra par samay slot ${testSlot.startTime} se ${testSlot.endTime} uplabdh hai. Booking pakki karne ke liye 1 dabayein.`;
        } else {
          nextPrompt = `Slot window ${testSlot.startTime} to ${testSlot.endTime} is available with optimal clearance. Press 1 to confirm.`;
          nextPhoneticPrompt = nextPrompt;
        }
        nextChoices = [
          { key: '1', label: `Confirm (${testSlot.startTime} – ${testSlot.endTime})`, labelKn: 'ಖಚಿತಪಡಿಸಿ', labelHi: 'पुष्टि करें' }
        ];
      } else {
        const alt = slots[3] || slots[1] || slots[0];
        nextSlotId = alt.id;
        if (nextLang === 'kn') {
          nextPrompt = `ಗಮನಿಸಿ: ${testSlot.startTime} ಗಂಟೆಯ ಸ್ಲಾಟ್ ಸಾಮರ್ಥ್ಯ ಮೀರಿದೆ. ಶಿಫಾರಸು ಮಾಡಿದ ಪರ್ಯಾಯ ಸ್ಲಾಟ್ ${alt.startTime} ರಿಂದ ${alt.endTime}. ಒಪ್ಪಿಕೊಳ್ಳಲು 1 ಒತ್ತಿ.`;
          nextPhoneticPrompt = `Gamanisi: ${testSlot.startTime} ganteya slot saamarthya meeride. Shifaarasu maadida paryaaya slot ${alt.startTime} rinda ${alt.endTime}. Oppikollalu 1 otti.`;
        } else if (nextLang === 'hi') {
          nextPrompt = `सूचना: ${testSlot.startTime} बजे का स्लॉट लगभग भर चुका है। सुझाई गई वैकल्पिक विंडो ${alt.startTime} से ${alt.endTime} है। स्वीकार करने के लिए 1 दबाएं।`;
          nextPhoneticPrompt = `Soochna: ${testSlot.startTime} baje ka slot lagbhag bhar chuka hai. Sujhayi gayi vaikalpik window ${alt.startTime} se ${alt.endTime} hai. Sweekar karne ke liye 1 dabayein.`;
        } else {
          nextPrompt = `Notice: Window ${testSlot.startTime} is near full capacity. Recommended alternative slot is ${alt.startTime} to ${alt.endTime}. Press 1 to accept.`;
          nextPhoneticPrompt = nextPrompt;
        }
        nextChoices = [
          { key: '1', label: `Accept Alternative (${alt.startTime} – ${alt.endTime})`, labelKn: 'ಪರ್ಯಾಯ ಸ್ಲಾಟ್ ಒಪ್ಪಿಕೊಳ್ಳಿ', labelHi: 'वैकल्पिक स्लॉट स्वीकारें' }
        ];
      }
    } else if (ivrState.step === 'CONFIRM_SLOT') {
      nextStep = 'COMPLETED';
      tokenNumber = `A${150 + ((callDurationSeconds * 17 + 345) % 700)}`;
      const chosenSlot = slots.find((s) => s.id === nextSlotId) || slots[0];
      const depTime = calculateDepartureTime(chosenSlot?.startTime || '10:00', Math.round((selectedCentre.distanceKm / (speedMap[nextMode] || 30)) * 60));

      // Persist IVR booking to backend API
      fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          farmerId: 'f1',
          centreId: selectedCentre.id || 'c7',
          slotId: nextSlotId,
          crop: nextCrop,
          expectedQuantity: nextQty,
          travelMode: nextMode,
          channel: 'CALL_IVR',
          language: nextLang,
          phone: '+91 98765 43210',
          tokenNumber: tokenNumber,
          distanceKm: selectedCentre.distanceKm || 18,
        }),
      }).catch((err) => console.warn('IVR booking persist error:', err));

      if (nextLang === 'kn') {
        nextPrompt = `ಧನ್ಯವಾದಗಳು! ನಿಮ್ಮ ಖರೀದಿ ಸ್ಲಾಟ್ ಖಚಿತವಾಗಿದೆ. ನಿಮ್ಮ ಟೋಕನ್ ಸಂಖ್ಯೆ ${tokenNumber}. ಮನೆಯಿಂದ ಹೊರಡಲು ಶಿಫಾರಸು ಮಾಡಿದ ಸಮಯ ${depTime}. ನಿಮ್ಮ ಮೊಬೈಲ್‌ಗೆ ದೃಢೀಕರಣ SMS ಕಳುಹಿಸಲಾಗಿದೆ.`;
        nextPhoneticPrompt = `Dhanyavaadagalu! Nimma khareedi slot khachitavaagide. Nimma token sankhye ${tokenNumber}. Maneyinda horadalu shifaarasu maadida samaya ${depTime}. Nimma mobile-ge SMS kaluhisalaagide.`;
      } else if (nextLang === 'hi') {
        nextPrompt = `धन्यवाद! आपकी स्लॉट बुकिंग पक्की हो गई है। आपका टोकन नंबर ${tokenNumber} है। घर से निकलने का अनुशंसित समय ${depTime} है। आपके मोबाइल पर पुष्टि SMS भेज दिया गया है।`;
        nextPhoneticPrompt = `Dhanyavaad! Aapki slot booking pakki ho gayi hai. Aapka token number ${tokenNumber} hai. Ghar se nikalne ka samay ${depTime} hai. Aapke mobile par pushti SMS bhej diya gaya hai.`;
      } else {
        nextPrompt = `Thank you! Your slot booking is confirmed. Your Token number is ${tokenNumber}. Recommended departure time is ${depTime}. An SMS confirmation has been dispatched to your phone.`;
        nextPhoneticPrompt = nextPrompt;
      }
      nextChoices = [];

      const successData: BookingSuccessData = {
        tokenNumber,
        slotTime: slots.find((s) => s.id === nextSlotId)?.startTime || '10:00 AM',
        recommendedDeparture: depTime,
        crop: nextCrop,
        quantity: nextQty,
        channel: 'CALL_IVR',
        travelMode: nextMode,
        centreName: selectedCentre.name,
      };

      try {
        localStorage.setItem('agriflow_last_token', tokenNumber);
        localStorage.setItem('agriflow_last_booking', JSON.stringify({
          ...successData,
          id: `b_${tokenNumber}`,
          centreId: selectedCentre.id || 'c7',
          slotId: nextSlotId,
        }));
      } catch {
        // ignore
      }

      if (onBookingComplete) {
        onBookingComplete(successData);
      }
    }

    setIvrState({
      step: nextStep,
      language: nextLang,
      crop: nextCrop,
      quantityQtl: nextQty,
      transportMode: nextMode,
      selectedSlotId: nextSlotId,
      tokenNumber,
      spokenPrompt: nextPrompt,
      phoneticPrompt: nextPhoneticPrompt,
      choices: nextChoices,
    });

    if (nextPrompt) {
      setTranscriptLogs((prev) => [
        ...prev,
        { sender: 'IVR', text: nextPrompt, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) }
      ]);
      speakText(nextPrompt, nextPhoneticPrompt, nextLang);
    }
  };

  // Submit App Booking
  const handleConfirmAppBooking = async () => {
    setIsSubmittingApp(true);
    const candidateToken = `A${(Date.now() % 800) + 150}`;
    let finalToken = candidateToken;
    let depTime = recommendedDeparture;

    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          farmerId: 'f1',
          centreId: selectedCentre.id || 'c7',
          slotId: selectedSlot.id,
          crop,
          expectedQuantity: quantityQtl,
          travelMode,
          channel: 'APP',
          language: 'kn',
          phone: '+91 98765 43210',
          distanceKm,
          tokenNumber: candidateToken,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.tokenNumber) finalToken = data.tokenNumber;
        if (data.recommendedDepartureTime) depTime = data.recommendedDepartureTime;
      }
    } catch (err) {
      console.warn('App booking API error, using candidate token:', err);
    } finally {
      setIsSubmittingApp(false);
    }

    const bookedData: BookingSuccessData = {
      tokenNumber: finalToken,
      slotTime: `${selectedSlot.startTime} – ${selectedSlot.endTime}`,
      recommendedDeparture: depTime,
      crop,
      quantity: quantityQtl,
      channel: 'APP',
      travelMode,
      centreName: selectedCentre.name,
    };

    try {
      localStorage.setItem('agriflow_last_token', finalToken);
      localStorage.setItem('agriflow_last_booking', JSON.stringify({
        ...bookedData,
        id: `b_${finalToken}`,
        centreId: selectedCentre.id || 'c7',
        slotId: selectedSlot.id,
      }));
    } catch {
      // ignore
    }

    setAppBookingSuccess(bookedData);
    if (onSelectSlot) onSelectSlot(selectedSlot.id);
    if (onBookingComplete) onBookingComplete(bookedData);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-white dark:bg-[#131b2e] rounded-2xl p-5 border border-slate-200 dark:border-[#26334d] shadow-xs space-y-6">
      {/* Header & Channel Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-[#26334d]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-mono uppercase px-2 py-0.5 rounded border border-emerald-300 dark:border-emerald-800">
              DUAL-CHANNEL PROCUREMENT BOOKING
            </span>
            <span className="bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[10px] font-mono px-2 py-0.5 rounded border border-amber-300 dark:border-amber-800">
              Karnataka Food & Civil Supplies
            </span>
          </div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 font-mono">
            <Calendar className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            CAPACITY-AWARE SLOT BOOKING ENGINE
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Select procurement centre via Map, pick window via App, or use Toll-Free Call (English, Kannada, Hindi)
          </p>
        </div>

        {/* Channel Switcher Buttons */}
        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-[#0b0f19] p-1 rounded-xl border border-slate-200 dark:border-[#26334d] shrink-0">
          <button
            onClick={() => setActiveChannel('APP')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeChannel === 'APP'
                ? 'bg-emerald-600 text-white shadow-xs font-bold'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            Book via App
          </button>

          <button
            onClick={() => setActiveChannel('CALL')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeChannel === 'CALL'
                ? 'bg-amber-600 text-white shadow-xs font-bold'
                : 'text-amber-700 dark:text-amber-300 hover:text-amber-900 dark:hover:text-white'
            }`}
          >
            <PhoneCall className="w-4 h-4" />
            Book via Call (IVR)
          </button>
        </div>
      </div>

      {/* ================= CENTRE SELECTOR: MAP & CARDS ================= */}
      <div className="bg-slate-50 dark:bg-[#0b0f19] rounded-2xl p-4 border border-slate-200 dark:border-[#26334d] space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="text-xs font-mono font-bold text-slate-800 dark:text-white uppercase">
              PROCUREMENT CENTRE: <span className="text-emerald-700 dark:text-emerald-300">{selectedCentre.name} ({selectedCentre.code})</span>
            </span>
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
              selectedCentre.status === 'HIGH_LOAD' ? 'bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-400 border border-red-300 dark:border-red-800' : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800'
            }`}>
              {selectedCentre.status}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowMapPicker(!showMapPicker)}
              className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-emerald-300 bg-white dark:bg-emerald-950/80 hover:bg-slate-100 dark:hover:bg-emerald-900 px-3 py-1 rounded-lg border border-slate-300 dark:border-emerald-800 transition-all cursor-pointer"
            >
              {showMapPicker ? <List className="w-3.5 h-3.5" /> : <MapIcon className="w-3.5 h-3.5" />}
              {showMapPicker ? 'Hide Map View' : 'Choose on Map'}
            </button>
          </div>
        </div>

        {/* Dynamic Load Balancing Recommendation Banner */}
        {selectedCentre.status === 'HIGH_LOAD' && (
          <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-600/70 rounded-xl p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <span className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>
                <strong>{selectedCentre.name}</strong> is experiencing high load ({selectedCentre.queue} waiting).
                Consider <strong>Shorapur Hub</strong> (24 km) with immediate throughput capacity.
              </span>
            </span>
            <button
              type="button"
              onClick={() => handleSelectCentre(defaultCentres[1])}
              className="bg-amber-600 hover:bg-amber-500 text-white font-mono font-bold text-[11px] px-3 py-1.5 rounded-lg shadow shrink-0 cursor-pointer"
            >
              Switch to Shorapur Hub
            </button>
          </div>
        )}

        {/* Embedded Leaflet Centre Picker Map */}
        {showMapPicker && (
          <div className="h-64 sm:h-72 w-full rounded-xl overflow-hidden border border-emerald-800/80 relative shadow-inner z-10">
            <MapContainer center={[16.634, 76.840]} zoom={9} style={{ height: '100%', width: '100%' }}>
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {defaultCentres.map((c) => {
                const isSelected = c.id === selectedCentre.id;
                return (
                  <Marker
                    key={c.id}
                    position={[c.latitude, c.longitude]}
                    icon={createCustomMapIcon(c.status, isSelected)}
                    eventHandlers={{
                      click: () => handleSelectCentre(c)
                    }}
                  >
                    <Popup>
                      <div className="p-1 font-sans text-xs">
                        <strong className="text-slate-900 block font-bold">{c.name}</strong>
                        <div className="text-slate-700 mt-0.5">
                          Code: <strong>{c.code}</strong> | Distance: <strong>{c.distanceKm} km</strong>
                        </div>
                        <div className="text-slate-700">
                          Status: <strong className={c.status === 'HIGH_LOAD' ? 'text-red-600' : 'text-emerald-700'}>{c.status}</strong>
                        </div>
                        <button
                          onClick={() => handleSelectCentre(c)}
                          className="mt-1.5 bg-emerald-600 text-white text-[11px] font-bold px-2.5 py-1 rounded block w-full text-center"
                        >
                          Select Centre
                        </button>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          </div>
        )}

        {/* Quick Centre Buttons Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 text-xs">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono font-bold shrink-0">Quick Select:</span>
          {defaultCentres.map((c) => (
            <button
              key={c.id}
              onClick={() => handleSelectCentre(c)}
              className={`px-3 py-1.5 rounded-lg font-mono text-[11px] whitespace-nowrap transition-all border shrink-0 cursor-pointer ${
                c.id === selectedCentre.id
                  ? 'bg-emerald-600 text-white border-emerald-500 font-bold shadow-xs'
                  : 'bg-white hover:bg-slate-100 dark:bg-[#131b2e] text-slate-700 dark:text-slate-300 border-slate-300 dark:border-[#26334d] dark:hover:bg-[#1a243d]'
              }`}
            >
              {c.name.replace(' Procurement Centre', '').replace(' Central Mandi', '').replace(' Hub', '')} ({c.distanceKm} km)
            </button>
          ))}
        </div>
      </div>

      {/* ================= CHANNEL 1: SMARTPHONE APP BOOKING ================= */}
      {activeChannel === 'APP' && (
        <div className="space-y-6">
          {appBookingSuccess && (
            <div className="bg-emerald-50 dark:bg-[#131b2e] border-2 border-emerald-500 rounded-2xl p-5 shadow-md space-y-3 animate-in fade-in slide-in-from-top-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-400 font-mono font-bold text-sm">
                  <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  SLOT BOOKING CONFIRMED (APP CHANNEL)
                </div>
                <span className="bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-300 text-xs font-mono font-bold px-2.5 py-1 rounded-md border border-emerald-300 dark:border-emerald-700">
                  TOKEN {appBookingSuccess.tokenNumber}
                </span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300">
                Reserved at <strong>{selectedCentre.name}</strong> for <strong>{appBookingSuccess.crop}</strong> ({appBookingSuccess.quantity} qtl) in window <strong>{appBookingSuccess.slotTime}</strong>.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs font-mono">
                <div className="bg-white dark:bg-[#0b0f19] p-2.5 rounded-xl border border-slate-200 dark:border-[#26334d]">
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Recommended Departure Time:</span>
                  <span className="text-slate-900 dark:text-white font-bold text-base">{appBookingSuccess.recommendedDeparture}</span>
                </div>
                <div className="bg-white dark:bg-[#0b0f19] p-2.5 rounded-xl border border-slate-200 dark:border-[#26334d]">
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Transport & Turnaround Factor:</span>
                  <span className="text-slate-900 dark:text-white font-bold text-base capitalize">{appBookingSuccess.travelMode} ({getVehicleFactor(appBookingSuccess.travelMode)}x)</span>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-[11px] text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 font-medium">
                  <MessageSquare className="w-3.5 h-3.5" />
                  SMS confirmation dispatched to registered mobile number
                </span>
                <button
                  onClick={() => setAppBookingSuccess(null)}
                  className="text-xs text-emerald-700 dark:text-emerald-300 hover:underline font-mono cursor-pointer"
                >
                  Book another batch
                </button>
              </div>
            </div>
          )}

          {/* Form Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-slate-50 dark:bg-[#0b0f19] p-4 rounded-xl border border-slate-200 dark:border-[#26334d] text-xs">
            {/* Crop Selector */}
            <div className="space-y-1.5">
              <label className="text-slate-700 dark:text-slate-300 font-mono font-semibold flex items-center gap-1.5">
                <Wheat className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Select Produce Crop
              </label>
              <select
                value={crop}
                onChange={(e) => setCrop(e.target.value)}
                className="w-full bg-white dark:bg-[#131b2e] border border-slate-300 dark:border-[#26334d] rounded-lg p-2 text-slate-900 dark:text-white font-medium focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              >
                <option value="Wheat">Wheat (ಗೋಧಿ / गेहूं)</option>
                <option value="Rice">Rice / Paddy (ಭತ್ತ / धान)</option>
                <option value="Soybean">Soybean (ಸೋಯಾಬೀನ್ / सोयाबीन)</option>
                <option value="Maize">Maize (ಜೋಳ / मक्का)</option>
                <option value="Cotton">Cotton (ಹತ್ತಿ / कपास)</option>
              </select>
            </div>

            {/* Expected Quantity */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-slate-700 dark:text-emerald-300 font-mono font-semibold">Quantity (Quintals)</label>
                <span className="text-slate-900 dark:text-white font-mono font-bold bg-white dark:bg-emerald-950 px-2 py-0.5 rounded border border-slate-300 dark:border-emerald-800">
                  {quantityQtl} qtl
                </span>
              </div>
              <input
                type="range"
                min="5"
                max="100"
                step="5"
                value={quantityQtl}
                onChange={(e) => setQuantityQtl(parseFloat(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500 dark:text-emerald-400/80 font-mono">
                <span>5 qtl</span>
                <span>35 qtl (Avg)</span>
                <span>100 qtl</span>
              </div>
            </div>

            {/* Transport Mode */}
            <div className="space-y-1.5">
              <label className="text-slate-700 dark:text-slate-300 font-mono font-semibold">Transport Vehicle</label>
              <select
                value={travelMode}
                onChange={(e) => setTravelMode(e.target.value)}
                className="w-full bg-white dark:bg-[#131b2e] border border-slate-300 dark:border-[#26334d] rounded-lg p-2 text-slate-900 dark:text-white font-medium focus:ring-1 focus:ring-emerald-500 focus:outline-hidden capitalize"
              >
                <option value="bike">Motorcycle (0.8x turnaround weight)</option>
                <option value="tractor">Tractor Trailer (1.5x turnaround weight)</option>
                <option value="car">Pickup / Auto (1.2x weight)</option>
                <option value="walking">Walking / Bullock Cart (0.9x weight)</option>
              </select>
            </div>

            {/* Distance */}
            <div className="space-y-1.5">
              <label className="text-slate-700 dark:text-slate-300 font-mono font-semibold">Distance to {selectedCentre.code} (km)</label>
              <input
                type="number"
                min="1"
                max="100"
                value={distanceKm}
                onChange={(e) => setDistanceKm(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full bg-white dark:bg-[#131b2e] border border-slate-300 dark:border-[#26334d] rounded-lg p-2 text-slate-900 dark:text-white font-mono font-semibold focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Time Slot Selection Grid */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-800 dark:text-slate-200 font-bold font-mono">
                OPERATIONAL SLOTS AT {selectedCentre.name.toUpperCase()}
              </span>
              <span className="text-slate-500 dark:text-slate-400 font-mono">
                Smallholder buffer: {isSmallholder ? '+5 qtl priority active' : 'None'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {slots.map((slot) => {
                const rem = slot.maxCapacityQtl - slot.bookedCapacityQtl;
                const isSelected = slot.id === selectedSlotId;
                const canFit = (rem + (isSmallholder ? 5 : 0)) >= quantityQtl;
                const percent = Math.min((slot.bookedCapacityQtl / slot.maxCapacityQtl) * 100, 100);

                return (
                  <button
                    key={slot.id}
                    onClick={() => {
                      setSelectedSlotId(slot.id);
                      if (onSelectSlot) onSelectSlot(slot.id);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all relative cursor-pointer ${
                      isSelected
                        ? canFit
                          ? 'bg-emerald-50 dark:bg-emerald-950/80 border-emerald-500 shadow-md ring-2 ring-emerald-500'
                          : 'bg-red-50 dark:bg-red-950/40 border-red-500 ring-2 ring-red-400 shadow-md'
                        : 'bg-white dark:bg-[#131b2e] border-slate-200 dark:border-[#26334d] hover:bg-slate-50 dark:hover:bg-[#1a243d]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono font-bold text-xs mb-1.5">
                      <span className="text-slate-900 dark:text-white">{slot.startTime} – {slot.endTime}</span>
                      {canFit ? (
                        <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-sans font-semibold bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                          {rem} qtl left
                        </span>
                      ) : (
                        <span className="text-[10px] text-red-700 dark:text-red-400 font-sans font-bold bg-red-100 dark:bg-red-950 px-2 py-0.5 rounded border border-red-200 dark:border-red-800">
                          OVERLOAD
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] text-slate-600 dark:text-emerald-300/80 mb-2">
                      Booked: <strong className="text-slate-900 dark:text-white font-mono">{slot.bookedCapacityQtl} / {slot.maxCapacityQtl} qtl</strong>
                    </div>

                    <div className="w-full bg-slate-200 dark:bg-emerald-950 rounded-full h-2 overflow-hidden border border-slate-300 dark:border-emerald-900">
                      <div
                        className={`h-full transition-all ${canFit ? (percent > 80 ? 'bg-amber-500' : 'bg-emerald-600') : 'bg-red-500'}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Overflow & Alternative Recommendation Alert */}
          {!isCapSufficient && alternativeSlot ? (
            <div className="bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-600 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 animate-bounce" />
                <div>
                  <h4 className="text-xs font-bold text-amber-900 dark:text-amber-300 font-mono">CAPACITY OVERFLOW WARNING</h4>
                  <p className="text-xs text-amber-800 dark:text-amber-200/90 mt-0.5">
                    Your batch ({quantityQtl} qtl) exceeds remaining capacity ({Math.round(remainingCap)} qtl) in this window.
                  </p>
                  <p className="text-xs text-emerald-800 dark:text-emerald-300 font-semibold mt-1 flex items-center gap-1 font-mono">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    Recommended Alternative Window: <span className="font-bold text-slate-900 dark:text-white">{alternativeSlot.startTime} – {alternativeSlot.endTime}</span>
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setSelectedSlotId(alternativeSlot.id);
                  if (onSelectSlot) onSelectSlot(alternativeSlot.id);
                }}
                className="bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-xs transition-all shrink-0 flex items-center gap-1.5 cursor-pointer"
              >
                Accept Recommended Window
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-2xs">
              <span className="flex items-center gap-2 text-emerald-900 dark:text-emerald-300">
                <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                Selected window ({selectedSlot?.startTime} – {selectedSlot?.endTime}) has optimal capacity at {selectedCentre.name}.
              </span>
              <span className="font-mono text-emerald-800 dark:text-emerald-400 font-bold bg-emerald-100 dark:bg-emerald-950 px-2.5 py-1 rounded border border-emerald-300 dark:border-emerald-800 shrink-0">
                RECOMMENDED DEPARTURE: {recommendedDeparture}
              </span>
            </div>
          )}

          {/* Action Button */}
          <div className="pt-2 flex justify-end">
            <button
              onClick={handleConfirmAppBooking}
              disabled={isSubmittingApp || !isCapSufficient}
              className={`px-8 py-3.5 rounded-xl font-bold text-sm text-white shadow-md transition-all flex items-center gap-2 ${
                isCapSufficient
                  ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-950/20 cursor-pointer'
                  : 'bg-slate-300 dark:bg-slate-700 text-slate-500 cursor-not-allowed opacity-60'
              }`}
            >
              {isSubmittingApp ? (
                <>
                  <Clock className="w-4 h-4 animate-spin" />
                  Generating Token & Calculating Departure...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" />
                  Confirm App Slot Booking at {selectedCentre.code}
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ================= CHANNEL 2: TOLL-FREE CALL / IVR SIMULATION ================= */}
      {activeChannel === 'CALL' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-[#131b2e] p-4 rounded-xl border border-amber-200 dark:border-amber-800/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xs">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs bg-amber-100 dark:bg-amber-900/80 text-amber-900 dark:text-amber-300 px-2 py-0.5 rounded font-mono font-bold border border-amber-300 dark:border-amber-700">
                  TOLL-FREE KISAN HELPLINE (IVR)
                </span>
                <span className="text-xs text-emerald-700 dark:text-emerald-400 font-mono font-semibold">1800-425-AGRI (1800-425-2474)</span>
                <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded border border-emerald-300 dark:border-emerald-800 font-mono">
                  English / ಕನ್ನಡ / हिंदी
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Starts with English greeting to select language (English, Kannada, Hindi). Features natural speech synthesis and SMS dispatch.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsVoiceMuted(!isVoiceMuted)}
                className={`p-2 rounded-lg border text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                  isVoiceMuted
                    ? 'bg-red-50 text-red-700 border-red-300 dark:bg-red-950 dark:text-red-300 dark:border-red-800'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800'
                }`}
                title={isVoiceMuted ? 'Voice audio muted' : 'Voice audio active'}
              >
                {isVoiceMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span className="font-mono text-[11px]">{isVoiceMuted ? 'Muted' : 'Audio On'}</span>
              </button>

              {!isCallActive ? (
                <button
                  onClick={handleStartCall}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-xs flex items-center gap-2 cursor-pointer transition-all"
                >
                  <PhoneCall className="w-4 h-4" />
                  Dial Toll-Free (1800-425-AGRI)
                </button>
              ) : (
                <button
                  onClick={handleEndCall}
                  className="bg-red-600 hover:bg-red-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-xs flex items-center gap-2 cursor-pointer transition-all animate-pulse"
                >
                  <PhoneOff className="w-4 h-4" />
                  End Call ({formatTimer(callDurationSeconds)})
                </button>
              )}
            </div>
          </div>

          {/* Interactive Phone Simulator & Keypad */}
          {isCallActive ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Voice Dialogue & Live Spoken Script */}
              <div className="lg:col-span-2 space-y-4">
                <div className="bg-white dark:bg-[#131b2e] p-4 rounded-xl border border-slate-200 dark:border-[#26334d] space-y-3 shadow-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-[#26334d]">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                      <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        CALL IN PROGRESS: {formatTimer(callDurationSeconds)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-[#0b0f19] px-2 py-0.5 rounded border border-slate-300 dark:border-[#26334d]">
                        LANG: {ivrState.language.toUpperCase()}
                      </span>
                      <span className="text-[11px] font-mono text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-[#0b0f19] px-2 py-0.5 rounded border border-slate-300 dark:border-[#26334d]">
                        STEP: {ivrState.step}
                      </span>
                    </div>
                  </div>

                  {/* Active Spoken Prompt Box */}
                  <div className="bg-emerald-50 dark:bg-emerald-950/50 p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-700/60 space-y-2">
                    <div className="flex items-center justify-between flex-wrap gap-2 text-xs font-bold font-mono">
                      <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
                        <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        SPOKEN IVR VOICE PROMPT ({ivrState.language.toUpperCase()}):
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] px-2 py-0.5 rounded font-mono border bg-white dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700">
                          {hasNativeKn ? '✓ Native Kannada Voice' : '🎙 High-Clarity Indian Voice Calibrated'}
                        </span>
                        <button
                          onClick={() => speakText(ivrState.spokenPrompt, ivrState.phoneticPrompt, ivrState.language)}
                          className="text-[11px] text-amber-800 dark:text-amber-300 hover:text-amber-950 dark:hover:text-white bg-amber-100 dark:bg-amber-950/80 hover:bg-amber-200 dark:hover:bg-amber-900 border border-amber-300 dark:border-amber-700 px-2.5 py-0.5 rounded flex items-center gap-1 transition-all cursor-pointer font-medium"
                          title="Replay current voice prompt"
                        >
                          <Volume2 className="w-3 h-3" />
                          Replay
                        </button>
                      </div>
                    </div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white leading-relaxed font-sans">
                      "{ivrState.spokenPrompt}"
                    </p>
                    {ivrState.language === 'kn' && (
                      <div className="pt-1.5 border-t border-emerald-200 dark:border-emerald-900/60 flex items-center justify-between flex-wrap gap-2">
                        <span className="text-[10px] text-slate-500 dark:text-emerald-300/80 font-mono">
                          Phonetic Cadence: "{ivrState.phoneticPrompt}"
                        </span>
                        <button
                          onClick={() => {
                            speakText(
                              'ರೈತ ಬಾಂಧವರೇ, ಅಗ್ರಿ-ಫ್ಲೋ ಕಿಸಾನ್ ಧ್ವನಿ ಬುಕಿಂಗ್‌ಗೆ ಸ್ವಾಗತ.',
                              'Raita baandhavare, Agri-Flow Kisan dhwani booking-ge swaagata.',
                              'kn'
                            );
                          }}
                          className="text-[10px] text-amber-800 dark:text-amber-300 hover:underline font-mono flex items-center gap-1 cursor-pointer font-medium"
                        >
                          <Volume2 className="w-3 h-3" />
                          Test Clear Kannada Sample
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Available Choices Quick Buttons */}
                  {ivrState.choices.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[11px] text-emerald-800 dark:text-emerald-400 font-mono font-bold block">
                        Touchpad Options (Click or press on keypad):
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {ivrState.choices.map((c) => (
                          <button
                            key={c.key}
                            onClick={() => handleIvrKeyPress(c.key)}
                            className="bg-white hover:bg-slate-50 dark:bg-[#0b0f19] dark:hover:bg-[#1a243d] border border-slate-200 dark:border-[#26334d] text-left p-2.5 rounded-xl transition-all flex items-center justify-between text-xs cursor-pointer shadow-2xs"
                          >
                            <span className="text-slate-800 dark:text-slate-200 font-medium">
                              {ivrState.language === 'kn' && c.labelKn ? c.labelKn : (ivrState.language === 'hi' && c.labelHi ? c.labelHi : c.label)}
                            </span>
                            <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-[#1e293b] border border-slate-300 dark:border-[#26334d] text-emerald-800 dark:text-emerald-300 font-mono font-bold flex items-center justify-center text-xs">
                              {c.key}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Call Completed Confirmation */}
                  {ivrState.step === 'COMPLETED' && (
                    <div className="bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 rounded-xl p-4 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-emerald-800 dark:text-emerald-400 font-bold font-mono flex items-center gap-1.5 text-sm">
                          <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                          VOICE BOOKING COMPLETED!
                        </span>
                        <span className="bg-emerald-600 text-white font-mono font-bold px-2 py-0.5 rounded">
                          TOKEN {ivrState.tokenNumber}
                        </span>
                      </div>
                      <p className="text-slate-700 dark:text-slate-300">
                        Token has been registered at {selectedCentre.name}. An SMS receipt with departure advice has been automatically sent to the caller's mobile.
                      </p>
                      <button
                        onClick={handleStartCall}
                        className="mt-2 text-xs font-mono text-emerald-700 dark:text-emerald-300 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Start new phone booking call
                      </button>
                    </div>
                  )}
                </div>

                {/* Call Transcript Log */}
                <div className="bg-slate-50 dark:bg-[#0b0f19] p-3 rounded-xl border border-slate-200 dark:border-[#26334d] space-y-2 max-h-48 overflow-y-auto">
                  <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 font-bold block">
                    LIVE CALL TRANSCRIPT LOG:
                  </span>
                  <div className="space-y-1.5 text-[11px]">
                    {transcriptLogs.map((log, i) => (
                      <div
                        key={i}
                        className={`p-1.5 rounded flex items-start gap-2 ${
                          log.sender === 'IVR'
                            ? 'bg-emerald-100/60 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                            : 'bg-amber-100/60 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                        }`}
                      >
                        <span className="font-mono font-bold shrink-0 text-[10px]">
                          [{log.time}] {log.sender}:
                        </span>
                        <span className="flex-1">{log.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* DTMF Phone Keypad */}
              <div className="bg-white dark:bg-[#131b2e] p-4 rounded-xl border border-slate-200 dark:border-[#26334d] flex flex-col items-center justify-between space-y-3 shadow-xs">
                <span className="text-xs font-mono font-bold text-slate-900 dark:text-white">PHONE KEYPAD (DTMF)</span>
                
                <div className="grid grid-cols-3 gap-2 w-full max-w-[220px]">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((k) => (
                    <button
                      key={k}
                      onClick={() => handleIvrKeyPress(k)}
                      className="h-12 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-[#0b0f19] dark:hover:bg-[#1a243d] border border-slate-300 dark:border-[#26334d] text-slate-900 dark:text-white font-mono font-bold text-base flex flex-col items-center justify-center active:scale-95 transition-all shadow-xs cursor-pointer"
                    >
                      <span>{k}</span>
                    </button>
                  ))}
                </div>

                <div className="text-center">
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                    Dial pad active: Click buttons or options above
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-10 bg-white dark:bg-[#131b2e] rounded-2xl border border-slate-200 dark:border-[#26334d] space-y-3 max-w-lg mx-auto p-6 shadow-xs">
              <div className="w-12 h-12 rounded-full bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-700 flex items-center justify-center text-amber-600 dark:text-amber-400 mx-auto">
                <PhoneCall className="w-6 h-6 animate-pulse" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white font-mono">START AUTOMATED PHONE BOOKING CALL</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm mx-auto">
                Click below to launch the interactive voice response simulator. The call starts in English, allowing you to choose English (1), Kannada (2), or Hindi (3).
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <button
                  onClick={handleStartCall}
                  className="bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs px-6 py-3 rounded-xl shadow-xs inline-flex items-center gap-2 transition-all cursor-pointer"
                >
                  <PhoneCall className="w-4 h-4" />
                  Launch 1800-425-AGRI Simulator
                </button>
                <button
                  onClick={() => {
                    speakText(
                      'ರೈತ ಬಾಂಧವರೇ, ದಯವಿಟ್ಟು ನಿಮ್ಮ ಬೆಳೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ. ಗೋಧಿಗಾಗಿ 1, ಭತ್ತಕ್ಕಾಗಿ 2, ಸೋಯಾಬೀನ್‌ಗಾಗಿ 3, ಹತ್ತಿಗಾಗಿ 4 ಒತ್ತಿ.',
                      'Raita baandhavare, dayavittu nimma bele aayke maadi. Godhigaagi 1, bhattakkaagi 2, soyabean gaagi 3, hattigaagi 4 otti.',
                      'kn'
                    );
                  }}
                  className="bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950 dark:hover:bg-emerald-900 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 hover:text-emerald-950 dark:hover:text-white font-mono font-semibold text-xs px-4 py-3 rounded-xl transition-all inline-flex items-center gap-1.5 cursor-pointer"
                  title="Test audio clarity of Kannada voice"
                >
                  <Volume2 className="w-4 h-4" />
                  🔊 Test Clear Kannada Voice
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
