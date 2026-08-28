import React, { useState, useEffect } from 'react';
import { 
  PhoneCall, 
  AlertOctagon, 
  MapPin, 
  Share2, 
  Navigation, 
  ShieldAlert, 
  HeartHandshake, 
  Clock, 
  Copy,
  CheckCircle2,
  MessageCircle,
  Sparkles
} from 'lucide-react';
import Button from '../components/common/Button';
import Card, { CardHeader, CardBody, CardFooter } from '../components/common/Card';
import LoadingState from '../components/common/LoadingState';
import ErrorState from '../components/common/ErrorState';
import { useLanguage } from '../context/LanguageContext';
import { useUser } from '../context/UserContext';
import emergencyService from '../services/emergencyService';

export const EmergencyPage = () => {
  const { t } = useLanguage();
  const { profile, showToast } = useUser();

  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [gpsLocation, setGpsLocation] = useState(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationSharedSuccess, setLocationSharedSuccess] = useState(false);

  const fetchEmergencyData = async () => {
    try {
      setLoading(true);
      setError(null);
      const loc = await emergencyService.getCurrentLocation();
      setGpsLocation(loc);
      const facs = await emergencyService.getFacilities(loc.lat, loc.lng);
      setFacilities(facs);
    } catch (err) {
      console.error('Emergency fetch error:', err);
      setError(t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmergencyData();
  }, []);

  const handleShareLocation = async () => {
    try {
      const loc = gpsLocation || await emergencyService.getCurrentLocation();
      const mapsUrl = `https://www.google.com/maps?q=${loc.lat},${loc.lng}`;
      const shareText = `🚨 EMERGENCY MEDICAL ALERT: Patient ${profile.name} requires urgent medical assistance near ${profile.village}, ${profile.district}. Live GPS location: ${mapsUrl}`;

      if (navigator.share) {
        await navigator.share({
          title: 'Medical Emergency Alert - SwasthyaSetu AI',
          text: shareText,
          url: mapsUrl
        });
        showToast(t('emergency.sosSharedToast'));
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        setLocationSharedSuccess(true);
        showToast(t('emergency.locationCopied'));
        setTimeout(() => setLocationSharedSuccess(false), 5000);
      }
    } catch (err) {
      console.warn('Share location error:', err);
    }
  };

  const getWhatsAppAlertUrl = () => {
    const loc = gpsLocation || { lat: 18.6186, lng: 84.2345 };
    const phone = profile.emergencyContact?.phone || '9440188776';
    return emergencyService.createWhatsAppSosLink(phone, loc.lat, loc.lng, profile.name);
  };

  const nearestFacility = facilities[0];

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in duration-150">
      
      {/* High-Urgency Header Banner */}
      <div className="bg-red-600 rounded-3xl p-6 sm:p-8 text-white shadow-emergency border-2 border-red-500 relative overflow-hidden">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center flex-shrink-0 animate-pulse">
            <AlertOctagon className="w-8 h-8 text-white" />
          </div>
          <div>
            <span className="inline-block bg-white text-red-700 text-xs px-3 py-1 rounded-full font-black uppercase tracking-wider mb-2">
              {t('emergency.highPriorityBadge')}
            </span>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
              {t('emergency.title')}
            </h1>
            <p className="text-red-100 text-sm sm:text-base mt-1 max-w-xl">
              {t('emergency.subtitle')}
            </p>
          </div>
        </div>

        {/* Clear Medical Scope Disclaimer */}
        <div className="mt-4 pt-4 border-t border-red-500/80 text-xs text-red-100/90 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 flex-shrink-0" />
          <span>{t('emergency.disclaimerNotice')}</span>
        </div>
      </div>

      {/* 1-Tap Direct Helpline Grid (108 Ambulance, 102 Maternity, Saved Family Contact) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        
        {/* 108 Emergency Ambulance */}
        <a
          href="tel:108"
          className="p-5 rounded-2xl bg-red-600 hover:bg-red-700 active:scale-98 text-white shadow-emergency transition-all flex flex-col justify-between group touch-target"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-12 h-12 rounded-xl bg-white text-red-600 flex items-center justify-center font-black text-xl shadow-sm">
              108
            </div>
            <PhoneCall className="w-6 h-6 animate-bounce" />
          </div>
          <div>
            <h3 className="font-extrabold text-lg leading-snug">
              {t('emergency.sosCall108')}
            </h3>
            <p className="text-xs text-red-100 mt-0.5">{t('emergency.sosCall108Sub')}</p>
          </div>
        </a>

        {/* 102 Janani Express Maternity */}
        <a
          href="tel:102"
          className="p-5 rounded-2xl bg-amber-600 hover:bg-amber-700 active:scale-98 text-white shadow-md transition-all flex flex-col justify-between group touch-target"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-12 h-12 rounded-xl bg-white text-amber-600 flex items-center justify-center font-black text-xl shadow-sm">
              102
            </div>
            <PhoneCall className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-extrabold text-lg leading-snug">
              {t('emergency.sosCall102')}
            </h3>
            <p className="text-xs text-amber-100 mt-0.5">{t('emergency.sosCall102Sub')}</p>
          </div>
        </a>

        {/* Saved Family Emergency Contact */}
        <a
          href={`tel:${profile.emergencyContact?.phone || '112'}`}
          className="p-5 rounded-2xl bg-slate-900 hover:bg-black active:scale-98 text-white shadow-md transition-all flex flex-col justify-between group touch-target"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-12 h-12 rounded-xl bg-slate-800 text-white flex items-center justify-center font-black text-sm border border-slate-700">
              SOS
            </div>
            <HeartHandshake className="w-6 h-6 text-brand-400" />
          </div>
          <div>
            <h3 className="font-extrabold text-lg leading-snug">
              {profile.emergencyContact?.name || t('emergency.callContact')}
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              {profile.emergencyContact?.phone} ({profile.emergencyContact?.relation})
            </p>
          </div>
        </a>

      </div>

      {/* Share GPS Location & WhatsApp SOS Alert Card */}
      <Card className="p-6 bg-white border-2 border-brand-300 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-brand-600" />
              <span>{t('emergency.shareLocation')}</span>
            </h3>
            <p className="text-xs sm:text-sm text-slate-500">
              {t('emergency.liveCoordinates')}: <strong>{gpsLocation ? `${gpsLocation.lat.toFixed(4)}, ${gpsLocation.lng.toFixed(4)}` : 'Tekkali GPS'}</strong> ({gpsLocation?.accuracy || 'Active'})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="primary"
              size="md"
              onClick={handleShareLocation}
              icon={Share2}
              className="font-bold shadow-touch"
            >
              {locationSharedSuccess ? t('emergency.locationCopied') : t('emergency.copyLocationBtn')}
            </Button>

            <a
              href={getWhatsAppAlertUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm shadow-sm transition-all"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{t('emergency.sendWhatsAppSos')}</span>
            </a>
          </div>
        </div>

        {locationSharedSuccess && (
          <div className="mt-3 p-3 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2 border border-emerald-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{t('emergency.locationCopied')}</span>
          </div>
        )}
      </Card>

      {/* Nearest 24x7 Emergency Hospital Card */}
      {loading ? (
        <LoadingState message={t('emergency.loading')} iconType="pulse" />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchEmergencyData} />
      ) : nearestFacility && (
        <Card className="p-6 bg-white border-2 border-red-200">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-xs font-extrabold uppercase tracking-wider">
              {t('emergency.nearestEmergency')}
            </span>
            <span className="text-sm font-extrabold text-slate-900">
              {nearestFacility.distanceKm} {t('emergency.kmAway')} (~{nearestFacility.ambulanceEtaMinutes} {t('emergency.minsEta')})
            </span>
          </div>

          <h3 className="text-xl font-bold text-slate-900 mb-1">
            {nearestFacility.name}
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 mb-4">
            {nearestFacility.address}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100">
            <a
              href={`tel:${nearestFacility.directLine}`}
              className="flex items-center justify-center gap-2 p-3.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-sm shadow-sm transition-colors"
            >
              <PhoneCall className="w-4 h-4" />
              <span>{t('emergency.callCasualtyDesk')}: {nearestFacility.directLine}</span>
            </a>

            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(nearestFacility.name + ' ' + nearestFacility.address)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 p-3.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold text-sm transition-colors"
            >
              <Navigation className="w-4 h-4 text-slate-600" />
              <span>{t('emergency.openLiveRoute')}</span>
            </a>
          </div>
        </Card>
      )}

      {/* Clinical Urgency Guidance */}
      <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 text-xs text-amber-900 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          {t('emergency.ambulanceNote')}
        </p>
      </div>

    </div>
  );
};

export default EmergencyPage;
