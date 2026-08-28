/**
 * AI Clinical Engine: Non-diagnostic health guidance and rural triage assessment.
 * Follows strict educational, non-prescriptive, and non-diagnostic guidelines.
 */

// Heuristic keyword database for rural health triage
const EMERGENCY_KEYWORDS = [
  'chest pain', 'heart attack', 'heart pain', 'severe chest', 'left arm pain',
  'breathless', 'breathing difficulty', 'cannot breathe', 'gasping', 'asthma attack',
  'unconscious', 'fainted', 'seizure', 'fits', 'convulsion',
  'heavy bleeding', 'bleeding heavily', 'vomiting blood', 'blood in stool',
  'snake bite', 'poison', 'insect bite severe', 'electric shock', 'severe burn',
  'గుండె నొప్పి', 'ఛాతీ నొప్పి', 'శ్వాస ఆడటం లేదు', 'అపస్మారక', 'తీవ్ర రక్తస్రావం', 'పాము కాటు', 'విషం',
  'सीने में दर्द', 'सांस लेने में तकलीफ', 'बेहोश', 'दौरा', 'भारी रक्तस्राव', 'सांप का काटना', 'जहर'
];

const MODERATE_KEYWORDS = [
  'fever', 'high fever', 'chills', 'shivering', 'cough', 'dry cough', 'cold',
  'vomit', 'vomiting', 'diarrhea', 'loose motion', 'motions', 'stomach pain', 'abdominal pain',
  'headache', 'migraine', 'dizzy', 'dizziness', 'joint pain', 'knee pain', 'back pain',
  'malaria', 'dengue', 'typhoid', 'rash', 'itching', 'skin allergy',
  'జ్వరం', 'దగ్గు', 'వాంతులు', 'విరేచనాలు', 'కడుపు నొప్పి', 'తలనొప్పి', 'కీళ్ల నొప్పులు', 'మలేరియా', 'డెంగ్యూ',
  'बुखार', 'खांसी', 'उल्टी', 'दस्त', 'पेट दर्द', 'सिरदर्द', 'जोड़ों का दर्द', 'मलेरिया', 'डेंगू'
];

const NUTRITION_CHRONIC_KEYWORDS = [
  'anemia', 'hemoglobin', 'hb', 'iron', 'blood count', 'platelets', 'cbc',
  'sugar', 'diabetes', 'glucose', 'hba1c', 'fasting sugar',
  'bp', 'blood pressure', 'hypertension',
  'pregnancy', 'maternal', 'anc', 'baby', 'vaccine', 'immunization',
  'రక్తహీనత', 'హిమోగ్లోబిన్', 'షుగర్', 'మధుమేహం', 'బీపీ', 'రక్తపోటు', 'గర్భవతి', 'టీకా',
  'एनीमिया', 'हीमोग्लोबिन', 'शुगर', 'डायबिटीज', 'बीपी', 'रक्तचाप', 'गर्भावस्था', 'टीकाकरण'
];

