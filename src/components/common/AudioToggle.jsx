import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useAudio } from '../../context/AudioContext';

const AudioToggle = () => {
  const { audioEnabled, setAudioEnabled } = useAudio();
  const label = audioEnabled ? '🔊 Audio ON' : '🔇 Audio OFF';

  return (
    <button
      type="button"
      onClick={() => setAudioEnabled((enabled) => !enabled)}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors touch-target ${audioEnabled ? 'bg-brand-50 hover:bg-brand-100 text-brand-800 border-brand-200' : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'}`}
      aria-label={label}
      title={label}
    >
      {audioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
};

export default AudioToggle;
