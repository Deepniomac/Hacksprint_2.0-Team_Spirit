import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HeartPulse, User, PhoneCall, AlertTriangle } from 'lucide-react';
import LanguageSelector from '../common/LanguageSelector';
import EmergencyButton from './EmergencyButton';
import { useLanguage } from '../../context/LanguageContext';
import { useUser } from '../../context/UserContext';

export const Header = ({ className = '' }) => {
  const { t } = useLanguage();
  const { profile } = useUser();
  const navigate = useNavigate();

  return (
    <header className={`bg-white border-b border-slate-200/90 sticky top-0 z-20 ${className}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          
          {/* Brand Logo & Name */}
          <div className="flex items-center gap-3">
            <Link to="/dashboard" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-brand-600 group-hover:bg-brand-700 flex items-center justify-center text-white shadow-sm transition-colors flex-shrink-0">
                <HeartPulse className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="font-extrabold text-slate-900 text-base leading-tight">
                  {t('brand.name')}
                </span>
                <span className="text-[10px] text-brand-700 font-medium hidden sm:inline leading-none">
                  {t('brand.tagline')}
                </span>
              </div>
            </Link>
          </div>

          {/* Right Action Bar */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Language Selector (Instant Switcher) */}
            <LanguageSelector variant="header" />

            {/* Emergency SOS Header Button */}
            <EmergencyButton variant="header" />

            {/* Profile Avatar / Link */}
            <Link
              to="/profile"
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 transition-colors touch-target"
              aria-label="User Profile"
            >
              <User className="w-4 h-4 text-slate-600" />
              {profile.name && (
                <span className="text-xs font-bold text-slate-800 hidden md:inline max-w-[100px] truncate">
                  {profile.name}
                </span>
              )}
            </Link>
          </div>

        </div>
      </div>
    </header>
  );
};

export default Header;
