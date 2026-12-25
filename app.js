// Varshphal web app: landing → birth details → priming questions → free preview + paywall → generation → report.
import { MONTHS, pad2, dobFrom, tobFrom, tobParts, stepsProfile, razorpayDisplay } from './flow.js';
import { makeGuided, firstOpen, yearOptions } from './guided.js';
const $ = (s, el = document) => el.querySelector(s);
const app = $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const S = JSON.parse(localStorage.getItem('vp_state') || '{}');
S.lang ||= navigator.language?.startsWith('hi') ? 'hi' : 'en';
S.step ||= 'landing';
S.answers ||= { focus: [] };
const save = () => localStorage.setItem('vp_state', JSON.stringify(S));
let CFG = null, QS = null;

const T = {
  en: {
    heroTitle: 'Your Yearly Kundli', heroSub: 'A personal, month-by-month reading of your year from your exact birth chart, with the windows to act, the periods to go carefully, and remedies made for you.',
    f1: ['60+', 'beautifully designed pages, made for your phone'], f2: ['12', 'month-by-month readings with power days'], f3: ['9', 'life areas scored every single day'], f4: ['100%', 'dates computed from your chart, never guessed'],
    start: 'Begin my reading', resume: 'Continue where I left off', myReports: 'My reports',
    birthTitle: 'Your birth details', birthSub: 'Accuracy depends on these. Please use your exact time of birth.',
    name: 'Full name', gender: 'Gender (optional)', male: 'Male', female: 'Female', other: 'Other', dob: 'Date of birth', tob: 'Time of birth', tobHint: 'From your birth certificate if possible. Even 10 minutes can change your Lagna.',
    pob: 'Place of birth', pobPh: 'Start typing a city or town', pobHint: 'Pick from the list so we get exact coordinates and time zone.', year: 'Report for year', next: 'Continue',
    q1: 'What is on your mind most this year?', q1sub: 'Pick up to two. Your report will go deepest here.', q2: 'Your relationship status', q3: 'What do you do?', q5: 'In your own words (optional)', q5sub: 'What is the one question you want this year to answer? We read this carefully.', q5ph: 'e.g. Will I find the right job this year?',
    previewTitle: 'Your chart is ready', yourYear: 'Your year', lagna: 'Lagna', moon: 'Moon sign', star: 'Birth star', dasha: 'Running dasha', topArea: 'Strongest area', insideTitle: 'Inside your full report',
    toc: [['Birth chart, Navamsa & planetary strengths', '12 pages'], ['Yogas, doshas & your dasha timeline', '5 pages'], ['Year overview, heatmap & quarters', '5 pages'], ['12 months: readings, power days, key dates', '24 pages'], ['Best windows & periods to go carefully', '4 pages'], ['Personal remedies, mantras & lucky elements', '7 pages']],
    choosePlan: 'Choose your plan', unlock: 'Open my full report', offer: 'Launch offer · till 15 Jan', regularPrice: 'regular price',
    hlEyebrow: 'Highlight of your year', hlDays: (n) => `Your strongest stretch of the year is ${n} days long.`, hlNone: 'One month of your year stands above all the others.', hlWhen: 'When it begins', hooksTitle: 'What your chart is showing', hookWhen: 'When, and what to do', hookWhich: 'Which days, and the remedy', hookMonth: 'Which month',
    hook: { good: (a, n) => `${a}: a strong ${n}-day stretch is coming`, caution: (a, n) => `${a}: ${n} days when you need to go carefully`, peak: (a) => `${a}: one month of 2027 is your best` },
    unlockSub: '12 months · 9 life areas · dates and remedies for your chart', yearScoreLbl: 'Year score', securePay: 'Secure payment via Razorpay', instant: 'Ready in minutes', langNote: 'Report in', mockPay: 'Test mode: payments are simulated',
    calcTitle: 'Computing your chart', calcSub: 'Real calculations from your birth date, time and place',
    calc: (p, P) => [`Locating ${p.place.label} · ${p.place.lat.toFixed(2)}°, ${p.place.lon.toFixed(2)}°`, `Converting ${fmtDate(p.dob)} ${tobText(p)} to sidereal time (${p.place.tz})`, 'Planet positions with Lahiri ayanamsa', `Lagna (ascendant): ${P.lagna}`, `Moon sign ${P.moonSign} · Nakshatra ${P.nakshatra}`, `Vimshottari dasha: ${P.dasha.md} / ${P.dasha.ad}`, `Scoring all 365 days of ${p.year} from transits`, '12 month scores ready'],
    basis: (p) => `Calculated for ${fmtDate(p.dob)} · ${tobText(p)} · ${p.place.label} · Lahiri ayanamsa`,
    rateTitle: 'How is your report?', rateSub: 'Your rating helps others decide. Read it first if you like; you can rate later from this page.', rateText: 'What did you find useful? (optional)', rateName: 'Name to show', rateCity: 'City', rateConsent: 'You may show my review, name and city on the website', rateSend: 'Send', rateThanks: 'Thank you for your review!', rateEdit: 'Edit',
    astroBy: (n) => `Method reviewed by ${n}`,
    haveReport: 'Your report is ready', haveReportGen: 'Your report is being made', openMine: 'Open my report',
    genTitle: 'Reading your stars…', genSteps: ['Casting your birth chart', 'Calculating your dashas', 'Scoring all 365 days of your year', 'Writing your personal reading', 'Designing your PDF'],
    readyTitle: 'Your Varshphal is ready', download: 'Download PDF', open: 'Open PDF', bestWindows: 'Your best windows', careful: 'Go carefully', monthByMonth: 'Month by month', areas: 'Your year in nine areas', newReport: 'Make a report for someone else',
    failed: 'Something went wrong while making your report. You have not been charged an extra report; please try again.', retry: 'Try again', minorNote: 'This report is for guidance only. Please read it with a parent or guardian.', perYear: '/year', perMonth: '/month', oneTime: 'one-time',
    // Step-by-step birth form (form experiment, variant "steps")
    fsNext: 'Next', fsBack: 'Back', sName: 'What is your full name?', sNameSub: 'As you want it to appear on your report.',
    sDob: 'When were you born?', sDobSub: 'Your date of birth.', day: 'Day', month: 'Month', yearSel: 'Year',
    sTob: 'What time were you born?', hour: 'Hour', minute: 'Minute', am: ['AM', 'midnight to noon'], pm: ['PM', 'noon to midnight'],
    tobUnknown: "I don't know my birth time", tobUnknownNote: 'We will calculate for 12:00 noon. Moon-sign readings stay largely reliable; Lagna and house-based parts may be less exact.',
    tobUnknownText: 'time not known, 12:00 noon used', sPob: 'Where were you born?',
    eName: 'Please enter your name (at least 2 letters).', eDobMissing: 'Please choose the day, month and year.', eDobInvalid: 'That date does not exist. Please check the day and month.', eDobFuture: 'The date of birth cannot be in the future.',
    eTob: 'Please choose the hour, minute and AM or PM, or tap "I don\'t know my birth time".', ePob: 'Please choose your place of birth from the list.',
    // Checkout trust and recovery
    payTrust: 'Secure payment · Razorpay · UPI / card · one-time, no auto-pay',
    retryFailed: "Payment didn't go through", retryDismissed: 'Payment not completed', retryBody: 'Your chart is saved here. If money was debited without a report, your bank / Razorpay refunds it automatically, usually within a few working days.', tryAgain: 'Try again',
    retryUpi: 'Paying by UPI? Tap Try again, pick your UPI app (GPay, PhonePe, Paytm) and approve within 5 minutes. Card and netbanking work too.', payChecking: 'Checking your payment…', payOpening: 'Opening payment…',
    // Place search and network states
    pobNone: 'No place found. Check the spelling, or type the nearest bigger town or your district.', pobFail: 'Could not search. Check your internet and type again.', pobWait: 'Searching…', pobAka: 'also called',
    eNet: 'Could not connect. Your details are saved here; check your internet and try again.', clearDraft: 'For someone else? Clear these details',
    refundLine: 'Full refund if a technical problem stops your report', redoLine: 'Wrong birth detail? We remake it at no charge within 7 days',
    keepTitle: 'Keep your report within reach', keepSub: 'Save this private link. It opens your report from any browser, even if you close this page.', keepWa: 'Send link to my WhatsApp', keepCopy: 'Copy link', keepCopied: 'Link copied', keepMsg: 'My Varshphal report:',
  },
  hi: {
    heroTitle: 'आपकी वार्षिक कुंडली', heroSub: 'आपकी सटीक जन्म कुंडली से आपके पूरे वर्ष का व्यक्तिगत, महीने-दर-महीने फल: कब आगे बढ़ें, कब सावधानी रखें, और आपके लिए विशेष उपाय।',
    f1: ['60+', 'सुंदर पृष्ठ, आपके फ़ोन के लिए बने'], f2: ['12', 'महीनों का फल, शुभ दिनों के साथ'], f3: ['9', 'जीवन क्षेत्र, हर दिन का आकलन'], f4: ['100%', 'तिथियाँ आपकी कुंडली से गणित, अनुमान नहीं'],
    start: 'मेरा फल देखें', resume: 'जहाँ छोड़ा था वहीं से', myReports: 'मेरी रिपोर्ट',
    birthTitle: 'आपका जन्म विवरण', birthSub: 'सटीकता इन्हीं पर निर्भर है। कृपया जन्म का सही समय डालें।',
    name: 'पूरा नाम', gender: 'लिंग (वैकल्पिक)', male: 'पुरुष', female: 'महिला', other: 'अन्य', dob: 'जन्म तिथि', tob: 'जन्म समय', tobHint: 'हो सके तो जन्म प्रमाणपत्र से। 10 मिनट का अंतर भी लग्न बदल सकता है।',
    pob: 'जन्म स्थान', pobPh: 'शहर या कस्बे का नाम लिखें', pobHint: 'सूची से चुनें ताकि सही अक्षांश-देशांतर और समय क्षेत्र मिले।', year: 'किस वर्ष की रिपोर्ट', next: 'आगे बढ़ें',
    q1: 'इस वर्ष आपके मन में सबसे ज़्यादा क्या है?', q1sub: 'अधिकतम दो चुनें। रिपोर्ट इन्हीं पर सबसे गहराई से बात करेगी।', q2: 'आपकी वैवाहिक स्थिति', q3: 'आप क्या करते हैं?', q5: 'अपने शब्दों में (वैकल्पिक)', q5sub: 'वह एक प्रश्न क्या है जिसका उत्तर आप इस वर्ष चाहते हैं? हम इसे ध्यान से पढ़ते हैं।', q5ph: 'जैसे: क्या इस साल मुझे सही नौकरी मिलेगी?',
    previewTitle: 'आपकी कुंडली तैयार है', yourYear: 'आपका वर्ष', lagna: 'लग्न', moon: 'चंद्र राशि', star: 'जन्म नक्षत्र', dasha: 'चल रही दशा', topArea: 'सबसे मज़बूत क्षेत्र', insideTitle: 'पूरी रिपोर्ट में',
    toc: [['जन्म कुंडली, नवांश और ग्रह बल', '12 पृष्ठ'], ['योग, दोष और दशा क्रम', '5 पृष्ठ'], ['वर्ष सारांश, हीटमैप और तिमाहियाँ', '5 पृष्ठ'], ['12 महीने: फल, शुभ दिन, महत्वपूर्ण तिथियाँ', '24 पृष्ठ'], ['सबसे अच्छे समय और सावधानी के दौर', '4 पृष्ठ'], ['व्यक्तिगत उपाय, मंत्र और शुभ तत्व', '7 पृष्ठ']],
    choosePlan: 'अपना प्लान चुनें', unlock: 'पूरी रिपोर्ट खोलें', offer: 'लॉन्च ऑफर · 15 जनवरी तक', regularPrice: 'सामान्य कीमत',
    hlEyebrow: 'आपके 2027 का हाईलाइट', hlDays: (n) => `आपके साल का सबसे शुभ दौर ${n} दिन का है।`, hlNone: 'आपके साल का एक महीना बाकी सब महीनों से ऊपर है।', hlWhen: 'यह कब शुरू होता है', hooksTitle: 'आपकी कुंडली में दिख रहा है', hookWhen: 'कब, और उसमें क्या करें', hookWhich: 'कौन-से दिन, और उसका उपाय', hookMonth: 'कौन-सा महीना',
    hook: { good: (a, n) => `${a} में ${n} दिन का एक मज़बूत दौर बन रहा है`, caution: (a, n) => `${a} में ${n} दिन ऐसे हैं जब सावधानी ज़रूरी है`, peak: (a) => `${a} के लिए 2027 का एक महीना सबसे अच्छा है` },
    unlockSub: '12 महीने · 9 जीवन क्षेत्र · आपकी कुंडली की तारीखें और उपाय', yearScoreLbl: 'वर्ष स्कोर', securePay: 'Razorpay से सुरक्षित भुगतान', instant: 'कुछ ही मिनटों में तैयार', langNote: 'रिपोर्ट की भाषा', mockPay: 'टेस्ट मोड: भुगतान सिम्युलेटेड है',
    calcTitle: 'आपकी कुंडली की गणना', calcSub: 'आपकी जन्म तिथि, समय और स्थान से असली गणना',
    calc: (p, P) => [`जन्म स्थान: ${p.place.label} · ${p.place.lat.toFixed(2)}°, ${p.place.lon.toFixed(2)}°`, `${fmtDate(p.dob)} ${tobText(p)} को नाक्षत्र समय में बदला जा रहा है (${p.place.tz})`, 'लाहिड़ी अयनांश से ग्रहों की स्थिति', `लग्न: ${P.lagna}`, `चंद्र राशि ${P.moonSign} · नक्षत्र ${P.nakshatra}`, `विंशोत्तरी दशा: ${P.dasha.md} / ${P.dasha.ad}`, `गोचर से ${p.year} के सभी 365 दिनों का आकलन`, '12 महीनों के स्कोर तैयार'],
    basis: (p) => `गणना का आधार: ${fmtDate(p.dob)} · ${tobText(p)} · ${p.place.label} · लाहिड़ी अयनांश`,
    rateTitle: 'आपको रिपोर्ट कैसी लगी?', rateSub: 'आपकी रेटिंग दूसरों को फ़ैसला करने में मदद करती है। चाहें तो पहले पढ़ लें, बाद में यहीं से रेट कर सकते हैं।', rateText: 'क्या उपयोगी लगा? (ज़रूरी नहीं)', rateName: 'दिखाने के लिए नाम', rateCity: 'शहर', rateConsent: 'मेरी समीक्षा, नाम और शहर वेबसाइट पर दिखाई जा सकती है', rateSend: 'भेजें', rateThanks: 'आपकी समीक्षा के लिए धन्यवाद!', rateEdit: 'बदलें',
    astroBy: (n) => `${n} द्वारा जाँची गई पद्धति`,
    haveReport: 'आपकी रिपोर्ट तैयार है', haveReportGen: 'आपकी रिपोर्ट बन रही है', openMine: 'मेरी रिपोर्ट खोलें',
    genTitle: 'आपके ग्रह पढ़े जा रहे हैं…', genSteps: ['जन्म कुंडली बन रही है', 'दशाओं की गणना', 'वर्ष के सभी 365 दिनों का आकलन', 'आपका व्यक्तिगत फल लिखा जा रहा है', 'आपकी PDF डिज़ाइन हो रही है'],
    readyTitle: 'आपका वर्षफल तैयार है', download: 'PDF डाउनलोड करें', open: 'PDF खोलें', bestWindows: 'आपके सबसे अच्छे समय', careful: 'सावधानी के समय', monthByMonth: 'महीने-दर-महीने', areas: 'नौ क्षेत्रों में आपका वर्ष', newReport: 'किसी और के लिए रिपोर्ट बनाएँ',
    failed: 'रिपोर्ट बनाते समय कुछ गड़बड़ हुई। आपकी रिपोर्ट गिनती में नहीं जुड़ी; कृपया फिर से प्रयास करें।', retry: 'फिर से प्रयास करें', minorNote: 'यह रिपोर्ट केवल मार्गदर्शन के लिए है। कृपया इसे माता-पिता या अभिभावक के साथ पढ़ें।', perYear: '/वर्ष', perMonth: '/माह', oneTime: 'एक बार',
    fsNext: 'आगे बढ़ें', fsBack: 'पीछे', sName: 'आपका पूरा नाम क्या है?', sNameSub: 'जैसा आप रिपोर्ट पर देखना चाहते हैं।',
    sDob: 'आपका जन्म कब हुआ?', sDobSub: 'आपकी जन्म तिथि।', day: 'दिन', month: 'महीना', yearSel: 'वर्ष',
    sTob: 'आपका जन्म किस समय हुआ?', hour: 'घंटा', minute: 'मिनट', am: ['AM', 'रात 12 से दोपहर 12 तक'], pm: ['PM', 'दोपहर 12 से रात 12 तक'],
    tobUnknown: 'मुझे जन्म समय नहीं पता', tobUnknownNote: 'हम दोपहर 12:00 मानकर गणना करेंगे। चंद्र राशि पर आधारित फल काफ़ी हद तक सही रहेगा; लग्न और भावों वाले हिस्से कम सटीक हो सकते हैं।',
    tobUnknownText: 'जन्म समय ज्ञात नहीं, दोपहर 12:00 मानकर', sPob: 'आपका जन्म कहाँ हुआ?',
    eName: 'कृपया अपना नाम लिखें (कम से कम 2 अक्षर)।', eDobMissing: 'कृपया दिन, महीना और वर्ष चुनें।', eDobInvalid: 'यह तारीख़ मौजूद नहीं है। कृपया दिन और महीना जाँचें।', eDobFuture: 'जन्म तिथि भविष्य की नहीं हो सकती।',
    eTob: 'कृपया घंटा, मिनट और AM या PM चुनें, या "मुझे जन्म समय नहीं पता" दबाएँ।', ePob: 'कृपया सूची से जन्म स्थान चुनें।',
    payTrust: 'सुरक्षित भुगतान · Razorpay · UPI / कार्ड · एक बार, कोई ऑटो-पे नहीं',
    retryFailed: 'पेमेंट नहीं हो पाया', retryDismissed: 'पेमेंट पूरा नहीं हुआ', retryBody: 'आपकी कुंडली यहीं सुरक्षित है। अगर पैसा कट गया और रिपोर्ट नहीं मिली, तो बैंक / Razorpay उसे अपने आप वापस कर देता है, आम तौर पर कुछ कार्य दिवसों में।', tryAgain: 'फिर से कोशिश करें',
    retryUpi: 'UPI से पेमेंट कर रहे हैं? "फिर से कोशिश करें" दबाएँ, अपना UPI ऐप (GPay, PhonePe, Paytm) चुनें और 5 मिनट के अंदर approve करें। कार्ड और नेटबैंकिंग भी चलते हैं।', payChecking: 'आपका पेमेंट जाँच रहे हैं…', payOpening: 'पेमेंट खुल रहा है…',
    pobNone: 'यह जगह नहीं मिली। स्पेलिंग देखें, या पास का बड़ा शहर या अपना ज़िला लिखें।', pobFail: 'खोज नहीं हो पाई। इंटरनेट देखें और फिर से लिखें।', pobWait: 'खोज रहे हैं…', pobAka: 'दूसरा नाम',
    eNet: 'कनेक्ट नहीं हो पाया। आपकी जानकारी यहीं सुरक्षित है; इंटरनेट देखें और फिर से कोशिश करें।', clearDraft: 'किसी और के लिए? यह जानकारी हटाएँ',
    refundLine: 'तकनीकी कारण से रिपोर्ट न बने तो पूरा पैसा वापस', redoLine: 'जन्म विवरण ग़लत डल गया? 7 दिन में रिपोर्ट दोबारा, बिना शुल्क',
    keepTitle: 'रिपोर्ट अपने पास रखें', keepSub: 'यह निजी लिंक सेव कर लें। यह पेज बंद हो जाए तब भी किसी भी ब्राउज़र में आपकी रिपोर्ट खुलेगी।', keepWa: 'लिंक अपने WhatsApp पर भेजें', keepCopy: 'लिंक कॉपी करें', keepCopied: 'लिंक कॉपी हो गया', keepMsg: 'मेरी वर्षफल रिपोर्ट:',
  },
};
// The new funnel says the same things in fewer words, on the screens it shares with the other variants.
const SHORT = {
  en: {
    pobHint: 'Type the name, then pick it from the list', pobNone: 'Not found. Try the nearest big town or your district.', pobFail: 'Could not search. Check your internet and type again.', tobUnknownText: 'Not known (12 noon)', gender: 'Gender (optional)',
    eName: 'Please enter your full name.', eDobMissing: 'Choose day, month and year.', eDobInvalid: 'That date does not exist. Check the day and month.', eDobFuture: 'Your date of birth must be before today.', eTob: 'Choose hour, minute and AM or PM.', ePob: 'Pick your birthplace from the list.', eNet: 'Could not connect. Your details are saved. Check your internet and try again.',
    calcTitle: 'Drawing your chart', calcSub: '', calc: (p, P) => [p.place.name, p.tobUnknown ? '' : `Lagna: ${P.lagna}`, `Moon sign: ${P.moonSign}`, `Birth star: ${P.nakshatra}`, `Dasha: ${P.dasha.md}`].filter(Boolean),
    basis: (p) => `${fmtDate(p.dob)} · ${p.tobUnknown ? 'time not known' : p.tob} · ${p.place.name || p.place.label}`,
    retryBody: 'Your chart is saved. If money was debited, it is refunded automatically, usually in a few working days.', retryUpi: 'Paying by UPI? Approve it in your UPI app within 5 minutes.',
    genTitle: 'Making your report', genSteps: ['Birth chart', 'Dashas', 'All 365 days', 'Your reading', 'Your PDF'],
    keepTitle: 'Save your report', keepSub: 'This private link opens your report on any phone.', keepWa: 'Send to my WhatsApp', rateSub: 'Read first, rate later if you like.', offer: 'Launch offer till 15 Jan',
  },
  hi: {
    pobHint: 'नाम लिखें, फिर सूची से चुनें', pobNone: 'यह जगह नहीं मिली। पास का बड़ा शहर या अपना ज़िला लिखें।', pobFail: 'खोज नहीं हो पाई। इंटरनेट जाँचें और फिर से लिखें।', tobUnknownText: 'पता नहीं (दोपहर 12 बजे)', gender: 'लिंग (वैकल्पिक)',
    eName: 'कृपया अपना पूरा नाम लिखें।', eDobMissing: 'दिन, महीना और वर्ष चुनें।', eDobInvalid: 'यह तारीख़ सही नहीं है। दिन और महीना जाँचें।', eDobFuture: 'जन्म तिथि आज से पहले की होनी चाहिए।', eTob: 'घंटा, मिनट और AM या PM चुनें।', ePob: 'सूची से जन्म स्थान चुनें।', eNet: 'कनेक्ट नहीं हो पाया। आपकी जानकारी सुरक्षित है, इंटरनेट जाँचकर फिर कोशिश करें।',
    calcTitle: 'आपकी कुंडली बन रही है', calcSub: '', calc: (p, P) => [p.place.name, p.tobUnknown ? '' : `लग्न: ${P.lagna}`, `चंद्र राशि: ${P.moonSign}`, `नक्षत्र: ${P.nakshatra}`, `दशा: ${P.dasha.md}`].filter(Boolean),
    basis: (p) => `${fmtDate(p.dob)} · ${p.tobUnknown ? 'समय पता नहीं' : p.tob} · ${p.place.name || p.place.label}`,
    retryBody: 'आपकी कुंडली सुरक्षित है। पैसा कटा हो तो अपने आप वापस आएगा, आम तौर पर कुछ कार्य दिवसों में।', retryUpi: 'UPI से भुगतान कर रहे हैं? अपने UPI ऐप में 5 मिनट के अंदर मंज़ूरी दें।',
    genTitle: 'आपकी रिपोर्ट बन रही है', genSteps: ['जन्म कुंडली', 'दशाएँ', 'साल के 365 दिन', 'आपका फल', 'आपकी PDF'],
    keepTitle: 'रिपोर्ट सेव करें', keepSub: 'इस निजी लिंक से आपकी रिपोर्ट किसी भी फ़ोन पर खुलेगी।', keepWa: 'मेरे WhatsApp पर भेजें', rateSub: 'पहले पढ़ लें, फिर रेट करें।', offer: 'लॉन्च ऑफर, 15 जनवरी तक',
  },
};
const t = (k) => (isV3() ? SHORT[S.lang][k] : undefined) ?? T[S.lang][k] ?? T.en[k];
const tobText = (p) => (p.tobUnknown ? t('tobUnknownText') : p.tob);
const fmtDate = (d) => new Date(d + 'T00:00:00').toLocaleDateString(S.lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const tr = (o) => (o && typeof o === 'object' ? o[S.lang] ?? o.en : o);
document.documentElement.lang = S.lang;

async function api(path, opts = {}) {
  let res;
  try { res = await fetch(path, { ...opts, headers: { 'content-type': 'application/json', ...(opts.headers || {}) }, body: opts.body ? JSON.stringify(opts.body) : undefined, credentials: 'same-origin' }); }
  catch { throw new Error(t('eNet')); } // no connection: say so in the visitor's language, not "Failed to fetch"
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json.error || 'Request failed'), { status: res.status });
  return json;
}
function toast(msg) { const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'alert'); d.textContent = msg; document.body.appendChild(d); setTimeout(() => d.remove(), 3500); }
// Each step is a browser history entry, so the phone's back button moves inside the app.
const go = (step, { replace = false } = {}) => { document.querySelectorAll('.toast').forEach((x) => x.remove()); S.step = step; save(); history[replace ? 'replaceState' : 'pushState']({ step, ...(step === 'birth' && S.fstep > 1 ? { fs: S.fstep } : {}), prev: replace ? !!history.state?.prev : true }, '', location.pathname); render(); window.scrollTo(0, 0); arrive(); };
// Once a report is paid for, going back never lands on the paywall again: it shows the report.
const PRE_PAY = ['birth', 'questions', 'computing', 'preview'];
window.addEventListener('popstate', (e) => {
  let step = e.state?.step || 'birth';
  if (step === 'birth') S.fstep = e.state?.fs || 1; // step form: the phone's back button moves between its screens
  if (S.reportId && PRE_PAY.includes(step)) step = S.report ? 'report' : 'generating';
  if (step === 'computing') step = S.preview ? 'preview' : 'questions';
  S.step = step; save(); render(); window.scrollTo(0, 0); arrive(-1);
});
let ME = null; // the visitor's reports, from the server (survives a cleared or different localStorage state)
const myReport = () => ME?.reports?.find((r) => !r.parent_id && r.status !== 'failed');
function mineBanner() {
  const r = myReport();
  if (!r || r.id === S.reportId) return '';
  return `<button class="mine" data-open-report="${esc(r.id)}"><span>${esc(t(r.status === 'ready' ? 'haveReport' : 'haveReportGen'))}</span><b>${esc(t('openMine'))} →</b></button>`;
}
function openReport(id) { S.reportId = id; S.report = null; S.genStatus = null; save(); go('generating', { replace: true }); poll(); }

