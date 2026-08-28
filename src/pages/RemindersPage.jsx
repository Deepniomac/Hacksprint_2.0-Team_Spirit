import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  BellRing, 
  Plus, 
  Check, 
  Trash2, 
  Clock, 
  CalendarCheck, 
  CheckCircle2, 
  Pill, 
  AlertCircle,
  X
} from 'lucide-react';
import Button from '../components/common/Button';
import Card, { CardHeader, CardBody, CardFooter } from '../components/common/Card';
import LoadingState from '../components/common/LoadingState';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import { useLanguage } from '../context/LanguageContext';
import { useUser } from '../context/UserContext';
import remindersService from '../services/remindersService';
import appointmentsService from '../services/appointmentsService';

export const RemindersPage = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { showToast } = useUser();

  const [activeTab, setActiveTab] = useState('medicines'); // 'medicines' | 'appointments'
  const [reminders, setReminders] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // New reminder form fields
  const [medicineName, setMedicineName] = useState('');
  const [dosage, setDosage] = useState('1 Tablet');
  const [time, setTime] = useState('08:00 AM');
  const [period, setPeriod] = useState('Morning');
  const [instructions, setInstructions] = useState('Take with water after food');

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [rems, apts] = await Promise.all([
        remindersService.list(),
        appointmentsService.list()
      ]);
      setReminders(rems);
      setAppointments(apts.filter(a => a.status === 'Confirmed' || a.status === 'Requested'));
    } catch (err) {
      console.error('Fetch error:', err);
      setError(t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleToggleTaken = async (id) => {
    try {
      const updated = await remindersService.toggleTaken(id);
      setReminders(prev => prev.map(r => r.id === id ? { ...r, isTaken: updated.isTaken, takenAt: updated.takenAt } : r));
      if (updated.isTaken) {
        showToast(t('reminders.markTakenSuccess'));
      }
    } catch (err) {
      showToast(t('common.error'), 'error');
    }
  };

  const handleDeleteReminder = async (id) => {
    if (window.confirm(t('reminders.deleteConfirm'))) {
      try {
        await remindersService.delete(id);
        setReminders(prev => prev.filter(r => r.id !== id));
        showToast(t('reminders.deleteSuccess'));
      } catch (err) {
        showToast(t('common.error'), 'error');
      }
    }
  };

  const handleAddMedicine = async (e) => {
    e.preventDefault();
    if (!medicineName.trim()) return;

    try {
      const newRem = await remindersService.create({
        medicineName: medicineName.trim(),
        dosage: dosage.trim(),
        time,
        period,
        instructions: instructions.trim()
      });
      setReminders(prev => [...prev, newRem]);
      setShowAddModal(false);
      setMedicineName('');
      showToast(`${t('reminders.addSuccess')} ${newRem.medicineName}`);
    } catch (err) {
      showToast(t('common.error'), 'error');
    }
  };

  const totalMeds = reminders.length;
  const takenMeds = reminders.filter(r => r.isTaken).length;

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {t('reminders.title')}
          </h2>
          <p className="text-slate-500 text-sm mt-0.5">
            {t('reminders.subtitle')}
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          icon={Plus}
          onClick={() => setShowAddModal(true)}
          className="self-start sm:self-auto font-bold shadow-touch"
        >
          {t('reminders.addNew')}
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('medicines')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            activeTab === 'medicines'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Pill className="w-4 h-4" />
          <span>{t('reminders.medicineTab')}</span>
        </button>

        <button
          onClick={() => setActiveTab('appointments')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            activeTab === 'appointments'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <CalendarCheck className="w-4 h-4" />
          <span>{t('reminders.appointmentRemindersTab')} ({appointments.length})</span>
        </button>
      </div>

      {/* Medicine Section */}
      {activeTab === 'medicines' && (
        <div className="space-y-4">
          
          {/* Progress Tracker Card */}
          {totalMeds > 0 && (
            <Card className="p-4 sm:p-5 bg-gradient-to-r from-brand-50 to-teal-50/50 border border-brand-200">
              <div className="flex items-center justify-between gap-3 mb-2">
                <div>
                  <h4 className="font-bold text-brand-950 text-sm sm:text-base">
                    {t('reminders.adherenceTitle')}: {takenMeds} of {totalMeds} {t('reminders.dosesTaken')}
                  </h4>
                  <p className="text-xs text-brand-700">
                    {takenMeds === totalMeds ? t('reminders.allTakenMessage') : t('reminders.adherenceSub')}
                  </p>
                </div>
                <span className="text-xl sm:text-2xl font-black text-brand-700">
                  {Math.round((takenMeds / totalMeds) * 100)}%
                </span>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-3 bg-brand-200/80 rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand-600 transition-all duration-500 rounded-full"
                  style={{ width: `${(takenMeds / totalMeds) * 100}%` }}
                />
              </div>
            </Card>
          )}

          {loading ? (
            <LoadingState message={t('dashboard.greeting') + '...'} iconType="pulse" />
          ) : error ? (
            <ErrorState message={error} onRetry={fetchData} />
          ) : reminders.length === 0 ? (
            <EmptyState
              iconType="reminders"
              title={t('reminders.noRemindersTitle')}
              description={t('reminders.noRemindersDesc')}
              actionLabel={t('reminders.addNew')}
              onAction={() => setShowAddModal(true)}
              actionIcon={Plus}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {reminders.map((rem) => (
                <Card
                  key={rem.id}
                  className={`p-5 transition-all flex flex-col justify-between ${
                    rem.isTaken ? 'bg-emerald-50/40 border-emerald-200' : 'bg-white'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                          rem.isTaken ? 'bg-emerald-100 text-emerald-700' : 'bg-brand-50 text-brand-700'
                        }`}>
                          <Pill className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 text-base">{rem.medicineName}</h4>
                          <span className="text-xs font-semibold text-slate-500">{rem.dosage}</span>
                        </div>
                      </div>

                      <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold border ${
                        rem.isTaken
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : 'bg-amber-50 text-amber-800 border-amber-300'
                      }`}>
                        {rem.isTaken ? t('reminders.taken') : t('reminders.pending')}
                      </span>
                    </div>

                    <div className="bg-slate-50 p-2.5 rounded-xl text-xs space-y-1 my-3 text-slate-600">
                      <div className="flex items-center gap-2 font-bold text-slate-800">
                        <Clock className="w-3.5 h-3.5 text-brand-600" />
                        <span>{rem.time} ({rem.period})</span>
                      </div>
                      <p className="italic text-slate-500">{rem.instructions}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 gap-2">
                    <Button
                      variant={rem.isTaken ? 'outline' : 'primary'}
                      size="sm"
                      onClick={() => handleToggleTaken(rem.id)}
                      icon={Check}
                      className={`flex-1 text-xs font-bold ${
                        rem.isTaken ? 'text-emerald-700 bg-white border-emerald-300 hover:bg-emerald-50' : ''
                      }`}
                    >
                      {rem.isTaken ? `${t('reminders.takenAtPrefix')} ${rem.takenAt || t('common.today')}` : t('reminders.markTaken')}
                    </Button>

                    <button
                      onClick={() => handleDeleteReminder(rem.id)}
                      className="p-2 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 transition-colors touch-target"
                      title={t('reminders.delete')}
                      aria-label={t('reminders.delete')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Appointment Reminders Section (From user appointments) */}
      {activeTab === 'appointments' && (
        <div className="space-y-4">
          {appointments.length === 0 ? (
            <EmptyState
              iconType="calendar"
              title={t('reminders.noAppointmentsTitle')}
              description={t('reminders.noAppointmentsDesc')}
              actionLabel={t('reminders.findCenterBtn')}
              onAction={() => navigate('/find-care')}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {appointments.map((apt) => (
                <Card key={apt.id} className="p-5 bg-white border-l-4 border-l-blue-500">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div>
                      <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full inline-block mb-1">
                        {t('reminders.upcomingConsultationBadge')}
                      </span>
                      <h4 className="font-bold text-slate-900 text-base">{apt.facilityName}</h4>
                      <p className="text-xs text-slate-500">{apt.department}</p>
                    </div>
                    <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-xl">
                      {t('appointments.tokenLabel')}: {apt.tokenNumber}
                    </span>
                  </div>

                  <div className="mt-3 p-3 bg-slate-50 rounded-xl flex items-center gap-2 text-xs font-bold text-slate-800">
                    <Clock className="w-4 h-4 text-blue-600 flex-shrink-0" />
                    <span>{apt.date} at {apt.time}</span>
                  </div>

                  <p className="text-xs text-slate-600 mt-2.5">
                    {t('reminders.reasonLabel')}: <span className="font-medium text-slate-800">{apt.reason}</span>
                  </p>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add Medicine Reminder Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-lg bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Pill className="w-5 h-5 text-brand-600" />
                <span>{t('reminders.modalTitle')}</span>
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddMedicine} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  {t('reminders.medicineName')} *
                </label>
                <input
                  type="text"
                  value={medicineName}
                  onChange={(e) => setMedicineName(e.target.value)}
                  placeholder={t('reminders.modalNamePlaceholder')}
                  className="w-full px-4 py-2.5 bg-slate-50 focus:bg-white text-slate-800 text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    {t('reminders.dosage')}
                  </label>
                  <input
                    type="text"
                    value={dosage}
                    onChange={(e) => setDosage(e.target.value)}
                    placeholder={t('reminders.modalDosagePlaceholder')}
                    className="w-full px-4 py-2.5 bg-slate-50 focus:bg-white text-slate-800 text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    {t('reminders.timing')}
                  </label>
                  <select
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 focus:bg-white text-slate-800 text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none"
                  >
                    <option value="08:00 AM">{t('reminders.periods.morning')}</option>
                    <option value="01:30 PM">{t('reminders.periods.afternoon')}</option>
                    <option value="08:30 PM">{t('reminders.periods.night')}</option>
                    <option value="10:00 PM">{t('reminders.periods.bedtime')}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  {t('reminders.instructions')}
                </label>
                <input
                  type="text"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder={t('reminders.modalInstructionsPlaceholder')}
                  className="w-full px-4 py-2.5 bg-slate-50 focus:bg-white text-slate-800 text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div className="flex gap-3 pt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1"
                >
                  {t('common.cancel')}
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  icon={Plus}
                  className="flex-1 font-bold"
                >
                  {t('reminders.saveReminderBtn')}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

    </div>
  );
};

export default RemindersPage;
