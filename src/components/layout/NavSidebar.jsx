import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Bot,
  MapPin,
  CalendarCheck,
  FileText,
  BellRing,
  AlertTriangle,
  User,
  HeartPulse,
  LogOut
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';

export const NavSidebar = ({ className = '' }) => {
  const { t } = useLanguage();
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  // Exactly mapped to the official 9 features
  const navItems = [
    { path: '/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
    { path: '/assistant', label: t('nav.assistant'), icon: Bot, badge: 'AI' },
    { path: '/find-care', label: t('nav.findCare'), icon: MapPin },
    { path: '/appointments', label: t('nav.appointments'), icon: CalendarCheck },
    { path: '/records', label: t('nav.records'), icon: FileText },
    { path: '/reminders', label: t('nav.reminders'), icon: BellRing },
    { path: '/emergency', label: t('nav.emergency'), icon: AlertTriangle, isEmergency: true },
    { path: '/profile', label: t('nav.profile'), icon: User }
  ];

  return (
    <aside className={`hidden md:flex flex-col w-64 bg-white border-r border-slate-200/90 h-screen sticky top-0 z-30 select-none ${className}`}>
      {/* Brand Header */}
      <div className="p-6 border-b border-slate-100 flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-brand-600 flex items-center justify-center text-white shadow-touch flex-shrink-0">
          <HeartPulse className="w-6 h-6" />
        </div>
        <div className="min-w-0">
          <h1 className="text-base font-extrabold text-slate-900 leading-tight truncate">
            {t('brand.name')}
          </h1>
          <p className="text-[11px] font-medium text-brand-700 leading-tight truncate">
            {t('brand.tagline')}
          </p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto" aria-label="Main Navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => {
                if (item.isEmergency) {
                  return `flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-bold transition-all duration-200 ${
                    isActive
                      ? 'bg-red-600 text-white shadow-emergency'
                      : 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                  }`;
                }
                return `flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`;
              }}
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className={`w-5 h-5 flex-shrink-0 ${item.isEmergency && !isActive ? 'text-red-600' : ''}`} />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className={`text-[10px] uppercase tracking-wider font-extrabold px-1.5 py-0.5 rounded-md ${
                      isActive ? 'bg-white/20 text-white' : 'bg-brand-100 text-brand-800'
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer Info & Logout */}
      <div className="p-4 border-t border-slate-100 bg-slate-50/70 space-y-2">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-200/60 transition-colors"
        >
          <div className="flex items-center gap-3">
            <LogOut className="w-4 h-4 text-slate-500" />
            <span>{t('auth.logout')}</span>
          </div>
        </button>

        <div className="text-[11px] text-slate-500 leading-snug px-1">
          <p className="font-bold text-slate-700">AITAM CSE Hackathon 2026</p>
          <p>Rural Health Assistant #2</p>
        </div>
      </div>
    </aside>
  );
};

export default NavSidebar;
