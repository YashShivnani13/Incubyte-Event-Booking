import type { EventCategory, EventRecord } from '../../shared/types.ts';
import type { Language } from '../i18n/translations.ts';

export interface EventFaqItem {
  question: string;
  answer: string;
}

export interface ResolvedEventDetailsContent {
  takingStage: string;
  aboutVenue: string;
  thingsToKnow: string[];
  termsAndConditions: string[];
  faqs: EventFaqItem[];
}

const SEEDED_STAGE_LINEUP: Record<string, { en: string; hi: string }> = {
  'MUM-CON-101': {
    en: 'Ananya Deshmukh (Vocal & Acoustic Trio) · Kabir Sethi Ensemble (Classical Sitar & Keys) · Opening Set by The Juhu Collective',
    hi: 'अनन्या देशमुख (गायन और एकॉस्टिक तिकड़ी) · कबीर सेठी एन्सेम्बल (शास्त्रीय सितार और कीज़) · जुहू कलेक्टिव द्वारा ओपनिंग प्रस्तुति',
  },
  'BLR-TECH-202': {
    en: 'Meera Krishnan (Principal Systems Architect) · Arjun Nair (Distributed Databases Lead) · Ritu Verma (Edge Latency & SRE Panel)',
    hi: 'मीरा कृष्णन (प्रिंसिपल सिस्टम्स आर्किटेक्ट) · अर्जुन नायर (डिस्ट्रीब्यूटेड डेटाबेस लीड) · ऋतु वर्मा (एज लेटेंसी और SRE पैनल)',
  },
  'DEL-SPT-303': {
    en: 'Delhi Capitals United vs. North XI Mariners — 90-minute floodlit championship fixture with half-time youth freestyle showcase',
    hi: 'दिल्ली कैपिटल्स यूनाइटेड बनाम नॉर्थ XI मेरिनर्स — फ्लडलाइट में 90 मिनट का चैंपियनशिप मुकाबला और हाफ़टाइम फ्रीस्टाइल शोकेस',
  },
  'MUM-TH-404': {
    en: 'Featuring Farhan Qureshi, Nandini Rao, Devika Kulkarni & Live Ensemble — Directed by Raghavendra Joshi',
    hi: 'कलाकार: फ़रहान कुरैशी, नंदिनी राव, देविका कुलकर्णी और लाइव एन्सेम्बल — निर्देशन: राघवेंद्र जोशी',
  },
};

const SEEDED_VENUE_ABOUT: Record<string, { en: string; hi: string }> = {
  'MUM-CON-101': {
    en: 'Jio World Garden in Bandra Kurla Complex is an open-air landscaped amphitheatre with tiered lawn viewing, dedicated sound delay towers, shaded refreshment counters, and BKC underground parking.',
    hi: 'बांद्रा कुर्ला कॉम्प्लेक्स स्थित जियो वर्ल्ड गार्डन एक खुला लैंडस्केप्ड एम्फीथियेटर है, जहाँ साफ़ ध्वनि के लिए डिले टावर, लॉन व्यू, रिफ्रेशमेंट काउंटर और BKC अंडरग्राउंड पार्किंग उपलब्ध है।',
  },
  'BLR-TECH-202': {
    en: 'KTPO Convention Centre in Whitefield features a sound-insulated main keynote auditorium, two breakout workshop halls, registration kiosk lobby, high-speed Wi-Fi, and easy access from Whitefield Metro.',
    hi: 'व्हाइटफील्ड स्थित KTPO कन्वेंशन सेंटर में मुख्य कीनोट ऑडिटोरियम, दो वर्कशॉप हॉल, रजिस्ट्रेशन लॉबी, तेज़ वाई-फ़ाई और व्हाइटफील्ड मेट्रो स्टेशन से आसान पहुँच है।',
  },
  'DEL-SPT-303': {
    en: 'Jawaharlal Nehru Stadium hosts floodlit championship matches with numbered North, East, and Club Pavilion stands, multi-gate Entry QR lanes, and direct connectivity via JLN Stadium Metro (Violet Line).',
    hi: 'जवाहरलाल नेहरू स्टेडियम में फ्लडलाइट मैचों के लिए नॉर्थ, ईस्ट और क्लब पवेलियन स्टैंड, तेज़ QR प्रवेश लेन और JLN स्टेडियम मेट्रो (वायलेट लाइन) से सीधी कनेक्टिविटी उपलब्ध है।',
  },
  'MUM-TH-404': {
    en: 'Prithvi Theatre in Juhu is Mumbai’s iconic 200-seat intimate thrust-stage auditorium with close acoustic sightlines, a foyer bookshop, and the open-air courtyard café open before curtain rise.',
    hi: 'जुहू का प्रतिष्ठित पृथ्वी थियेटर 200 सीटों वाला एक आत्मीय थ्रस्ट-स्टेज हॉल है, जहाँ हर सीट से स्पष्ट दृश्य, फ़ॉयर बुकशॉप और शो से पहले खुला कैफ़े आंगन मिलता है।',
  },
};

