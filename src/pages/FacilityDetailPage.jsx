import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Building2, 
  MapPin, 
  Phone, 
  Clock, 
  CalendarPlus, 
  ExternalLink, 
  UserCheck, 
  Bed, 
  ShieldCheck, 
  ArrowLeft,
  Share2,
  Navigation
} from 'lucide-react';
import Button from '../components/common/Button';
import Card, { CardHeader, CardBody, CardFooter } from '../components/common/Card';
import LoadingState from '../components/common/LoadingState';
import ErrorState from '../components/common/ErrorState';
import { useLanguage } from '../context/LanguageContext';
import { useUser } from '../context/UserContext';
import healthcareService from '../services/healthcareService';

export const FacilityDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { showToast } = useUser();

  const [facility, setFacility] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDetail = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await healthcareService.getById(id);
      setFacility(data);
    } catch (err) {
      console.error('Detail error:', err);
      setError(t('facilityDetail.notFoundDesc'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [id]);

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      showToast(t('facilityDetail.shareSuccess'));
    }
  };

  const getDirectionsUrl = () => {
    if (!facility) return '#';
    return `https://www.google.com/maps/dir/?api=1&destination=${facility.lat},${facility.lng}`;
  };

  if (loading) {
    return (
      <LoadingState
        message={t('facilityDetail.loading')}
        subtext={t('facilityDetail.loadingSub')}
        fullPage
      />
    );
  }

  if (error || !facility) {
    return (
      <ErrorState
        title={t('facilityDetail.notFoundTitle')}
        message={error || t('facilityDetail.notFoundDesc')}
        retryLabel={t('facilityDetail.backBtn')}
        onRetry={() => navigate('/find-care')}
      />
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in duration-150">
      
      {/* Back button */}
      <button
        onClick={() => navigate('/find-care')}
        className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 font-bold text-sm transition-colors touch-target"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t('facilityDetail.backBtn')}</span>
      </button>

      {/* Hero Facility Header Card */}
      <Card className="p-6 sm:p-8 bg-white">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 bg-brand-50 text-brand-800 border border-brand-200 rounded-full text-xs font-bold uppercase tracking-wider">
                {facility.type}
              </span>
              <span className="px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full text-xs font-bold">
                ● {facility.hours}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight">
              {facility.name}
            </h1>

            <div className="flex items-start gap-2 text-sm text-slate-600 max-w-xl">
              <MapPin className="w-5 h-5 text-slate-400 flex-shrink-0 mt-0.5" />
              <span>{facility.address} ({facility.distanceKm} km {t('findCare.distance')})</span>
            </div>
          </div>

          {/* Primary Action Group */}
          <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 flex-shrink-0">
            <Button
              variant="primary"
              size="lg"
              icon={CalendarPlus}
              onClick={() => navigate(`/appointments/new?facilityId=${facility.id}`)}
              className="w-full font-bold shadow-touch"
            >
              {t('facilityDetail.bookCta')}
            </Button>
            <a
              href={`tel:${facility.phone}`}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm transition-colors touch-target"
            >
              <Phone className="w-4 h-4 text-slate-600" />
              <span>{t('facilityDetail.callNow')}: {facility.phone}</span>
            </a>
          </div>
        </div>

        {/* Quick Nav Actions Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-6 pt-6 border-t border-slate-100">
          <a
            href={getDirectionsUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 p-3 bg-brand-50 hover:bg-brand-100/80 text-brand-900 rounded-xl text-xs sm:text-sm font-bold transition-colors"
          >
            <Navigation className="w-4 h-4 text-brand-700" />
            <span>{t('facilityDetail.directions')}</span>
          </a>

          <button
            onClick={handleShare}
            className="flex items-center justify-center gap-2 p-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs sm:text-sm font-bold transition-colors"
          >
            <Share2 className="w-4 h-4 text-slate-600" />
            <span>{t('facilityDetail.shareInfo')}</span>
          </button>

          <a
            href={`tel:${facility.emergencyPhone || '108'}`}
            className="col-span-2 sm:col-span-1 flex items-center justify-center gap-2 p-3 bg-red-50 hover:bg-red-100 text-red-700 rounded-xl text-xs sm:text-sm font-bold transition-colors border border-red-200"
          >
            <Phone className="w-4 h-4 text-red-600" />
            <span>{t('facilityDetail.emergencyLine')}: {facility.emergencyPhone || '108'}</span>
          </a>
        </div>
      </Card>

      {/* Available Services & Specialties */}
      <Card className="p-6">
        <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-brand-600" />
          <span>{t('facilityDetail.servicesOffered')}</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {facility.services.map((svc, idx) => (
            <div key={idx} className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100 text-sm font-medium text-slate-800">
              <span className="w-2 h-2 rounded-full bg-brand-500 flex-shrink-0" />
              <span>{svc}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* Bed & Infrastructure Status */}
      {facility.availableBeds && (
        <Card className="p-6">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Bed className="w-5 h-5 text-brand-600" />
            <span>{t('facilityDetail.facilitiesAvailable')}</span>
          </h3>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
              <p className="text-xs text-slate-500 font-semibold uppercase">{t('facilityDetail.totalCapacity')}</p>
              <p className="text-2xl font-black text-slate-900 mt-1">{facility.availableBeds.total}</p>
            </div>
            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200">
              <p className="text-xs text-emerald-800 font-semibold uppercase">{t('facilityDetail.freeBeds')}</p>
              <p className="text-2xl font-black text-emerald-700 mt-1">{facility.availableBeds.free}</p>
            </div>
            <div className="p-4 bg-red-50 rounded-2xl border border-red-200">
              <p className="text-xs text-red-800 font-semibold uppercase">{t('facilityDetail.icuBeds')}</p>
              <p className="text-2xl font-black text-red-700 mt-1">{facility.availableBeds.emergency}</p>
            </div>
          </div>
        </Card>
      )}

      {/* Doctors & ASHA Coordinators on Duty */}
      {facility.doctorsOnDuty && facility.doctorsOnDuty.length > 0 && (
        <Card className="p-6">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-brand-600" />
            <span>{t('facilityDetail.doctorsOnDuty')}</span>
          </h3>
          <div className="space-y-3">
            {facility.doctorsOnDuty.map((doc, idx) => (
              <div key={idx} className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">{doc.name}</h4>
                  <p className="text-xs text-slate-500">{doc.role} • {doc.dept}</p>
                </div>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                  {t('facilityDetail.onDutyToday')}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

    </div>
  );
};

export default FacilityDetailPage;