function mandala(size = 260) {
  const c = size / 2; let s = `<svg class="mand" viewBox="0 0 ${size} ${size}" aria-hidden="true">`;
  for (const [r, w, d] of [[c - 2, 1, ''], [c * 0.86, 0.7, '2 4'], [c * 0.62, 0.9, ''], [c * 0.3, 0.7, '1 3']]) s += `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="#D6A84F" stroke-width="${w}" ${d ? `stroke-dasharray="${d}"` : ''}/>`;
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; s += `<line x1="${c + Math.cos(a) * c * 0.62}" y1="${c + Math.sin(a) * c * 0.62}" x2="${c + Math.cos(a) * c * 0.86}" y2="${c + Math.sin(a) * c * 0.86}" stroke="#D6A84F" stroke-width="0.7"/><circle cx="${c + Math.cos(a + 0.26) * c * 0.74}" cy="${c + Math.sin(a + 0.26) * c * 0.74}" r="${c * 0.03}" fill="#D6A84F"/>`; }
  return s + '</svg>';
}
const langToggle = () => `<div class="lang" role="group" aria-label="Language"><button data-lang="en" aria-pressed="${S.lang === 'en'}">EN</button><button data-lang="hi" aria-pressed="${S.lang === 'hi'}">हिंदी</button></div>`;
const top = (back) => `<div class="top">${back ? `<button class="back" data-back="${back}" aria-label="Back">←</button>` : `<span class="brand">${esc(CFG?.brand || 'Varshphal')}</span>`}${langToggle()}</div>`;
const progress = (n, of) => `<div class="progress" aria-hidden="true">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`;
const SCALE = (s) => (s >= 70 ? '#0F766E' : s >= 58 ? '#4DA39A' : s >= 46 ? '#B8B0A2' : s >= 36 ? '#E39A5B' : '#B4532A');
const money = (paise) => `₹${(paise / 100).toLocaleString('en-IN')}`;