const CATEGORY_DEFAULT_LINEUP: Record<EventCategory, { en: string; hi: string }> = {
  concert: {
    en: 'Headlining live band and supporting acoustic ensemble on the main stage.',
    hi: 'मुख्य मंच पर प्रमुख लाइव बैंड और सहयोगी एकॉस्टिक कलाकार।',
  },
  conference: {
    en: 'Keynote engineering leaders, live architecture panels, and practitioner Q&A speakers.',
    hi: 'मुख्य वक्ता, लाइव आर्किटेक्चर पैनल और विशेषज्ञ प्रश्नोत्तर सत्र।',
  },
  sports: {
    en: 'Featured match-day squads competing live under full stadium floodlights.',
    hi: 'फ्लडलाइट में आमने-सामने भिड़ने वाली प्रमुख टीमें और मैच-डे लाइनअप।',
  },
  theatre: {
    en: 'Lead stage cast, ensemble performers, and live acoustic accompaniment.',
    hi: 'प्रमुख मंच कलाकार, सह-कलाकार और लाइव संगीत संगत।',
  },
};

const CATEGORY_DEFAULT_VENUE_ABOUT: Record<
  EventCategory,
  { en: (venue: string) => string; hi: (venue: string) => string }
> = {
  concert: {
    en: (venue) =>
      `${venue} offers unobstructed stage sightlines, calibrated live audio zones, refreshments, and wheelchair-friendly gate access.`,
    hi: (venue) =>
      `${venue} में मंच का स्पष्ट दृश्य, संतुलित लाइव साउंड ज़ोन, रिफ्रेशमेंट काउंटर और सुगम व्हीलचेयर प्रवेश उपलब्ध है।`,
  },
  conference: {
    en: (venue) =>
      `${venue} provides air-conditioned auditorium seating, delegate badge counters, power outlets at select rows, and nearby transit access.`,
    hi: (venue) =>
      `${venue} में वातानुकूलित सभागार, बैज डेस्क, पावर आउटलेट और नज़दीकी सार्वजनिक परिवहन की सुविधा है।`,
  },
  sports: {
    en: (venue) =>
      `${venue} features tiered spectator stands, shaded lower blocks, stadium concessions, and dedicated QR turnstiles at main gates.`,
    hi: (venue) =>
      `${venue} में सीढ़ीदार दर्शक दीर्घा, शेड वाले ब्लॉक, फ़ूड स्टॉल और मुख्य द्वार पर QR प्रवेश लेन हैं।`,
  },
  theatre: {
    en: (venue) =>
      `${venue} is an intimate acoustic auditorium designed for unamplified clarity, close stage views, and calm pre-show seating.`,
    hi: (venue) =>
      `${venue} एक शांत और स्पष्ट ध्वनि वाला सभागार है जहाँ हर सीट से मंच बहुत करीब दिखता है।`,
  },
};

