import base64
import io
import os
import re
import requests
from datetime import date

# Multilingual Red Flags (Emergency Triage)
RED_FLAGS = (
    # English
    'chest pain', 'breathing difficulty', 'cannot breathe', 'shortness of breath',
    'heavy bleeding', 'severe bleeding', 'unconscious', 'suicide', 'stroke',
    'heart attack', 'poison', 'snake bite', 'convulsion', 'paralysis', 'seizure',
    # Telugu
    'ఛాతీ నొప్పి', 'శ్వాస తీసుకోవడంలో ఇబ్బంది', 'రక్తస్రావం', 'స్పృహ తప్పడం',
    'విషం', 'పాము కాటు', 'గుండెపోటు', 'పక్షవాతం', 'మూర్ఛ',
    # Hindi
    'सीने में दर्द', 'सांस लेने में तकलीफ', 'खून बहना', 'बेहोश',
    'जहर', 'सांप का काटना', 'दिल का दौरा', 'लकवा', 'दौरा'
)

# Multilingual Yellow Flags (Prompt Clinical Consultation)
YELLOW_FLAGS = (
    # English
    'persistent', 'worsening', 'fever', 'high fever', 'pain for', 'vomiting',
    'dizzy', 'diarrhea', 'infection', 'swelling', 'rash', 'cough for',
    # Telugu
    'జ్వరం', 'వాంతులు', 'విరేచనాలు', 'కడుపు నొప్పి', 'తలతిరగడం', 'దగ్గు',
    # Hindi
    'बुखार', 'उल्टी', 'दस्त', 'पेट दर्द', 'चक्कर आना', 'खांसी'
)


def input_guardrail(message):
    if not message or not str(message).strip():
        raise ValueError('Message is required.')
    cleaned = str(message).strip()
    if len(cleaned) > 4000:
        cleaned = cleaned[:4000]
    return cleaned


def care_priority(message):
    text = (message or '').lower()
    if any(flag in text for flag in RED_FLAGS):
        return 'red'
    if any(flag in text for flag in YELLOW_FLAGS):
        return 'yellow'
    return 'green'


def output_guardrail(reply):
    if not reply:
        return ''
    # Strip <think>...</think> reasoning blocks including unclosed think tags
    safe = re.sub(r'<think>.*?(?:</think>|$)', '', reply, flags=re.DOTALL).strip()
    if not safe:
        safe = re.sub(r'<[^>]+>', '', reply).strip() or reply.strip()

    # Strip conversational reasoning headers like "Here's a thinking process:"
    safe = re.sub(r"^(?:Here'?s a thinking process|Thinking Process|Let's think step by step):?.*?\n\n", '', safe, flags=re.DOTALL | re.IGNORECASE).strip()

    replacements = {
        r'\byou have\b': 'this may need assessment for',
        r'\bmy diagnosis is\b': 'clinical assessment suggests looking into',
        r'\bdiagnosis:\b': 'Assessment Guidance:',
        r'\bI prescribe\b': 'Healthcare providers typically recommend discussing',
        r'\btake this medication\b': 'discuss this medication with a doctor',
    }
    for source, target in replacements.items():
        safe = re.sub(source, target, safe, flags=re.IGNORECASE)
    return safe.strip()


def groq_chat(history, language):
    """
    Attempts cloud LLM via Groq with multi-model fallback.
    """
    key = os.environ.get('GROQ_API_KEY')
    if not key:
        raise RuntimeError('GROQ_API_KEY is not set')

    from groq import Groq
    client = Groq(api_key=key)

    lang_instruction = {
        'te': 'Respond strictly in clear, empathetic Telugu (తెలుగు). Include simple rural healthcare guidance and doctor consultation advice.',
        'hi': 'Respond strictly in clear, empathetic Hindi (हिन्दी). Include simple rural healthcare guidance and doctor consultation advice.',
        'en': 'Respond in simple, clear English. Include empathetic rural healthcare guidance and doctor consultation advice.'
    }.get(language, 'Respond in simple, clear English.')

    system_prompt = (
        f"You are SwasthyaSetu AI, a compassionate and knowledgeable rural healthcare assistant in India. "
        f"{lang_instruction} "
        f"Guidelines: "
        f"1. Explain symptoms in simple, non-technical terms. "
        f"2. Never provide a direct medical diagnosis or prescribe specific prescription drugs. "
        f"3. Provide safe home care tips, hydration advice, and red flag warnings. "
        f"4. Always recommend visiting the nearest Primary Health Centre (PHC), Community Health Centre (CHC), or Area Hospital for a checkup."
    )

    models_to_try = [
        'qwen/qwen3.6-27b',
        'openai/gpt-oss-20b',
        'llama-3.3-70b-versatile',
        'allam-2-7b',
    ]

    messages = [{'role': 'system', 'content': system_prompt}, *history]

    for model_name in models_to_try:
        try:
            completion = client.chat.completions.create(
                model=model_name,
                messages=messages,
                temperature=0.3,
                max_tokens=600,
            )
            content = completion.choices[0].message.content
            if content and content.strip():
                return content.strip()
        except Exception:
            continue

    raise RuntimeError('All Groq models failed')


