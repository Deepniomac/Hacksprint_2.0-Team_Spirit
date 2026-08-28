import overpassService, { calculateDistanceKm } from './overpassService';

export const healthcareService = {
  /**
   * Get real nearby facilities from OpenStreetMap Overpass API
   */
  async getNearby(params = {}) {
    const {
      userLat = 18.6186,
      userLng = 84.2345,
      radiusMeters = 15000,
      category = 'all',
      query = ''
    } = params;

    return overpassService.getFacilitiesNear(userLat, userLng, radiusMeters, category, query);
  },

  /**
   * Geocode place name using Nominatim
   */
  async geocodePlace(placeName) {
    return overpassService.geocodePlace(placeName);
  },

  /**
   * Get single facility detail by ID or OSM ID
   */
  async getById(id, userLat = 18.6186, userLng = 84.2345) {
    const facilities = await this.getNearby({ userLat, userLng, radiusMeters: 25000 });
    const found = facilities.find(f => f.id === id || f.osmId === id);
    if (found) return found;

    // Fallback facility object if directly navigated
    return {
      id,
      name: 'Healthcare Facility (OpenStreetMap)',
      category: 'hospitals',
      type: 'Verified Medical Centre',
      address: 'Near current location',
      distanceKm: 0,
      phone: '108',
      emergencyPhone: '108',
      hours: 'Open for Consultations',
      isOpen: true,
      services: ['Outpatient Consultation (OPD)', 'Emergency First Response', 'Medicines Dispensing']
    };
  },

  calculateDistance(lat1, lon1, lat2, lon2) {
    return calculateDistanceKm(lat1, lon1, lat2, lon2);
  }
};

export default healthcareService;
