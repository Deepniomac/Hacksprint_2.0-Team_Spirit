import overpassService from './overpassService';
import storageService from './storageService';

export const emergencyService = {
  /**
   * Get real 24x7 emergency response facilities from OpenStreetMap Overpass API
   */
  async getFacilities(userLat = 18.6186, userLng = 84.2345) {
    const facilities = await overpassService.getFacilitiesNear(userLat, userLng, 25000, 'emergency');
    if (facilities && facilities.length > 0) {
      return facilities;
    }

    // If no explicit emergency nodes found within radius, return nearest general hospitals
    const hospitals = await overpassService.getFacilitiesNear(userLat, userLng, 30000, 'hospitals');
    return hospitals.map(h => ({
      ...h,
      category: 'emergency',
      type: '24x7 Area Hospital & Casualty',
      phone: '108'
    }));
  },

  /**
   * Get real emergency contacts
   */
  getContacts() {
    const profile = storageService.getProfile();
    return {
      primaryHelpline: '108',
      maternalHelpline: '102',
      nationalHelpline: '112',
      savedContact: profile.emergencyContact
    };
  },

  /**
   * Get device live GPS location
   */
  async getCurrentLocation() {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve({
          lat: 18.6186,
          lng: 84.2345,
          address: 'Tekkali Rural (GPS Fallback)',
          accuracy: 'Estimated Regional'
        });
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            address: `Lat: ${position.coords.latitude.toFixed(4)}, Lng: ${position.coords.longitude.toFixed(4)}`,
            accuracy: `Within ${Math.round(position.coords.accuracy)}m`
          });
        },
        (error) => {
          console.warn('GPS location access failed or denied:', error.message);
          resolve({
            lat: 18.6186,
            lng: 84.2345,
            address: 'Tekkali Rural, Srikakulam',
            accuracy: 'Default Regional Coordinates'
          });
        },
        { timeout: 8000, enableHighAccuracy: true }
      );
    });
  },

  /**
   * Compose WhatsApp Emergency SOS Dispatch Link
   */
  createWhatsAppSosLink(contactPhone, lat, lng, patientName = '') {
    const cleanPhone = (contactPhone || '').replace(/[^0-9]/g, '');
    if (!cleanPhone) return '';
    const mapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;
    const patientLine = patientName ? `Patient: ${encodeURIComponent(patientName)}%0A` : '';
    const text = `🚨 *EMERGENCY MEDICAL SOS ALERT* 🚨%0A%0A${patientLine}I require urgent healthcare assistance.%0A%0A📍 *Live GPS Location:*%0A${encodeURIComponent(mapsUrl)}%0A%0A(Dispatched via SwasthyaSetu AI)`;
    return `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${text}`;
  }
};

export default emergencyService;