// ---------- Screens ----------
// The marketing landing pages are server-rendered (src/lp); inside the app, "home" goes there.
function landing() { location.replace(S.lang === 'en' ? 'en.html' : './'); return ''; }

// Birth details: the form experiment decides between the one-page form and one question per screen.
function birth() { const f = fm(); return f === 'guided' ? G.form() : f === 'steps' ? birthSteps() : birthSingle(); }
const draftBar = () => (S.draft ? `<button type="button" class="linkbtn" id="clearDraft">${esc(t('clearDraft'))}</button>` : '');
function birthSingle() {
  const p = S.profile || {};
  return `<section class="screen paper">${top('landing')}${progress(1, 3)}
    <form class="content" id="birthForm" novalidate>${mineBanner()}${draftBar()}
      <div><div class="kicker">1 / 3</div><h2>${esc(t('birthTitle'))}</h2><p class="muted" style="margin-top:6px">${esc(t('birthSub'))}</p></div>
      <div class="field"><label for="name">${esc(t('name'))}</label><input class="input" id="name" name="name" autocomplete="name" required maxlength="60" value="${esc(p.name || '')}" aria-describedby="err-name"><p class="err" id="err-name" role="alert"></p></div>
      <div class="field"><span id="glabel" style="font-size:13.5px;font-weight:600;color:var(--ink2)">${esc(t('gender'))}</span><div class="chips" role="group" aria-labelledby="glabel">${['female', 'male', 'other'].map((g) => `<button type="button" class="chip" data-gender="${g}" aria-pressed="${p.gender === g}">${esc(t(g))}</button>`).join('')}</div></div>
      <div class="row2"><div class="field"><label for="dob">${esc(t('dob'))}</label><input class="input" type="date" id="dob" required max="${new Date().toISOString().slice(0, 10)}" min="1900-01-01" value="${esc(p.dob || '')}" aria-describedby="err-dob"><p class="err" id="err-dob" role="alert"></p></div>
      <div class="field"><label for="tob">${esc(t('tob'))}</label><input class="input" type="time" id="tob" required value="${esc(p.tobUnknown ? '' : p.tob || '')}" aria-describedby="err-tob"><p class="err" id="err-tob" role="alert"></p></div></div>
      <p class="muted" style="font-size:13px;margin-top:-8px">${esc(t('tobHint'))}</p>
      <div><button type="button" class="fs-unknown" id="noTob" aria-pressed="${!!p.tobUnknown}" style="width:100%">${esc(t('tobUnknown'))}</button><p class="hint fs-note" id="noTobNote" style="margin-top:6px"${p.tobUnknown ? '' : ' hidden'}>${esc(t('tobUnknownNote'))}</p></div>
      <div class="field"><label for="pob">${esc(t('pob'))}</label><input class="input" id="pob" autocomplete="off" placeholder="${esc(t('pobPh'))}" value="${esc(p.place?.label || '')}" aria-autocomplete="list" aria-controls="sugg"><div id="sugg" class="sugg" hidden role="listbox"></div>
        <span class="hint" id="pobHint">${p.place ? `<span class="picked">✓ ${esc(p.place.label)} · ${p.place.lat.toFixed(2)}, ${p.place.lon.toFixed(2)} · ${esc(p.place.tz)}</span>` : esc(t('pobHint'))}</span><p class="err" id="err-pob" role="alert"></p></div>
      ${CFG.years.length > 1 ? `<div class="field"><span style="font-size:13.5px;font-weight:600;color:var(--ink2)">${esc(t('year'))}</span><div class="chips">${CFG.years.map((y) => `<button type="button" class="chip" data-year="${y}" aria-pressed="${(p.year || CFG.defaultYear) === y}">${y}</button>`).join('')}</div></div>` : ''}
      <p class="err" id="birthErr" role="alert"></p>
    </form><div class="cta"><button class="btn" form="birthForm" type="submit">${esc(t('next'))}</button></div></section>`;
}

// One question per screen (variant "steps"): big selects instead of the phone's date/time pickers, a thin
// progress bar, and the Next button kept above the keyboard. Submits the same profile as the one-page form.
const FS_STEPS = 4;
function fsState() {
  if (!S.fs) {
    const p = S.profile || {}, [y, m, d] = (p.dob || '').split('-');
    S.fs = { d: d ? String(+d) : '', m: m ? String(+m) : '', y: y || '', ...(p.tobUnknown ? { tobUnknown: true } : tobParts(p.tob)) };
  }
  return S.fs;
}
const opt = (v, label, cur) => `<option value="${v}"${String(cur) === String(v) ? ' selected' : ''}>${esc(label)}</option>`;
function birthSteps() {
  const p = S.profile || {}, F = fsState();
  const n = S.fstep = Math.min(Math.max(S.fstep || 1, 1), FS_STEPS);
  const sel = (id, label, ph, opts) => `<label class="fs-sel"><span>${esc(label)}</span><select class="input" id="${id}"><option value="">${esc(ph)}</option>${opts}</select></label>`;
  const screens = {
    1: `<h2>${esc(t('sName'))}</h2><p class="muted">${esc(t('sNameSub'))}</p>
      <div class="field"><label for="name" class="sr">${esc(t('name'))}</label><input class="input big" id="name" name="name" autocomplete="name" autocapitalize="words" enterkeyhint="next" maxlength="60" placeholder="${esc(t('name'))}" value="${esc(p.name || '')}"></div>
      <div class="field"><span id="glabel" class="fs-lbl">${esc(t('gender'))}</span><div class="chips" role="group" aria-labelledby="glabel">${['female', 'male', 'other'].map((g) => `<button type="button" class="chip" data-gender="${g}" aria-pressed="${p.gender === g}">${esc(t(g))}</button>`).join('')}</div></div>`,
    2: `<h2>${esc(t('sDob'))}</h2><p class="muted">${esc(t('sDobSub'))}</p>
      <div class="fs-row3">${sel('fsD', t('day'), t('day'), Array.from({ length: 31 }, (_, i) => opt(i + 1, i + 1, F.d)).join(''))}
      ${sel('fsM', t('month'), t('month'), MONTHS[S.lang].map((mn, i) => opt(i + 1, mn, F.m)).join(''))}
      <label class="fs-sel"><span>${esc(t('yearSel'))}</span><select class="input" id="fsY">${yearOptions(F.y, t('yearSel'))}</select></label></div>`,
    3: `<h2>${esc(t('sTob'))}</h2><p class="muted">${esc(t('tobHint'))}</p>
      <div class="fs-row2">${sel('fsH', t('hour'), t('hour'), Array.from({ length: 12 }, (_, i) => opt(i + 1, i + 1, F.h)).join(''))}
      ${sel('fsMi', t('minute'), t('minute'), Array.from({ length: 60 }, (_, i) => opt(i, pad2(i), F.mi)).join(''))}</div>
      <div class="fs-ampm" role="group">${['am', 'pm'].map((a) => `<button type="button" class="chip" data-ap="${a}" aria-pressed="${F.ap === a && !F.tobUnknown}"><b>${t(a)[0]}</b><small>${esc(t(a)[1])}</small></button>`).join('')}</div>
      <button type="button" class="fs-unknown" id="fsUnknown" aria-pressed="${!!F.tobUnknown}">${F.tobUnknown ? '✓ ' : ''}${esc(t('tobUnknown'))}</button>
      <p class="hint fs-note">${esc(t('tobUnknownNote'))}</p>`,
    4: `<h2>${esc(t('sPob'))}</h2>
      <div class="field"><label for="pob" class="sr">${esc(t('pob'))}</label><input class="input big" id="pob" autocomplete="off" enterkeyhint="done" placeholder="${esc(t('pobPh'))}" value="${esc(p.place?.label || '')}" aria-autocomplete="list" aria-controls="sugg"><div id="sugg" class="sugg" hidden role="listbox"></div>
        <span class="hint" id="pobHint">${p.place ? `<span class="picked">✓ ${esc(p.place.label)} · ${p.place.lat.toFixed(2)}, ${p.place.lon.toFixed(2)} · ${esc(p.place.tz)}</span>` : esc(t('pobHint'))}</span></div>
      ${CFG.years.length > 1 ? `<div class="field"><span class="fs-lbl">${esc(t('year'))}</span><div class="chips">${CFG.years.map((y) => `<button type="button" class="chip" data-year="${y}" aria-pressed="${(p.year || CFG.defaultYear) === y}">${y}</button>`).join('')}</div></div>` : ''}`,
  };
  return `<section class="screen paper fs">${top('landing').replace('data-back="landing"', 'data-fback')}
    <div class="fs-prog" aria-label="${n} / ${FS_STEPS}"><div class="fs-bar"><i style="width:${(n / FS_STEPS) * 100}%"></i></div><span>${n}/${FS_STEPS}</span></div>
    <form class="content" id="birthForm" novalidate>${n === 1 ? mineBanner() + draftBar() : ''}
      ${n > 1 ? `<button type="button" class="linkbtn fs-backlink" data-fback>← ${esc(t('fsBack'))}</button>` : ''}
      ${screens[n]}
      <p class="err" id="birthErr" role="alert"></p>
    </form><div class="cta fs-cta"><button class="btn big" form="birthForm" type="submit">${esc(t('fsNext'))} →</button></div></section>`;
}

