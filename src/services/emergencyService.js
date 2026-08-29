import apiClient from './apiClient';

export const emergencyService = {
  async getFacilities(userLat = 18.6186, userLng = 84.2345) {
    const { data } = await apiClient.get('/emergency/nearby/', { params: { lat: userLat, lon: userLng } });
    return data;
  },

  async getContacts() {
    const { data } = await apiClient.get('/emergency/contact/');
    return { savedContact: data, primaryHelpline: '108', maternalHelpline: '102', nationalHelpline: '112' };
  },

  async getCurrentLocation() {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve({
          lat: 18.6186,
          lng: 84.2345,
          address: 'Tekkali Rural (GPS Fallback)',
          accuracy: 'Estimated Regional',
        });
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            address: `Lat: ${position.coords.latitude.toFixed(4)}, Lng: ${position.coords.longitude.toFixed(4)}`,
            accuracy: `Within ${Math.round(position.coords.accuracy)}m`,
          });
        },
        () => {
          resolve({
            lat: 18.6186,
            lng: 84.2345,
            address: 'Tekkali Rural, Srikakulam',
            accuracy: 'Default Regional Coordinates',
          });
        },
        { timeout: 8000, enableHighAccuracy: true }
      );
    });
  },

  createWhatsAppSosLink(contactPhone, lat, lng, patientName = '') {
    const cleanPhone = (contactPhone || '').replace(/[^0-9]/g, '');
    if (!cleanPhone) return '';
    const mapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;
    const patientLine = patientName ? `Patient: ${encodeURIComponent(patientName)}%0A` : '';
    const text = `🚨 *EMERGENCY MEDICAL SOS ALERT* 🚨%0A%0A${patientLine}I require urgent healthcare assistance.%0A%0A📍 *Live GPS Location:*%0A${encodeURIComponent(mapsUrl)}%0A%0A(Dispatched via SwasthyaSetu AI)`;
    return `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${text}`;
  },
};

export default emergencyService;