def ollama_local_chat(history, language):
    """
    Attempts local offline inference via Ollama (llama3.2:latest).
    """
    ollama_url = os.environ.get('OLLAMA_URL', 'http://localhost:11434/api/chat')

    lang_instruction = {
        'te': 'Respond strictly in Telugu (తెలుగు). Provide clear rural healthcare navigation.',
        'hi': 'Respond strictly in Hindi (हिन्दी). Provide clear rural healthcare navigation.',
        'en': 'Respond in simple English for rural healthcare guidance.'
    }.get(language, 'Respond in simple English.')

    system_prompt = (
        f"You are SwasthyaSetu AI, a rural healthcare assistant in India. {lang_instruction} "
        f"Provide supportive guidance, safe home care, and urge visiting a local PHC or doctor."
    )

    messages = [{'role': 'system', 'content': system_prompt}, *history]

    response = requests.post(
        ollama_url,
        json={
            'model': 'llama3.2:latest',
            'messages': messages,
            'stream': False,
            'options': {'temperature': 0.3}
        },
        timeout=15
    )
    if response.status_code == 200:
        data = response.json()
        reply = data.get('message', {}).get('content', '')
        if reply and reply.strip():
            return reply.strip()

    raise RuntimeError('Ollama local LLM did not return content')


def offline_clinical_guidance(user_message, priority, language):
    """
    Fail-safe deterministic multilingual clinical intelligence engine.
    Ensures 100% uptime even if all cloud & local LLMs are unreachable.
    """
    if language == 'te':
        if priority == 'red':
            return (
                "🚨 **అత్యవసర హెచ్చరిక:** మీ లక్షణాలు అత్యవసర వైద్య సహాయం అవసరమని సూచిస్తున్నాయి. "
                "దయచేసి ఆలస్యం చేయకుండా వెంటనే **108** లేదా సమీపంలోని ఏరియా ఆసుపత్రికి వెళ్లండి.\n\n"
                "• రోగిని విశ్రాంతిగా ఉంచండి మరియు శ్వాస సరిగ్గా ఆడేలా చూడండి.\n"
                "• అత్యవసర కాంటాక్ట్ లేదా ASHA కార్యకర్తకు వెంటనే సమాచారం ఇవ్వండి."
            )
        elif priority == 'yellow':
            return (
                "⚠️ **వైద్య సలహా:** మీ లక్షణాల తీవ్రతను బట్టి, సమీపంలోని ప్రాథమిక ఆరోగ్య కేంద్రం (PHC) లేదా డాక్టర్‌ను సంప్రదించడం మంచిది.\n\n"
                "• తగినంత విశ్రాంతి తీసుకోండి మరియు స్వచ్ఛమైన నీరు లేదా ORS ద్రావణం తాగండి.\n"
                "• లక్షణాలు పెరిగితే వెంటనే ఆసుపత్రికి వెళ్లండి.\n"
                "• ఆరోగ్య రికార్డులు సిద్ధంగా ఉంచుకోండి."
            )
        else:
            return (
                "🩺 **స్వాస్థ్యసేతు ఆరోగ్య మార్గదర్శనం:**\n\n"
                "మీ సాధారణ ఆరోగ్య ప్రశ్నను నమోదు చేసుకున్నాము. మంచి జీవనశైలి, సమతుల్య ఆహారం, మరియు సమయానికి నీరు తాగడం ఆరోగ్యానికి ఎంతో మేలు చేస్తుంది.\n\n"
                "• ఏదైనా సందేహం ఉంటే సమీప PHC వైద్యుడిని లేదా ASHA కార్యకర్తను సంప్రదించండి.\n"
                "• యాప్‌లోని 'Find Healthcare' ద్వారా సమీప ఆరోగ్య కేంద్రాన్ని సులభంగా కనుగొనవచ్చు."
            )

    elif language == 'hi':
        if priority == 'red':
            return (
                "🚨 **आपातकालीन चेतावनी:** आपके लक्षण गंभीर स्थिति का संकेत दे रहे हैं। "
                "कृपया बिना किसी देरी के तुरंत **108** पर कॉल करें या नजदीकी अस्पताल जाएं।\n\n"
                "• मरीज को शांत और आरामदायक स्थिति में रखें।\n"
                "• आपातकालीन संपर्क या आशा कार्यकर्ता को तुरंत सूचित करें।"
            )
        elif priority == 'yellow':
            return (
                "⚠️ **चिकित्सीय परामर्श:** आपके लक्षणों को देखते हुए प्राथमिक स्वास्थ्य केंद्र (PHC) या डॉक्टर से परामर्श लेना उचित रहेगा।\n\n"
                "• पर्याप्त मात्रा में पानी या ओआरएस (ORS) पिएं और आराम करें।\n"
                "• यदि स्थिति में सुधार न हो तो तुरंत नजदीकी स्वास्थ्य केंद्र जाएं।"
            )
        else:
            return (
                "🩺 **स्वास्थ्यसेतु स्वास्थ्य मार्गदर्शन:**\n\n"
                "आपके स्वास्थ्य संबंधी प्रश्न के लिए धन्यवाद। स्वस्थ जीवनशैली, पौष्टिक भोजन और नियमित पानी पीना स्वास्थ्य के लिए आवश्यक है।\n\n"
                "• अधिक जानकारी या जांच के लिए नजदीकी PHC या आशा कार्यकर्ता से संपर्क करें।\n"
                "• 'Find Healthcare' विकल्प से नजदीकी अस्पताल या क्लिनिक खोज सकते हैं।"
            )

    else:
        if priority == 'red':
            return (
                "🚨 **EMERGENCY MEDICAL ALERT:** Your reported symptoms require immediate clinical evaluation. "
                "Please call **108** emergency services or visit the nearest hospital emergency room immediately.\n\n"
                "• Keep the individual seated or lying down comfortably.\n"
                "• Contact your emergency contact or local ASHA health worker immediately."
            )
        elif priority == 'yellow':
            return (
                "⚠️ **Clinical Advisory:** Based on your symptoms, a timely evaluation at your nearest Primary Health Centre (PHC) or clinic is recommended.\n\n"
                "• Ensure adequate rest and stay hydrated with clean water or ORS.\n"
                "• Monitor symptoms closely. If pain or fever escalates, seek immediate care.\n"
                "• Keep your past prescriptions and health records handy."
            )
        else:
            return (
                "🩺 **SwasthyaSetu Health Navigation:**\n\n"
                "Thank you for reaching out. Maintaining good hydration, balanced nutrition, and regular activity supports recovery and overall vitality.\n\n"
                "• For specific concerns, consult your local PHC medical officer or ASHA coordinator.\n"
                "• You can use the 'Find Healthcare' feature to locate certified doctors and clinics nearby."
            )