export const aiClinicalEngine = {
  /**
   * Analyze symptom input and provide localized triage assessment and educational guidance
   * @param {string} query
   * @param {string} lang - 'en' | 'te' | 'hi'
   */
  evaluate(query = '', lang = 'en') {
    const q = query.toLowerCase();

    // 1. Check for RED / Emergency symptoms
    const isEmergency = EMERGENCY_KEYWORDS.some(k => q.includes(k));
    if (isEmergency) {
      return this.generateRedResponse(query, lang);
    }

    // 2. Check for Moderate / PHC Consultation symptoms
    const isModerate = MODERATE_KEYWORDS.some(k => q.includes(k));
    if (isModerate) {
      return this.generateYellowResponse(query, lang);
    }

    // 3. Check for Nutrition, Lab test, or Chronic condition queries
    const isNutritionChronic = NUTRITION_CHRONIC_KEYWORDS.some(k => q.includes(k));
    if (isNutritionChronic) {
      return this.generateGreenLabResponse(query, lang);
    }

    // 4. Default general health assistance
    return this.generateDefaultResponse(query, lang);
  },

  generateRedResponse(query, lang) {
    if (lang === 'te') {
      return {
        priority: 'RED',
        priorityReason: 'తక్షణ అత్యవసర వైద్య సహాయం అవసరమైన తీవ్రమైన లక్షణాలు గుర్తించబడ్డాయి.',
        content: `🚨 అత్యవసర హెచ్చరిక:\n\nమీరు తెలిపిన లక్షణాలు (ఛాతీ నొప్పి, శ్వాస తీసుకోవడంలో తీవ్రమైన ఇబ్బంది, అపస్మారక స్థితి లేదా తీవ్ర రక్తస్రావం) తక్షణ అత్యవసర వైద్య సంరక్షణను కోరుతున్నాయి.\n\nదయచేసి ఇంట్లో వేచి ఉండకండి లేదా స్వయంగా మందులు వేసుకోకండి.\n\nచేయవలసిన పనులు:\n1. వెంటనే ఉచిత 108 అత్యవసర అంబులెన్స్‌కు కాల్ చేయండి.\n2. సమీపంలోని 24x7 ప్రభుత్వ ఏరియా ఆసుపత్రి లేదా ట్రామా సెంటర్‌కు వెళ్లండి.\n3. మీ లైవ్ GPS లొకేషన్‌ను కుటుంబ సభ్యులతో పంచుకోండి.`,
        actionSuggestions: [
          '108 అంబులెన్స్‌కు కాల్ చేయండి',
          'సమీప ఎమర్జెన్సీ ఆసుపత్రి మార్గం చూడండి',
          'కుటుంబ సభ్యులకు లొకేషన్ పంపండి'
        ]
      };
    } else if (lang === 'hi') {
      return {
        priority: 'RED',
        priorityReason: 'तत्काल आपातकालीन चिकित्सा ध्यान देने योग्य गंभीर लक्षण पाए गए।',
        content: `🚨 आपातकालीन चेतावनी:\n\nआपके द्वारा बताए गए लक्षण (सीने में दर्द, सांस लेने में अत्यधिक कठिनाई, बेहोशी या भारी रक्तस्राव) तत्काल आपातकालीन चिकित्सा देखभाल की मांग करते हैं।\n\nकृपया घर पर प्रतीक्षा न करें।\n\nतत्काल कदम:\n1. तुरंत मुफ्त 108 आपातकालीन एम्बुलेंस पर कॉल करें।\n2. निकटतम 24x7 सरकारी अस्पताल या ट्रॉमा सेंटर जाएं।\n3. अपने परिवार के साथ लाइव जीपीएस लोकेशन शेयर करें।`,
        actionSuggestions: [
          '108 एम्बुलेंस को कॉल करें',
          'निकटतम ट्रॉमा अस्पताल का रास्ता देखें',
          'परिवार को लोकेशन भेजें'
        ]
      };
    } else {
      return {
        priority: 'RED',
        priorityReason: 'Critical red-flag symptoms detected requiring immediate emergency medical evaluation.',
        content: `🚨 EMERGENCY MEDICAL ALERT:\n\nThe symptoms you described (acute chest discomfort, severe breathing distress, loss of consciousness, or heavy bleeding) represent potential emergency medical conditions.\n\nPlease do NOT delay or attempt self-medication at home.\n\nImmediate Actions:\n1. Call 108 Free Emergency Ambulance immediately.\n2. Proceed to the nearest 24x7 Area Hospital or Trauma Emergency Casualty.\n3. Share your live GPS location with your emergency contact.`,
        actionSuggestions: [
          'Call 108 Emergency Ambulance',
          'Navigate to nearest 24x7 Hospital',
          'Share GPS Location with Family'
        ]
      };
    }
  },

  generateYellowResponse(query, lang) {
    if (lang === 'te') {
      return {
        priority: 'YELLOW',
        priorityReason: 'మధ్యస్థ స్థాయి లక్షణాలు. 24-48 గంటల్లో సమీప ప్రాథమిక ఆరోగ్య కేంద్రాన్ని (PHC) సంప్రదించడం మంచిది.',
        content: `వైద్య సలహా & మార్గదర్శకం:\n\nమీరు తెలిపిన జ్వరం, దగ్గు, లేదా కడుపు నొప్పులు సాధారణ వైరల్ లేదా ఇన్ఫెక్షన్ లక్షణాలు కావచ్చు.\n\nసంరక్షణ సూచనలు:\n• తగినంత కాచి చల్లార్చిన నీరు, ORS ద్రావణం లేదా కొబ్బరి నీళ్ళు త్రాగి డీహైడ్రేషన్ నివారించండి.\n• తగినంత విశ్రాంతి తీసుకోండి.\n• జ్వరం లేదా వాంతులు 2 రోజుల కంటే ఎక్కువ కొనసాగితే, రక్త పరీక్షల (మలేరియా, డెంగ్యూ, CBC) కోసం మీ గ్రామ ప్రాథమిక ఆరోగ్య కేంద్రం (PHC) లేదా డాక్టర్‌ను సంప్రదించండి.`,
        actionSuggestions: [
          'సమీప PHCలో అపాయింట్‌మెంట్ బుక్ చేయండి',
          'ORS మరియు ద్రవపదార్థాలు ఎక్కువగా తీసుకోండి',
          'లక్షణాలను గమనిస్తూ ఉండండి'
        ]
      };
    } else if (lang === 'hi') {
      return {
        priority: 'YELLOW',
        priorityReason: 'मध्यम लक्षण। 24-48 घंटों के भीतर नजदीकी प्राथमिक स्वास्थ्य केंद्र (PHC) में डॉक्टर से परामर्श की सिफारिश की जाती है।',
        content: `स्वास्थ्य मार्गदर्शन:\n\nबुखार, खांसी या पेट दर्द के लक्षण मौसमी संक्रमण के संकेत हो सकते हैं।\n\nदेखभाल के उपाय:\n• पर्याप्त मात्रा में उबला हुआ पानी, ओआरएस (ORS) या तरल पदार्थ लें ताकि शरीर में पानी की कमी न हो।\n• भरपूर आराम करें।\n• यदि बुखार 2 दिन से अधिक रहता है, तो रक्त जांच (मलेरिया, डेंगू आदि) के लिए नजदीकी सरकारी प्राथमिक स्वास्थ्य केंद्र (PHC) में परामर्श लें।`,
        actionSuggestions: [
          'नजदीकी PHC में अपॉइंटमेंट लें',
          'ओआरएस और पर्याप्त पानी पिएं',
          'तापमान पर नज़र रखें'
        ]
      };
    } else {
      return {
        priority: 'YELLOW',
        priorityReason: 'Moderate symptoms. Clinical consultation at a local Primary Health Centre (PHC) recommended within 24-48 hours.',
        content: `Healthcare Guidance & Triage:\n\nYour symptoms of fever, persistent cough, or gastrointestinal discomfort suggest an active infection or seasonal illness.\n\nSelf-Care & Next Steps:\n• Ensure high hydration with clean drinking water, ORS solution, and clear fluids.\n• Get adequate rest and monitor temperature.\n• If fever or diarrhea persists beyond 48 hours, please visit your local Government PHC for basic blood tests (CBC, Malaria/Dengue screening) and professional evaluation.`,
        actionSuggestions: [
          'Request Visit at Local PHC',
          'Hydrate with ORS and Fluids',
          'Monitor Symptoms & Temperature'
        ]
      };
    }
  },

  generateGreenLabResponse(query, lang) {
    if (lang === 'te') {
      return {
        priority: 'GREEN',
        priorityReason: 'ఆరోగ్య సమాచారం & జీవనశైలి మార్గదర్శకం.',
        content: `ఆరోగ్య సమాచారం:\n\nరక్తహీనత (Anemia) మరియు పోషకాహార లోపాలు గ్రామీణ ప్రాంతాలలో సాధారణం. హిమోగ్లోబిన్ పెరగడానికి:\n• పాలకూర, తోటకూర, మునగాకు వంటి ఆకుకూరలు రోజూ తీసుకోండి.\n• బెల్లం, వేరుశెనగ పప్పులు, మరియు ఖర్జూరం తినండి.\n• ప్రభుత్వ ఆశా కార్యకర్త నుండి ఉచిత ఐరన్ & ఫోలిక్ యాసిడ్ (IFA) మాత్రలు పొందవచ్చు.\n• షుగర్ మరియు బీపీ మందులను డాక్టర్ సూచించిన సమయానికి క్రమం తప్పకుండా వేసుకోండి.`,
        actionSuggestions: [
          'ఆహారంలో ఆకుకూరలు & బెల్లం పెంచండి',
          'ఆశా కార్యకర్తను సంప్రదించండి',
          'మందుల రిమైండర్ సెట్ చేయండి'
        ]
      };
    } else if (lang === 'hi') {
      return {
        priority: 'GREEN',
        priorityReason: 'स्वास्थ्य जानकारी एवं सामान्य मार्गदर्शन।',
        content: `स्वास्थ्य जानकारी:\n\nएनीमिया और पोषण संबंधी देखभाल के लिए उपयोगी सुझाव:\n• पालक, सहजन के पत्ते और हरी पत्तेदार सब्जियों का नियमित सेवन करें।\n• गुड़, मूंगफली और मौसमी फलों को आहार में शामिल करें।\n• आशा कार्यकर्ता से मुफ्त आयरन-फोलिक एसिड (IFA) की गोलियां प्राप्त करें।\n• मधुमेह और बीपी की दवाएं डॉक्टर के निर्देशानुसार समय पर लें।`,
        actionSuggestions: [
          'आयरन युक्त आहार लें',
          'आशा कार्यकर्ता से संपर्क करें',
          'दवा रिमाइंडर सेट करें'
        ]
      };
    } else {
      return {
        priority: 'GREEN',
        priorityReason: 'Routine health education & chronic condition management guidance.',
        content: `Health Guidance & Information:\n\nNutritional & Chronic Care Support:\n• For healthy hemoglobin levels, increase dietary iron from green leafy vegetables (spinach, drumstick leaves), jaggery, lentils, and citrus fruits (Vitamin C aids iron absorption).\n• Collect free Government Iron-Folic Acid (IFA) supplements from your village ASHA worker.\n• For diabetes and hypertension, maintain regular 30-minute walks, reduce salt and sugar intake, and take prescribed medicines consistently.`,
        actionSuggestions: [
          'Increase Iron-Rich Dietary Foods',
          'Consult Village ASHA Worker',
          'Set Daily Medicine Reminders'
        ]
      };
    }
  },

  generateDefaultResponse(query, lang) {
    if (lang === 'te') {
      return {
        priority: 'GREEN',
        priorityReason: 'సాధారణ ఆరోగ్య మార్గదర్శక సంభాషణ.',
        content: `నమస్కారం! నేను స్వాస్థ్యసేతు AI (గ్రామీణ ఆరోగ్య సహాయకుడిని).\n\nనేను మీకు క్రింది విషయాలలో సహాయపడగలను:\n1. మీ లక్షణాలను అర్థం చేసుకోవడం మరియు తీవ్రత స్థాయిని అంచనా వేయడం.\n2. మీ సమీపంలోని ప్రభుత్వ PHCలు మరియు ఆసుపత్రులను కనుగొనడం.\n3. మీ రక్త పరీక్షల రిపోర్టులను సరళమైన తెలుగులో వివరించడం.\n4. డాక్టర్ అపాయింట్‌మెంట్లు మరియు రోజువారీ మందుల రిమైండర్లను నిర్వహించడం.\n\nమీ సమస్య లేదా సందేహాన్ని స్పష్టంగా చెప్పండి లేదా మైక్రోఫోన్ నొక్కి మాట్లాడండి.`,
        actionSuggestions: [
          'లక్షణాలను వివరించండి',
          'సమీప PHCని వెతకండి',
          'రక్త పరీక్షల రిపోర్టు అర్థం'
        ]
      };
    } else if (lang === 'hi') {
      return {
        priority: 'GREEN',
        priorityReason: 'सामान्य स्वास्थ्य सहायक वार्तालाप।',
        content: `नमस्ते! मैं स्वास्थ्यसेतु AI (ग्रामीण स्वास्थ्य सहायक) हूँ।\n\nमैं आपकी इन विषयों में सहायता कर सकता हूँ:\n1. आपके लक्षणों को समझना और प्राथमिकता का आकलन करना।\n2. नजदीकी सरकारी स्वास्थ्य केंद्रों (PHC/अस्पताल) की जानकारी।\n3. लैब रिपोर्ट को सरल भाषा में समझना।\n4. डॉक्टर अपॉइंटमेंट और दवा रिमाइंडर का प्रबंधन।\n\nकृपया अपने लक्षण बताएं या बोलने के लिए माइक का उपयोग करें।`,
        actionSuggestions: [
          'लक्षणों का विवरण दें',
          'नजदीकी अस्पताल खोजें',
          'दवा रिमाइंडर सेट करें'
        ]
      };
    } else {
      return {
        priority: 'GREEN',
        priorityReason: 'General healthcare navigation & educational support.',
        content: `Hello! I am SwasthyaSetu AI, your rural healthcare accessibility assistant.\n\nI can help you with:\n1. Understanding non-diagnostic symptom guidance & triage assessment.\n2. Locating verified Government Primary Health Centres (PHCs) & Area Hospitals near you.\n3. Breaking down lab reports and biomarker trends in plain language.\n4. Scheduling doctor appointment requests & daily medicine reminders.\n\nPlease describe your symptoms or tap the microphone to speak.`,
        actionSuggestions: [
          'Describe your symptoms',
          'Find nearby Govt PHC',
          'Explain Lab Biomarkers'
        ]
      };
    }
  }
};

export default aiClinicalEngine;