function questions() {
  const A = S.answers;
  const f0 = A.focus[0];
  const fu = f0 && QS.followUp[f0];
  return `<section class="screen paper">${top('birth')}${progress(2, 3)}
    <div class="content">
      <div><div class="kicker">2 / 3</div><h2>${esc(t('q1'))}</h2><p class="muted" style="margin-top:6px">${esc(t('q1sub'))}</p></div>
      <div class="tiles" role="group">${QS.focus.map((f) => `<button class="tile" data-focus="${f.key}" aria-pressed="${A.focus.includes(f.key)}"><span class="ic" aria-hidden="true">${ICON[f.icon] || '✦'}</span>${esc(tr(f.label))}</button>`).join('')}</div>
      ${fu ? `<div class="field"><h3>${esc(tr(fu.q))}</h3><div class="chips">${fu.options.map(([k, l]) => `<button class="chip" data-fu="${k}" aria-pressed="${A.followUp === k}">${esc(tr(l))}</button>`).join('')}</div></div>` : ''}
      <div class="field"><h3>${esc(t('q2'))}</h3><div class="chips">${QS.relationship.map((r) => `<button class="chip" data-rel="${r.key}" aria-pressed="${A.relationship === r.key}">${esc(tr(r.label))}</button>`).join('')}</div></div>
      <div class="field"><h3>${esc(t('q3'))}</h3><div class="chips">${QS.work.map((r) => `<button class="chip" data-work="${r.key}" aria-pressed="${A.work === r.key}">${esc(tr(r.label))}</button>`).join('')}</div></div>
      <div class="field"><label for="own"><h3 style="display:inline">${esc(t('q5'))}</h3></label><span class="hint">${esc(t('q5sub'))}</span><textarea class="input" id="own" rows="3" maxlength="280" placeholder="${esc(t('q5ph'))}">${esc(A.ownWords || '')}</textarea></div>
      <p class="err" id="qErr" role="alert"></p>
    </div><div class="cta"><button class="btn" id="qNext" ${A.focus.length ? '' : 'disabled'}>${esc(t('next'))}</button></div></section>`;
}
const ICON = { rings: '💍', heart: '❤', 'home-heart': '🏡', briefcase: '💼', coins: '🪙', shop: '🏪', family: '👪', leaf: '🌿', book: '📖', plane: '✈', lotus: '🪷' };

// A short, honest progress screen: every line shows a value that really was computed for this person.
function computing() {
  if (!S.preview || !S.profile?.place) return go('questions', { replace: true });
  const v3 = isV3(), all = t('calc')(S.profile, S.preview), lines = all;
  return `<section class="screen ${v3 ? 'v3' : 'dark'} gen"><div class="orbit" aria-hidden="true"></div><div><h2>${esc(t('calcTitle'))}</h2>${t('calcSub') ? `<p class="muted" style="margin-top:6px">${esc(t('calcSub'))}</p>` : ''}</div>
    <ul class="steps calc" aria-live="polite">${lines.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></section>`;
}
let calcTimer = null;
function runComputing() {
  clearTimeout(calcTimer);
  const items = [...app.querySelectorAll('.steps.calc li')];
  let i = 0;
  const tick = () => {
    if (S.step !== 'computing') return;
    items.forEach((li, j) => { li.className = j < i ? 'done' : j === i ? 'now' : ''; });
    if (i++ < items.length) calcTimer = setTimeout(tick, i === 1 ? 400 : 520 + Math.random() * 260);
    else calcTimer = setTimeout(() => S.step === 'computing' && go('preview', { replace: true }), 450);
  };
  tick();
}

