import React from 'react';
import { Loader2, HeartPulse, Stethoscope, Sparkles } from 'lucide-react';

export const LoadingState = ({
  message = 'Loading information...',
  subtext,
  iconType = 'default', // 'default', 'pulse', 'stethoscope', 'ai'
  fullPage = false,
  className = ''
}) => {
  const getIcon = () => {
    switch (iconType) {
      case 'pulse':
        return (
          <div className="relative flex items-center justify-center">
            <div className="w-16 h-16 rounded-full bg-brand-100 animate-ping absolute opacity-40"></div>
            <div className="w-14 h-14 rounded-full bg-brand-50 border-2 border-brand-500 flex items-center justify-center relative">
              <HeartPulse className="w-7 h-7 text-brand-600 animate-pulse" />
            </div>
          </div>
        );
      case 'stethoscope':
        return (
          <div className="w-14 h-14 rounded-full bg-blue-50 border-2 border-blue-500 flex items-center justify-center">
            <Stethoscope className="w-7 h-7 text-blue-600 animate-bounce" />
          </div>
        );
      case 'ai':
        return (
          <div className="w-14 h-14 rounded-full bg-purple-50 border-2 border-purple-500 flex items-center justify-center">
            <Sparkles className="w-7 h-7 text-purple-600 animate-spin" />
          </div>
        );
      default:
        return <Loader2 className="w-10 h-10 text-brand-600 animate-spin" />;
    }
  };

  const containerClasses = fullPage
    ? 'min-h-[60vh] flex flex-col items-center justify-center p-8'
    : 'py-12 px-6 flex flex-col items-center justify-center';

  return (
    <div className={`${containerClasses} ${className}`} role="status" aria-live="polite">
      {getIcon()}
      <h4 className="mt-4 text-base sm:text-lg font-semibold text-slate-800 text-center">
        {message}
      </h4>
      {subtext && (
        <p className="mt-1 text-sm text-slate-500 text-center max-w-sm">
          {subtext}
        </p>
      )}
    </div>
  );
};

export default LoadingState;