def fallback_chat(priority, language):
    return offline_clinical_guidance('', priority, language)


# Kept separate from provider prompts so a failed or wrong-language provider can
# never send mojibake/English to a Telugu or Hindi user.
def offline_clinical_guidance(user_message, priority, language):
    messages = {
        'te': {
            'red': 'అత్యవసర హెచ్చరిక: మీ లక్షణాలకు వెంటనే వైద్య సహాయం అవసరం కావచ్చు. దయచేసి 108కు కాల్ చేయండి లేదా సమీప ఆసుపత్రికి వెళ్లండి. ఇది నిర్ధారణ కాదు.',
            'yellow': 'వైద్య సలహా: మీ లక్షణాల కోసం సమీప PHC లేదా అర్హత కలిగిన ఆరోగ్య నిపుణుడిని త్వరగా సంప్రదించండి. లక్షణాలు తీవ్రమైతే వెంటనే సహాయం పొందండి. ఇది నిర్ధారణ కాదు.',
            'green': 'స్వాస్థ్యసేతు మార్గదర్శనం: సాధారణ ఆరోగ్య సహాయం కోసం తగిన విశ్రాంతి, నీరు మరియు సమతుల్య ఆహారాన్ని కొనసాగించండి. వ్యక్తిగత సలహా కోసం PHC లేదా అర్హత కలిగిన ఆరోగ్య నిపుణుడిని సంప్రదించండి. ఇది నిర్ధారణ కాదు.',
        },
        'hi': {
            'red': 'आपातकालीन चेतावनी: आपके लक्षणों के लिए तुरंत चिकित्सकीय सहायता की आवश्यकता हो सकती है। कृपया 108 पर कॉल करें या निकटतम अस्पताल जाएँ। यह निदान नहीं है।',
            'yellow': 'चिकित्सकीय सलाह: अपने लक्षणों के लिए जल्द ही निकटतम PHC या योग्य स्वास्थ्य पेशेवर से संपर्क करें। लक्षण गंभीर हों तो तुरंत सहायता लें। यह निदान नहीं है।',
            'green': 'स्वास्थ्य मार्गदर्शन: सामान्य स्वास्थ्य सहायता के लिए पर्याप्त आराम, पानी और संतुलित आहार रखें। व्यक्तिगत सलाह के लिए PHC या योग्य स्वास्थ्य पेशेवर से संपर्क करें। यह निदान नहीं है।',
        },
        'en': {
            'red': 'Emergency alert: your symptoms may need immediate professional assessment. Call 108 or go to the nearest hospital. This is not a diagnosis.',
            'yellow': 'Clinical guidance: please contact a nearby PHC or qualified healthcare professional soon. Seek urgent help if symptoms become severe. This is not a diagnosis.',
            'green': 'Health guidance: for personalised advice, contact a PHC or qualified healthcare professional. This information is not a diagnosis.',
        },
    }
    return messages.get(language, messages['en']).get(priority, messages.get(language, messages['en'])['green'])


