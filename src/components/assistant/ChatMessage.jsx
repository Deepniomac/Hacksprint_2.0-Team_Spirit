import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Bot, 
  User, 
  AlertOctagon, 
  ArrowRight, 
  Volume2, 
  VolumeX, 
  ShieldCheck, 
  Sparkles 
} from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import Button from '../common/Button';
import { useLanguage } from '../../context/LanguageContext';
import aiService from '../../services/aiService';
import voiceService from '../../services/voiceService';

export const ChatMessage = ({ message, onSelectSuggestion }) => {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPreparingAudio, setIsPreparingAudio] = useState(false);
  const audioRef = useRef(null);

  const isUser = message.role === 'user';

  if (isUser) {
    return (
      <div className="flex items-end justify-end gap-2.5 my-3">
        <div className="max-w-[85%] sm:max-w-[70%] bg-brand-600 text-white p-4 rounded-2xl rounded-tr-sm shadow-sm">
          <p className="text-sm sm:text-base leading-relaxed whitespace-pre-wrap">{message.content}</p>
          <span className="block text-[10px] text-brand-100 text-right mt-1.5 opacity-80">
            {message.timestamp}
          </span>
        </div>
        <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-xs font-bold flex-shrink-0">
          <User className="w-4 h-4" />
        </div>
      </div>
    );
  }

  // AI Assistant Message Bubble
  const isRedPriority = message.priority === 'RED';

  const handleToggleSpeak = async () => {
    if (isSpeaking) {
      aiService.stopSpeaking();
      audioRef.current = null;
      setIsSpeaking(false);
      return;
    }

    setIsPreparingAudio(true);
    try {
      const audioUrl = await aiService.speakWithServer(message.content, language);
      if (audioUrl) {
        audioRef.current = aiService.playAudio(audioUrl, () => setIsSpeaking(true), () => setIsSpeaking(false), () => {
          setIsSpeaking(false);
          voiceService.speak(message.content, language);
        });
        return;
      }

      setIsSpeaking(true);
      voiceService.speak(message.content, language, () => setIsSpeaking(true), () => setIsSpeaking(false));
    } catch (error) {
      setIsSpeaking(true);
      voiceService.speak(message.content, language, () => setIsSpeaking(true), () => setIsSpeaking(false));
    } finally {
      setIsPreparingAudio(false);
    }
  };

  const getAudioLabel = () => {
    return isPreparingAudio ? 'Preparing audio...' : isSpeaking ? t('assistant.stopAudio') : t('assistant.listenAudio');
  };

  return (
    <div className="flex items-start gap-3 my-4">
      <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-brand-600 to-teal-400 text-white flex items-center justify-center shadow-touch flex-shrink-0 mt-1">
        <Bot className="w-5 h-5" />
      </div>

      <div className="flex-1 max-w-[95%] sm:max-w-[85%]">
        <div className={`p-4 sm:p-5 rounded-2xl rounded-tl-sm border shadow-card transition-all ${
          isRedPriority 
            ? 'bg-red-50/95 border-red-300 ring-2 ring-red-500/20' 
            : 'bg-white border-slate-200'
        }`}>
          
          {/* Priority, Triage Header & Audio Listen Button */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              {message.priority && (
                <StatusBadge 
                  status={message.priority} 
                  label={
                    message.priority === 'RED' ? t('assistant.priorityRed') :
                    message.priority === 'YELLOW' ? t('assistant.priorityYellow') :
                    t('assistant.priorityGreen')
                  } 
                />
              )}
            </div>

            {/* Read Aloud Audio Button for Low-Literacy Users */}
            <button
              onClick={handleToggleSpeak}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                isSpeaking
                  ? 'bg-brand-600 text-white shadow-sm animate-pulse'
                  : 'bg-brand-50 hover:bg-brand-100 text-brand-800 border border-brand-200'
              }`}
              title={getAudioLabel()}
              aria-label={getAudioLabel()}
            >
              {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-brand-600" />}
              <span>{getAudioLabel()}</span>
            </button>
          </div>

          {/* Message Text */}
          <div className="text-sm sm:text-base text-slate-800 leading-relaxed whitespace-pre-wrap">
            {message.content}
          </div>

          {/* Red Flag Emergency Escalation Callout */}
          {isRedPriority && (
            <div className="mt-4 p-4 bg-red-600 text-white rounded-xl shadow-emergency animate-pulse">
              <div className="flex items-start gap-3">
                <AlertOctagon className="w-6 h-6 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-black text-sm uppercase tracking-wide">
                    {t('assistant.escalateAlert')}
                  </h4>
                  <p className="text-xs text-red-100 mt-1">
                    {t('assistant.escalateSubtext')}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
                    <a
                      href="tel:108"
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white text-red-700 hover:bg-red-50 rounded-xl font-black text-xs sm:text-sm shadow-md"
                    >
                      <span>{t('assistant.call108Now')}</span>
                    </a>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate('/emergency')}
                      className="w-full bg-red-700/80 hover:bg-red-800 text-white font-bold border-white/40 text-xs"
                      icon={ArrowRight}
                      iconPosition="right"
                    >
                      {t('assistant.escalateButton')}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Action Suggestions */}
          {message.actionSuggestions && message.actionSuggestions.length > 0 && !isRedPriority && (
            <div className="mt-4 pt-3 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-500 mb-2">{t('assistant.recommendedSteps')}</p>
              <div className="flex flex-wrap gap-1.5">
                {message.actionSuggestions.map((sugg, idx) => (
                  <button
                    key={idx}
                    onClick={() => onSelectSuggestion && onSelectSuggestion(sugg)}
                    className="text-xs px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-brand-50 text-slate-700 hover:text-brand-900 border border-slate-200 hover:border-brand-300 transition-all font-medium text-left shadow-2xs"
                  >
                    👉 {sugg}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatMessage;
