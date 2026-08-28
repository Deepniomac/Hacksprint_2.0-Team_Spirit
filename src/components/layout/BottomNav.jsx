import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Bot,
  MapPin,
  FileText,
  BellRing,
  User
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export const BottomNav = ({ className = '' }) => {
  const { t } = useLanguage();

  const mobileNavItems = [
    { path: '/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
    { path: '/assistant', label: t('nav.assistant'), icon: Bot, isAi: true },
    { path: '/find-care', label: t('nav.findCare'), icon: MapPin },
    { path: '/records', label: t('nav.records'), icon: FileText },
    { path: '/reminders', label: t('nav.reminders'), icon: BellRing },
    { path: '/profile', label: t('nav.profile'), icon: User }
  ];

  return (
    <nav 
      aria-label="Mobile Navigation"
      className={`md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-200/90 z-30 px-2 py-1 shadow-lg ${className}`}
    >
      <div className="flex items-center justify-around">
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center py-1.5 px-2 rounded-xl transition-all duration-200 touch-target ${
                  isActive
                    ? 'text-brand-700 font-bold'
                    : 'text-slate-500 hover:text-slate-800 font-medium'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div className="relative">
                    <Icon className={`w-5 h-5 ${isActive ? 'text-brand-600 stroke-[2.5]' : 'text-slate-500'}`} />
                    {item.isAi && (
                      <span className="absolute -top-1 -right-2 flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-500"></span>
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] mt-0.5 max-w-[58px] truncate text-center leading-tight">
                    {item.label}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