def enforce_reply_language(reply, language, priority, user_message=''):
    """Return a response in exactly the selected script, never a mixed reply."""
    reply = (reply or '').strip()
    target_scripts = {'te': r'[\u0C00-\u0C7F]', 'hi': r'[\u0900-\u097F]'}

    if language not in target_scripts:
        # English mode must not show an Indic-language provider response.
        if re.search(r'[\u0C00-\u0C7F\u0900-\u097F]', reply):
            return offline_clinical_guidance(user_message, priority, 'en')
        return reply

    target_characters = len(re.findall(target_scripts[language], reply))
    latin_characters = len(re.findall(r'[A-Za-z]', reply))
    english_words = re.search(
        r'\b(?:the|and|is|are|you|your|can|should|what|when|please|doctor|report|with|for|to|of|in|a)\b',
        reply,
        flags=re.IGNORECASE,
    )
    other_script = r'[\u0900-\u097F]' if language == 'te' else r'[\u0C00-\u0C7F]'

    # A provider occasionally starts correctly and appends an English question.
    # Reject that whole mixed reply instead of displaying it to the user.
    if (
        not target_characters
        or re.search(other_script, reply)
        or english_words
        or latin_characters > max(8, target_characters * 0.15)
    ):
        return offline_clinical_guidance(user_message, priority, language)
    return reply


def simple_record_summary(title, parameters, language='en'):
    """Summarise only stored OCR/manual values; numbers and units are unchanged."""
    values = ', '.join(
        f"{item.get('name', 'Value')}: {float(item['value']):g} {item.get('unit', '')}".strip()
        for item in parameters if item.get('name') and item.get('value') is not None
    )
    text = {
        'te': f'నివేదిక పేరు: {title}. ' + (f'సేకరించిన విలువలు: {values}. ' if values else 'నమ్మదగిన నిర్మిత విలువలు సేకరించబడలేదు. ') + 'ఇది నిర్ధారణ కాదు. ఈ నివేదికను అర్హత కలిగిన ఆరోగ్య నిపుణుడితో చర్చించండి.',
        'hi': f'रिपोर्ट का नाम: {title}. ' + (f'निकाले गए मान: {values}. ' if values else 'कोई विश्वसनीय संरचित मान नहीं निकाला जा सका। ') + 'यह निदान नहीं है। इस रिपोर्ट पर योग्य स्वास्थ्य पेशेवर से चर्चा करें।',
        'en': f'Report title: {title}. ' + (f'Extracted values: {values}. ' if values else 'No reliable structured values were extracted. ') + 'This information is not a diagnosis. Discuss this report with a qualified healthcare professional.',
    }
    return text.get(language, text['en'])


