import aiClinicalEngine from './aiClinicalEngine';
import voiceService from './voiceService';

// Simulated latency for smooth UX transitions
const delay = (ms = 400) => new Promise(resolve => setTimeout(resolve, ms));

export const aiService = {
  /**
   * Evaluate user symptom query using the clinical engine
   * // TODO: replace with real backend URL: return axios.post('/api/ai/chat', { message, language, history });
   */
  async chat(message, language = 'en', history = []) {
    await delay(500);

    const evaluation = aiClinicalEngine.evaluate(message, language);

    return {
      id: `msg_${Date.now()}`,
      role: 'assistant',
      content: evaluation.content,
      priority: evaluation.priority,
      priorityReason: evaluation.priorityReason,
      actionSuggestions: evaluation.actionSuggestions,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
  },

  /**
   * Listen to user voice via Web Speech API
   */
  listen(language = 'en', onResult, onError, onEnd) {
    voiceService.startListening(language, onResult, onError, onEnd);
  },

  /**
   * Stop voice listening
   */
  stopListening() {
    voiceService.stopListening();
  },

  /**
   * Speak aloud AI response for low-literacy users
   */
  speak(text, language = 'en', onStart, onEnd) {
    voiceService.speak(text, language, onStart, onEnd);
  },

  /**
   * Stop speech audio
   */
  stopSpeaking() {
    voiceService.stopSpeaking();
  }
};

export default aiService;
