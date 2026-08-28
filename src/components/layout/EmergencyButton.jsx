import React from 'react';
import { useNavigate } from 'react-router-dom';
import { PhoneCall, AlertOctagon } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export const EmergencyButton = ({ variant = 'floating', className = '' }) => {
  const navigate = useNavigate();
  const { t } = useLanguage();

  if (variant === 'header') {
    return (
      <button
        onClick={() => navigate('/emergency')}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white rounded-xl font-bold text-xs sm:text-sm shadow-sm hover:shadow-emergency transition-all duration-200 touch-target ${className}`}
        aria-label="Emergency SOS Help"
      >
        <AlertOctagon className="w-4 h-4 animate-pulse" />
        <span>SOS 108</span>
      </button>
    );
  }

  // Floating button visible across all screens
  return (
    <div className={`fixed bottom-20 sm:bottom-8 right-4 sm:right-8 z-40 ${className}`}>
      <button
        onClick={() => navigate('/emergency')}
        className="group relative flex items-center justify-center p-3.5 sm:px-5 sm:py-3.5 bg-red-600 hover:bg-red-700 active:scale-95 text-white rounded-full shadow-emergency border-2 border-white/80 transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-red-300"
        aria-label="1-Tap Emergency Assistance"
      >
        {/* Animated pulse ring */}
        <span className="absolute -inset-1 rounded-full bg-red-500 opacity-75 animate-ping -z-10" />
        
        <PhoneCall className="w-6 h-6 text-white animate-bounce flex-shrink-0" />
        <span className="hidden sm:inline ml-2.5 font-extrabold text-sm tracking-wide">
          EMERGENCY SOS
        </span>
      </button>
    </div>
  );
};

export default EmergencyButton;

