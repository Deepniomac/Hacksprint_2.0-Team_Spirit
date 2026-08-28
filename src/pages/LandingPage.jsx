import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  HeartPulse, 
  Bot, 
  MapPin, 
  FileText, 
  PhoneCall, 
  ArrowRight, 
  ShieldCheck, 
  Sparkles, 
  Languages,
  CalendarCheck,
  BellRing,
  Volume2
} from 'lucide-react';
import Button from '../components/common/Button';
import LanguageSelector from '../components/common/LanguageSelector';
import { useLanguage } from '../context/LanguageContext';

export const LandingPage = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();

  const officialFeatures = [
    { title: t('landing.feat1Title'), desc: t('landing.feat1Desc'), icon: Bot, path: "/assistant" },
    { title: t('landing.feat2Title'), desc: t('landing.feat2Desc'), icon: Volume2, path: "/assistant" },
    { title: t('landing.feat3Title'), desc: t('landing.feat3Desc'), icon: MapPin, path: "/find-care" },
    { title: t('landing.feat4Title'), desc: t('landing.feat4Desc'), icon: CalendarCheck, path: "/appointments" },
    { title: t('landing.feat5Title'), desc: t('landing.feat5Desc'), icon: BellRing, path: "/reminders" },
    { title: t('landing.feat6Title'), desc: t('landing.feat6Desc'), icon: FileText, path: "/records" },
    { title: t('landing.feat7Title'), desc: t('landing.feat7Desc'), icon: PhoneCall, path: "/emergency", isEmergency: true }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-brand-50/70 via-slate-50 to-white flex flex-col justify-between">
      
      {/* Top Navigation Header */}
      <header className="px-4 sm:px-8 py-4 flex items-center justify-between border-b border-brand-100 bg-white/80 backdrop-blur-md sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-brand-600 flex items-center justify-center text-white shadow-touch">
            <HeartPulse className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-extrabold text-slate-900 text-lg sm:text-xl leading-tight">
              {t('brand.name')}
            </h1>
            <p className="text-xs text-brand-700 font-semibold hidden sm:block">
              {t('brand.tagline')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <LanguageSelector variant="header" />
          <Button
            variant="danger"
            size="sm"
            onClick={() => navigate('/emergency')}
            icon={PhoneCall}
            className="font-bold text-xs"
          >
            SOS 108
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 text-center flex-1 flex flex-col justify-center">
        
        {/* Hackathon Badge */}
        <div className="inline-flex items-center gap-2 bg-brand-100/90 text-brand-900 px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold mx-auto mb-6 border border-brand-200 shadow-sm">
          <Sparkles className="w-4 h-4 text-brand-600" />
          <span>{t('brand.hackathonBadge')}</span>
        </div>

        {/* Headline & Official Scope Description */}
        <h2 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight max-w-3xl mx-auto mb-4">
          {t('landing.heroTitle')}
        </h2>
        <p className="text-base sm:text-xl text-slate-600 max-w-2xl mx-auto mb-6 font-medium leading-relaxed">
          <strong className="text-brand-800 font-bold">"{t('brand.tagline')}"</strong>
          <br />
          {t('landing.heroDesc')}
        </p>

        {/* Language Selection Bar (Prominent for Rural Citizens) */}
        <div className="bg-white p-4 rounded-2xl shadow-card border border-slate-200 max-w-md mx-auto mb-8">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5 flex items-center justify-center gap-1.5">
            <Languages className="w-4 h-4 text-brand-600" />
            <span>{t('landing.selectLanguagePrompt')}</span>
          </p>
          <LanguageSelector variant="pills" className="w-full flex justify-around" />
        </div>

        {/* Primary Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 max-w-md mx-auto mb-12">
          <Button
            variant="primary"
            size="lg"
            onClick={() => navigate('/dashboard')}
            icon={ArrowRight}
            iconPosition="right"
            className="w-full text-base font-bold shadow-touch"
          >
            {t('landing.enterDashboard')}
          </Button>

          <Button
            variant="secondary"
            size="lg"
            onClick={() => navigate('/assistant')}
            icon={Bot}
            className="w-full text-base font-bold"
          >
            {t('landing.openAssistant')}
          </Button>
        </div>

        {/* Official 9 Features Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-left max-w-4xl mx-auto">
          {officialFeatures.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <div
                key={idx}
                onClick={() => navigate(feat.path)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer select-none group ${
                  feat.isEmergency
                    ? 'bg-red-50/70 border-red-200 hover:border-red-400 hover:shadow-emergency'
                    : 'bg-white border-slate-200 hover:border-brand-300 hover:shadow-card-hover'
                }`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 group-hover:scale-110 transition-transform ${
                  feat.isEmergency ? 'bg-red-600 text-white' : 'bg-brand-50 text-brand-700'
                }`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h4 className="font-bold text-slate-900 text-sm mb-1">{feat.title}</h4>
                <p className="text-xs text-slate-500 leading-snug">{feat.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Non-Diagnostic Safety Callout */}
        <div className="max-w-2xl mx-auto mt-10 p-3.5 bg-amber-50/90 rounded-2xl border border-amber-200 text-xs text-amber-900 flex items-center justify-center gap-2">
          <ShieldCheck className="w-4 h-4 text-amber-700 flex-shrink-0" />
          <span>{t('disclaimer.aiBanner')}</span>
        </div>

      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-slate-400 border-t border-slate-100 bg-white">
        <p>{t('brand.copyright')}</p>
      </footer>
    </div>
  );
};

export default LandingPage;
