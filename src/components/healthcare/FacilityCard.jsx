import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Building2, 
  MapPin, 
  Phone, 
  Clock, 
  CalendarPlus, 
  ExternalLink,
  ShieldCheck
} from 'lucide-react';
import Card, { CardBody, CardFooter } from '../common/Card';
import Button from '../common/Button';
import { useLanguage } from '../../context/LanguageContext';

export const FacilityCard = ({ facility, onSelectOnMap }) => {
  const navigate = useNavigate();
  const { t } = useLanguage();

  if (!facility) return null;

  const getCategoryBadge = (cat) => {
    switch (cat) {
      case 'emergency':
        return { label: t('findCare.emergency'), bg: 'bg-red-50 text-red-700 border-red-200' };
      case 'phcs':
        return { label: t('findCare.phcs'), bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
      case 'hospitals':
        return { label: t('findCare.hospitals'), bg: 'bg-blue-50 text-blue-700 border-blue-200' };
      case 'pharmacy':
        return { label: t('findCare.pharmacy'), bg: 'bg-purple-50 text-purple-700 border-purple-200' };
      default:
        return { label: t('findCare.clinics'), bg: 'bg-teal-50 text-teal-700 border-teal-200' };
    }
  };

  const badge = getCategoryBadge(facility.category);

  return (
    <Card hoverable className="flex flex-col justify-between">
      <CardBody className="p-5">
        <div className="flex items-start justify-between gap-3 mb-2">
          <div>
            <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border mb-1.5 ${badge.bg}`}>
              {badge.label}
            </span>
            <h3 
              onClick={() => navigate(`/find-care/${facility.id}`)}
              className="text-base sm:text-lg font-bold text-slate-900 hover:text-brand-700 cursor-pointer transition-colors"
            >
              {facility.name}
            </h3>
            <p className="text-xs text-slate-500 font-medium">{facility.type}</p>
            {facility.dataSource === 'seeded-demo' && <p className="mt-1 text-[10px] font-bold text-amber-800">DEMO FACILITY — confirm before travel</p>}
          </div>

          <div className="text-right flex-shrink-0">
            <span className="inline-flex items-center px-2.5 py-1 rounded-xl bg-slate-100 font-extrabold text-slate-800 text-sm">
              {facility.distanceKm} km
            </span>
            <p className="text-[10px] text-slate-400 mt-0.5">{t('findCare.distance')}</p>
          </div>
        </div>

        {/* Address */}
        <div className="flex items-start gap-2 text-xs sm:text-sm text-slate-600 mb-3 mt-2">
          <MapPin className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
          <span className="line-clamp-2">{facility.address}</span>
        </div>

        {/* Timing & Phone */}
        <div className="grid grid-cols-2 gap-2 text-xs text-slate-500 mb-3">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <span className="truncate">{facility.hours}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <a href={`tel:${facility.phone}`} className="hover:underline text-slate-700 truncate">
              {facility.phone}
            </a>
          </div>
        </div>

        {/* Schemes */}
        {facility.schemesAccepted && facility.schemesAccepted.length > 0 && (
          <div className="flex items-center gap-1 text-[11px] text-emerald-800 bg-emerald-50/70 px-2.5 py-1 rounded-lg border border-emerald-100">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
            <span className="truncate font-medium">{facility.schemesAccepted.join(' • ')}</span>
          </div>
        )}
      </CardBody>

      <CardFooter className="p-3 bg-slate-50/80 grid grid-cols-2 gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate(`/find-care/${facility.id}`)}
          className="w-full text-xs"
        >
          {t('findCare.viewDetails')}
        </Button>
        <Button
          variant="primary"
          size="sm"
          icon={CalendarPlus}
          onClick={() => navigate(`/appointments/new?facilityId=${facility.id}`)}
          className="w-full text-xs font-semibold"
        >
          {t('findCare.bookAppointment')}
        </Button>
      </CardFooter>
    </Card>
  );
};

export default FacilityCard;
