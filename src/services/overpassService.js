import axios from 'axios';

// Haversine formula to compute great-circle distance in kilometers
export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius in KM
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c;
  return Math.round(d * 10) / 10;
}

const OVERPASS_URLS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter'
];

export const overpassService = {
  /**
   * Search real healthcare facilities near a coordinate via OpenStreetMap Overpass API
   * @param {number} lat - Latitude
   * @param {number} lng - Longitude
   * @param {number} radiusMeters - Search radius in meters (default 15,000m / 15km)
   * @param {string} category - 'all' | 'hospitals' | 'phcs' | 'clinics' | 'pharmacy' | 'emergency'
   * @param {string} query - Text search filter
   */
  async getFacilitiesNear(lat = 18.6186, lng = 84.2345, radiusMeters = 15000, category = 'all', query = '') {
    // Overpass QL Query looking for real healthcare nodes and ways in OpenStreetMap
    const overpassQuery = `
      [out:json][timeout:15];
      (
        node["amenity"~"hospital|clinic|pharmacy|doctors|health_post"](around:${radiusMeters},${lat},${lng});
        way["amenity"~"hospital|clinic|pharmacy|doctors|health_post"](around:${radiusMeters},${lat},${lng});
        node["healthcare"~"hospital|clinic|pharmacy|centre|doctor"](around:${radiusMeters},${lat},${lng});
      );
      out center 40;
    `;

    let osmElements = [];

    // Try primary Overpass server
    try {
      const response = await axios.post(
        OVERPASS_URLS[0],
        `data=${encodeURIComponent(overpassQuery)}`,
        {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          timeout: 10000
        }
      );
      if (response.data && response.data.elements) {
        osmElements = response.data.elements;
      }
    } catch (primaryErr) {
      console.warn('Primary Overpass API request failed, trying secondary fallback server...', primaryErr.message);
      try {
        const fallbackRes = await axios.post(
          OVERPASS_URLS[1],
          `data=${encodeURIComponent(overpassQuery)}`,
          {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            timeout: 10000
          }
        );
        if (fallbackRes.data && fallbackRes.data.elements) {
          osmElements = fallbackRes.data.elements;
        }
      } catch (fallbackErr) {
        console.warn('Secondary Overpass API failed or network offline:', fallbackErr.message);
      }
    }

    // Transform OSM Elements into standard facility objects
    let facilities = osmElements.map((el) => {
      const tags = el.tags || {};
      const elLat = el.lat || el.center?.lat || lat;
      const elLng = el.lon || el.center?.lon || lng;

      const amenity = tags.amenity || tags.healthcare || 'clinic';
      const name = tags.name || tags['name:en'] || tags['name:te'] || tags['name:hi'] || this.formatFallbackName(amenity, tags);

      const distanceKm = calculateDistanceKm(lat, lng, elLat, elLng);

      let cat = 'clinics';
      let typeLabel = 'Healthcare Clinic';

      if (amenity === 'hospital') {
        cat = tags.emergency === 'yes' ? 'emergency' : 'hospitals';
        typeLabel = tags['healthcare:speciality'] ? `Specialty Hospital (${tags['healthcare:speciality']})` : 'Hospital';
      } else if (amenity === 'pharmacy') {
        cat = 'pharmacy';
        typeLabel = 'Pharmacy / Chemist';
      } else if (amenity === 'health_post' || name.toLowerCase().includes('phc') || name.toLowerCase().includes('primary health')) {
        cat = 'phcs';
        typeLabel = 'Primary Health Centre (Govt PHC)';
      } else if (name.toLowerCase().includes('chc') || name.toLowerCase().includes('community health')) {
        cat = 'phcs';
        typeLabel = 'Community Health Centre (CHC)';
      } else if (tags.emergency === 'yes') {
        cat = 'emergency';
        typeLabel = '24x7 Emergency Medical Center';
      }

      // Construct address from available OSM tags
      const addressParts = [
        tags['addr:street'],
        tags['addr:suburb'] || tags['addr:village'],
        tags['addr:city'] || tags['addr:district'] || tags['addr:state']
      ].filter(Boolean);
      const address = addressParts.length > 0 ? addressParts.join(', ') : `${distanceKm} km from selected location`;

      return {
        id: `osm_${el.id}`,
        osmId: el.id,
        name,
        category: cat,
        type: typeLabel,
        address,
        lat: elLat,
        lng: elLng,
        distanceKm,
        phone: tags.phone || tags['contact:phone'] || (cat === 'emergency' ? '108' : 'Available on site'),
        emergencyPhone: '108',
        hours: tags.opening_hours || (cat === 'emergency' ? 'Open 24 Hours / 7 Days' : '9:00 AM - 5:00 PM'),
        isOpen: true,
        services: this.extractServices(tags, cat),
        isEmergency: cat === 'emergency' || tags.emergency === 'yes'
      };
    });

    // If query filter is provided, filter by name/address
    if (query && query.trim()) {
      const q = query.toLowerCase();
      facilities = facilities.filter(f =>
        f.name.toLowerCase().includes(q) ||
        f.address.toLowerCase().includes(q) ||
        f.type.toLowerCase().includes(q)
      );
    }

    // Category filter
    if (category && category !== 'all') {
      facilities = facilities.filter(f => f.category === category);
    }

    // Sort by nearest distance
    facilities.sort((a, b) => a.distanceKm - b.distanceKm);

    return facilities;
  },

  /**
   * Geocode a place name (village, town, mandal, district) using free Nominatim API
   */
  async geocodePlace(placeName) {
    if (!placeName || !placeName.trim()) return null;
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(placeName.trim())}&countrycodes=in&limit=1`;
      const res = await axios.get(url, {
        headers: { 'User-Agent': 'SwasthyaSetu-RuralHealthApp/2.0' },
        timeout: 8000
      });
      if (res.data && res.data.length > 0) {
        const item = res.data[0];
        return {
          lat: parseFloat(item.lat),
          lng: parseFloat(item.lon),
          displayName: item.display_name
        };
      }
    } catch (err) {
      console.warn('Nominatim geocoding error:', err.message);
    }
    return null;
  },

  formatFallbackName(amenity, tags) {
    if (tags.operator) return `${tags.operator} Health Post`;
    if (amenity === 'hospital') return 'Local Hospital';
    if (amenity === 'pharmacy') return 'Local Medical Store & Pharmacy';
    if (amenity === 'doctors') return 'Primary Care Doctor Clinic';
    return 'Community Health Center';
  },

  extractServices(tags, category) {
    const services = [];
    if (category === 'emergency') {
      services.push('24x7 Emergency & Trauma Care', 'Ambulance First Response');
    }
    if (category === 'pharmacy') {
      services.push('Essential Medicines Dispensing', 'First Aid Supplies');
    } else {
      services.push('Outpatient Consultation (OPD)', 'Basic Health Checkups & Vitals');
    }
    if (tags['healthcare:speciality']) {
      services.push(`Specialty: ${tags['healthcare:speciality']}`);
    }
    return services;
  }
};

export default overpassService;