const THINGS_TO_KNOW: Record<EventCategory, { en: string[]; hi: string[] }> = {
  concert: {
    en: [
      'Carry your digital Entry QR pass and a valid government photo ID at the gate.',
      'Gates open 45 minutes prior to showtime; outside food, bottles, and professional cameras are not permitted.',
      'Re-entry is not permitted once your Entry QR pass is scanned at the venue.',
      'Open-air seating/standing zones operate rain-or-shine; light ponchos are recommended during monsoon.',
    ],
    hi: [
      'प्रवेश द्वार पर अपना डिजिटल एंट्री QR पास और मान्य सरकारी फोटो पहचान पत्र साथ लाएं।',
      'शो से 45 मिनट पहले गेट खुलते हैं; बाहर का खाना, बोतलें और प्रोफेशनल कैमरे लाना वर्जित है।',
      'एक बार QR पास स्कैन होने के बाद पुनः प्रवेश (री-एंट्री) की अनुमति नहीं होगी।',
      'खुले मैदान के कार्यक्रम मौसम के अनुसार चलते हैं; हल्का रेनकोट साथ रखना उपयोगी रहेगा।',
    ],
  },
  conference: {
    en: [
      'Present your Entry QR pass at the registration kiosk to collect your delegate badge from 8:45 AM.',
      'Auditoriums are air-conditioned—carrying a light sweater or jacket is recommended.',
      'All talks follow single-hall seating on a first-come basis within your chosen ticket tier.',
      'Wi-Fi credentials and track timings are printed on the back of your badge at check-in.',
    ],
    hi: [
      'सुबह 8:45 से रजिस्ट्रेशन डेस्क पर अपना एंट्री QR पास दिखाकर डेलीगेट बैज प्राप्त करें।',
      'सभागार में एसी तेज़ रहता है, इसलिए हल्का जैकेट या स्वेटर साथ रखें।',
      'सत्रों में सीटिंग आपकी टिकट श्रेणी के अनुसार पहले आओ, पहले पाओ आधार पर होगी।',
      'वाई-फ़ाई विवरण और सत्र समय-सारणी चेक-इन के समय आपके बैज पर दी जाएगी।',
    ],
  },
  sports: {
    en: [
      'Gates open 90 minutes before kick-off; arrive early to clear security screening smoothly.',
      'Power banks, coins, helmets, umbrellas, and large backpacks are restricted inside stadium stands.',
      'Entry is strictly via the gate assigned to your Silver, Gold, or VIP stand tier.',
      'Drinkable water stations and first-aid counters are located in every concourse.',
    ],
    hi: [
      'किक-ऑफ़ से 90 मिनट पहले गेट खुलेंगे; सुरक्षा जांच से बचने के लिए समय से पहले पहुंचें।',
      'स्टेडियम स्टैंड में पावर बैंक, सिक्के, हेलमेट, छाता और बड़े बैग ले जाना प्रतिबंधित है।',
      'प्रवेश केवल आपकी सिल्वर, गोल्ड या VIP टिकट श्रेणी के निर्धारित गेट से ही होगा।',
      'हर कॉनकोर्स में पीने के पानी और प्राथमिक चिकित्सा (फ़र्स्ट-एड) के काउंटर उपलब्ध हैं।',
    ],
  },
  theatre: {
    en: [
      'Doors close strictly at curtain rise; latecomers cannot be seated until an intermission (if scheduled).',
      'Mobile phones must be switched to silent mode before entering the auditorium.',
      'Flash photography, audio, and video recording are strictly prohibited during the performance.',
      'Children below 8 years are advised to check age suitability for evening dramatic productions.',
    ],
    hi: [
      'पर्दा उठने के ठीक समय दरवाज़े बंद कर दिए जाते हैं; देर से आने पर भीतर प्रवेश नहीं मिलेगा।',
      'सभागार में प्रवेश से पहले अपना मोबाइल फ़ोन साइलेंट मोड पर कर लें।',
      'नाटक के दौरान फ़ोटोग्राफ़ी, ऑडियो या वीडियो रिकॉर्डिंग पूरी तरह वर्जित है।',
      '8 वर्ष से कम उम्र के बच्चों के लिए कृपया शो की आयु उपयुक्तता अवश्य जांच लें।',
    ],
  },
};