def doctor_visit_summary(record, language='en'):
    params = getattr(record, 'parameters', [])
    if hasattr(params, 'all'):
        params = list(params.all())
    values = ', '.join(
        f"{item.name}: {item.value:g} {item.unit}".strip()
        for item in params
    ) or 'No structured values were extracted.'

    headings = {
        'te': 'డాక్టర్‌ను కలిసేటప్పుడు పంచుకోవాల్సిన సమాచారం:',
        'hi': 'डॉक्टर से मिलते समय साझा करने की जानकारी:',
        'en': 'Information to share at a doctor visit:'
    }
    questions = {
        'te': [
            'ఈ విలువలు నా పరిస్థితిలో ఏమి సూచిస్తాయి?',
            'తదుపరి పరీక్ష లేదా సందర్శన అవసరమా?',
            'ఎప్పుడు అత్యవసర సహాయం పొందాలి?'
        ],
        'hi': [
            'ये मान मेरी स्थिति में क्या दर्शाते हैं?',
            'क्या किसी अगली जाँच या मुलाकात की जरूरत है?',
            'मुझे तुरंत सहायता कब लेनी चाहिए?'
        ],
        'en': [
            'What do these values mean in my situation?',
            'Are follow-up tests or visits appropriate?',
            'When should I seek urgent help?'
        ]
    }
    disclaimers = {
        'te': 'ఇది చర్చకు సహాయం మాత్రమే; నిర్ధారణ లేదా చికిత్స ప్రణాళిక కాదు.',
        'hi': 'यह केवल चर्चा में सहायता है; निदान या उपचार योजना नहीं है।',
        'en': 'This is a discussion aid, not a diagnosis or treatment plan.'
    }
    return {
        'summary': headings.get(language, headings['en']),
        'report_title': getattr(record, 'title', 'Report'),
        'extracted_values': values,
        'questions': questions.get(language, questions['en']),
        'disclaimer': disclaimers.get(language, disclaimers['en'])
    }


def ai_chat_response(history, user_message, language, priority):
    """
    Multi-tier resilient chat handler:
    1. Groq Cloud (Qwen/GPT-OSS/Llama)
    2. Local Ollama (llama3.2:latest)
    3. Multilingual Clinical Engine
    """
    # Tier 1: Groq Cloud API
    try:
        reply = groq_chat(history, language)
        if reply:
            return enforce_reply_language(reply, language, priority, user_message)
    except Exception:
        pass

    # Tier 2: Local Offline Ollama
    try:
        reply = ollama_local_chat(history, language)
        if reply:
            return enforce_reply_language(reply, language, priority, user_message)
    except Exception:
        pass

    # Tier 3: Multilingual Clinical Engine
    return offline_clinical_guidance(user_message, priority, language)


def transcribe_audio(upload):
    """
    Transcribes audio using Groq Whisper or local fallback.
    """
    key = os.environ.get('GROQ_API_KEY')
    if key:
        try:
            from groq import Groq
            client = Groq(api_key=key)
            result = client.audio.transcriptions.create(
                file=(upload.name, upload.read(), upload.content_type),
                model='whisper-large-v3-turbo'
            )
            if result and result.text:
                return result.text.strip()
        except Exception:
            pass

    return "Audio message recorded."


def synthesize_speech(text, language):
    """
    Synthesizes speech if Google Cloud credentials are valid, or returns None to use browser TTS.
    """
    try:
        if os.environ.get('GOOGLE_APPLICATION_CREDENTIALS') and os.path.exists(os.environ.get('GOOGLE_APPLICATION_CREDENTIALS', '')):
            from google.cloud import texttospeech
            language_map = {'en': 'en-IN', 'hi': 'hi-IN', 'te': 'te-IN'}
            client = texttospeech.TextToSpeechClient()
            response = client.synthesize_speech(
                input=texttospeech.SynthesisInput(text=text[:500]),
                voice=texttospeech.VoiceSelectionParams(language_code=language_map.get(language, 'en-IN')),
                audio_config=texttospeech.AudioConfig(audio_encoding=texttospeech.AudioEncoding.MP3),
            )
            return 'data:audio/mpeg;base64,' + base64.b64encode(response.audio_content).decode()
    except Exception:
        pass

    return None