function preview() {
  const P = S.preview;
  if (!P) return go('questions');
  const M = CFG.menu;
  S.cart ||= { pack: 'single', addons: [] };
  if (!M.packs.some((p) => p.key === S.cart.pack)) S.cart.pack = 'single';
  S.cart.addons = S.cart.addons.filter((k) => M.addons.some((a) => a.key === k));
  if (isV3() && P.v3) return G.preview(P, M);
  if (CFG.assign?.preview === 'v2' && P.v2) return previewV2(P, M);
  const X = (i) => 10 + i * (300 / 11), Y = (v) => 70 - ((v - 20) / 70) * 60;
  const pts = P.series.map((v, i) => `${X(i)},${Y(v)}`).join(' ');
  const peak = P.peak ?? P.series.indexOf(Math.max(...P.series));
  const lock = '<span class="redact" aria-hidden="true">██████</span> 🔒';
  const HOOK_ICON = { career: '💼', love: '💍', money: '🪙', business: '🏪', family: '👪', health: '🌿', learning: '📖', travel: '✈', spiritual: '🪷' };
  const hooks = (P.hooks || []).map((h) => `<button class="hook ${h.kind}" data-pay data-src="hook_${h.area}"><span class="hi" aria-hidden="true">${HOOK_ICON[h.area] || '✦'}</span>
    <span><b>${esc(t('hook')[h.kind](h.label, h.days))}</b><small>${esc(h.kind === 'good' ? t('hookWhen') : h.kind === 'caution' ? t('hookWhich') : t('hookMonth'))}: ${lock}</small></span></button>`).join('');
  const simple = M.packs.length === 1 && !M.addons.length;
  return `<section class="screen paper">${top('questions')}${progress(3, 3)}
    <div class="content">
      ${mineBanner()}<div><div class="kicker">3 / 3</div><h2>${esc(t('previewTitle'))}</h2><p class="muted" style="margin-top:6px;font-size:13px">${esc(t('basis')(S.profile))}</p></div>
      ${S.minor ? `<p class="muted">${esc(t('minorNote'))}</p>` : ''}
      <div class="card night"><div class="stats">
        <div class="stat"><span>${esc(t('lagna'))}</span><b>${esc(P.lagna)}</b></div><div class="stat"><span>${esc(t('moon'))}</span><b>${esc(P.moonSign)}</b></div><div class="stat"><span>${esc(t('star'))}</span><b>${esc(P.nakshatra)}</b></div></div>
        <div style="height:1px;background:rgba(214,168,79,.3);margin:14px 0"></div>
        <p class="hl-eyebrow">✨ ${esc(t('hlEyebrow'))}</p>
        <p class="hl-line">${esc(P.highlight ? t('hlDays')(P.highlight.days) : t('hlNone'))}</p>
        <p class="hl-when">${esc(t('hlWhen'))}: ${lock}</p>
        <svg viewBox="0 0 320 84" style="width:100%;margin-top:8px" role="img" aria-label="Monthly trend"><polyline points="${pts}" fill="none" stroke="#D6A84F" stroke-width="2" stroke-linejoin="round"/>${P.series.map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="3.5" fill="${SCALE(v)}"/>`).join('')}
          <circle cx="${X(peak)}" cy="${Y(P.series[peak])}" r="9" fill="none" stroke="#F1D9A0" stroke-width="1.5"/><text x="${X(peak)}" y="${Math.max(10, Y(P.series[peak]) - 13)}" text-anchor="middle" font-size="12" fill="#F1D9A0">★</text></svg>
        <p class="yr-score">${esc(t('yearScoreLbl'))} ${S.profile.year}: <b>${P.yearScore}</b>/100 · ${esc(P.band)} · ${esc(t('dasha'))}: ${esc(P.dasha.md)} / ${esc(P.dasha.ad)}</p>
        <p style="margin-top:8px;font-size:15px;color:#F5EEDC">${esc(P.teaser)}</p></div>
      ${hooks ? `<div><h3>${esc(t('hooksTitle'))}</h3><div class="hooks">${hooks}</div></div>` : ''}
      ${retryPanel()}${simple ? unlockCard(M) : paywall(M)}
      ${astroMini()}
      <div><h3>${esc(t('insideTitle'))}</h3><ul class="toc-list" style="margin-top:6px">${t('toc').map(([a, b]) => `<li><span>${esc(a)}</span><span>${esc(b)}</span></li>`).join('')}</ul></div>
      <p class="muted" style="font-size:13.5px;text-align:center">${esc(t('refundLine'))} · ${esc(t('redoLine'))} · <a href="/refund" target="_blank" rel="noopener">${S.lang === 'hi' ? 'रिफ़ंड नीति' : 'Refund policy'}</a></p>
      <div class="trust"><span>🔒 ${esc(t('securePay'))}</span><span>⚡ ${esc(t('instant'))}</span><span>🌐 ${esc(t('langNote'))}: ${S.lang === 'hi' ? 'हिंदी' : 'English'}</span></div>
      ${CFG.paymentsMode === 'mock' && !CFG.showcase ? `<p class="muted" style="text-align:center;font-size:12.5px">${esc(t('mockPay'))}</p>` : ''}
    </div><div class="cta"><p class="pay-trust">🔒 ${esc(t('payTrust'))}</p><button class="btn big" id="pay" data-pay data-src="sticky">${esc(t('unlock'))} · ${priceTag(M)}</button></div></section>`;
}
// Preview `v2` (experiment `preview`, ?pv=v2): opens on the visitor's own worry; the month names the report
// answers are locked chips (the server never sends them); two free insights; locked contents; trust block
// right above the sticky pay button. Every locked item opens the checkout.
const PV2 = {
  en: {
    title: (n) => `${n}, your 2027 chart is ready`, asked: 'You asked about', yourWords: 'In your words',
    focusLine: (a, y, chip) => `Your strongest time for ${esc(a)} in ${y} is in ${chip}`,
    why: (r, chip) => (r ? `Why: ${esc(r)} ${chip} · the full reason is in your report` : `Why, and what to do then: in your report ${chip}`),
    bestT: (y) => `Your best month of ${y}`, bestX: (a) => `${a.join(' and ')} are at their strongest together.`,
    hardT: 'The month that asks for most patience', hardX: (a) => `Go gently with ${a} that month. The dates and a remedy for it are in your report.`,
    freeT: 'Free for you, from your chart', insideT: (n) => `Inside your full report · ${n} pages`, pg: 'pages', pg1: 'page',
    oneTime: 'One-time payment · no auto-pay · GST included', pdf: 'Your PDF is ready in minutes', secure: 'Secure payment via Razorpay',
    tap: 'Tap to open',
  },
  hi: {
    title: (n) => `${n} जी, आपकी 2027 कुंडली तैयार है`, asked: 'आपने पूछा था', yourWords: 'आपके शब्दों में',
    focusLine: (a, y, chip) => `आपके ${esc(a)} के लिए ${y} का सबसे मज़बूत समय ${chip} में है`,
    why: (r, chip) => (r ? `क्यों: ${esc(r)} ${chip} · पूरा कारण आपकी रिपोर्ट में` : `क्यों, और तब क्या करें: आपकी रिपोर्ट में ${chip}`),
    bestT: (y) => `${y} का आपका सबसे अच्छा महीना`, bestX: (a) => `${a.join(' और ')}, दोनों एक साथ सबसे मज़बूत रहते हैं।`,
    hardT: 'सबसे ज़्यादा धैर्य माँगने वाला महीना', hardX: (a) => `उस महीने ${a} पर ध्यान दें। कौन-सी तारीखें, और उनका उपाय, आपकी रिपोर्ट में।`,
    freeT: 'आपकी कुंडली से, आपके लिए मुफ़्त', insideT: (n) => `पूरी रिपोर्ट में · ${n} पेज`, pg: 'पेज', pg1: 'पेज',
    oneTime: 'एक बार का भुगतान · कोई ऑटो-पे नहीं · GST शामिल', pdf: 'आपकी PDF कुछ ही मिनटों में तैयार', secure: 'Razorpay से सुरक्षित भुगतान',
    tap: 'खोलने के लिए टैप करें',
  },
};
function previewV2(P, M) {
  const L = PV2[S.lang] || PV2.en, V = P.v2, yr = S.profile.year, first = (S.profile.name || '').split(' ')[0];
  const chip = '<span class="lockchip" aria-label="locked"><i aria-hidden="true">●●●●●</i>🔒</span>';
  const own = (S.answers?.ownWords || '').trim();
  const months = V.months ? `<div class="pv2-months">
      <button class="pv2-month good" data-locked="best_month" data-src="locked_best_month"><span class="pv2-mt">✦ ${esc(L.bestT(yr))}</span>${chip}<small>${esc(L.bestX(V.months.best.areas))}</small></button>
      <button class="pv2-month care" data-locked="hard_month" data-src="locked_hard_month"><span class="pv2-mt">◐ ${esc(L.hardT)}</span>${chip}<small>${esc(L.hardX(V.months.hard.area))}</small></button></div>` : '';
  const simple = M.packs.length === 1 && !M.addons.length;
  return `<section class="screen paper pv2">${top('questions')}${progress(3, 3)}
    <div class="content">
      ${mineBanner()}<div><div class="kicker">3 / 3</div><h2>${esc(L.title(first))}</h2><p class="muted" style="margin-top:6px;font-size:13px">${esc(t('basis')(S.profile))}</p></div>
      ${S.minor ? `<p class="muted">${esc(t('minorNote'))}</p>` : ''}
      <button class="card night pv2-focus" data-locked="focus_month" data-src="locked_focus_month">
        <span class="hl-eyebrow">${esc(L.asked)}: ${esc(V.focus.ask || V.focus.label)}</span>
        ${own ? `<span class="pv2-own">${esc(L.yourWords)}: “${esc(own)}”</span>` : ''}
        <span class="pv2-line">${L.focusLine(V.focus.label, yr, chip)}</span>
        <span class="pv2-why">${L.why(V.focus.reason, '<span class="redact" aria-hidden="true">██████</span>')}</span>
        <span class="pv2-tap">${esc(L.tap)} →</span></button>
      ${months}
      <div class="card"><div class="stats"><div class="stat"><span>${esc(t('lagna'))}</span><b>${esc(P.lagna)}</b></div><div class="stat"><span>${esc(t('moon'))}</span><b>${esc(P.moonSign)}</b></div><div class="stat"><span>${esc(t('star'))}</span><b>${esc(P.nakshatra)}</b></div></div></div>
      <div class="pv2-free"><h3>${esc(L.freeT)}</h3>${V.free.map((f) => `<div class="card"><b>${esc(f.title)}</b><p>${esc(f.text)}</p></div>`).join('')}</div>
      <div><h3>${esc(L.insideT(V.pages))}</h3><ul class="toc-list pv2-toc">${V.toc.map((x, i) => `<li><button data-locked="toc" data-src="locked_toc_${i}"><span>🔒 ${esc(x.title)}</span><span>${esc(x.pages)} ${esc(x.pages === 1 ? L.pg1 : L.pg)}</span></button></li>`).join('')}</ul></div>
      ${retryPanel()}${simple ? '' : paywall(M)}
      <div class="pv2-trust">${astroMini()}<ul><li>✓ ${esc(L.oneTime)}</li><li>✓ ${esc(L.pdf)}</li><li>✓ ${esc(L.secure)}</li><li>✓ ${esc(t('refundLine'))}</li><li>✓ ${esc(t('redoLine'))} · <a href="/refund" target="_blank" rel="noopener">${S.lang === 'hi' ? 'नीति' : 'policy'}</a></li></ul></div>
      ${M.testPrice ? `<p class="testprice">TEST PRICE: live payment of ${money(M.base)}. Refund from the Razorpay dashboard.</p>` : ''}
      ${CFG.paymentsMode === 'mock' && !CFG.showcase ? `<p class="muted" style="text-align:center;font-size:12.5px">${esc(t('mockPay'))}</p>` : ''}
    </div><div class="cta"><p class="pay-trust">🔒 ${esc(t('payTrust'))}</p><button class="btn big" id="pay" data-pay data-src="sticky">${esc(t('unlock'))} · ${priceTag(M)}</button></div></section>`;
}

// Scroll depth on the preview (both variants), each of 25/50/75/100 once per chart.
const scrollSeen = {};
function trackPreviewScroll() {
  if (S.step !== 'preview') return;
  const doc = document.documentElement, seen = (scrollSeen[S.profileId] ||= new Set());
  const depth = ((window.scrollY + window.innerHeight) / Math.max(1, doc.scrollHeight)) * 100;
  for (const d of [25, 50, 75, 100]) if (depth >= (d === 100 ? 98 : d) && !seen.has(d)) { seen.add(d); vp('preview_scroll', { depth: d, pv: CFG.assign?.preview }); }
}
window.addEventListener('scroll', trackPreviewScroll, { passive: true });

// Price with the launch offer: regular price struck through, only when the server sends one.
const priceTag = (M) => `${M.regular && S.cart.pack === 'single' && !S.cart.addons.length ? `<s>${money(M.regular)}</s> ` : ''}${money(cartTotal())}`;
// One big tappable card that opens Razorpay straight away (no plan page in between).
function unlockCard(M) {
  const test = M.testPrice ? `<p class="testprice">TEST PRICE: live payment of ${money(M.base)}. Refund from the Razorpay dashboard.</p>` : '';
  return `${test}<button class="unlock" data-pay data-src="unlock_card"><span class="u-top">${M.regular ? `<span class="offer">${esc(t('offer'))}</span>` : ''}<span class="u-price">${priceTag(M)}</span></span>
    <span class="u-title">🔓 ${esc(t('unlock'))} →</span><span class="u-sub">${esc(t('unlockSub'))}</span>
    <span class="u-fine">${S.lang === 'hi' ? 'कीमत में GST शामिल · एक बार का भुगतान, कोई ऑटो-पे नहीं' : 'Price includes GST · one-time payment, no auto-pay'}</span></button>`;
}

// The astrologer who validated the method, next to the price (from src/content/proof.js via /api/config).
function astroMini() {
  const A = CFG.astrologer; if (!A) return '';
  const name = tr(A.name), title = tr(A.title);
  return `<div class="astro-mini${A.placeholder ? ' ph' : ''}">${A.photo ? `<img src="${esc(A.photo)}" alt="" width="48" height="48">` : `<span class="mono" aria-hidden="true">${S.lang === 'hi' ? 'ज्यो' : 'Jy'}</span>`}
    <div><b>✓ ${esc(t('astroBy')(name))}</b><span>${esc(title)}</span></div>${A.placeholder ? '<i class="ph-tag">DEMO</i>' : ''}</div>`;
}

const vp = (name, props, opts) => window.vpTrack?.event(name, props, opts);
// Keyboard height (visual viewport vs window), so the step form's Next button can sit right above the keyboard
// on browsers that overlay it instead of resizing the page (Chrome on Android since v108, iOS Safari).
if (window.visualViewport) {
  const vv = window.visualViewport, fit = () => document.documentElement.style.setProperty('--kb', `${Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop))}px`);
  vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit();
}
function cartTotal() {
  const M = CFG.menu, pk = M.packs.find((p) => p.key === S.cart.pack) || M.packs[0];
  return pk.amount + S.cart.addons.reduce((s, k) => s + (M.addons.find((a) => a.key === k)?.amount || 0), 0);
}
// The paywall layout comes from the visitor's checkout variant: single, bumps (add-ons) or tiers (packs).
function paywall(M, compact = false) { // compact: only the choices; the guided preview states the report and price itself
  const hi = S.lang === 'hi';
  const packs = M.packs.length > 1
    ? `<h3>${hi ? 'अपना विकल्प चुनें' : 'Choose your option'}</h3>${M.packs.map((p) => `<button class="plan" data-pack="${p.key}" aria-pressed="${S.cart.pack === p.key}"><div><b>${esc(tr(p.name))}</b>${p.reports > 1 ? `<span class="badge">${hi ? 'परिवार के लिए' : 'For the family'}</span>` : ''}<small>${esc(tr(p.blurb))}</small></div><div class="price">${money(p.amount)}<small style="text-align:right">${esc(t('oneTime'))}</small></div></button>`).join('')}`
    : compact ? '' : `<div class="plan" aria-pressed="true" style="cursor:default"><div><b>${hi ? 'आपकी पूरी वर्षफल 2027 रिपोर्ट' : 'Your full Varshphal 2027 report'}</b><small>${hi ? '60+ पेज · PDF · कुछ ही मिनटों में' : '60+ pages · PDF · ready in minutes'}</small></div><div class="price">${money(M.packs[0].amount)}<small style="text-align:right">${esc(t('oneTime'))}</small></div></div>`;
  const addons = M.addons.length ? `<h3 style="margin-top:6px">${hi ? 'साथ में जोड़ें (वैकल्पिक)' : 'Add to your order (optional)'}</h3>${M.addons.map((a) => `<label class="addon"><input type="checkbox" data-addon="${a.key}" ${S.cart.addons.includes(a.key) ? 'checked' : ''}><span><b>${esc(a.key === 'both_langs' ? (hi ? 'अंग्रेज़ी में भी' : 'Also in Hindi') : tr(a.name))} · +${money(a.amount)}</b><small>${esc(tr(a.blurb))}</small></span></label>`).join('')}` : '';
  const test = M.testPrice ? `<p style="margin:0;padding:6px 10px;border-radius:8px;background:#fde68a;color:#422006;font-size:13px">TEST PRICE: live payment of ${money(M.base)} per item. Refund from the Razorpay dashboard.</p>` : '';
  return `<div style="display:flex;flex-direction:column;gap:10px">${compact ? '' : test}${packs}${addons}${compact ? '' : `<p class="muted" style="font-size:13px;margin:0">${hi ? 'कीमत में GST शामिल · एक बार का भुगतान, कोई ऑटो-पे नहीं' : 'Price includes GST · one-time payment, no auto-pay'}</p>`}</div>`;
}

function crisis() {
  const C = S.crisis;
  return `<section class="screen paper">${top('questions')}<div class="content"><div class="crisis"><h2>${esc(C.title)}</h2><p>${esc(C.body)}</p><a href="tel:14416">${esc(C.line)}</a><p class="muted">${esc(C.emergency)}</p></div>
    <button class="btn ghost" data-go="questions">${S.lang === 'hi' ? 'वापस जाएँ' : 'Go back'}</button></div></section>`;
}

function generating() {
  const st = S.genStatus || 'queued';
  const idx = { queued: 0, computing: 2, rendering: 4, ready: 5 }[st] ?? 0;
  return `<section class="screen ${isV3() ? 'v3' : 'dark'} gen"><div class="orbit" aria-hidden="true"></div><h2>${esc(t('genTitle'))}</h2>
    <ul class="steps">${t('genSteps').map((s, i) => `<li class="${i < idx ? 'done' : i === idx ? 'now' : ''}">${esc(s)}</li>`).join('')}</ul>
    ${st === 'failed' ? `<p style="color:#F0B48A">${esc(t('failed'))}</p><button class="btn gold" id="retry" style="max-width:320px">${esc(t('retry'))}</button>` : keepCard()}</section>`;
}

function report() {
  const R = S.report;
  if (!R) return go('generating');
  const s = R.summary;
  return `<section class="screen ${isV3() ? 'v3' : 'paper'}">${top()}<div class="content">
    <div class="card night" style="text-align:center;display:flex;flex-direction:column;gap:8px;align-items:center">${isV3() ? `<h2>${esc(s.name)}</h2><p>${esc(t('readyTitle'))}</p>` : `<div class="kicker" style="color:#D6A84F">${esc(t('readyTitle'))}</div><h2 style="color:#FFF6E2">${esc(s.name)}</h2>`}
      <div style="font-family:var(--display);font-size:64px;color:#F1D9A0;line-height:1">${s.overall}</div><div>${esc(s.band)} · ${s.year}</div>
      <div class="stats" style="width:100%;margin-top:8px"><div class="stat"><span>${esc(t('lagna'))}</span><b>${esc(s.chart.lagna)}</b></div><div class="stat"><span>${esc(t('moon'))}</span><b>${esc(s.chart.moon)}</b></div><div class="stat"><span>${esc(t('star'))}</span><b>${esc(s.chart.nakshatra)}</b></div></div></div>
    <a class="btn" style="display:grid;place-items:center;text-decoration:none" href="/api/reports/${R.id}/pdf?dl=1">⬇ ${esc(t('download'))} · ${R.page_count} ${S.lang === 'hi' ? 'पृष्ठ' : 'pages'}</a>
    <a class="btn ghost" style="display:grid;place-items:center;text-decoration:none" href="/api/reports/${R.id}/pdf" target="_blank" rel="noopener">${esc(t('open'))}</a>
    ${keepCard()}<div id="leftSlot">${leftCard()}</div>
    ${R.sibling ? (R.sibling.status === 'ready' ? `<a class="btn ghost" data-pdf style="display:grid;place-items:center;text-decoration:none" href="/api/reports/${R.sibling.id}/pdf" target="_blank" rel="noopener">${R.sibling.lang === 'hi' ? 'हिंदी में खोलें' : 'Open in English'}</a>` : `<p class="muted" style="text-align:center">${S.lang === 'hi' ? 'दूसरी भाषा वाली रिपोर्ट बन रही है, यहीं दिखेगी…' : 'Your second-language report is being made and will appear here…'}</p>`) : ''}
    <p>${esc(s.summary)}</p>
    <div class="card"><h3 style="margin-bottom:10px">${esc(t('areas'))}</h3><div style="display:flex;flex-direction:column;gap:8px">${s.areas.map((a) => `<div class="arow ${a.focus ? 'focus' : ''}"><span class="n">${esc(a.label)}</span><span class="bar"><i style="width:${a.score}%;background:${SCALE(a.score)}"></i></span><span class="s">${a.score}</span></div>`).join('')}</div></div>
    <div><h3 style="margin-bottom:10px">${esc(t('monthByMonth'))}</h3><div class="months">${s.months.map((m) => `<div class="month"><div class="kicker">${esc(m.label)}</div><div class="sc" style="color:${SCALE(m.overall)}">${m.overall}</div><div style="font-weight:600">${esc(m.band)}</div><p class="muted" style="font-size:14px">${esc(m.headline)}</p></div>`).join('')}</div></div>
    ${s.good.length ? `<div><h3 style="margin-bottom:10px">${esc(t('bestWindows'))}</h3>${s.good.map((g) => `<div class="tl">${esc(g)}</div>`).join('')}</div>` : ''}
    ${s.caution.length ? `<div><h3 style="margin-bottom:10px">${esc(t('careful'))}</h3>${s.caution.map((g) => `<div class="tl warn">${esc(g)}</div>`).join('')}</div>` : ''}
    ${rateCard(R)}
    <button class="btn ghost" id="newReport">${esc(t('newReport'))}</button></div></section>`;
}

// The buyer's way back to a paid report: a private link to keep, since the in-app browser they paid in is easily
// closed and shares no cookies with the phone's own browser. WhatsApp opens with the message ready; they send it.
function keepCard() {
  if (S.link?.id !== S.reportId) return '<div id="keepSlot"></div>';
  const url = location.origin + S.link.path;
  return `<div id="keepSlot"><div class="card keep"><h3>${esc(t('keepTitle'))}</h3><p>${esc(t('keepSub'))}</p><a class="btn wa" id="keepWa" href="https://wa.me/?text=${encodeURIComponent(`${t('keepMsg')} ${url}`)}" target="_blank" rel="noopener">${esc(t('keepWa'))}</a><button type="button" class="linkbtn" id="keepCopy">${esc(t('keepCopy'))}</button></div></div>`;
}
function bindKeep() {
  $('#keepWa')?.addEventListener('click', () => vp('report_link', { how: 'whatsapp' }));
  $('#keepCopy')?.addEventListener('click', async (e) => {
    const url = location.origin + S.link.path;
    try { await navigator.clipboard.writeText(url); e.target.textContent = t('keepCopied'); } catch { window.prompt(t('keepCopy'), url); }
    vp('report_link', { how: 'copy' });
  });
}
async function loadLink() {
  if (!S.reportId || S.link?.id === S.reportId) return;
  const id = S.reportId, r = await api(`/api/reports/${id}/link`).catch(() => null);
  if (!r || id !== S.reportId) return;
  S.link = { id, path: r.path }; save();
  const slot = $('#keepSlot'); if (slot) { slot.outerHTML = keepCard(); bindKeep(); }
}

// A paid report not used yet (the "report for someone else" add-on): say so near the top, one big button.
function leftCard() {
  const n = ME?.entitlement?.reportsLeft || 0;
  if (n < 1) return '';
  const hi = S.lang === 'hi';
  const head = hi ? `आपकी ${n} और रिपोर्ट बाकी है, भुगतान हो चुका है` : `You have ${n} more report${n > 1 ? 's' : ''} left, already paid`;
  const sub = hi ? 'परिवार के किसी सदस्य या दोस्त की जन्म जानकारी डालें, उनकी रिपोर्ट मुफ़्त बनेगी।' : 'Enter a family member\'s or friend\'s birth details. Their report is free.';
  return `<div class="card left-card"><b>🎁 ${esc(head)}</b><p class="muted" style="margin:6px 0 10px;font-size:14px">${esc(sub)}</p><button class="btn big" data-new-report>${esc(t('newReport'))} →</button></div>`;
}

// Review prompt: real buyers only (the server checks the report is theirs and ready).
function rateCard(R) {
  S.reviews ||= {};
  const mine = S.reviews[R.id];
  if (mine?.sent && !mine.editing) return `<div class="card rate"><p style="margin:0">${'★'.repeat(mine.rating)}${'☆'.repeat(5 - mine.rating)} · ${esc(t('rateThanks'))}</p><button class="linkbtn" id="rateEdit">${esc(t('rateEdit'))}</button></div>`;
  const r = mine?.rating || 0, first = (R.summary?.name || S.profile?.name || '').split(' ')[0], city = (S.profile?.place?.label || '').split(',')[0];
  return `<div class="card rate"><h3>${esc(t('rateTitle'))}</h3><p class="muted" style="font-size:14px;margin-top:4px">${esc(t('rateSub'))}</p>
    <div class="starpick" role="radiogroup" aria-label="${esc(t('rateTitle'))}">${[1, 2, 3, 4, 5].map((n) => `<button type="button" role="radio" aria-checked="${n === r}" aria-label="${n}/5" data-star="${n}" class="${n <= r ? 'on' : ''}">★</button>`).join('')}</div>
    ${r ? `<div class="field"><label for="rvText">${esc(t('rateText'))}</label><textarea class="input" id="rvText" rows="3" maxlength="600">${esc(mine?.text || '')}</textarea></div>
    <div class="row2"><div class="field"><label for="rvName">${esc(t('rateName'))}</label><input class="input" id="rvName" maxlength="40" value="${esc(mine?.name ?? first)}"></div><div class="field"><label for="rvCity">${esc(t('rateCity'))}</label><input class="input" id="rvCity" maxlength="40" value="${esc(mine?.city ?? city)}"></div></div>
    <label class="consent"><input type="checkbox" id="rvConsent" ${mine?.consent ? 'checked' : ''}> ${esc(t('rateConsent'))}</label>
    <button class="btn" id="rvSend">${esc(t('rateSend'))}</button>` : ''}</div>`;
}

const SCREENS = { landing, birth, questions, computing, preview, crisis, generating, report };
function render() {
  document.documentElement.lang = S.lang;
  if (['questions', 'preview', 'generating', 'report'].includes(S.step)) S.lastStep = S.step;
  app.innerHTML = (SCREENS[S.step] || landing)();
  sky();
  bind();
}
// The new funnel's sky stays put behind the screens (sky.css): each step lifts the dawn clouds a little, so
// going back visibly goes back.
function sky() {
  let el = $('.sky');
  if (!app.querySelector('.v3')) return el?.remove();
  if (!el) { document.body.insertAdjacentHTML('afterbegin', '<div class="sky" aria-hidden="true"><i></i></div>'); el = $('.sky'); el.offsetWidth; }
  const at = S.step === 'birth' ? S.fstep || 1 : { questions: 6, computing: 7, preview: 8, generating: 9, report: 10 }[S.step] || 0;
  el.style.setProperty('--dawn', Math.min(1, at / 7)); el.dataset.step = S.step;
  $('meta[name="theme-color"]').content = '#120C32';
}
// A new screen arrives from the side it lies on: forward from the right, back from the left; results rise. Only on
// navigation, never when a screen is redrawn in place. The screen is usable from its first frame.
function arrive(dir = 1) {
  if (!app.querySelector('.v3') || !app.animate) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, easing = 'cubic-bezier(.16, 1, .3, 1)', side = S.step === 'birth' ? `translateX(${dir * 32}px)` : 'translateY(18px)';
  [...app.querySelectorAll('.v3 .content > *, .v3.gen > *')].slice(0, 6).forEach((el, i) => el.animate(still ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: side }, { opacity: 1, transform: 'none' }], { duration: still ? 160 : 320, delay: still ? 0 : i * 30, easing, fill: 'backwards' }));
  if (!still) $('.g-art')?.animate([{ transform: 'scale(1.35) rotate(-14deg)', opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 1200, delay: 120, easing, fill: 'backwards' });
}

// ---------- Behaviour ----------
let placeTimer = null;
// Birth form diagnostics: one field_focus / field_done per field per page view; every validation error.
const FT = { viewed: false, focus: new Set(), done: new Set(), step: 0 };
const fm = () => (['steps', 'guided'].includes(CFG.assign?.form) ? CFG.assign.form : 'single');
const isV3 = () => CFG?.assign?.preview === 'v3';
function fieldEv(kind, field, extra = {}) {
  if (kind !== 'field_error') { const seen = kind === 'field_focus' ? FT.focus : FT.done; if (seen.has(field)) return; seen.add(field); }
  vp(kind, { field, fm: fm(), ...extra });
}
function fieldOf(el) {
  if (['name', 'dob', 'tob', 'pob'].includes(el.id)) return el.id;
  if (/^fs[DMY]$/.test(el.id)) return 'dob';
  if (['fsH', 'fsMi', 'fsUnknown', 'noTob'].includes(el.id) || el.dataset.ap) return 'tob';
  if (el.dataset.gender) return 'gender';
  if (el.dataset.year) return 'year';
  return null;
}

// Place search, shared by every birth form. Our own city list answers at once; the full search (towns, villages,
// abroad) replaces it when it arrives. Searching, nothing found and no connection each say so.
let placeSeq = 0;
function bindPlace(onPick) {
  const pob = $('#pob'), sugg = $('#sugg'), hint = $('#pobHint');
  const say = (text) => { hint.textContent = text; };
  const close = () => { sugg.hidden = true; pob.setAttribute('aria-expanded', 'false'); };
  const show = (list) => {
    sugg.innerHTML = list.map((p, i) => `<button type="button" role="option" data-i="${i}">${esc(p.name)}${p.aka ? ` <em>(${esc(t('pobAka'))} ${esc(p.aka)})</em>` : ''}<small>${esc([p.admin1, p.country].filter(Boolean).join(', '))}</small></button>`).join('');
    sugg.hidden = !list.length; pob.setAttribute('aria-expanded', String(!!list.length));
    sugg.querySelectorAll('button').forEach((b) => b.onclick = () => {
      const p = list[+b.dataset.i]; placeSeq++; clearTimeout(placeTimer);
      S.profile.place = p; save(); pob.value = p.label; close(); clearErr('pob');
      hint.innerHTML = `<span class="picked">✓ ${esc(p.label)}</span>`; fieldEv('field_done', 'pob'); onPick?.(p);
    });
  };
  pob.onfocus = () => setTimeout(() => pob.isConnected && !pob.closest('.v3') && pob.scrollIntoView({ block: 'start', behavior: 'smooth' }), 250); // room for the list above the keyboard
  pob.oninput = () => {
    S.profile.place = null; save(); clearErr('pob'); clearTimeout(placeTimer);
    const text = pob.value.trim(), seq = ++placeSeq;
    if (text.length < 2) { close(); return say(t('pobHint')); }
    placeTimer = setTimeout(async () => {
      const ask = (quick) => api(`/api/places?q=${encodeURIComponent(text)}&lang=${S.lang}${quick ? '&quick=1' : ''}`);
      say(t('pobWait')); let settled = false;
      ask(true).then((l) => { if (seq === placeSeq && !settled && l.length && sugg.isConnected) { show(l); say(t('pobHint')); } }).catch(() => {});
      try {
        const list = await ask(false); settled = true;
        if (seq !== placeSeq || !sugg.isConnected) return;
        show(list); say(t(list.length ? 'pobHint' : 'pobNone'));
        if (!list.length) fieldEv('field_error', 'pob', { code: 'no_results' });
      } catch { if (seq === placeSeq && sugg.isConnected && sugg.hidden) { say(t('pobFail')); fieldEv('field_error', 'pob', { code: 'network' }); } }
    }, 200);
  };
}
// One-page form: each error sits under its own field; the first one is scrolled into view, clear of the fixed button.
function clearErr(id) { const e = $(`#err-${id}`); if (e) e.textContent = ''; $(`#${id}`)?.removeAttribute('aria-invalid'); }
function showErrs(list) {
  for (const [id, msg, code] of list) { $(`#err-${id}`).textContent = msg; $(`#${id}`).setAttribute('aria-invalid', 'true'); fieldEv('field_error', id, { code }); }
  const first = $(`#${list[0][0]}`); first.focus({ preventScroll: true }); first.closest('.field').scrollIntoView({ block: 'center', behavior: 'smooth' });
}

