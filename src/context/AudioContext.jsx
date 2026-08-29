import React, { createContext, useContext, useEffect, useState } from 'react';
import aiService from '../services/aiService';
import voiceService from '../services/voiceService';

const AudioContext = createContext();

export const AudioProvider = ({ children }) => {
  const [audioEnabled, setAudioEnabled] = useState(() => localStorage.getItem('swasthya_audio_enabled') !== 'false');

  useEffect(() => {
    voiceService.setAudioEnabled(audioEnabled);
    if (!audioEnabled) aiService.stopSpeaking();
  }, [audioEnabled]);

  return <AudioContext.Provider value={{ audioEnabled, setAudioEnabled }}>{children}</AudioContext.Provider>;
};

export const useAudio = () => {
  const context = useContext(AudioContext);
  if (!context) throw new Error('useAudio must be used within an AudioProvider');
  return context;
};
