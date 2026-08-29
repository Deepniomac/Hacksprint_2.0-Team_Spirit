import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Send,
  Sparkles,
  RotateCcw,
  Bot,
  Info,
  AlertTriangle,
  HelpCircle,
  PhoneCall,
  Volume2
} from 'lucide-react';
import ChatMessage from '../components/assistant/ChatMessage';
import VoiceVisualizer from '../components/assistant/VoiceVisualizer';
import LanguageSelector from '../components/common/LanguageSelector';
import Button from '../components/common/Button';
import DisclaimerBanner from '../components/common/DisclaimerBanner';
import { useLanguage } from '../context/LanguageContext';
import { useUser } from '../context/UserContext';
import aiService from '../services/aiService';
import { startAudioRecording } from '../services/audioRecorder';
import voiceService from '../services/voiceService';

export const AssistantPage = () => {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const { profile, showToast } = useUser();

  const getInitialMessage = () => ({
    id: 'msg_welcome',
    role: 'assistant',
    content: t('assistant.welcomeMsg'),
    priority: 'GREEN',
    priorityReason: 'Initial health assistance greeting.',
    actionSuggestions: [
      t('assistant.prompt1'),
      t('assistant.prompt2'),
      t('assistant.prompt3')
    ],
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  });

  const [messages, setMessages] = useState(() => [getInitialMessage()]);
  const [inputPrompt, setInputPrompt] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [interimVoiceText, setInterimVoiceText] = useState('');
  const chatBottomRef = useRef(null);
  const recorderRef = useRef(null);
  const conversationIdRef = useRef(null);

  // Update initial message if language switches before any user chat
  useEffect(() => {
    setMessages(prev => {
      if (prev.length === 1 && prev[0].id === 'msg_welcome') {
        return [getInitialMessage()];
      }
      return prev;
    });
  }, [language]);

  const scrollToBottom = () => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isAnalyzing]);

  const handleSendMessage = async (textToSend) => {
    const query = (textToSend || inputPrompt).trim();
    if (!query || isAnalyzing) return;

    const userMsg = {
      id: `usr_${Date.now()}`,
      role: 'user',
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputPrompt('');
    setInterimVoiceText('');
    setIsAnalyzing(true);

    try {
      const response = await aiService.chat(query, language, messages);
      conversationIdRef.current = response.conversationId || conversationIdRef.current;
      setMessages(prev => [...prev, response]);
    } catch (err) {
      console.error('Chat error:', err);
      setMessages(prev => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          content: t('assistant.errorMsg'),
          priority: 'YELLOW',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleToggleListen = async () => {
    if (isListening) {
      setIsListening(false);
      setIsAnalyzing(true);
      try {
        const audio = await recorderRef.current?.stop();
        if (!audio) throw new Error('No audio was captured.');
        const response = await aiService.voice(audio, language, conversationIdRef.current);
        conversationIdRef.current = response.conversationId || conversationIdRef.current;
        setMessages(prev => [
          ...prev,
          { id: `usr_${Date.now()}`, role: 'user', content: response.transcript, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
          response,
        ]);
        aiService.playAudio(response.audioUrl, () => setIsSpeaking(true), () => setIsSpeaking(false), () => {
          setIsSpeaking(false);
          voiceService.speak(response.content, language);
          showToast('Audio could not be played. The reply is shown as text.', 'error');
        });
      } catch (error) {
        console.error('Voice request failed:', error);
        showToast(t('assistant.voicePermissionError'), 'error');
      } finally {
        recorderRef.current = null;
        setIsAnalyzing(false);
      }
      setInterimVoiceText('');
    } else {
      try {
        aiService.stopSpeaking();
        recorderRef.current = await startAudioRecording();
        setIsListening(true);
        setInterimVoiceText('');
      } catch (error) {
        showToast(t('assistant.voicePermissionError'), 'error');
      }
    }
  };

  const handleClearChat = () => {
    aiService.stopSpeaking();
    setMessages([
      {
        id: `msg_${Date.now()}`,
        role: 'assistant',
        content: t('assistant.resetMsg'),
        priority: 'GREEN',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  const suggestedQuestions = [
    t('assistant.prompt1'),
    t('assistant.prompt2'),
    t('assistant.prompt3'),
    t('assistant.prompt4')
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] max-w-4xl mx-auto bg-white rounded-3xl shadow-card border border-slate-200 overflow-hidden">
      
      {/* Pinned Disclaimer Banner at top of chat */}
      <DisclaimerBanner variant="banner" className="text-xs py-2 bg-amber-50/95" />

      {/* Chat Header */}
      <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/80 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-600 to-teal-500 text-white flex items-center justify-center shadow-touch flex-shrink-0">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
              {t('assistant.title')}
            </h2>
            <p className="text-xs text-brand-800 font-medium">
              {t('assistant.subtitle')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <LanguageSelector variant="header" />
          <button
            onClick={handleClearChat}
            className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-200/60 transition-colors touch-target"
            title={t('assistant.clearChat')}
            aria-label={t('assistant.clearChat')}
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Chat Messages Stream */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-2 bg-slate-50/40">
        
        {/* Suggested Quick Prompt Chips */}
        {messages.length <= 2 && (
          <div className="mb-6 p-4 bg-brand-50/70 border border-brand-200/80 rounded-2xl">
            <p className="text-xs font-bold text-brand-900 mb-2.5 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-brand-600" />
              <span>{t('assistant.suggestedPrompts')}</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {suggestedQuestions.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(q)}
                  className="text-left text-xs font-medium p-2.5 rounded-xl bg-white hover:bg-brand-100/60 text-slate-700 hover:text-brand-950 border border-brand-200/60 transition-all shadow-sm"
                >
                  💬 {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Message bubbles */}
        {messages.map((msg) => (
          <ChatMessage
            key={msg.id}
            message={msg}
            onSelectSuggestion={(sugg) => handleSendMessage(sugg)}
          />
        ))}

        {/* Analyzing / Loading Bubble */}
        {isAnalyzing && (
          <div className="flex items-center gap-3 my-4">
            <div className="w-9 h-9 rounded-2xl bg-brand-600 text-white flex items-center justify-center animate-pulse flex-shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div className="p-4 bg-white rounded-2xl rounded-tl-sm border border-slate-200 shadow-sm flex items-center gap-2.5 text-xs sm:text-sm text-brand-900 font-semibold">
              <span className="flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-brand-600"></span>
              </span>
              <span>{t('assistant.analyzing')}</span>
            </div>
          </div>
        )}

        {isSpeaking && (
          <div className="flex items-center gap-2 text-xs font-bold text-brand-800 px-2">
            <Volume2 className="w-4 h-4 animate-pulse" />
            <span>{t('assistant.listenAudio')}</span>
          </div>
        )}

        <div ref={chatBottomRef} />
      </div>

      {/* Input Action Bar (Text + Voice Waveform) */}
      <div className="p-3 sm:p-4 bg-white border-t border-slate-200">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-2 sm:gap-3"
        >
          {/* Real Web Speech Voice Microphone */}
          <VoiceVisualizer
            isListening={isListening}
            onToggleListen={handleToggleListen}
            interimText={interimVoiceText}
          />

          {/* Text Input */}
          <input
            type="text"
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            placeholder={isListening ? t('assistant.listening') : isSpeaking ? t('assistant.listenAudio') : t('assistant.inputPlaceholder')}
            disabled={isAnalyzing || isSpeaking}
            className="flex-1 bg-slate-100 hover:bg-slate-100/80 focus:bg-white text-slate-800 text-sm sm:text-base px-4 py-3 rounded-2xl border border-transparent focus:border-brand-500 focus:ring-2 focus:ring-brand-200 focus:outline-none transition-all touch-target"
          />

          {/* Send Button */}
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={!inputPrompt.trim() || isAnalyzing}
            icon={Send}
            className="rounded-2xl px-4 py-3"
          >
            <span className="hidden sm:inline">{t('assistant.send')}</span>
          </Button>
        </form>
      </div>

    </div>
  );
};

export default AssistantPage;
