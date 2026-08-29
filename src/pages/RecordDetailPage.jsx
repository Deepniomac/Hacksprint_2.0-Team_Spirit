import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  FileText, 
  ArrowLeft, 
  TrendingUp, 
  TrendingDown, 
  Minus, 
  Sparkles, 
  Download, 
  Share2, 
  Stethoscope,
  Info,
  ShieldCheck,
  AlertCircle,
  Image as ImageIcon,
  Mic,
  MicOff,
  Volume2,
  RefreshCw,
} from 'lucide-react';
import Button from '../components/common/Button';
import Card, { CardHeader, CardBody, CardFooter } from '../components/common/Card';
import StatusBadge from '../components/common/StatusBadge';
import TrendChart from '../components/common/TrendChart';
import DisclaimerBanner from '../components/common/DisclaimerBanner';
import LoadingState from '../components/common/LoadingState';
import ErrorState from '../components/common/ErrorState';
import { useLanguage } from '../context/LanguageContext';
import { useAudio } from '../context/AudioContext';
import { useUser } from '../context/UserContext';
import reportsService from '../services/reportsService';
import aiService from '../services/aiService';
import { startAudioRecording } from '../services/audioRecorder';
import voiceService from '../services/voiceService';

export const RecordDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const { audioEnabled } = useAudio();
  const { showToast } = useUser();

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isPreparingAudio, setIsPreparingAudio] = useState(false);
  const [isSummarySpeaking, setIsSummarySpeaking] = useState(false);
  const [audioError, setAudioError] = useState('');
  const [fallbackSummary, setFallbackSummary] = useState('');
  const [isRecordingQuestion, setIsRecordingQuestion] = useState(false);
  const [isAnsweringQuestion, setIsAnsweringQuestion] = useState(false);
  const [voiceAnswer, setVoiceAnswer] = useState(null);
  const [isReprocessing, setIsReprocessing] = useState(false);
  const [doctorSummary, setDoctorSummary] = useState(null);
  const [isPreparingDoctorSummary, setIsPreparingDoctorSummary] = useState(false);
  const recorderRef = React.useRef(null);
  const conversationIdRef = React.useRef(null);

  const fetchReport = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await reportsService.getById(id);
      setReport(data);
    } catch (err) {
      console.error('Report fetch error:', err);
      setError(t('recordDetail.notFoundDesc'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [id]);

  const handleDownload = () => {
    showToast(`${t('recordDetail.savedSummaryToast')} ${report?.title}`);
  };

  const handleListenToSummary = async () => {
    if (isSummarySpeaking) {
      aiService.stopSpeaking();
      setIsSummarySpeaking(false);
      return;
    }

    setIsPreparingAudio(true);
    setAudioError('');
    setFallbackSummary('');
    try {
      const { audio_url: audioUrl, summary } = await reportsService.voiceSummary(id, language);
      setFallbackSummary(summary);

      if (audioUrl) {
        aiService.playAudio(audioUrl, () => setIsSummarySpeaking(true), () => setIsSummarySpeaking(false), () => {
          setAudioError('Cloud audio could not be played; using this browser’s voice instead.');
          setIsSummarySpeaking(true);
          voiceService.speak(summary, language, () => setIsSummarySpeaking(true), () => setIsSummarySpeaking(false));
        });
        return;
      }

      setAudioError('Server audio is unavailable in this environment; using browser voice playback instead.');
      setIsSummarySpeaking(true);
      voiceService.speak(summary, language, () => setIsSummarySpeaking(true), () => setIsSummarySpeaking(false));
    } catch (err) {
      const summary = err.response?.data?.summary || report.aiPlainExplanation || report.summary || '';
      setFallbackSummary(summary);
      setAudioError(err.response?.data?.detail || 'Audio is temporarily unavailable. The summary remains available as text.');
      setIsSummarySpeaking(true);
      voiceService.speak(summary, language, () => setIsSummarySpeaking(true), () => setIsSummarySpeaking(false));
    } finally {
      setIsPreparingAudio(false);
    }
  };

  const handleReprocess = async () => {
    setIsReprocessing(true);
    setAudioError('');
    try {
      setReport(await reportsService.reprocess(id));
    } catch (err) {
      setAudioError(err.response?.data?.detail || 'Unable to reprocess this report.');
    } finally {
      setIsReprocessing(false);
    }
  };

  const handleDoctorSummary = async () => {
    setIsPreparingDoctorSummary(true);
    setAudioError('');
    try {
      const nextSummary = await reportsService.doctorSummary(id, language);
      setDoctorSummary(nextSummary);
      const spokenText = (nextSummary.sections || []).flatMap((section) => [section.heading, ...section.items]).join('. ');
      if (audioEnabled) {
        aiService.stopSpeaking();
        voiceService.speak(spokenText, language);
      } else {
        setAudioError('Audio is OFF. Turn on the global Audio button to hear this summary.');
      }
    } catch (err) {
      setAudioError(err.response?.data?.detail || 'Unable to prepare the doctor-visit summary.');
    } finally {
      setIsPreparingDoctorSummary(false);
    }
  };

  const handleVoiceQuestion = async () => {
    if (!isRecordingQuestion) {
      try {
        recorderRef.current = await startAudioRecording();
        setAudioError('');
        setIsRecordingQuestion(true);
      } catch {
        setAudioError('Microphone access is required to ask a voice question.');
      }
      return;
    }

    setIsRecordingQuestion(false);
    setIsAnsweringQuestion(true);
    try {
      const audio = await recorderRef.current.stop();
      const response = await aiService.voice(audio, language, conversationIdRef.current, id);
      conversationIdRef.current = response.conversationId || conversationIdRef.current;
      setVoiceAnswer(response);

      if (response.audioUrl) {
        aiService.playAudio(response.audioUrl, undefined, undefined, () => {
          setAudioError('Audio could not be played. The answer is shown as text.');
          voiceService.speak(response.content, language);
        });
        return;
      }

      setAudioError('Voice playback is unavailable in this browser; using browser speech synthesis for the reply instead.');
      voiceService.speak(response.content, language);
    } catch (err) {
      setAudioError(err.response?.data?.detail || 'Unable to process the voice question. Please try again.');
    } finally {
      recorderRef.current = null;
      setIsAnsweringQuestion(false);
    }
  };

  const getTrendIcon = (trend) => {
    if (trend === 'up') return <TrendingUp className="w-4 h-4 text-emerald-600 inline ml-1" />;
    if (trend === 'down') return <TrendingDown className="w-4 h-4 text-sky-600 inline ml-1" />;
    return <Minus className="w-4 h-4 text-slate-400 inline ml-1" />;
  };

  const isPdf = report?.previewUrl?.toLowerCase().includes('.pdf');

  if (loading) {
    return (
      <LoadingState
        message={t('recordDetail.loading')}
        subtext={t('recordDetail.loadingSub')}
        fullPage
      />
    );
  }

  if (error || !report) {
    return (
      <ErrorState
        title={t('recordDetail.notFoundTitle')}
        message={error || t('recordDetail.notFoundDesc')}
        retryLabel={t('recordDetail.backBtn')}
        onRetry={() => navigate('/records')}
      />
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in duration-150">
      
      {/* Back button & Action Header */}
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={() => navigate('/records')}
          className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 font-bold text-sm transition-colors touch-target"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('recordDetail.backBtn')}</span>
        </button>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownload}
            icon={Download}
            className="text-xs"
          >
            {t('records.download')}
          </Button>
        </div>
      </div>

      {/* Report Header Card */}
      <Card className="p-6 bg-white">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <span className="px-3 py-1 bg-purple-50 text-purple-800 border border-purple-200 rounded-full text-xs font-bold uppercase tracking-wider inline-block mb-2">
              {report.categoryLabel}
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight">
              {report.title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {t('recordDetail.testedOn')} <strong className="text-slate-800">{report.date}</strong> {t('recordDetail.atProvider')} <strong className="text-slate-800">{report.provider}</strong>
            </p>
            {report.doctor && (
              <p className="text-xs text-brand-700 font-semibold mt-0.5">
                {t('recordDetail.supervisingDoctor')}: {report.doctor}
              </p>
            )}
          </div>
        </div>

        {/* Real Uploaded Document Preview if available */}
        {report.previewUrl && (
          <div className="mt-4 p-3 bg-slate-50 rounded-2xl border border-slate-200 max-w-md">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-brand-600" />
              <span>{t('recordDetail.originalDocHeader')}</span>
            </p>
            {isPdf ? (
              <a href={report.previewUrl} target="_blank" rel="noreferrer" className="block rounded-xl p-4 bg-white border border-slate-200 text-sm font-bold text-brand-700 hover:bg-brand-50">
                Open uploaded PDF report
              </a>
            ) : (
              <img
                src={report.previewUrl}
                alt="Uploaded prescription or lab report"
                className="rounded-xl max-h-64 object-contain w-full bg-white border border-slate-200"
              />
            )}
          </div>
        )}

        {/* AI Plain Language Summary Block */}
        {report.aiPlainExplanation && (
          <div className="mt-6 p-5 bg-gradient-to-r from-teal-50/80 to-brand-50/80 border border-brand-200 rounded-2xl">
            <div className="flex items-center gap-2 text-brand-900 font-bold text-sm sm:text-base mb-2">
              <Sparkles className="w-5 h-5 text-brand-600" />
              <span>{t('recordDetail.plainLanguageTitle')}</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              {report.aiPlainExplanation}
            </p>
            
            {/* Embedded AI Disclaimer */}
            <div className="mt-3 pt-3 border-t border-brand-200/60">
              <DisclaimerBanner variant="compact" />
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-col sm:flex-row gap-3">
          <Button
            variant={isSummarySpeaking ? 'primary' : 'outline'}
            size="sm"
            onClick={handleListenToSummary}
            disabled={isPreparingAudio}
            icon={isSummarySpeaking ? MicOff : Volume2}
          >
            {isPreparingAudio ? 'Preparing audio...' : isSummarySpeaking ? 'Stop audio' : 'Listen to report summary'}
          </Button>
          <Button
            variant={isRecordingQuestion ? 'danger' : 'primary'}
            size="sm"
            onClick={handleVoiceQuestion}
            disabled={isAnsweringQuestion}
            icon={isRecordingQuestion ? MicOff : Mic}
          >
            {isAnsweringQuestion ? 'Preparing answer...' : isRecordingQuestion ? 'Stop and ask' : 'Ask about this report'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleDoctorSummary}
            disabled={isPreparingDoctorSummary}
            icon={FileText}
          >
            {isPreparingDoctorSummary ? 'Preparing visit notes...' : 'Doctor-visit summary'}
          </Button>
        </div>
        {audioError && <p className="mt-3 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">{audioError}</p>}
        {fallbackSummary && <p className="mt-3 text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-4">{fallbackSummary}</p>}
        {voiceAnswer && (
          <div className="mt-4 p-4 rounded-2xl bg-brand-50 border border-brand-200 text-sm text-slate-800">
            <p className="font-bold text-brand-900 mb-1">Your question: {voiceAnswer.transcript}</p>
            <p>{voiceAnswer.content}</p>
          </div>
        )}
        {doctorSummary && (
          <div className="mt-4 p-4 rounded-2xl bg-sky-50 border border-sky-200 text-sm text-slate-800">
            <ul className="space-y-3">
              {(doctorSummary.sections || []).map((section) => (
                <li key={section.heading}>
                  <p className="font-bold text-sky-950">{section.heading}:</p>
                  <ul className="mt-1 list-disc pl-5 space-y-1">
                    {section.items.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-slate-600">{doctorSummary.disclaimer}</p>
          </div>
        )}
        {report.extractionNote && (
          <div className="mt-4 p-4 rounded-2xl bg-amber-50 border border-amber-200">
            <p className="text-sm text-amber-950">{report.extractionNote}</p>
            {report.file && (
              <Button variant="outline" size="sm" className="mt-3" onClick={handleReprocess} disabled={isReprocessing} icon={RefreshCw}>
                {isReprocessing ? 'Reading report...' : 'Reprocess report'}
              </Button>
            )}
          </div>
        )}
      </Card>

      {/* Extracted Structured Biomarkers Table */}
      {report.extractedBiomarkers && report.extractedBiomarkers.length > 0 && (
        <Card className="p-6">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Stethoscope className="w-5 h-5 text-brand-600" />
            <span>{t('recordDetail.extractedValues')}</span>
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase text-[11px] tracking-wider">
                  <th className="py-3 px-2 font-bold">{t('recordDetail.parameter')}</th>
                  <th className="py-3 px-2 font-bold">{t('recordDetail.value')}</th>
                  <th className="py-3 px-2 font-bold hidden sm:table-cell">{t('recordDetail.referenceRange')}</th>
                  <th className="py-3 px-2 font-bold text-right">{t('recordDetail.status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.extractedBiomarkers.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-2 font-bold text-slate-900">
                      <div>
                        <span>{item.parameter}</span>
                        {item.plainExplanation && (
                          <p className="text-[11px] text-slate-500 font-normal mt-0.5 max-w-sm">
                            {item.plainExplanation}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-2">
                      <span className="font-extrabold text-slate-900 text-sm sm:text-base">
                        {item.value} {item.unit}
                      </span>
                      {item.trend && getTrendIcon(item.trend)}
                    </td>
                    <td className="py-3.5 px-2 text-slate-500 font-medium hidden sm:table-cell">
                      {item.referenceRange}
                    </td>
                    <td className="py-3.5 px-2 text-right">
                      <StatusBadge status={item.status} size="sm" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Historical Trajectory Trend Chart */}
      {report.trendTrajectory && report.trendTrajectory.length > 0 && (
        <Card className="p-6">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-brand-600" />
            <span>{t('recordDetail.trendAnalysis')}</span>
          </h3>

          <TrendChart
            data={report.trendTrajectory}
            dataKey="hemoglobin"
            xAxisKey="reportDate"
            unit="g/dL"
            title="Hemoglobin Trend (Hb) Across Scans"
            minNormal={12.0}
            maxNormal={15.5}
            color="#0d9488"
            height={240}
          />
        </Card>
      )}

      {/* Doctor Notes */}
      {report.doctorNotes && (
        <Card className="p-6 bg-slate-50/80 border border-slate-200">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-600 mb-2 flex items-center gap-2">
            <Info className="w-4 h-4 text-slate-500" />
            <span>{t('recordDetail.doctorNotes')}</span>
          </h3>
          <p className="text-xs sm:text-sm text-slate-700 italic font-mono leading-relaxed bg-white p-4 rounded-xl border border-slate-200">
            "{report.doctorNotes}"
          </p>
        </Card>
      )}

    </div>
  );
};

export default RecordDetailPage;
