import apiClient from './apiClient';
import voiceService from './voiceService';
let activeAudio = null;
export const aiService = {
  async chat(message, language = 'en', history = []) {
    const conversationId = history.find((item) => item.conversationId)?.conversationId;
    const { data } = await apiClient.post('/ai/chat/', { message, language, conversation_id: conversationId });
    return { id: `msg_${Date.now()}`, role: 'assistant', content: data.reply, priority: data.care_priority?.toUpperCase(), priorityReason: data.escalate ? 'Emergency escalation needed.' : '', actionSuggestions: [], conversationId: data.conversation_id, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
  },
  async voice(audio, language = 'en', conversationId = null, reportId = null) {
    const form = new FormData(); form.append('audio', audio, 'voice-question.webm'); form.append('language', language); if (conversationId) form.append('conversation_id', conversationId); if (reportId) form.append('report_id', reportId);
    const { data } = await apiClient.post('/ai/voice/', form);
    return { transcript: data.transcript, audioUrl: data.audio_url, id: `msg_${Date.now()}`, role: 'assistant', content: data.reply, priority: data.care_priority?.toUpperCase(), conversationId: data.conversation_id };
  },
  async speakWithServer(text, language = 'en') {
    const { data } = await apiClient.post('/ai/tts/', { text, language });
    return data.audio_url;
  },
  playAudio(audioUrl, onStart, onEnd, onError) {
    if (!voiceService.isAudioEnabled() || !audioUrl) {
      if (onEnd) onEnd();
      return null;
    }
    // One audio source at a time: stop browser TTS and any prior server audio.
    voiceService.stopSpeaking();
    if (activeAudio) {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    }
    const audio = new Audio(audioUrl);
    activeAudio = audio;
    audio.onplay = onStart;
    audio.onended = () => { if (activeAudio === audio) activeAudio = null; onEnd?.(); };
    audio.onerror = onError;
    audio.play().catch(onError);
    return audio;
  },
  listen(language, onResult, onError, onEnd) { voiceService.startListening(language, onResult, onError, onEnd); },
  stopListening() { voiceService.stopListening(); },
  speak(text, language, onStart, onEnd) { voiceService.speak(text, language, onStart, onEnd); },
  stopSpeaking() {
    if (activeAudio) {
      activeAudio.pause();
      activeAudio.currentTime = 0;
      activeAudio = null;
    }
    voiceService.stopSpeaking();
  },
};
export default aiService;
