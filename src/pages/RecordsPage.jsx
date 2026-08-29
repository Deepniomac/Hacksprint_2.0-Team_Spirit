import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FileText, 
  Upload, 
  Sparkles, 
  ArrowRight, 
  Download, 
  Plus, 
  FileCheck, 
  Activity,
  ChevronRight,
  Trash2,
  Image as ImageIcon,
  X
} from 'lucide-react';
import Button from '../components/common/Button';
import Card, { CardBody, CardFooter } from '../components/common/Card';
import LoadingState from '../components/common/LoadingState';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import { useLanguage } from '../context/LanguageContext';
import { useUser } from '../context/UserContext';
import reportsService from '../services/reportsService';

export const RecordsPage = () => {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const { showToast } = useUser();

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [showManualModal, setShowManualModal] = useState(false);

  // Manual record form fields
  const [manualTitle, setManualTitle] = useState('');
  const [manualCategory, setManualCategory] = useState('bloodTest');
  const [manualProvider, setManualProvider] = useState('Tekkali PHC Lab');
  const [manualHb, setManualHb] = useState('11.5');
  const [manualSugar, setManualSugar] = useState('110');
  const [manualNotes, setManualNotes] = useState('');

  const fetchRecords = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await reportsService.list();
      setRecords(data);
    } catch (err) {
      console.error('Records fetch error:', err);
      setError(t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const newReport = await reportsService.upload(file, language);
      showToast(t('records.uploadSuccess'));
      await fetchRecords();
      navigate(`/records/${newReport.id}`);
    } catch (err) {
      console.error('Upload error:', err);
      showToast(t('records.uploadError'), 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddManualRecord = async (e) => {
    e.preventDefault();
    if (!manualTitle.trim()) return;

    const hbVal = parseFloat(manualHb) || 12.0;
    const sugarVal = parseFloat(manualSugar) || 100;

    const newRecord = {
      title: manualTitle.trim(),
      category: manualCategory,
      categoryLabel: manualCategory === 'bloodTest' ? t('records.bloodTest') : manualCategory === 'prescription' ? t('records.prescription') : t('records.consultation'),
      date: new Date().toISOString().split('T')[0],
      year: `${new Date().getFullYear()}`,
      provider: manualProvider.trim(),
      doctor: 'Registered Medical Practitioner',
      summary: `Manual entry: Hemoglobin at ${hbVal} g/dL, Fasting Sugar at ${sugarVal} mg/dL.`,
      extractedBiomarkers: [
        {
          parameter: 'Hemoglobin (Hb)',
          value: hbVal,
          unit: 'g/dL',
          referenceRange: '12.0 - 15.5 g/dL',
          status: hbVal < 12.0 ? 'low' : hbVal > 16.0 ? 'elevated' : 'normal',
          trend: hbVal >= 12.0 ? 'up' : 'stable',
          plainExplanation: hbVal < 12.0 
            ? 'Hemoglobin is slightly below standard threshold.'
            : 'Hemoglobin level is in optimal range.'
        },
        {
          parameter: 'Fasting Blood Sugar',
          value: sugarVal,
          unit: 'mg/dL',
          referenceRange: '70 - 100 mg/dL',
          status: sugarVal > 100 ? 'elevated' : 'normal',
          trend: 'stable',
          plainExplanation: sugarVal > 100 
            ? 'Fasting glucose is slightly elevated.'
            : 'Fasting blood sugar is in healthy range.'
        }
      ],
      trendTrajectory: [
        { reportDate: 'Today', hemoglobin: hbVal }
      ],
      aiPlainExplanation: `This diagnostic record confirms Hemoglobin of ${hbVal} g/dL and Fasting Glucose of ${sugarVal} mg/dL. Consult your local PHC medical officer or ASHA worker for routine follow-up.`,
      doctorNotes: manualNotes.trim() || 'Entered from paper lab slip.'
    };

    try {
      const saved = await reportsService.createManual(newRecord);
      showToast(t('records.saveManualSuccess'));
      setShowManualModal(false);
      setManualTitle('');
      fetchRecords();
    } catch (err) {
      showToast(t('common.error'), 'error');
    }
  };

  const handleDeleteRecord = async (e, id) => {
    e.stopPropagation();
    if (window.confirm(t('records.deleteConfirm'))) {
      try {
        await reportsService.delete(id);
        showToast(t('records.deleteSuccess'));
        fetchRecords();
      } catch (err) {
        showToast(t('records.deleteError'), 'error');
      }
    }
  };

  const categories = [
    { id: 'all', label: t('records.allRecords') },
    { id: 'bloodTest', label: t('records.bloodTest') },
    { id: 'prescription', label: t('records.prescription') },
    { id: 'consultation', label: t('records.consultation') },
    { id: 'imaging', label: t('records.imaging') }
  ];

  const filteredRecords = records.filter(r => {
    if (selectedFilter === 'all') return true;
    return r.category === selectedFilter;
  });

  const groupedByYear = filteredRecords.reduce((acc, report) => {
    const yr = report.year || '2026';
    if (!acc[yr]) acc[yr] = [];
    acc[yr].push(report);
    return acc;
  }, {});

  const sortedYears = Object.keys(groupedByYear).sort((a, b) => b.localeCompare(a));

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {t('records.title')}
          </h2>
          <p className="text-slate-500 text-sm mt-0.5">
            {t('records.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="md"
            icon={Plus}
            onClick={() => setShowManualModal(true)}
            className="font-bold"
          >
            {t('records.addManualBtn')}
          </Button>
        </div>
      </div>

      {/* Upload Dropzone / OCR Scan Zone */}
      <Card className="p-6 bg-gradient-to-tr from-brand-50/60 via-slate-50 to-purple-50/40 border-2 border-dashed border-brand-300 hover:border-brand-500 transition-colors">
        <label className="flex flex-col items-center justify-center cursor-pointer text-center py-4">
          <input
            type="file"
            accept="image/*,application/pdf"
            onChange={handleFileUpload}
            disabled={isUploading}
            className="hidden"
          />
          <div className="w-14 h-14 rounded-2xl bg-white border border-brand-200 text-brand-600 shadow-sm flex items-center justify-center mb-3">
            <Upload className="w-7 h-7" />
          </div>
          <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-1">
            {t('records.uploadTitle')}
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 mb-3 max-w-sm">
            {t('records.uploadPrompt')}
          </p>
          <span className="inline-block px-3 py-1 bg-white text-brand-800 border border-brand-200 rounded-full text-xs font-semibold shadow-sm">
            {t('records.uploadHelp')}
          </span>
        </label>
      </Card>

      {/* Uploading / Processing State */}
      {isUploading && (
        <LoadingState
          message={t('records.analyzingReport')}
          subtext={t('records.analyzingSub')}
          iconType="ai"
        />
      )}

      {/* Category Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 select-none">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedFilter(cat.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all border touch-target ${
              selectedFilter === cat.id
                ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Records List Grouped by Year */}
      {loading ? (
        <LoadingState message={t('records.analyzingReport')} iconType="pulse" />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchRecords} />
      ) : filteredRecords.length === 0 ? (
        <EmptyState
          iconType="records"
          title={t('records.noRecordsTitle')}
          description={t('records.noRecordsDesc')}
        />
      ) : (
        <div className="space-y-6">
          {sortedYears.map((year) => (
            <div key={year} className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-slate-200 text-slate-800 text-xs font-extrabold rounded-lg">
                  {year}
                </span>
                <div className="flex-1 h-px bg-slate-200" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {groupedByYear[year].map((report) => (
                  <Card
                    key={report.id}
                    hoverable
                    onClick={() => navigate(`/records/${report.id}`)}
                    className="p-5 flex items-start justify-between gap-4 group"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-11 h-11 rounded-2xl bg-purple-50 text-purple-700 border border-purple-200 flex items-center justify-center flex-shrink-0 mt-0.5">
                        {report.previewUrl ? (
                          <ImageIcon className="w-6 h-6 text-purple-600" />
                        ) : (
                          <FileText className="w-6 h-6" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-full inline-block mb-1">
                          {report.categoryLabel || t('records.bloodTest')}
                        </span>
                        <h4 className="text-base font-bold text-slate-900 leading-snug line-clamp-1 group-hover:text-brand-700 transition-colors">
                          {report.title}
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                          {report.date} • {report.provider}
                        </p>
                        <p className="text-xs text-slate-600 mt-2 line-clamp-1 italic">
                          "{report.summary}"
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 text-slate-400 flex-shrink-0">
                      <button
                        onClick={(e) => handleDeleteRecord(e, report.id)}
                        className="p-1.5 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                        title={t('common.delete')}
                        aria-label={t('common.delete')}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <ChevronRight className="w-5 h-5 text-slate-400" />
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Manual Lab Test Entry Modal */}
      {showManualModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-lg bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-brand-600" />
                <span>{t('records.modalTitle')}</span>
              </h3>
              <button
                onClick={() => setShowManualModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddManualRecord} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  {t('records.reportTitleLabel')} *
                </label>
                <input
                  type="text"
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder={t('records.reportTitlePlaceholder')}
                  className="w-full px-4 py-2.5 bg-slate-50 focus:bg-white text-slate-800 text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    {t('records.categoryLabel')}
                  </label>
                  <select
                    value={manualCategory}
                    onChange={(e) => setManualCategory(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 focus:bg-white text-slate-800 text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none"
                  >
                    <option value="bloodTest">{t('records.bloodTest')}</option>
                    <option value="prescription">{t('records.prescription')}</option>
                    <option value="consultation">{t('records.consultation')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    {t('records.labCenterLabel')}
                  </label>
                  <input
                    type="text"
                    value={manualProvider}
                    onChange={(e) => setManualProvider(e.target.value)}
                    placeholder={t('records.labCenterPlaceholder')}
                    className="w-full px-4 py-2.5 bg-slate-50 focus:bg-white text-slate-800 text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    {t('records.hbLabel')}
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={manualHb}
                    onChange={(e) => setManualHb(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 focus:bg-white text-slate-800 text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    {t('records.sugarLabel')}
                  </label>
                  <input
                    type="number"
                    value={manualSugar}
                    onChange={(e) => setManualSugar(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 focus:bg-white text-slate-800 text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  {t('records.notesLabel')}
                </label>
                <textarea
                  rows={2}
                  value={manualNotes}
                  onChange={(e) => setManualNotes(e.target.value)}
                  placeholder={t('records.notesPlaceholder')}
                  className="w-full px-4 py-2 bg-slate-50 focus:bg-white text-slate-800 text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div className="flex gap-3 pt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => setShowManualModal(false)}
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
                  {t('records.saveRecordBtn')}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

    </div>
  );
};

export default RecordsPage;
