/**
 * Voice Service: Web Speech API Speech-to-Text (STT) and Text-to-Speech (TTS)
 * Enables seamless voice-based interaction for rural and low-literacy users.
 */

// Mapping app language codes to browser Speech Recognition / Synthesis locales
const LANG_LOCALES = {
  en: 'en-IN',
  te: 'te-IN',
  hi: 'hi-IN'
};

class VoiceService {
  constructor() {
    this.recognition = null;
    this.isListening = false;
    this.synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    this.audioEnabled = typeof window === 'undefined' || localStorage.getItem('swasthya_audio_enabled') !== 'false';
    this.initSpeechRecognition();
  }

  initSpeechRecognition() {
    if (typeof window === 'undefined') return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = false;
      this.recognition.interimResults = true;
      this.recognition.maxAlternatives = 1;
    }
  }

  /**
   * Check if Speech Recognition is supported on this browser/device
   */
  isRecognitionSupported() {
    return !!(typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition));
  }

  /**
   * Check if Speech Synthesis (TTS) is supported
   */
  isSynthesisSupported() {
    return !!(typeof window !== 'undefined' && window.speechSynthesis);
  }

  setAudioEnabled(enabled) {
    this.audioEnabled = Boolean(enabled);
    if (typeof window !== 'undefined') {
      localStorage.setItem('swasthya_audio_enabled', String(this.audioEnabled));
    }
    if (!this.audioEnabled) this.stopSpeaking();
  }

  isAudioEnabled() {
    return this.audioEnabled;
  }

  /**
   * Start listening to voice input
   * @param {string} lang - 'en' | 'te' | 'hi'
   * @param {function} onResult - Callback receiving interim and final transcript
   * @param {function} onError - Error callback
   * @param {function} onEnd - End callback
   */
  startListening(lang = 'en', onResult, onError, onEnd) {
    if (!this.isRecognitionSupported()) {
      if (onError) onError(new Error('Speech recognition is not supported on this browser.'));
      return;
    }

    // Stop any ongoing recognition
    this.stopListening();

    try {
      this.recognition.lang = LANG_LOCALES[lang] || 'en-IN';
      this.isListening = true;

      this.recognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }

        const text = finalTranscript || interimTranscript;
        if (onResult && text) {
          onResult(text, !!finalTranscript);
        }
      };

      this.recognition.onerror = (event) => {
        this.isListening = false;
        console.warn('Speech recognition error:', event.error);
        if (onError) onError(event);
      };

      this.recognition.onend = () => {
        this.isListening = false;
        if (onEnd) onEnd();
      };

      this.recognition.start();
    } catch (err) {
      this.isListening = false;
      if (onError) onError(err);
    }
  }

  /**
   * Stop listening
   */
  stopListening() {
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch (e) {
        // Ignore stop race conditions
      }
      this.isListening = false;
    }
  }

  /**
   * Read aloud text via SpeechSynthesis (TTS)
   * @param {string} text - The text to speak
   * @param {string} lang - 'en' | 'te' | 'hi'
   * @param {function} onStart - Start callback
   * @param {function} onEnd - Finish callback
   */
  speak(text, lang = 'en', onStart, onEnd) {
    if (!this.audioEnabled || !this.isSynthesisSupported() || !text) {
      if (onEnd) onEnd();
      return;
    }

    // Cancel any active utterance
    this.synth.cancel();

    // Clean text of markdown formatting for cleaner audio
    const cleanText = text
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/👉/g, '')
      .replace(/🚨/g, 'Alert: ')
      .replace(/🏥/g, '')
      .replace(/•/g, ', ');

    const utterance = new SpeechSynthesisUtterance(cleanText);
    const targetLocale = LANG_LOCALES[lang] || 'en-IN';
    utterance.lang = targetLocale;
    utterance.rate = 0.95; // Slightly calmer speaking rate for rural clarity
    utterance.pitch = 1.0;

    const voices = this.synth.getVoices();
    const langPrefix = targetLocale.split('-')[0].toLowerCase();
    const sameLanguageVoice = voices.find((voice) => {
      const voiceLang = (voice.lang || '').toLowerCase();
      return voiceLang === targetLocale.toLowerCase() || voiceLang.startsWith(langPrefix);
    });

    const nativeLanguageVoice = sameLanguageVoice || voices.find((voice) => {
      const voiceLang = (voice.lang || '').toLowerCase();
      if (lang === 'te') return voiceLang.includes('te-') || voiceLang.includes('telugu');
      if (lang === 'hi') return voiceLang.includes('hi-') || voiceLang.includes('hindi');
      return voiceLang.includes('en-') || voiceLang.includes('english');
    });

    const nonEnglishVoice = lang !== 'en' ? voices.find((voice) => {
      const voiceLang = (voice.lang || '').toLowerCase();
      return !voiceLang.startsWith('en');
    }) : null;

    const matchedVoice = nativeLanguageVoice || nonEnglishVoice || voices[0];
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    if (onStart) utterance.onstart = onStart;
    utterance.onend = () => {
      if (onEnd) onEnd();
    };
    utterance.onerror = (e) => {
      console.warn('Speech synthesis error:', e);
      if (onEnd) onEnd();
    };

    this.synth.speak(utterance);
  }

  /**
   * Stop any active audio speaking
   */
  stopSpeaking() {
    if (this.synth) {
      this.synth.cancel();
    }
  }
}

export const voiceService = new VoiceService();
export default voiceService;