// Sends the finished birth details (both forms) and moves on to the questions.
async function submitProfile(err) {
  try {
    const r = await api('/api/profiles', { method: 'POST', body: S.profile }); S.profileId = r.profileId; S.preview = null; save(); vp('details_submitted', { lang: S.lang });
    if (r.reportId) return openReport(r.reportId); // same details as a report already paid for
    go('questions');
  }
  catch (x) { err.textContent = x.status ? x.message : t('eNet'); err.scrollIntoView({ block: 'center' }); fieldEv('field_error', 'server', { code: String(x.status || 'network') }); }
}

// Saves the answers and moves to the preview (or to the crisis screen, which never shows a price).
async function saveAnswers() {
  const A = S.answers, r = await api(`/api/profiles/${S.profileId}/answers`, { method: 'POST', body: A });
  if (r.crisis) { S.crisis = r.crisis; save(); return go('crisis'); }
  S.preview = r.preview; S.minor = r.minor; save(); vp('questions_done', { focus: A.focus.join(',') }); go('computing');
}

// Step form: each Next validates its own screen; the last one submits.
function goStep(n, { push = true } = {}) {
  const dir = n < S.fstep ? -1 : 1;
  S.fstep = n; save();
  history[push ? 'pushState' : 'replaceState']({ step: 'birth', fs: n, prev: push || !!history.state?.prev }, '', location.pathname);
  render(); window.scrollTo(0, 0); arrive(dir);
  if (!S.profile.place) $('#pob')?.focus(); // opens the keyboard straight away, saving a tap
}
function bindSteps(form) {
  const F = fsState(), n = S.fstep, err = $('#birthErr');
  if (FT.step !== n) { FT.step = n; vp('step_view', { step: n, fm: 'steps' }); }
  const fail = (field, code, key) => { err.textContent = t(key); fieldEv('field_error', field, { code }); };
  app.querySelectorAll('[data-fback]').forEach((b) => b.onclick = () => {
    if (n <= 1) return go('landing');
    if (history.state?.fs === n) history.back(); else goStep(n - 1, { push: false });
  });
  const name = $('#name');
  if (name) name.oninput = () => { S.profile.name = name.value; save(); err.textContent = ''; };
  for (const [id, k] of [['fsD', 'd'], ['fsM', 'm'], ['fsY', 'y'], ['fsH', 'h'], ['fsMi', 'mi']]) {
    const el = $('#' + id); if (!el) continue;
    el.onchange = () => { F[k] = el.value; if (['h', 'mi'].includes(k)) F.tobUnknown = false; save(); err.textContent = ''; };
  }
  app.querySelectorAll('[data-ap]').forEach((b) => b.onclick = () => { F.ap = b.dataset.ap; F.tobUnknown = false; save(); err.textContent = ''; app.querySelectorAll('[data-ap]').forEach((x) => x.setAttribute('aria-pressed', x === b)); const u = $('#fsUnknown'); u.setAttribute('aria-pressed', 'false'); u.textContent = t('tobUnknown'); });
  const next = async () => {
    err.textContent = '';
    if (n === 1) {
      S.profile.name = name.value.trim();
      if (S.profile.name.length < 2) return fail('name', 'short', 'eName');
      fieldEv('field_done', 'name');
    } else if (n === 2) {
      const d = dobFrom(F.d, F.m, F.y);
      if (d.error) return fail('dob', d.error, { missing: 'eDobMissing', invalid: 'eDobInvalid', future: 'eDobFuture' }[d.error]);
      fieldEv('field_done', 'dob');
    } else if (n === 3) {
      const tb = tobFrom(F.h, F.mi, F.ap, F.tobUnknown);
      if (tb.error) return fail('tob', tb.error, 'eTob');
      fieldEv('field_done', 'tob', F.tobUnknown ? { unknown: 1 } : {});
    } else {
      if (!S.profile.place) return fail('pob', 'not_picked', 'ePob');
      S.profile = stepsProfile({ ...S.profile, lang: S.lang, year: S.profile.year || CFG.defaultYear }, { name: S.profile.name, ...F });
      save();
      const btn = app.querySelector('.fs-cta .btn'); btn.disabled = true;
      await submitProfile(err);
      if (S.step === 'birth') btn.disabled = false;
      return;
    }
    S.profile = stepsProfile(S.profile, { name: S.profile.name, ...F }); save(); // keep partial answers on the profile
    goStep(n + 1);
  };
  form.onsubmit = (e) => { e.preventDefault(); next(); };
  $('#fsUnknown')?.addEventListener('click', () => { F.tobUnknown = true; save(); next(); });
}