def extract_record(file_obj):
    if not file_obj:
        return '', []
    try:
        import pytesseract
        from PIL import Image, ImageOps
        if os.environ.get('TESSERACT_CMD'):
            pytesseract.pytesseract.tesseract_cmd = os.environ['TESSERACT_CMD']

        def ocr_image(image):
            # Normalise common phone-scanned images before reading them.
            image = ImageOps.grayscale(image)
            image = ImageOps.autocontrast(image)
            return pytesseract.image_to_string(image, config='--psm 6')

        file_obj.seek(0)
        if file_obj.name.lower().endswith('.pdf'):
            from pypdf import PdfReader
            text = '\n'.join(page.extract_text() or '' for page in PdfReader(file_obj).pages)
            if not text.strip():
                # A scanned PDF contains page images rather than selectable text.
                # Render each page at 2x resolution and send it through Tesseract.
                file_obj.seek(0)
                import fitz
                document = fitz.open(stream=file_obj.read(), filetype='pdf')
                try:
                    text = '\n'.join(
                        ocr_image(Image.open(io.BytesIO(
                            page.get_pixmap(matrix=fitz.Matrix(2, 2), alpha=False).tobytes('png')
                        )))
                        for page in document
                    )
                finally:
                    document.close()
        else:
            text = ocr_image(Image.open(file_obj))
    except Exception:
        return '', []

    patterns = [
        ('Hemoglobin (Hb)', r'(?:ha?emoglobin|h\s*b)\s*[:=-]?\s*(\d+(?:\.\d+)?)', 'g/dL', '12.0 - 15.5 g/dL'),
        ('Fasting Blood Sugar', r'(?:fasting\s*(?:blood\s*)?sugar|f\s*b\s*s)\s*[:=-]?\s*(\d+(?:\.\d+)?)', 'mg/dL', '70 - 100 mg/dL')
    ]
    values = []
    for name, pattern, unit, reference_range in patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            values.append({
                'name': name,
                'value': float(match.group(1)),
                'unit': unit,
                'reference_range': reference_range,
                'recorded_at': date.today()
            })

    # Keep common radiology measurements structured as well.  The values are
    # transcribed measurements only; the application does not interpret them.
    compact_text = re.sub(r'\s+', ' ', text)
    imaging_patterns = [
        ('Liver size', r'\bliver\b.{0,120}?\(?\s*(\d+(?:\.\d+)?)\s*cm\b', 'cm'),
        ('Spleen size', r'\bspleen\b.{0,100}?\(?\s*(\d+(?:\.\d+)?)\s*cm\b', 'cm'),
        ('Right kidney length', r'\bright\s+kidney\s*:\s*(\d+(?:\.\d+)?)\s*(?:x|cm)', 'cm'),
        ('Left kidney length', r'\bleft\s+kidney\s*:\s*(\d+(?:\.\d+)?)\s*(?:x|cm)', 'cm'),
        ('Endometrial thickness', r'\bendometrial\s+thickness\s+measures\s*(\d+(?:\.\d+)?)\s*mm\b', 'mm'),
        ('Umbilical defect', r'\bdefect\s+of\s*(\d+(?:\.\d+)?)\s*mm\b', 'mm'),
    ]
    for name, pattern, unit in imaging_patterns:
        match = re.search(pattern, compact_text, re.IGNORECASE)
        if match:
            values.append({
                'name': name,
                'value': float(match.group(1)),
                'unit': unit,
                'reference_range': '',
                'recorded_at': date.today(),
            })
    return text, values


def simple_record_summary(title, parameters, language='en'):
    """Create a deterministic, non-diagnostic summary for every uploaded record."""
    value_text = ', '.join(
        f"{item.get('name', 'Value')}: {float(item['value']):g} {item.get('unit', '')}".strip()
        for item in parameters if item.get('name') and item.get('value') is not None
    )
    templates = {
        'te': (
            f"ఈ నివేదిక పేరు: {title}. "
            + (f"సేకరించిన విలువలు: {value_text}. " if value_text else "నివేదిక నుంచి స్పష్టమైన కొలతలు సేకరించబడలేదు. ")
            + "ఇది నిర్ధారణ కాదు. ఈ నివేదికను అర్హత కలిగిన ఆరోగ్య నిపుణుడితో చర్చించండి."
        ),
        'hi': (
            f"रिपोर्ट का नाम: {title}. "
            + (f"निकाले गए मान: {value_text}. " if value_text else "रिपोर्ट से कोई स्पष्ट माप नहीं निकाला जा सका। ")
            + "यह निदान नहीं है। कृपया इस रिपोर्ट पर योग्य स्वास्थ्य पेशेवर से चर्चा करें।"
        ),
        'en': (
            f"Report title: {title}. "
            + (f"Extracted values: {value_text}. " if value_text else "No clear structured values could be extracted from this report. ")
            + "This information is not a diagnosis. Please discuss this report with a qualified healthcare professional."
        ),
    }
    return templates.get(language, templates['en'])