const MORE_TERMS: Record<Language, string[]> = {
  en: [
    'Tickets are confirmed immediately and seat availability is deducted in real time.',
    'You can cancel confirmed bookings anytime before the scheduled event start time from My Bookings.',
    'Once an event begins, cancellations close and tickets become non-refundable and non-transferable.',
    'Each Entry QR pass admits only the confirmed ticket count shown on the pass and can be checked in once.',
    'Venue management and organizers reserve the right of admission and security screening.',
  ],
  hi: [
    'बुकिंग की पुष्टि होते ही लाइव उपलब्ध सीटों से टिकट तुरंत घटा दिए जाते हैं।',
    'कार्यक्रम शुरू होने के निर्धारित समय से पहले आप "मेरी बुकिंग" से कभी भी टिकट रद्द कर सकते हैं।',
    'कार्यक्रम शुरू होने के बाद रद्दीकरण बंद हो जाता है और टिकट रिफंड या ट्रांसफर नहीं किए जा सकते।',
    'प्रत्येक एंट्री QR पास केवल पास पर दर्ज टिकट संख्या के लिए एक बार चेक-इन हेतु मान्य है।',
    'प्रवेश और सुरक्षा जांच का अंतिम अधिकार आयोजन स्थल प्रबंधन और आयोजकों के पास सुरक्षित है।',
  ],
};

