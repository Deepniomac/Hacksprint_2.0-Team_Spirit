import React, { useState, useEffect } from 'react';
import { 
  MapPin, 
  Search, 
  List, 
  Map as MapIcon, 
  Crosshair, 
  Filter, 
  Building2, 
  Phone, 
  CalendarPlus, 
  Sparkles,
  CheckCircle2
} from 'lucide-react';
import Button from '../components/common/Button';
import Card, { CardBody } from '../components/common/Card';
import FacilityCard from '../components/healthcare/FacilityCard';
import HealthcareMap from '../components/healthcare/HealthcareMap';
import LoadingState from '../components/common/LoadingState';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import { useLanguage } from '../context/LanguageContext';
import { useUser } from '../context/UserContext';
import healthcareService from '../services/healthcareService';
import emergencyService from '../services/emergencyService';

export const FindCarePage = () => {
  const { t } = useLanguage();
  const { showToast } = useUser();

  const [viewMode, setViewMode] = useState('list'); // 'list' | 'map'
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [isLocating, setIsLocating] = useState(false);
  const [careConcern, setCareConcern] = useState('');
  const [careNavigation, setCareNavigation] = useState(null);
  const [isNavigatingCare, setIsNavigatingCare] = useState(false);

  const categories = [
    { id: 'all', label: t('findCare.all') },
    { id: 'phcs', label: t('findCare.phcs') },
    { id: 'hospitals', label: t('findCare.hospitals') },
    { id: 'clinics', label: t('findCare.clinics') },
    { id: 'pharmacy', label: t('findCare.pharmacy') },
    { id: 'emergency', label: t('findCare.emergency') }
  ];

  const fetchFacilities = async (loc = userLocation) => {
    try {
      setLoading(true);
      setError(null);
      const data = await healthcareService.getNearby({
        userLat: loc?.lat || 18.6186,
        userLng: loc?.lng || 84.2345,
        category: selectedCategory,
        query: searchQuery
      });
      setFacilities(data);
    } catch (err) {
      console.error('Fetch error:', err);
      setError(t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFacilities();
  }, [selectedCategory]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchFacilities();
  };

  const handleNearMeClick = async () => {
    setIsLocating(true);
    try {
      const loc = await emergencyService.getCurrentLocation();
      setUserLocation(loc);
      showToast(`${t('findCare.gpsDetected')}: ${loc.address}`);
      await fetchFacilities(loc);
    } catch (err) {
      console.warn('Location detection failed:', err);
      showToast(t('findCare.gpsFallback'));
    } finally {
      setIsLocating(false);
    }
  };

  const handleCareNavigation = async (event) => {
    event.preventDefault();
    if (!careConcern.trim()) return;
    setIsNavigatingCare(true);
    try {
      const guidance = await healthcareService.navigateCare(careConcern);
      setCareNavigation(guidance);
      setSelectedCategory(guidance.category);
    } catch (err) {
      showToast(err.response?.data?.detail || t('common.error'), 'error');
    } finally {
      setIsNavigatingCare(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      
      {/* Header & Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {t('findCare.title')}
          </h2>
          <p className="text-slate-500 text-sm mt-0.5">
            {t('findCare.subtitle')}
          </p>
        </div>

        {/* View Mode Toggle: List vs Map */}
        <div className="inline-flex p-1 bg-white rounded-2xl border border-slate-200 shadow-sm self-start md:self-auto">
          <button
            onClick={() => setViewMode('list')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              viewMode === 'list'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <List className="w-4 h-4" />
            <span>{t('findCare.viewList')}</span>
          </button>
          <button
            onClick={() => setViewMode('map')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              viewMode === 'map'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <MapIcon className="w-4 h-4" />
            <span>{t('findCare.viewMap')}</span>
          </button>
        </div>
      </div>

      {/* Search Bar & GPS Near Me */}
      <Card className="p-4 bg-white">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('findCare.searchPlaceholder')}
              className="w-full pl-10 pr-4 py-3 bg-slate-50 focus:bg-white text-slate-800 text-sm rounded-xl border border-slate-200 focus:border-brand-500 focus:outline-none transition-all touch-target"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button
              type="submit"
              variant="primary"
              size="md"
              className="flex-1 sm:flex-initial"
            >
              {t('findCare.searchBtn')}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={handleNearMeClick}
              isLoading={isLocating}
              icon={Crosshair}
              className="flex-1 sm:flex-initial"
            >
              {t('findCare.nearMe')}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="p-4 bg-brand-50/60 border-brand-200">
        <form onSubmit={handleCareNavigation} className="flex flex-col sm:flex-row gap-3">
          <input value={careConcern} onChange={(event) => setCareConcern(event.target.value)} placeholder="Describe your concern to choose a suitable care type" className="flex-1 px-4 py-3 rounded-xl border border-brand-200 bg-white text-sm" />
          <Button type="submit" variant="primary" isLoading={isNavigatingCare} disabled={!careConcern.trim()}>Find suitable care</Button>
        </form>
        {careNavigation && <div className="mt-3 text-sm text-slate-700"><strong>{careNavigation.resource_type}:</strong> {careNavigation.message}<p className="mt-1 text-xs text-slate-500">{careNavigation.disclaimer}</p></div>}
      </Card>

      {/* Category Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none select-none">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all border touch-target ${
              selectedCategory === cat.id
                ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs sm:text-sm text-slate-500 font-medium">
        <span>
          <strong className="text-slate-900 font-bold">{facilities.length}</strong> {t('findCare.facilitiesFound')}
        </span>
        {userLocation && (
          <span className="text-brand-700 font-bold flex items-center gap-1 bg-brand-50 px-2.5 py-0.5 rounded-lg border border-brand-200">
            <MapPin className="w-3.5 h-3.5 text-brand-600" />
            <span>{t('findCare.gpsActive')}: {userLocation.address}</span>
          </span>
        )}
      </div>

      {/* Main Content Area: List vs Map */}
      {loading ? (
        <LoadingState
          message={t('findCare.locating')}
          subtext={t('findCare.locatingSub')}
          iconType="pulse"
        />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchFacilities} />
      ) : facilities.length === 0 ? (
        <EmptyState
          iconType="location"
          title={t('findCare.emptyTitle')}
          description={t('findCare.emptyDesc')}
          actionLabel={t('findCare.clearFilters')}
          onAction={() => {
            setSelectedCategory('all');
            setSearchQuery('');
          }}
        />
      ) : viewMode === 'map' ? (
        <div className="space-y-4">
          <HealthcareMap
            facilities={facilities}
            center={userLocation ? [userLocation.lat, userLocation.lng] : [18.6186, 84.2345]}
            zoom={12}
            className="h-[520px] w-full rounded-2xl overflow-hidden shadow-card border border-slate-200"
          />
          <p className="text-xs text-slate-400 text-center">
            {t('findCare.mapHint')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {facilities.map((fac) => (
            <FacilityCard key={fac.id} facility={fac} />
          ))}
        </div>
      )}

    </div>
  );
};

export default FindCarePage;
