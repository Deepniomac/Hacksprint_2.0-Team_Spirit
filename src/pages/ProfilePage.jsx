import React, { useState, useEffect } from 'react';
import { 
  User, 
  Save, 
  ShieldCheck, 
  Heart, 
  Phone, 
  MapPin, 
  AlertTriangle, 
  Languages, 
  Sparkles,
  CheckCircle2
} from 'lucide-react';
import Button from '../components/common/Button';
import Card, { CardHeader, CardBody, CardFooter } from '../components/common/Card';
import { useLanguage } from '../context/LanguageContext';
import { useUser } from '../context/UserContext';
import { profileService } from '../services/profileService';

export const ProfilePage = () => {
  const { t, language, setLanguage } = useLanguage();
  const { profile, updateProfile, showToast } = useUser();

  const [formData, setFormData] = useState(profile);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setFormData(profile);
  }, [profile]);

  const handleChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleEmergencyContactChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      emergencyContact: {
        ...prev.emergencyContact,
        [field]: value
      }
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await profileService.update(formData);
      updateProfile(formData);
      if (formData.preferredLanguage && formData.preferredLanguage !== language) {
        setLanguage(formData.preferredLanguage);
      }
      showToast(t('profile.savedSuccess'));
    } catch (err) {
      console.error('Profile save error:', err);
      showToast(t('common.error'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in duration-150">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {t('profile.title')}
          </h2>
          <p className="text-slate-500 text-sm mt-0.5">
            {t('profile.subtitle')}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Personal & Demographics Card */}
        <Card className="p-6 bg-white">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
            <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center text-xl font-bold">
              👨‍🌾
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">{t('profile.demographicsHeader')}</h3>
              <p className="text-xs text-slate-500">{t('profile.demographicsSub')}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                {t('profile.fullName')} *
              </label>
              <input
                type="text"
                value={formData.name || ''}
                onChange={(e) => handleChange('name', e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 focus:bg-white text-slate-800 font-semibold text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                {t('profile.phone')} *
              </label>
              <input
                type="tel"
                value={formData.phone || ''}
                onChange={(e) => handleChange('phone', e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 focus:bg-white text-slate-800 font-semibold text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                {t('profile.age')}
              </label>
              <input
                type="number"
                value={formData.age || ''}
                onChange={(e) => handleChange('age', e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 focus:bg-white text-slate-800 font-semibold text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                {t('profile.gender')}
              </label>
              <select
                value={formData.gender || 'Male'}
                onChange={(e) => handleChange('gender', e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 focus:bg-white text-slate-800 font-semibold text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none"
              >
                <option value="Male">{t('profile.genderOptions.male')}</option>
                <option value="Female">{t('profile.genderOptions.female')}</option>
                <option value="Other">{t('profile.genderOptions.other')}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                {t('profile.village')}
              </label>
              <input
                type="text"
                value={formData.village || ''}
                onChange={(e) => handleChange('village', e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 focus:bg-white text-slate-800 font-semibold text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                {t('profile.district')}
              </label>
              <input
                type="text"
                value={formData.district || ''}
                onChange={(e) => handleChange('district', e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 focus:bg-white text-slate-800 font-semibold text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                {t('profile.preferredLanguage')}
              </label>
              <select
                value={formData.preferredLanguage || 'en'}
                onChange={(e) => handleChange('preferredLanguage', e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 focus:bg-white text-slate-800 font-semibold text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none"
              >
                <option value="en">English</option>
                <option value="te">తెలుగు (Telugu)</option>
                <option value="hi">हिन्दी (Hindi)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                {t('profile.bloodGroup')}
              </label>
              <select
                value={formData.bloodGroup || 'B+'}
                onChange={(e) => handleChange('bloodGroup', e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 focus:bg-white text-slate-800 font-semibold text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none"
              >
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
              </select>
            </div>
          </div>
        </Card>

        {/* Clinical History & Allergies */}
        <Card className="p-6 bg-white">
          <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Heart className="w-5 h-5 text-red-500" />
            <span>{t('profile.clinicalHistoryHeader')}</span>
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                {t('profile.chronicConditions')}
              </label>
              <input
                type="text"
                value={formData.chronicConditions || ''}
                onChange={(e) => handleChange('chronicConditions', e.target.value)}
                placeholder={t('profile.chronicConditionsPlaceholder')}
                className="w-full px-4 py-2.5 bg-slate-50 focus:bg-white text-slate-800 font-semibold text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                {t('profile.allergies')}
              </label>
              <input
                type="text"
                value={formData.allergies || ''}
                onChange={(e) => handleChange('allergies', e.target.value)}
                placeholder={t('profile.allergiesPlaceholder')}
                className="w-full px-4 py-2.5 bg-slate-50 focus:bg-white text-slate-800 font-semibold text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none"
              />
            </div>
          </div>
        </Card>

        {/* Emergency Contact & ASHA Coordinator */}
        <Card className="p-6 bg-white">
          <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Phone className="w-5 h-5 text-brand-600" />
            <span>{t('profile.emergencyContactsHeader')}</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                {t('profile.emergencyContactName')}
              </label>
              <input
                type="text"
                value={formData.emergencyContact?.name || ''}
                onChange={(e) => handleEmergencyContactChange('name', e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 focus:bg-white text-slate-800 font-semibold text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                {t('profile.emergencyContactPhone')}
              </label>
              <input
                type="tel"
                value={formData.emergencyContact?.phone || ''}
                onChange={(e) => handleEmergencyContactChange('phone', e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 focus:bg-white text-slate-800 font-semibold text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Assigned ASHA Worker */}
          {formData.ashaWorker && (
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs sm:text-sm">
              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  ASHA Community Health Worker
                </span>
                <p className="font-bold text-slate-900 mt-0.5">{formData.ashaWorker.name}</p>
                <p className="text-slate-500 text-xs">{formData.ashaWorker.center}</p>
              </div>
              <a
                href={`tel:${formData.ashaWorker.phone}`}
                className="px-3 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-800 rounded-lg font-bold text-xs"
              >
                {t('common.call')}: {formData.ashaWorker.phone}
              </a>
            </div>
          )}
        </Card>

        {/* Data Privacy & Confidentiality Guarantee */}
        <div className="p-4 bg-slate-100/80 rounded-2xl border border-slate-200 text-xs text-slate-600 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-brand-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-slate-800 mb-0.5">{t('profile.privacyGuaranteeHeader')}</p>
            <p className="leading-relaxed">{t('disclaimer.privacyNote')}</p>
          </div>
        </div>

        {/* Save CTA */}
        <Button
          type="submit"
          variant="primary"
          size="lg"
          isLoading={isSaving}
          loadingText={t('profile.saving')}
          icon={Save}
          className="w-full font-bold shadow-touch"
        >
          {t('profile.saveProfile')}
        </Button>

      </form>
    </div>
  );
};

export default ProfilePage;
