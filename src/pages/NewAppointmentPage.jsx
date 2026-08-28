import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { 
  CalendarPlus, 
  ArrowLeft, 
  CheckCircle2, 
  Building2, 
  Clock, 
  FileText, 
  Sparkles,
  ArrowRight
} from 'lucide-react';
import Button from '../components/common/Button';
import Card, { CardHeader, CardBody, CardFooter } from '../components/common/Card';
import LoadingState from '../components/common/LoadingState';
import { useLanguage } from '../context/LanguageContext';
import { useUser } from '../context/UserContext';
import appointmentsService from '../services/appointmentsService';
import healthcareService from '../services/healthcareService';

export const NewAppointmentPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preSelectedFacilityId = searchParams.get('facilityId') || '';

  const { t } = useLanguage();
  const { profile, showToast } = useUser();

  const [facilities, setFacilities] = useState([]);
  const [loadingFacilities, setLoadingFacilities] = useState(true);
  const [selectedFacilityId, setSelectedFacilityId] = useState(preSelectedFacilityId || '');
  const [department, setDepartment] = useState('');
  const [preferredDate, setPreferredDate] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  });
  const [preferredTime, setPreferredTime] = useState('');
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [createdAppointment, setCreatedAppointment] = useState(null);

  const departments = t('newAppointment.departments', [
    'General Medicine & NCD Clinic',
    'Maternal & Antenatal Care (ANC)',
    'Pediatrics & Child Immunization',
    'Diabetes & Blood Pressure Management',
    'Clinical Pathology / Lab Diagnostics',
    'Eye & Dental Basic Screening'
  ]);

  const timeSlots = t('newAppointment.timeSlots', [
    '09:00 AM - 11:00 AM (Morning)',
    '11:00 AM - 01:00 PM (Mid-Day)',
    '02:00 PM - 04:00 PM (Afternoon)',
    '04:00 PM - 06:00 PM (Evening)'
  ]);

  useEffect(() => {
    if (departments.length > 0 && !department) {
      setDepartment(departments[0]);
    }
    if (timeSlots.length > 0 && !preferredTime) {
      setPreferredTime(timeSlots[0]);
    }
  }, [departments, timeSlots]);

  useEffect(() => {
    const loadFacilities = async () => {
      try {
        setLoadingFacilities(true);
        const data = await healthcareService.getNearby({ category: 'all' });
        setFacilities(data);
        if (preSelectedFacilityId) {
          setSelectedFacilityId(preSelectedFacilityId);
        } else if (data.length > 0) {
          setSelectedFacilityId(data[0].id);
        }
      } catch (err) {
        console.error('Failed to load facilities:', err);
      } finally {
        setLoadingFacilities(false);
      }
    };
    loadFacilities();
  }, [preSelectedFacilityId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      showToast(t('newAppointment.reasonRequired'), 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const chosenFacility = facilities.find(f => f.id === selectedFacilityId) || {
        id: 'osm_facility',
        name: 'Local Primary Health Centre (Govt PHC)',
        type: 'Primary Health Centre',
        address: profile.village || 'Tekkali Rural Area'
      };

      const newApt = await appointmentsService.create({
        facilityId: chosenFacility.id,
        facilityName: chosenFacility.name,
        facilityType: chosenFacility.type,
        facilityAddress: chosenFacility.address,
        department: department || departments[0],
        doctorName: 'On-Duty Medical Officer',
        date: preferredDate,
        time: preferredTime.split(' ')[0] + ' ' + (preferredTime.split(' ')[1] || ''),
        reason: reason.trim()
      });

      setCreatedAppointment(newApt);
      setIsSuccess(true);
      showToast(t('newAppointment.bookingSuccess'));
    } catch (err) {
      console.error('Booking error:', err);
      showToast(t('newAppointment.bookingError'), 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess && createdAppointment) {
    return (
      <div className="max-w-xl mx-auto py-8 animate-in fade-in zoom-in-95 duration-200">
        <Card className="p-8 text-center bg-white border-2 border-brand-300 shadow-touch">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <h2 className="text-2xl font-black text-slate-900 mb-2">
            {t('newAppointment.successTitle')}
          </h2>
          <p className="text-sm text-slate-600 mb-6 max-w-md mx-auto">
            {t('newAppointment.successMessage')}
          </p>

          <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 text-left space-y-2.5 text-xs sm:text-sm mb-6">
            <div className="flex justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500 font-medium">{t('newAppointment.tokenId')}:</span>
              <span className="font-extrabold text-brand-700">{createdAppointment.tokenNumber}</span>
            </div>
            <div className="flex justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500 font-medium">{t('newAppointment.healthcareCenter')}:</span>
              <span className="font-bold text-slate-800 text-right">{createdAppointment.facilityName}</span>
            </div>
            <div className="flex justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500 font-medium">{t('newAppointment.departmentLabel')}:</span>
              <span className="font-bold text-slate-800">{createdAppointment.department}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 font-medium">{t('newAppointment.scheduledDateTime')}:</span>
              <span className="font-bold text-slate-800">{createdAppointment.date} at {createdAppointment.time}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button
              variant="primary"
              size="md"
              onClick={() => navigate('/appointments')}
              icon={ArrowRight}
              iconPosition="right"
              className="w-full sm:w-auto font-bold"
            >
              {t('newAppointment.backToList')}
            </Button>
            <Button
              variant="secondary"
              size="md"
              onClick={() => navigate('/dashboard')}
              className="w-full sm:w-auto"
            >
              {t('newAppointment.backToDashboard')}
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-150">
      
      {/* Back button */}
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 font-bold text-sm transition-colors touch-target"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t('newAppointment.backBtn')}</span>
      </button>

      {/* Booking Form Card */}
      <Card className="p-6 sm:p-8 bg-white">
        <div className="mb-6 pb-4 border-b border-slate-100">
          <h2 className="text-2xl font-black text-slate-900 leading-tight">
            {t('newAppointment.title')}
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            {t('newAppointment.subtitle')}
          </p>
        </div>

        {loadingFacilities ? (
          <LoadingState
            message={t('findCare.locating')}
            subtext={t('newAppointment.subtitle')}
            iconType="pulse"
          />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            
            {/* Facility Select */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                {t('newAppointment.selectFacility')}
              </label>
              <select
                value={selectedFacilityId}
                onChange={(e) => setSelectedFacilityId(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 focus:bg-white text-slate-800 font-semibold text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none transition-all touch-target"
              >
                {facilities.length > 0 ? (
                  facilities.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.distanceKm} km) — {f.type}
                    </option>
                  ))
                ) : (
                  <option value="default_phc">
                    Local Primary Health Centre (Govt PHC) — {profile.village || 'Tekkali'}
                  </option>
                )}
              </select>
            </div>

            {/* Department Select */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                {t('newAppointment.selectDepartment')}
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 focus:bg-white text-slate-800 font-semibold text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none transition-all touch-target"
              >
                {departments.map((dept, idx) => (
                  <option key={idx} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            {/* Preferred Date & Time Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  {t('newAppointment.preferredDate')}
                </label>
                <input
                  type="date"
                  value={preferredDate}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 focus:bg-white text-slate-800 font-semibold text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none transition-all touch-target"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  {t('newAppointment.preferredTime')}
                </label>
                <select
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 focus:bg-white text-slate-800 font-semibold text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none transition-all touch-target"
                >
                  {timeSlots.map((ts, idx) => (
                    <option key={idx} value={ts}>
                      {ts}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Reason for visit */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                {t('newAppointment.reasonLabel')} *
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={t('newAppointment.reasonPlaceholder')}
                className="w-full px-4 py-3 bg-slate-50 focus:bg-white text-slate-800 text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none transition-all"
                required
              />
            </div>

            {/* Patient Quick Info Note */}
            <div className="p-3.5 bg-brand-50 rounded-xl border border-brand-200 text-xs text-brand-900 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-brand-600 flex-shrink-0 mt-0.5" />
              <span>
                {t('newAppointment.patientNote')} <strong>{profile.name || t('dashboard.citizen')}</strong> ({profile.village || 'Tekkali'}). {t('newAppointment.freeSchemeNote')}
              </span>
            </div>

            {/* Submit Button */}
            <div className="pt-3">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={isSubmitting}
                loadingText={t('newAppointment.booking')}
                icon={CalendarPlus}
                className="w-full font-bold shadow-touch"
              >
                {t('newAppointment.submitButton')}
              </Button>
            </div>

          </form>
        )}
      </Card>

    </div>
  );
};

export default NewAppointmentPage;