function bind() {
  app.querySelectorAll('[data-lang]').forEach((b) => b.onclick = () => { S.lang = b.dataset.lang; save(); if (S.step === 'preview' && S.profile) { S.profile.lang = S.lang; refreshPreviewLang(); } render(); });
  app.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => go(b.dataset.go));
  app.querySelectorAll('[data-back]').forEach((b) => b.onclick = () => go(b.dataset.back));
  app.querySelectorAll('[data-open-report]').forEach((b) => b.onclick = () => { vp('resume_report', { from: S.step }); openReport(b.dataset.openReport); });
  if (S.step === 'computing') runComputing();

  if (S.step === 'birth') {
    S.profile ||= {};
    const form = $('#birthForm');
    if (!FT.viewed) { FT.viewed = true; vp('details_view', { fm: fm(), lang: S.lang }); }
    // Which field the visitor touches first and which ones they finish, once each per page view.
    const touch = (e) => { const el = e.target.closest?.('input,select,button'); const f = el && fieldOf(el); if (f) fieldEv('field_focus', f); };
    form.addEventListener('focusin', touch); form.addEventListener('pointerdown', touch);
    app.querySelectorAll('[data-gender]').forEach((b) => b.onclick = () => { S.profile.gender = b.dataset.gender; save(); app.querySelectorAll('[data-gender]').forEach((x) => x.setAttribute('aria-pressed', x === b)); fieldEv('field_done', 'gender'); });
    app.querySelectorAll('[data-year]').forEach((b) => b.onclick = () => { S.profile.year = +b.dataset.year; save(); app.querySelectorAll('[data-year]').forEach((x) => x.setAttribute('aria-pressed', x === b)); fieldEv('field_done', 'year'); });
    form.addEventListener('input', () => { if (!S.detailsStarted) { S.detailsStarted = true; save(); vp('details_started', {}); } }, { once: true });
    $('#clearDraft')?.addEventListener('click', () => { S.profile = { year: CFG.defaultYear }; S.fs = null; S.moon = null; S.draft = false; S.fstep = 1; save(); render(); });
    if ($('#pob') && fm() !== 'guided') bindPlace();
    if (fm() === 'guided') { if (FT.step !== S.fstep) { FT.step = S.fstep; vp('step_view', { step: S.fstep, fm: 'guided' }); } G.bindForm(form, goStep); }
    else if (fm() === 'steps') bindSteps(form);
    else {
      // Kept as they are typed, so a reload or a trip to another app loses nothing.
      const keep = (id, k = id) => { const x = $('#' + id); x.addEventListener('input', () => { S.profile[k] = x.value; if (id === 'tob' && x.value) setUnknown(false); clearErr(id); save(); }); x.addEventListener('change', () => { if (id === 'name' ? x.value.trim().length >= 2 : x.value) fieldEv('field_done', id); }); };
      const setUnknown = (on) => { if (on) { S.profile.tobUnknown = true; S.profile.tob = ''; $('#tob').value = ''; clearErr('tob'); } else delete S.profile.tobUnknown; $('#noTob').setAttribute('aria-pressed', String(on)); $('#noTobNote').hidden = !on; save(); };
      ['name', 'dob', 'tob'].forEach((id) => keep(id));
      $('#noTob').onclick = () => { setUnknown(!S.profile.tobUnknown); if (S.profile.tobUnknown) fieldEv('field_done', 'tob', { unknown: 1 }); };
      form.onsubmit = async (e) => {
        e.preventDefault();
        Object.assign(S.profile, { name: $('#name').value.trim(), dob: $('#dob').value, tob: S.profile.tobUnknown ? '12:00' : $('#tob').value, lang: S.lang, year: S.profile.year || CFG.defaultYear }); save();
        const err = $('#birthErr'), p = S.profile, today = new Date().toISOString().slice(0, 10); err.textContent = '';
        ['name', 'dob', 'tob', 'pob'].forEach(clearErr);
        const errs = [p.name.length < 2 && ['name', t('eName'), 'short'], !p.dob ? ['dob', t('eDobMissing'), 'missing'] : p.dob > today && ['dob', t('eDobFuture'), 'future'], !p.tob && ['tob', S.lang === 'hi' ? 'समय भरें, या नीचे "मुझे जन्म समय नहीं पता" दबाएँ।' : 'Enter the time, or tap "I don\'t know my birth time" below.', 'missing'], !p.place && ['pob', t('ePob'), 'not_picked']].filter(Boolean);
        if (errs.length) return showErrs(errs);
        submitProfile(err);
      };
    }
  }

  if (S.step === 'questions') {
    const A = S.answers;
    app.querySelectorAll('[data-focus]').forEach((b) => b.onclick = () => {
      const k = b.dataset.focus;
      if (A.focus.includes(k)) A.focus = A.focus.filter((x) => x !== k);
      else { A.focus.push(k); if (A.focus.length > 2) A.focus.shift(); }
      if (!A.focus.length || QS.followUp[A.focus[0]]?.options.every(([o]) => o !== A.followUp)) A.followUp = '';
      A.ownWords = $('#own').value; save(); render();
    });
    const pick = (attr, key) => app.querySelectorAll(`[data-${attr}]`).forEach((b) => b.onclick = () => { A[key] = b.dataset[attr]; save(); app.querySelectorAll(`[data-${attr}]`).forEach((x) => x.setAttribute('aria-pressed', x === b)); });
    pick('fu', 'followUp'); pick('rel', 'relationship'); pick('work', 'work');
    $('#qNext').onclick = async () => {
      A.ownWords = $('#own').value.trim(); save();
      $('#qNext').disabled = true;
      try {
        await saveAnswers();
      } catch (x) { $('#qErr').textContent = x.message; $('#qNext').disabled = false; if (x.status === 404) go('birth'); }
    };
  }

  if (S.step === 'preview') {
    $('#payRetry')?.addEventListener('click', retryPay);
    if (S.previewTracked !== S.profileId) { S.previewTracked = S.profileId; save(); vp('preview_view', { value: cartTotal() / 100, price: CFG.assign.price, checkout: CFG.assign.checkout, lp: CFG.assign.lp }); }
    app.querySelectorAll('[data-pack]').forEach((b) => b.onclick = () => { S.cart.pack = b.dataset.pack; save(); vp('pack_select', { pack: b.dataset.pack }); render(); });
    app.querySelectorAll('[data-addon]').forEach((b) => b.onchange = () => { S.cart.addons = b.checked ? [...new Set([...S.cart.addons, b.dataset.addon])] : S.cart.addons.filter((k) => k !== b.dataset.addon); save(); vp('addon_toggle', { addon: b.dataset.addon, on: b.checked }); render(); });
    app.querySelectorAll('[data-pay]').forEach((b) => { b.onclick = pay; });
    G.bindPreview();
    if (CFG.paymentsMode === 'razorpay') loadRazorpay().catch(() => {}); // fetched early, so the payment window opens at once
    app.querySelectorAll('[data-locked]').forEach((b) => { b.onclick = (e) => { vp('locked_tap', { item: b.dataset.locked, pv: CFG.assign?.preview }); pay(e); }; });
    if (['v2', 'v3'].includes(CFG.assign?.preview) && !S.preview?.[CFG.assign.preview]) refreshPreviewLang(); // preview saved before this variant existed
    setTimeout(trackPreviewScroll, 300);
  }
  if (['generating', 'report'].includes(S.step)) { bindKeep(); loadLink(); }
  if (S.step === 'generating') { $('#retry')?.addEventListener('click', startReport); poll(); }
  if (S.step === 'report') {
    if (S.reportViewed !== S.report?.id) { S.reportViewed = S.report?.id; save(); vp('report_view', { pages: S.report?.page_count }); }
    app.querySelectorAll('a[href*="/pdf"]').forEach((a) => a.addEventListener('click', () => vp('pdf_open', { dl: a.href.includes('dl=1') })));
    if (S.report?.sibling && S.report.sibling.status !== 'ready' && S.report.sibling.status !== 'failed') setTimeout(async () => { try { const r = await api(`/api/reports/${S.report.id}`); if (S.step === 'report') { S.report = r; save(); render(); } } catch { /* retry on next render */ } }, 3000);
  }
  if (S.step === 'report' && S.report) {
    const id = S.report.id, keep = () => { const m = S.reviews[id]; if (!m || !$('#rvText')) return; Object.assign(m, { text: $('#rvText').value, name: $('#rvName').value, city: $('#rvCity').value, consent: $('#rvConsent').checked }); };
    app.querySelectorAll('[data-star]').forEach((b) => b.onclick = () => { keep(); S.reviews[id] = { ...(S.reviews[id] || {}), rating: +b.dataset.star, sent: false, editing: true }; save(); render(); $('.rate')?.scrollIntoView({ block: 'center' }); });
    $('#rateEdit')?.addEventListener('click', () => { S.reviews[id].editing = true; save(); render(); });
    $('#rvSend')?.addEventListener('click', async () => {
      keep(); const m = S.reviews[id]; $('#rvSend').disabled = true;
      try { await api('/api/reviews', { method: 'POST', body: { reportId: id, rating: m.rating, text: m.text, name: m.name, city: m.city, consent: m.consent } }); m.sent = true; m.editing = false; save(); vp('review_submitted', { rating: m.rating }); render(); }
      catch (x) { toast(x.message); $('#rvSend').disabled = false; }
    });
  }
  if (S.step === 'report') {
    const bindNew = () => app.querySelectorAll('#newReport,[data-new-report]').forEach((x) => { x.onclick = newReport; });
    bindNew();
    api('/api/me').then((m) => { ME = m; const slot = $('#leftSlot'); if (slot) { slot.innerHTML = leftCard(); bindNew(); } }).catch(() => {});
  }
  function newReport() { S.profile = { year: CFG.defaultYear }; S.fs = null; S.fstep = 1; S.profileId = null; S.answers = { focus: [] }; S.preview = null; S.report = null; S.reportId = null; S.moon = null; S.followSeen = false; S.draft = false; go('birth'); }
}

