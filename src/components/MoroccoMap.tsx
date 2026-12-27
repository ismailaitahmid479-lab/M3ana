import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Ride } from '../types/m3ana';
import { formatDuration } from '../utils/commission';

interface Props {
  rides: Ride[];
  selectedRideId?: string | null;
  onSelectRide?: (ride: Ride) => void;
  heightClass?: string;
}

export const MoroccoMap: React.FC<Props> = ({
  rides,
  selectedRideId,
  onSelectRide,
  heightClass = 'h-[420px]',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [32.15, -6.95],
      zoom: 6,
      minZoom: 5,
      maxZoom: 15,
      scrollWheelZoom: false,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const bounds: [number, number][] = [];

    rides.forEach((ride) => {
      const isSelected = ride.id === selectedRideId;
      const strokeColor = ride.type === 'daily' ? '#047857' : '#b91c1c';
      const weight = isSelected ? 4.5 : 2.5;
      const opacity = selectedRideId && !isSelected ? 0.35 : 0.85;

      const line = L.polyline(
        [
          [ride.originLat, ride.originLng],
          [ride.destinationLat, ride.destinationLng],
        ],
        {
          color: strokeColor,
          weight,
          opacity,
          dashArray: ride.type === 'daily' ? '6 6' : undefined,
        }
      );

      line.on('click', () => onSelectRide?.(ride));
      line.addTo(group);

      const startMarker = L.circleMarker([ride.originLat, ride.originLng], {
        radius: isSelected ? 8 : 6,
        color: '#ffffff',
        weight: 2,
        fillColor: strokeColor,
        fillOpacity: 1,
      });

      const endMarker = L.circleMarker([ride.destinationLat, ride.destinationLng], {
        radius: isSelected ? 7 : 5,
        color: '#ffffff',
        weight: 2,
        fillColor: '#111827',
        fillOpacity: 1,
      });

      const popupText = `
        <div style="font-family: 'Plus Jakarta Sans', sans-serif; min-width: 170px;">
          <div style="font-weight: 700; color: #111827; font-size: 13px;">${ride.originCity} → ${ride.destinationCity}</div>
          <div style="color: #525965; font-size: 11px; margin-top: 2px;">${ride.distanceKm} km · ${formatDuration(ride.estimatedMinutes)} · ${ride.departureTime}</div>
          <div style="font-weight: 700; color: ${strokeColor}; font-size: 13px; margin-top: 4px;">${ride.pricePerSeat} DH / place</div>
        </div>
      `;

      startMarker.bindPopup(popupText);
      endMarker.bindPopup(popupText);
      startMarker.on('click', () => onSelectRide?.(ride));
      endMarker.on('click', () => onSelectRide?.(ride));

      startMarker.addTo(group);
      endMarker.addTo(group);

      bounds.push([ride.originLat, ride.originLng]);
      bounds.push([ride.destinationLat, ride.destinationLng]);
    });

    if (selectedRideId) {
      const sel = rides.find((r) => r.id === selectedRideId);
      if (sel) {
        map.fitBounds(
          [
            [sel.originLat, sel.originLng],
            [sel.destinationLat, sel.destinationLng],
          ],
          { padding: [48, 48], maxZoom: 12 }
        );
        return;
      }
    }

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 8 });
    }
  }, [rides, selectedRideId, onSelectRide]);

  return (
    <div
      className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-neutral-200 bg-[#edf1f4]`}
      data-testid="morocco-map"
    >
      <div ref={containerRef} className="w-full h-full" />
      <div className="pointer-events-none absolute bottom-3 start-3 z-[6] flex items-center gap-3 rounded-lg bg-white/95 border border-neutral-200 px-3 py-1.5 text-[11px] font-medium text-neutral-700 backdrop-blur-sm">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#b91c1c] inline-block" aria-hidden="true" />
          Interurbain
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#047857] inline-block" aria-hidden="true" />
          Quotidien
        </span>
      </div>
    </div>
  );
};