const MORE_FAQS: Record<EventCategory, { en: EventFaqItem[]; hi: EventFaqItem[] }> = {
  concert: {
    en: [
      {
        question: 'When should I reach the venue?',
        answer:
          'Arrive 45–60 minutes before the start timing on your pass so gate QR scanning and security check are quick.',
      },
      {
        question: 'Can I cancel my booking if plans change?',
        answer:
          'Yes. You can cancel your confirmed booking anytime before the event start time directly in My Bookings.',
      },
      {
        question: 'Are food and beverages available inside?',
        answer:
          'Yes, licensed F&B and water counters are open near the main lawn concourse throughout the evening.',
      },
    ],
    hi: [
      {
        question: 'मुझे आयोजन स्थल पर कितनी देर पहले पहुंचना चाहिए?',
        answer:
          'गेट पर QR स्कैनिंग और सुरक्षा जांच आसानी से पूरी करने के लिए शो शुरू होने से 45–60 मिनट पहले पहुंचें।',
      },
      {
        question: 'क्या योजना बदलने पर मैं अपनी बुकिंग रद्द कर सकता हूँ?',
        answer:
          'हाँ, कार्यक्रम शुरू होने से पहले किसी भी समय "मेरी बुकिंग" में जाकर टिकट रद्द किए जा सकते हैं।',
      },
      {
        question: 'क्या अंदर खाने-पीने की व्यवस्था होगी?',
        answer: 'हाँ, लॉन कॉनकोर्स के पास आधिकारिक फ़ूड और पानी के काउंटर पूरे समय खुले रहते हैं।',
      },
    ],
  },
  conference: {
    en: [
      {
        question: 'Does a single pass cover the full day?',
        answer:
          'Yes, your ticket includes access to all keynote talks, track panels, and tea/breakout sessions per your tier.',
      },
      {
        question: 'How do I check in at the registration desk?',
        answer:
          'Open My Bookings -> Entry QR and show your digital pass at the desk to scan in and pick up your badge.',
      },
      {
        question: 'Can I cancel before the conference begins?',
        answer:
          'Yes, confirmed tickets can be cancelled anytime prior to the event start time in My Bookings.',
      },
    ],
    hi: [
      {
        question: 'क्या एक ही पास पूरे दिन के सत्रों के लिए मान्य है?',
        answer:
          'हाँ, आपका टिकट आपकी श्रेणी के अनुसार पूरे दिन के कीनोट, पैनल और टी-ब्रेक सत्रों को कवर करता है।',
      },
      {
        question: 'रजिस्ट्रेशन डेस्क पर चेक-इन कैसे होगा?',
        answer:
          '"मेरी बुकिंग" में एंट्री QR खोलकर डेस्क पर दिखाएं; स्कैन के बाद आपको डेलीगेट बैज मिल जाएगा।',
      },
      {
        question: 'क्या सम्मेलन शुरू होने से पहले बुकिंग रद्द हो सकती है?',
        answer: 'हाँ, शुरू होने के समय से पहले आप कभी भी अपनी बुकिंग रद्द कर सकते हैं।',
      },
    ],
  },
  sports: {
    en: [
      {
        question: 'Is there assigned seating or free seating within a tier?',
        answer:
          'Seating blocks correspond to your selected Silver, Gold, or VIP tier; ushers guide you inside each stand.',
      },
      {
        question: 'What happens if the match is delayed by weather?',
        answer:
          'Hold onto your Entry QR pass; stadium announcements and schedule updates apply to valid passes.',
      },
      {
        question: 'Can I cancel my match tickets before kick-off?',
        answer:
          'Yes, cancellations remain open in My Bookings right up until the scheduled kick-off time.',
      },
    ],
    hi: [
      {
        question: 'क्या टिकट श्रेणी के अनुसार सीटें अलग स्टैंड में होती हैं?',
        answer:
          'हाँ, आपकी सिल्वर, गोल्ड या VIP श्रेणी के अनुसार निर्धारित स्टैंड में प्रवेश और सीटिंग मिलती है।',
      },
      {
        question: 'मौसम के कारण मैच में देरी होने पर क्या होगा?',
        answer:
          'अपना एंट्री QR पास संभालकर रखें; स्टेडियम की आधिकारिक घोषणा और अपडेट सभी मान्य पासों पर लागू होंगे।',
      },
      {
        question: 'क्या किक-ऑफ़ से पहले टिकट रद्द किए जा सकते हैं?',
        answer: 'हाँ, निर्धारित प्रारंभ समय से पहले "मेरी बुकिंग" से बुकिंग रद्द की जा सकती है।',
      },
    ],
  },
  theatre: {
    en: [
      {
        question: 'Will latecomers be allowed after the play starts?',
        answer:
          'No. To avoid disturbing live performers and guests in an intimate auditorium, entry closes at curtain rise.',
      },
      {
        question: 'Do I need a printed ticket or is the Entry QR enough?',
        answer:
          'Your digital Entry QR pass in My Bookings is sufficient—no printout is required.',
      },
      {
        question: 'Can I cancel my seats if I cannot attend?',
        answer:
          'Yes, confirmed tickets can be cancelled anytime before curtain rise from My Bookings.',
      },
    ],
    hi: [
      {
        question: 'नाटक शुरू होने के बाद देर से आने वालों को प्रवेश मिलेगा?',
        answer:
          'नहीं, सभागार में कलाकारों और दर्शकों की एकाग्रता बनाए रखने के लिए पर्दा उठते ही दरवाज़े बंद हो जाते हैं।',
      },
      {
        question: 'क्या प्रिंटेड टिकट लाना ज़रूरी है या एंट्री QR काफी है?',
        answer: '"मेरी बुकिंग" में मौजूद डिजिटल एंट्री QR पास ही पर्याप्त है, प्रिंट की आवश्यकता नहीं है।',
      },
      {
        question: 'यदि मैं शामिल न हो पाऊँ तो क्या टिकट रद्द हो सकता है?',
        answer: 'हाँ, शो शुरू होने से पहले आप "मेरी बुकिंग" से टिकट रद्द कर सकते हैं।',
      },
    ],
  },
};

export function resolveEventDetailsContent(
  event: EventRecord,
  lang: Language,
): ResolvedEventDetailsContent {
  const customStage = event.stageLineup?.trim();
  const customVenue = event.venueAbout?.trim();

  const takingStage =
    customStage ||
    SEEDED_STAGE_LINEUP[event.eventCode]?.[lang] ||
    CATEGORY_DEFAULT_LINEUP[event.category][lang];

  const aboutVenue =
    customVenue ||
    SEEDED_VENUE_ABOUT[event.eventCode]?.[lang] ||
    CATEGORY_DEFAULT_VENUE_ABOUT[event.category][lang](event.venue);

  return {
    takingStage,
    aboutVenue,
    thingsToKnow: THINGS_TO_KNOW[event.category][lang],
    termsAndConditions: MORE_TERMS[lang],
    faqs: MORE_FAQS[event.category][lang],
  };
}