async function refreshPreviewLang() {
  try { const r = await api(`/api/profiles/${S.profileId}`, { method: 'PATCH', body: { lang: S.lang } }); if (r.preview) { S.preview = r.preview; save(); render(); } } catch { /* keep current preview */ }
}

// While the payment window is on its way every pay button is off, and the main ones say so.
const payBtns = (on) => app.querySelectorAll('[data-pay],[data-locked],#payRetry').forEach((b) => {
  b.disabled = !on;
  if (!b.classList.contains('btn')) return;
  if (!on && b.dataset.label === undefined) { b.dataset.label = b.innerHTML; b.innerHTML = `<span class="spin" aria-hidden="true"></span> ${esc(t('payOpening'))}`; }
  if (on && b.dataset.label !== undefined) { b.innerHTML = b.dataset.label; delete b.dataset.label; }
});
// Checkout recovery: after a failed or abandoned payment the preview shows a reassurance panel with one big
// "Try again" that reopens Razorpay for the same order (Razorpay allows several attempts per order).
let RETRY = null, LAST_CO = null;
function retryPanel() {
  if (!RETRY) return '';
  return `<div class="retry" id="retryPanel" role="status"><b>${esc(t(RETRY.kind === 'failed' ? 'retryFailed' : 'retryDismissed'))}</b><p>${esc(t('retryUpi'))}</p><p class="muted">${esc(t('retryBody'))}</p><button class="btn big" id="payRetry">↻ ${esc(t('tryAgain'))}</button></div>`;
}
function showRetry(kind, co) {
  RETRY = { kind: RETRY?.kind === 'failed' ? 'failed' : kind, value: co.amount / 100 };
  if (S.step !== 'preview') return;
  render(); $('#retryPanel')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
const cartKey = () => `${S.profileId}|${S.cart.pack}|${S.cart.addons.join(',')}`;
function retryPay(e) { vp('checkout_retry', { kind: RETRY?.kind || '', value: RETRY?.value }); pay(e, { retry: true }); }

async function pay(e, { retry = false } = {}) {
  const src = e?.currentTarget?.dataset?.src || (retry ? 'retry' : '');
  const btn = { set disabled(v) { payBtns(!v); } }; btn.disabled = true;
  try {
    const me = await api('/api/me'); ME = me;
    const done = me.reports.find((r) => r.profile_id === S.profileId && !r.parent_id && r.status !== 'failed');
    if (done) return openReport(done.id); // already paid for this chart: never charge twice
    if (me.entitlement && me.entitlement.reportsLeft > 0) return startReport(); // e.g. the webhook confirmed an earlier attempt
    // A retry reuses the open order; anything else (or a changed cart) gets a fresh one.
    const reuse = retry && LAST_CO && LAST_CO.key === cartKey() && LAST_CO.co.mode === 'razorpay';
    const co = reuse ? LAST_CO.co : await api('/api/checkout', { method: 'POST', body: { pack: S.cart.pack, addons: S.cart.addons } });
    LAST_CO = { key: cartKey(), co };
    if (!retry) vp('checkout_open', { src, value: co.amount / 100, pack: S.cart.pack, addons: S.cart.addons.join(','), price: CFG.assign.price, checkout: CFG.assign.checkout }, { metaData: { value: co.amount / 100, currency: 'INR' } });
    const paid = (v) => { RETRY = null; delete S.payPending; save(); vp('purchase', { value: v.purchase.value, transaction_id: v.purchase.paymentId }, { eventId: v.purchase.eventId, meta: 'Purchase', metaData: { value: v.purchase.value, currency: 'INR' }, browserOnly: true }); };
    if (co.mode === 'mock') {
      // Local QA of the recovery panel: localStorage.vp_mockfail = '1' makes the simulated payment fail.
      if (localStorage.getItem('vp_mockfail') === '1') { btn.disabled = false; vp('payment_failed_client', { reason: 'mock' }); return showRetry('failed', co); }
      paid(await api('/api/checkout/verify', { method: 'POST', body: { paymentId: co.paymentId } })); return startReport();
    }
    await loadRazorpay();
    const rz = new window.Razorpay({
      key: co.keyId, amount: co.amount, currency: co.currency, name: CFG.pay?.name || 'Daily Bhakti', description: S.lang === 'hi' ? 'वर्षफल 2027 रिपोर्ट' : 'Varshphal 2027 report', order_id: co.orderId,
      ...(CFG.pay?.logo ? { image: location.origin + CFG.pay.logo } : {}), ...(CFG.pay?.phoneOptional || CFG.pay?.prefillContact ? { hidden: { contact: true } } : {}),
      config: razorpayDisplay(S.lang), // UPI first; cards, netbanking and wallets stay below
      prefill: { name: S.profile.name, ...(CFG.pay?.prefillContact ? { contact: CFG.pay.prefillContact } : {}) }, notes: { payment_id: co.paymentId }, theme: { color: '#E8772E' },
      handler: async (resp) => { try { paid(await api('/api/checkout/verify', { method: 'POST', body: resp })); startReport(); } catch (x) { toast(x.message); btn.disabled = false; } },
      modal: { ondismiss: () => { btn.disabled = false; vp('checkout_dismiss', { value: co.amount / 100 }); showRetry('dismissed', co); } },
    });
    S.payPending = { at: Date.now(), profileId: S.profileId, value: co.amount / 100 }; save();
    rz.on('payment.failed', (r) => { vp('payment_failed_client', { reason: r?.error?.reason, method: r?.error?.metadata?.payment_id ? 'razorpay' : '' }); RETRY = { kind: 'failed', value: co.amount / 100 }; });
    rz.open();
  } catch (x) { toast(x.message); btn.disabled = false; }
}
// Coming back from a UPI app often reloads the page inside Facebook / Instagram, which loses Razorpay's
// success callback. The webhook still records the payment, so look for it and continue to the report.
const PENDING_MS = 30 * 60 * 1000;
let checkingPaid = false;
async function checkPendingPayment(why) {
  const pp = S.payPending;
  if (!pp || checkingPaid || S.step !== 'preview') return;
  if (Date.now() - pp.at > PENDING_MS || pp.profileId !== S.profileId) { delete S.payPending; save(); return; }
  checkingPaid = true;
  try {
    for (let i = 0; i < 4; i++) { // the webhook can trail the UPI approval by a few seconds
      const me = await api('/api/me').catch(() => null);
      if (me) ME = me;
      if (me?.entitlement?.reportsLeft > 0 || me?.reports?.some((r) => r.profile_id === S.profileId && !r.parent_id && r.status !== 'failed')) {
        vp('payment_recovered', { why, value: pp.value });
        delete S.payPending; RETRY = null; save();
        const done = me.reports.find((r) => r.profile_id === S.profileId && !r.parent_id && r.status !== 'failed');
        return done ? openReport(done.id) : startReport();
      }
      if (why !== 'reload') break; // tab switch with the modal still open: Razorpay's own callback will fire
      if (i === 0) toast(t('payChecking'));
      await new Promise((r) => setTimeout(r, 3000));
    }
    if (why === 'reload' && !RETRY) { RETRY = { kind: 'dismissed', value: pp.value }; vp('checkout_resume_unpaid', { value: pp.value }); render(); $('#retryPanel')?.scrollIntoView({ block: 'center' }); }
  } finally { checkingPaid = false; }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkPendingPayment('return'); });
let rzLoading = null;
function loadRazorpay() { return window.Razorpay ? Promise.resolve() : rzLoading ||= new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = res; s.onerror = () => { rzLoading = null; s.remove(); rej(new Error(t('eNet'))); }; document.head.appendChild(s); }); }

async function startReport() {
  try { const r = await api('/api/reports', { method: 'POST', body: { profileId: S.profileId } }); S.reportId = r.reportId; S.genStatus = 'queued'; save(); go('generating', { replace: true }); }
  catch (x) { toast(x.message); if (S.step === 'generating') go('preview'); else payBtns(true); }
}
let pollTimer = null;
async function poll() {
  clearTimeout(pollTimer);
  if (!S.reportId) return go('preview');
  try {
    const r = await api(`/api/reports/${S.reportId}`);
    if (r.status !== S.genStatus) { S.genStatus = r.status; save(); render(); }
    if (r.status === 'ready') { S.report = r; save(); return go('report', { replace: true }); }
    if (r.status === 'failed') return;
  } catch { /* transient */ }
  pollTimer = setTimeout(poll, 1500);
}

// Everything the guided flow needs from this file.
const G = makeGuided({ S, $, app, esc, tr, t, vp, api, save, go, fsState, fmtDate, tobText, bindPlace, fieldEv, openReport, money, mineBanner, langToggle, retryPanel, paywall, astroMini, cartTotal, cfg: () => CFG, qs: () => QS, yearOptions: (cur) => yearOptions(cur, '–'), onSaved: saveAnswers });

(async function init() {
  const qs = new URLSearchParams(window.demoQuery());
  [CFG, QS, ME] = await Promise.all([api('/api/config' + location.search), api('/api/questions'), api('/api/me').catch(() => null)]);
  window.vpTrack?.init(CFG.tracking, CFG.assign);
  if (qs.has('lp')) {
    // Arriving from a landing page: start a fresh reading unless a paid report is in progress or done.
    if (!['generating', 'report'].includes(S.step)) {
      // Details typed on an earlier visit are kept (people leave to ask at home for the birth time and come back
      // through the ad), unless they already became a paid report.
      const draft = !S.reportId && S.profile ? S.profile : null, fs = draft ? S.fs : null;
      const picked = (qs.get('focus') || '').split(',').filter((k) => QS.focus.some((f) => f.key === k)).slice(0, 2);
      const had = draft && S.answers?.focus?.length ? S.answers : { focus: [] };
      Object.assign(S, { step: 'birth', profile: { ...draft, year: CFG.defaultYear }, fs, profileId: null, preview: null, report: null, reportId: null, cart: null, detailsStarted: false, gReturn: false, moon: draft ? S.moon : null });
      S.answers = picked.length && picked[0] !== had.focus[0] ? { focus: picked } : had;
      if (!S.answers.followUp) S.followSeen = false;
      S.draft = !!(draft && (draft.name || draft.dob || draft.place));
      S.fstep = fm() === 'guided' ? firstOpen(S, fsState()) : 1;
    }
    if (qs.get('lang') === 'hi' || qs.get('lang') === 'en') S.lang = qs.get('lang');
    S.lp = qs.get('lp') || S.lp;
    window.vpTrack?.attribution();
    save();
    history.replaceState(null, '', location.pathname);
  }
  if (S.step === 'landing') S.step = 'birth';
  if (S.step === 'computing') S.step = S.preview ? 'preview' : 'questions';
  // Link from a landing page's "your report is ready" banner.
  const resume = qs.get('resume');
  if (resume && ME?.reports?.some((r) => r.id === resume)) { S.reportId = resume; S.report = null; S.genStatus = null; S.step = 'generating'; }
  // A paid report always wins over a pre-payment screen for the same chart.
  if (S.reportId && PRE_PAY.includes(S.step)) S.step = S.report ? 'report' : 'generating';
  save();
  history.replaceState({ step: S.step, ...(S.step === 'birth' && S.fstep > 1 ? { fs: S.fstep } : {}) }, '', location.pathname);
  if (S.step === 'generating') poll();
  render();
  checkPendingPayment('reload');
})();
