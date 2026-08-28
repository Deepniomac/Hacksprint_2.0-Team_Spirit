import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  CalendarCheck, 
  Plus, 
  Clock, 
  MapPin, 
  XCircle, 
  CheckCircle2, 
  FileText, 
  AlertCircle 
} from 'lucide-react';
import Button from '../components/common/Button';
import Card, { CardBody, CardFooter } from '../components/common/Card';
import StatusBadge from '../components/common/StatusBadge';
import LoadingState from '../components/common/LoadingState';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import { useLanguage } from '../context/LanguageContext';
import { useUser } from '../context/UserContext';
import { appointmentsService } from '../services/appointmentsService';

export const AppointmentsPage = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { showToast } = useUser();

  const [activeTab, setActiveTab] = useState('upcoming'); // 'upcoming' | 'past' | 'cancelled'
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await appointmentsService.list();
      setAppointments(data);
    } catch (err) {
      console.error('Appointments error:', err);
      setError(t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  const handleCancelAppointment = async (id) => {
    if (window.confirm(t('appointments.cancelConfirm'))) {
      try {
        await appointmentsService.cancel(id);
        showToast(t('appointments.cancelSuccess'));
        fetchAppointments();
      } catch (err) {
        showToast(t('appointments.cancelError'), 'error');
      }
    }
  };

  const filteredAppointments = appointments.filter((apt) => {
    if (activeTab === 'upcoming') {
      return apt.status === 'Confirmed' || apt.status === 'Requested';
    } else if (activeTab === 'past') {
      return apt.status === 'Completed';
    } else if (activeTab === 'cancelled') {
      return apt.status === 'Cancelled';
    }
    return true;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      
      {/* Page Header & Action CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {t('appointments.title')}
          </h2>
          <p className="text-slate-500 text-sm mt-0.5">
            {t('appointments.subtitle')}
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          icon={Plus}
          onClick={() => navigate('/appointments/new')}
          className="self-start sm:self-auto font-bold shadow-touch"
        >
          {t('appointments.bookNew')}
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('upcoming')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            activeTab === 'upcoming'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          {t('appointments.upcomingTab')}
        </button>
        <button
          onClick={() => setActiveTab('past')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            activeTab === 'past'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          {t('appointments.pastTab')}
        </button>
        <button
          onClick={() => setActiveTab('cancelled')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            activeTab === 'cancelled'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          {t('appointments.cancelledTab')}
        </button>
      </div>

      {/* Appointment List State */}
      {loading ? (
        <LoadingState
          message={t('appointments.loading')}
          subtext={t('appointments.loadingSub')}
          iconType="stethoscope"
        />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchAppointments} />
      ) : filteredAppointments.length === 0 ? (
        <EmptyState
          iconType="calendar"
          title={t('appointments.noAppointments')}
          description={t('appointments.emptyCta')}
          actionLabel={t('appointments.bookNew')}
          onAction={() => navigate('/appointments/new')}
          actionIcon={Plus}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredAppointments.map((apt) => (
            <Card key={apt.id} className="flex flex-col justify-between">
              <CardBody className="p-5">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      {t('appointments.tokenLabel')}: {apt.tokenNumber || 'Pending'}
                    </span>
                    <h3 className="text-lg font-bold text-slate-900 leading-snug">
                      {apt.facilityName}
                    </h3>
                    <p className="text-xs text-brand-700 font-semibold mt-0.5">{apt.department}</p>
                  </div>
                  <StatusBadge status={apt.status} size="sm" />
                </div>

                <div className="space-y-2 text-xs sm:text-sm text-slate-600 my-4 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <Clock className="w-4 h-4 text-blue-600 flex-shrink-0" />
                    <span>{apt.date} at {apt.time}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <span className="text-slate-400">{t('appointments.doctor')}:</span>
                    <span className="font-semibold text-slate-800">{apt.doctorName}</span>
                  </div>
                  <div className="flex items-start gap-2 text-slate-600">
                    <span className="text-slate-400">{t('appointments.reason')}:</span>
                    <span className="font-medium text-slate-700">{apt.reason}</span>
                  </div>
                </div>
              </CardBody>

              <CardFooter className="p-3 bg-slate-50/80 flex items-center justify-between">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => showToast(t('appointments.slipPrinted'))}
                  className="text-xs"
                  icon={FileText}
                >
                  {t('appointments.viewSlip')}
                </Button>

                {(apt.status === 'Confirmed' || apt.status === 'Requested') && (
                  <button
                    onClick={() => handleCancelAppointment(apt.id)}
                    className="text-xs text-rose-600 hover:text-rose-800 font-bold px-3 py-1.5 rounded-lg hover:bg-rose-50 transition-colors"
                  >
                    {t('appointments.cancelAppointment')}
                  </button>
                )}
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

    </div>
  );
};

export default AppointmentsPage;
