import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useNavigate } from 'react-router-dom';
import { Building2, Phone, CalendarPlus, ExternalLink } from 'lucide-react';
import Button from '../common/Button';
import { useLanguage } from '../../context/LanguageContext';

// Custom colored HTML marker icons using Leaflet divIcon
const createCustomIcon = (category) => {
  let bgColor = '#0d9488'; // Brand Teal
  let label = '🏥';

  if (category === 'emergency') {
    bgColor = '#dc2626'; // Red
    label = '🚨';
  } else if (category === 'phcs') {
    bgColor = '#059669'; // Emerald
    label = '🏛️';
  } else if (category === 'pharmacy') {
    bgColor = '#7c3aed'; // Purple
    label = '💊';
  } else if (category === 'clinics') {
    bgColor = '#0284c7'; // Sky
    label = '🩺';
  }

  return L.divIcon({
    className: 'custom-map-pin',
    html: `
      <div style="
        background-color: ${bgColor};
        width: 36px;
        height: 36px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 16px;
        box-shadow: 0 4px 10px rgba(0,0,0,0.3);
        border: 2.5px solid #ffffff;
      ">
        ${label}
      </div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -20]
  });
};

// Component to dynamically recenter map when selected facility changes
const MapRecenter = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, zoom || 13, { animate: true });
    }
  }, [center, zoom, map]);
  return null;
};

export const HealthcareMap = ({
  facilities = [],
  center = [18.6186, 84.2345], // Default Tekkali, Srikakulam
  zoom = 12,
  selectedFacility = null,
  className = 'h-[450px] w-full rounded-2xl overflow-hidden shadow-card border border-slate-200'
}) => {
  const navigate = useNavigate();
  const { t } = useLanguage();

  const mapCenter = selectedFacility 
    ? [selectedFacility.lat, selectedFacility.lng] 
    : center;

  return (
    <div className={className}>
      <MapContainer
        center={mapCenter}
        zoom={zoom}
        scrollWheelZoom={false}
        className="w-full h-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapRecenter center={mapCenter} zoom={selectedFacility ? 14 : zoom} />

        {facilities.map((fac) => (
          <Marker
            key={fac.id}
            position={[fac.lat, fac.lng]}
            icon={createCustomIcon(fac.category)}
          >
            <Popup className="custom-popup">
              <div className="p-1 min-w-[220px]">
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-700 bg-brand-50 px-2 py-0.5 rounded-full inline-block mb-1">
                  {fac.type}
                </span>
                <h4 className="font-bold text-slate-900 text-sm mb-1 leading-snug">
                  {fac.name}
                </h4>
                <p className="text-xs text-slate-500 mb-2">
                  {fac.distanceKm} km away • {fac.hours}
                </p>

                <div className="flex flex-col gap-1.5 mt-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/find-care/${fac.id}`)}
                    className="w-full text-xs py-1 min-h-[32px]"
                  >
                    {t('findCare.viewDetails')}
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    icon={CalendarPlus}
                    onClick={() => navigate(`/appointments/new?facilityId=${fac.id}`)}
                    className="w-full text-xs py-1 min-h-[32px]"
                  >
                    {t('findCare.bookAppointment')}
                  </Button>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
};

export default HealthcareMap;

