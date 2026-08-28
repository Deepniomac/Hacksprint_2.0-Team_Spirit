import React from 'react';
import { Mic, MicOff, Volume2 } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export const VoiceVisualizer = ({ isListening, onToggleListen, interimText = '' }) => {
  const { t, language } = useLanguage();

  if (!isListening) {
    return (
      <button
        onClick={onToggleListen}
        type="button"
        className="w-12 h-12 rounded-2xl bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-300 flex items-center justify-center transition-all duration-200 shadow-sm hover:scale-105 active:scale-95 touch-target flex-shrink-0"
        aria-label={t('assistant.tapToSpeak')}
        title={t('assistant.tapToSpeak')}
      >
        <Mic className="w-6 h-6" />
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2.5 bg-brand-50 border-2 border-brand-500 px-3.5 py-1.5 rounded-2xl shadow-md animate-in fade-in zoom-in-95 duration-150 max-w-full">
      {/* Pulse button to stop recording */}
      <button
        onClick={onToggleListen}
        type="button"
        className="w-9 h-9 rounded-xl bg-red-600 hover:bg-red-700 text-white flex items-center justify-center transition-all shadow-emergency animate-pulse touch-target flex-shrink-0"
        aria-label={t('assistant.tapToStop')}
        title={t('assistant.tapToStop')}
      >
        <MicOff className="w-4 h-4" />
      </button>

      {/* Dynamic Sound Waveform Animation */}
      <div className="flex items-center gap-1 h-6 px-1 flex-shrink-0">
        <span className="w-1 bg-brand-600 rounded-full animate-wave-bar" style={{ animationDelay: '0ms' }}></span>
        <span className="w-1 bg-brand-600 rounded-full animate-wave-bar" style={{ animationDelay: '150ms', height: '20px' }}></span>
        <span className="w-1 bg-brand-500 rounded-full animate-wave-bar" style={{ animationDelay: '300ms', height: '24px' }}></span>
        <span className="w-1 bg-brand-600 rounded-full animate-wave-bar" style={{ animationDelay: '450ms', height: '16px' }}></span>
        <span className="w-1 bg-brand-500 rounded-full animate-wave-bar" style={{ animationDelay: '200ms', height: '22px' }}></span>
      </div>

      <div className="text-left min-w-0 pr-1">
        <p className="text-xs font-bold text-brand-950 leading-tight truncate">
          {interimText ? `"${interimText}"` : t('assistant.listening')}
        </p>
        <p className="text-[10px] text-brand-700">
          {t('assistant.voiceFinishHint')}
        </p>
      </div>
    </div>
  );
};

export default VoiceVisualizer;
