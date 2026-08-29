import apiClient from './apiClient';
const distance = (a, b, c, d) => { const r = 6371, x = (c - a) * Math.PI / 180, y = (d - b) * Math.PI / 180; const q = Math.sin(x / 2) ** 2 + Math.cos(a * Math.PI / 180) * Math.cos(c * Math.PI / 180) * Math.sin(y / 2) ** 2; return Math.round(r * 2 * Math.atan2(Math.sqrt(q), Math.sqrt(1 - q)) * 10) / 10; };
export const healthcareService = {
  async getNearby({ userLat = 18.6186, userLng = 84.2345, category = 'all', query = '' } = {}) { const { data } = await apiClient.get('/healthcare/nearby/', { params: { lat: userLat, lon: userLng, type: category } }); const normalized = data.map((x) => ({ ...x, distanceKm: distance(userLat, userLng, x.lat, x.lng), isOpen: true, emergencyPhone: x.phone || '108' })); const needle = query.trim().toLowerCase(); return needle ? normalized.filter((facility) => `${facility.name} ${facility.address} ${facility.type}`.toLowerCase().includes(needle)) : normalized; },
  async navigateCare(concern) { return (await apiClient.post('/healthcare/navigate/', { concern })).data; },
  async geocodePlace(place) { const { data } = await apiClient.get('/healthcare/geocode/', { params: { place } }); return data.lat ? data : null; },
  async getById(id, userLat = 18.6186, userLng = 84.2345) { return (await this.getNearby({ userLat, userLng })).find((x) => x.id === id || `${x.osmId}` === `${id}`) || null; },
  calculateDistance: distance,
};
export default healthcareService;