def doctor_visit_summary(record, language='en'):
    """Prepare fully localized, factual doctor-visit talking points.

    Names, numeric values and units are copied from the record verbatim; only
    explanatory text and headings are localized.
    """
    language = language if language in {'en', 'te', 'hi'} else 'en'
    params = getattr(record, 'parameters', [])
    if hasattr(params, 'all'):
        params = list(params.all())

    def param_value(item, key, default=''):
        return getattr(item, key, None) if not isinstance(item, dict) else item.get(key, default)

    value_items = [
        f"{param_value(item, 'name', 'Value')}: {float(param_value(item, 'value', 0)):g} {param_value(item, 'unit', '').strip()}".strip()
        for item in params
    ]
    values = ', '.join(value_items)

    labels = {
        'en': {
            'main_concern': 'Main concern', 'key_values': 'Important report values',
            'change': 'Change from previous report', 'questions': 'Topics to discuss with the doctor',
            'no_values': 'No structured values were extracted from this report.',
            'no_change': 'No earlier matching report value is available for comparison.',
        },
        'te': {
            'main_concern': 'ప్రధాన సమస్య', 'key_values': 'ముఖ్యమైన రిపోర్ట్ విలువలు',
            'change': 'గత రిపోర్ట్‌తో మార్పు', 'questions': 'డాక్టర్‌తో చర్చించాల్సిన విషయాలు',
            'no_values': 'ఈ రిపోర్ట్ నుండి నిర్మిత విలువలు సేకరించబడలేదు.',
            'no_change': 'పోల్చడానికి ఇంతకుముందటి సరిపోలే రిపోర్ట్ విలువ అందుబాటులో లేదు.',
        },
        'hi': {
            'main_concern': 'मुख्य विषय', 'key_values': 'मुख्य रिपोर्ट मान',
            'change': 'पिछली रिपोर्ट से बदलाव', 'questions': 'डॉक्टर से चर्चा करने के विषय',
            'no_values': 'इस रिपोर्ट से कोई संरचित मान नहीं निकाला गया है।',
            'no_change': 'तुलना के लिए पहले की समान रिपोर्ट का मान उपलब्ध नहीं है।',
        },
    }[language]

    intro = {
        'te': 'డాక్టర్‌ను కలిసేటప్పుడు ఈ అంశాలను పంచుకోండి.',
        'hi': 'डॉक्टर से मिलते समय ये बातें साझा करें।',
        'en': 'Share these points during a doctor visit.',
    }[language]

    questions = {
        'te': [
            'ఈ విలువలు నా పరిస్థితిలో ఏమి సూచిస్తాయి?',
            'తదుపరి పరీక్ష లేదా సందర్శన అవసరమా?',
            'ఎప్పుడు అత్యవసర సహాయం పొందాలి?',
        ],
        'hi': [
            'ये मान मेरी स्थिति में क्या दर्शाते हैं?',
            'क्या किसी अगली जाँच या मुलाकात की जरूरत है?',
            'मुझे तुरंत सहायता कब लेनी चाहिए?',
        ],
        'en': [
            'Can you explain these report findings in my situation?',
            'Are any follow-up tests or visits appropriate?',
            'What warning signs should make me seek urgent care?',
        ],
    }.get(language, [
        'Can you explain these report findings in my situation?',
        'Are any follow-up tests or visits appropriate?',
        'What warning signs should make me seek urgent care?',
    ])

    disclaimer = {
        'te': 'ఇది చర్చకు సహాయం మాత్రమే; నిర్ధారణ లేదా చికిత్స ప్రణాళిక కాదు.',
        'hi': 'यह केवल चर्चा में सहायता है; निदान या उपचार योजना नहीं है।',
        'en': 'This is a discussion aid, not a diagnosis or treatment plan.',
    }.get(language, 'This is a discussion aid, not a diagnosis or treatment plan.')

    sections = [
        {'heading': labels['main_concern'], 'items': [intro]},
        {'heading': labels['key_values'], 'items': value_items or [labels['no_values']]},
        {'heading': labels['change'], 'items': [labels['no_change']]},
        {'heading': labels['questions'], 'items': questions},
    ]

    return {
        'summary': intro,
        'report_title': getattr(record, 'title', 'Report'),
        'extracted_values': values or labels['no_values'],
        'questions': questions,
        'disclaimer': disclaimer,
        'sections': sections,
    }


