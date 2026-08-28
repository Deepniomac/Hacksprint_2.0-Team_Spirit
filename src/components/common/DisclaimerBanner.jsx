import React from 'react';
import { ShieldAlert, Info } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export const DisclaimerBanner = ({
  variant = 'banner', // 'banner', 'callout', 'compact'
  className = ''
}) => {
  const { t } = useLanguage();

  const disclaimerText = t('disclaimer.aiBanner');

  if (variant === 'compact') {
    return (
      <div className={`flex items-center gap-2 text-xs text-amber-800 bg-amber-50/90 border border-amber-200/80 px-3 py-1.5 rounded-lg ${className}`}>
        <Info className="w-4 h-4 text-amber-600 flex-shrink-0" />
        <span className="leading-tight">{disclaimerText}</span>
      </div>
    );
  }

  if (variant === 'callout') {
    return (
      <div className={`p-4 bg-amber-50/80 border-l-4 border-amber-500 rounded-r-xl text-amber-900 shadow-sm ${className}`}>
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="font-semibold text-sm text-amber-900 mb-0.5">Clinical Disclaimer</h4>
            <p className="text-xs sm:text-sm text-amber-800/90 leading-relaxed">{disclaimerText}</p>
          </div>
        </div>
      </div>
    );
  }

  // Default pinned banner
  return (
    <aside 
      aria-label="Medical AI Disclaimer" 
      className={`w-full bg-gradient-to-r from-amber-50 via-amber-50/90 to-yellow-50 border-b border-amber-200/80 px-4 py-2.5 shadow-sm ${className}`}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2.5 text-center text-xs sm:text-sm text-amber-900 font-medium">
        <ShieldAlert className="w-4 h-4 text-amber-700 flex-shrink-0" aria-hidden="true" />
        <span>{disclaimerText}</span>
      </div>
    </aside>
  );
};

export default DisclaimerBanner;

