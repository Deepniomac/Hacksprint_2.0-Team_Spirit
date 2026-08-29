import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bot,
  MapPin,
  FileText,
  CalendarCheck,
  BellRing,
  PhoneCall,
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Upload,
  Plus,
  Volume2,
  ShieldCheck
} from 'lucide-react';
import Card, { CardHeader, CardBody, CardFooter } from '../components/common/Card';
import Button from '../components/common/Button';
import StatusBadge from '../components/common/StatusBadge';
import LoadingState from '../components/common/LoadingState';
import ErrorState from '../components/common/ErrorState';
import FacilityCard from '../components/healthcare/FacilityCard';
import { useLanguage } from '../context/LanguageContext';
import { useUser } from '../context/UserContext';
import reportsService from '../services/reportsService';
import healthcareService from '../services/healthcareService';
import appointmentsService from '../services/appointmentsService';
import remindersService from '../services/remindersService';
import journeyService from '../services/journeyService';

export const DashboardPage = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { profile } = useUser();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [recentReport, setRecentReport] = useState(null);
  const [upcomingAppointment, setUpcomingAppointment] = useState(null);
  const [pendingReminders, setPendingReminders] = useState([]);
  const [nearbyFacilities, setNearbyFacilities] = useState([]);
  const [journeyEvents, setJourneyEvents] = useState([]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [reports, appointments, reminders, facilities, timeline] = await Promise.all([
        reportsService.list(),
        appointmentsService.list(),
        remindersService.list(),
        healthcareService.getNearby({ category: 'all' }),
        journeyService.list(),
      ]);

      setRecentReport(reports[0] || null);
      const upcoming = appointments.find(a => a.status === 'Confirmed' || a.status === 'Requested');
      setUpcomingAppointment(upcoming || null);
      setPendingReminders(reminders.filter(r => !r.isTaken));
      setNearbyFacilities(facilities.slice(0, 3)); // Real nearby OSM facilities
      setJourneyEvents(timeline.slice(0, 5));
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      setError(t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  if (loading) {
    return (
      <LoadingState
        message={t('dashboard.greeting') + '...'}
        subtext={t('dashboard.subtitle')}
        iconType="pulse"
        fullPage
      />
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={loadDashboardData} />;
  }

  const userName = profile.name || t('dashboard.citizen');

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-150">
      
      {/* Personalized Greeting Header */}
      <div className="bg-gradient-to-r from-brand-700 via-brand-600 to-teal-600 rounded-3xl p-6 sm:p-8 text-white shadow-touch relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-block bg-white/20 text-white text-xs px-3 py-1 rounded-full font-bold uppercase tracking-wider mb-2">
              {t('dashboard.portalBadge')} • {profile.village || 'Tekkali'}
            </span>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight">
              {t('dashboard.greeting')}{profile.name ? `, ${profile.name}` : ''}!
            </h2>
            <p className="text-brand-100 text-sm sm:text-base mt-1 max-w-xl">
              {t('dashboard.subtitle')}
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-shrink-0">
            <Button
              variant="outline"
              size="md"
              onClick={() => navigate('/assistant')}
              icon={Bot}
              className="bg-white text-brand-800 hover:bg-brand-50 border-none font-bold shadow-md"
            >
              {t('dashboard.askAi')}
            </Button>
            <Button
              variant="danger"
              size="md"
              onClick={() => navigate('/emergency')}
              icon={PhoneCall}
              className="font-bold shadow-emergency"
            >
              SOS 108
            </Button>
          </div>
        </div>
      </div>

      {/* Health Overview Row: 3 Snapshot Cards (Real Active or Clean Empty States) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* 1. Recent Report Snapshot */}
        <Card hoverable onClick={() => navigate('/records')}>
          <CardBody className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full">
                {t('dashboard.recentReport')}
              </span>
              <FileText className="w-5 h-5 text-purple-600" />
            </div>
            {recentReport ? (
              <div>
                <h4 className="font-bold text-slate-900 text-base line-clamp-1">
                  {recentReport.title}
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  {recentReport.date} • {recentReport.provider}
                </p>
                <div className="mt-3 text-xs bg-purple-50/70 p-2.5 rounded-xl text-purple-900 line-clamp-2">
                  {recentReport.summary}
                </div>
              </div>
            ) : (
              <div className="py-2 text-center">
                <p className="text-xs text-slate-500 mb-2">{t('dashboard.noReportsYet')}</p>
                <span className="inline-block text-xs font-bold text-brand-700 bg-brand-50 px-3 py-1 rounded-lg border border-brand-200">
                  + {t('dashboard.uploadFirstReport')}
                </span>
              </div>
            )}
          </CardBody>
          <CardFooter className="p-3 bg-slate-50 text-xs font-bold text-brand-700 flex items-center justify-between">
            <span>{t('records.title')}</span>
            <ArrowRight className="w-4 h-4" />
          </CardFooter>
        </Card>

        {/* 2. Upcoming Appointment Card */}
        <Card hoverable onClick={() => navigate('/appointments')}>
          <CardBody className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full">
                {t('dashboard.upcomingVisit')}
              </span>
              <CalendarCheck className="w-5 h-5 text-blue-600" />
            </div>
            {upcomingAppointment ? (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <h4 className="font-bold text-slate-900 text-base line-clamp-1">
                    {upcomingAppointment.facilityName}
                  </h4>
                  <StatusBadge status={upcomingAppointment.status} size="sm" />
                </div>
                <p className="text-xs text-slate-600 font-medium">
                  {upcomingAppointment.department}
                </p>
                <div className="mt-3 flex items-center gap-2 text-xs bg-blue-50/70 p-2.5 rounded-xl text-blue-900 font-bold">
                  <Clock className="w-4 h-4 text-blue-600 flex-shrink-0" />
                  <span>{upcomingAppointment.date} at {upcomingAppointment.time}</span>
                </div>
              </div>
            ) : (
              <div className="py-2 text-center">
                <p className="text-xs text-slate-500 mb-2">{t('dashboard.noUpcomingVisits')}</p>
                <span className="inline-block text-xs font-bold text-blue-700 bg-blue-50 px-3 py-1 rounded-lg border border-blue-200">
                  + {t('dashboard.bookFirstVisit')}
                </span>
              </div>
            )}
          </CardBody>
          <CardFooter className="p-3 bg-slate-50 text-xs font-bold text-brand-700 flex items-center justify-between">
            <span>{t('appointments.title')}</span>
            <ArrowRight className="w-4 h-4" />
          </CardFooter>
        </Card>

        {/* 3. Active Reminders Card */}
        <Card hoverable onClick={() => navigate('/reminders')}>
          <CardBody className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">
                {t('dashboard.activeReminders')}
              </span>
              <BellRing className="w-5 h-5 text-amber-600" />
            </div>
            {pendingReminders.length > 0 ? (
              <div className="space-y-2">
                {pendingReminders.slice(0, 2).map((rem) => (
                  <div key={rem.id} className="flex items-center justify-between p-2 rounded-xl bg-amber-50/60 border border-amber-200/60 text-xs">
                    <div>
                      <p className="font-bold text-slate-900">{rem.medicineName}</p>
                      <p className="text-[11px] text-slate-500">{rem.dosage} • {rem.time}</p>
                    </div>
                    <span className="text-[11px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md">
                      {t('status.pending')}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-2 text-center">
                <p className="text-xs text-slate-500 mb-2">{t('dashboard.noPendingMeds')}</p>
                <span className="inline-block text-xs font-bold text-amber-800 bg-amber-50 px-3 py-1 rounded-lg border border-amber-200">
                  + {t('dashboard.addFirstMed')}
                </span>
              </div>
            )}
          </CardBody>
          <CardFooter className="p-3 bg-slate-50 text-xs font-bold text-brand-700 flex items-center justify-between">
            <span>{t('reminders.title')}</span>
            <ArrowRight className="w-4 h-4" />
          </CardFooter>
        </Card>

      </div>

      {/* Quick Actions Grid (Mapped 1:1 to Official Features) */}
      <div>
        <h3 className="text-lg sm:text-xl font-bold text-slate-900 mb-3.5">
          {t('dashboard.quickActionsTitle')}
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          
          {/* Action 1: AI Health Assistant */}
          <div
            onClick={() => navigate('/assistant')}
            className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-brand-300 hover:shadow-card-hover transition-all cursor-pointer flex flex-col justify-between group touch-target"
          >
            <div className="w-11 h-11 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-slate-900 text-sm leading-tight">{t('dashboard.askAi')}</h4>
              <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{t('dashboard.askAiDesc')}</p>
            </div>
          </div>

          {/* Action 2: Healthcare Locator */}
          <div
            onClick={() => navigate('/find-care')}
            className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-brand-300 hover:shadow-card-hover transition-all cursor-pointer flex flex-col justify-between group touch-target"
          >
            <div className="w-11 h-11 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <MapPin className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-slate-900 text-sm leading-tight">{t('dashboard.findCare')}</h4>
              <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{t('dashboard.findCareDesc')}</p>
            </div>
          </div>

          {/* Action 3: Health Records */}
          <div
            onClick={() => navigate('/records')}
            className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-brand-300 hover:shadow-card-hover transition-all cursor-pointer flex flex-col justify-between group touch-target"
          >
            <div className="w-11 h-11 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <Upload className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-slate-900 text-sm leading-tight">{t('dashboard.uploadReport')}</h4>
              <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{t('dashboard.uploadReportDesc')}</p>
            </div>
          </div>

          {/* Action 4: Appointments */}
          <div
            onClick={() => navigate('/appointments')}
            className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-brand-300 hover:shadow-card-hover transition-all cursor-pointer flex flex-col justify-between group touch-target"
          >
            <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <CalendarCheck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-slate-900 text-sm leading-tight">{t('dashboard.viewAppointments')}</h4>
              <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{t('dashboard.viewAppointmentsDesc')}</p>
            </div>
          </div>

          {/* Action 5: Reminders */}
          <div
            onClick={() => navigate('/reminders')}
            className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-brand-300 hover:shadow-card-hover transition-all cursor-pointer flex flex-col justify-between group touch-target"
          >
            <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <BellRing className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-slate-900 text-sm leading-tight">{t('dashboard.viewReminders')}</h4>
              <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{t('dashboard.viewRemindersDesc')}</p>
            </div>
          </div>

          {/* Action 6: Emergency SOS */}
          <div
            onClick={() => navigate('/emergency')}
            className="p-4 rounded-2xl bg-red-50/80 border-2 border-red-200 hover:border-red-400 hover:shadow-emergency transition-all cursor-pointer flex flex-col justify-between group touch-target"
          >
            <div className="w-11 h-11 rounded-2xl bg-red-600 text-white flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <PhoneCall className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-red-950 text-sm leading-tight">{t('dashboard.emergencySos')}</h4>
              <p className="text-[11px] text-red-800 mt-1 line-clamp-2">{t('dashboard.emergencySosDesc')}</p>
            </div>
          </div>

        </div>
      </div>

      <Card className="p-5 bg-white">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <h3 className="font-bold text-slate-900">Health journey</h3>
            <p className="text-xs text-slate-500">Your recent reports, visits and reminders.</p>
          </div>
        </div>
        {journeyEvents.length ? (
          <div className="space-y-2">
            {journeyEvents.map((event) => (
              <button key={event.id} onClick={() => navigate(event.path)} className="w-full flex items-center justify-between gap-3 rounded-xl bg-slate-50 hover:bg-brand-50 p-3 text-left transition-colors">
                <span className="text-sm font-semibold text-slate-800">{event.title}</span>
                <span className="text-xs text-slate-500 whitespace-nowrap">{new Date(event.date).toLocaleDateString()}</span>
              </button>
            ))}
          </div>
        ) : <p className="text-sm text-slate-500">Your health journey will appear here as you add records, visits or reminders.</p>}
      </Card>

      {/* Nearby Real Healthcare Facilities Preview */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900">
              {t('dashboard.nearbyPreviewTitle')}
            </h3>
            <p className="text-xs text-slate-500">{t('dashboard.nearbyPreviewSub')}</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/find-care')}
            icon={ArrowRight}
            iconPosition="right"
            className="text-brand-700 font-bold text-xs sm:text-sm"
          >
            {t('dashboard.viewAllFacilities')}
          </Button>
        </div>

        {nearbyFacilities.length === 0 ? (
          <Card className="p-8 text-center bg-white border border-slate-200">
            <MapPin className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-sm text-slate-600 font-semibold mb-3">
              {t('dashboard.exploreLocatorMsg')}
            </p>
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate('/find-care')}
            >
              {t('dashboard.openLocatorBtn')}
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {nearbyFacilities.map((fac) => (
              <FacilityCard key={fac.id} facility={fac} />
            ))}
          </div>
        )}
      </div>

    </div>
  );
};

export default DashboardPage;