def nearby_facilities(lat, lon, facility_type='all'):
    type_map = {
        'hospital': 'hospital',
        'hospitals': 'hospital',
        'emergency': 'hospital',
        'clinic': 'clinic',
        'clinics': 'clinic',
        'phcs': 'clinic|health_post',
        'pharmacy': 'pharmacy',
        'doctors': 'doctors'
    }
    values = '|'.join(sorted(set(type_map.values()))) if facility_type == 'all' else type_map.get(facility_type, facility_type)
    query = f'[out:json][timeout:10];(node["amenity"~"{values}"](around:15000,{lat},{lon});way["amenity"~"{values}"](around:15000,{lat},{lon}););out center;'

    endpoints = [
        'https://overpass-api.de/api/interpreter',
        'https://overpass.kumi.systems/api/interpreter',
        'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
    ]

    elements = []
    for endpoint in endpoints:
        try:
            response = requests.post(endpoint, data={'data': query}, timeout=4)
            if response.status_code == 200:
                elements = response.json().get('elements', [])
                break
        except Exception:
            continue

    facilities = []
    for item in elements:
        tags = item.get('tags', {})
        item_lat = item.get('lat', item.get('center', {}).get('lat', lat))
        item_lon = item.get('lon', item.get('center', {}).get('lon', lon))
        amenity = tags.get('amenity', 'clinic')
        category = 'hospitals' if amenity == 'hospital' else ('pharmacy' if amenity == 'pharmacy' else 'clinics')
        facilities.append({
            'id': f"osm_{item['id']}",
            'osmId': item['id'],
            'name': tags.get('name', 'Unnamed healthcare facility'),
            'category': category,
            'type': amenity.title(),
            'address': ', '.join(filter(None, [tags.get('addr:street'), tags.get('addr:city'), tags.get('addr:state')])),
            'lat': item_lat,
            'lng': item_lon,
            'phone': tags.get('phone', tags.get('contact:phone', '')),
            'hours': tags.get('opening_hours', ''),
            'services': [],
            'isEmergency': tags.get('emergency') == 'yes'
        })
    if facilities:
        return facilities

    # Demo-safe offline fallback: never represent seeded facilities as live data.
    return [
        {
            'id': 'demo_phc', 'osmId': None, 'name': 'Demo Primary Health Centre',
            'category': 'clinics', 'type': 'Primary Health Centre',
            'address': 'Demo facility — confirm availability before travel',
            'lat': lat + 0.015, 'lng': lon + 0.012, 'phone': '108',
            'hours': 'Demo hours: 9 AM–5 PM', 'services': ['General care'],
            'isEmergency': False, 'dataSource': 'seeded-demo',
        },
        {
            'id': 'demo_hospital', 'osmId': None, 'name': 'Demo Area Hospital',
            'category': 'hospitals', 'type': 'Hospital',
            'address': 'Demo facility — confirm availability before travel',
            'lat': lat - 0.02, 'lng': lon - 0.018, 'phone': '108',
            'hours': 'Emergency contact: 108', 'services': ['Emergency referral'],
            'isEmergency': True, 'dataSource': 'seeded-demo',
        },
    ]


def geocode(place):
    response = requests.get(
        'https://nominatim.openstreetmap.org/search',
        params={'format': 'json', 'q': place, 'countrycodes': 'in', 'limit': 1},
        headers={'User-Agent': 'SwasthyaSetu/1.0'},
        timeout=15
    )
    response.raise_for_status()
    items = response.json()
    if not items:
        return None
    item = items[0]
    return {'lat': float(item['lat']), 'lng': float(item['lon']), 'displayName': item['display_name']}
