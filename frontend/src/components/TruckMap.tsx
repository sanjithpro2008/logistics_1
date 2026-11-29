import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { GeoPoint, Truck } from '@/types';
import { phaseStyle, spaceText } from '@/lib/fleet';
import { COLORS } from '@/lib/theme';

// Driver names etc. come from the database, so never put them into popup HTML unescaped.
const esc = (v: unknown): string =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

function truckIcon(t: Truck, selected: boolean): L.DivIcon {
  const { color } = phaseStyle(t);
  // green outer ring = this truck has room for another load
  const ring = t.canTakeMoreLoad && t.phase !== 'idle' ? '0 0 0 4px rgba(75,138,107,.55)' : '0 1px 4px rgba(0,0,0,.3)';
  const size = selected ? 22 : 16;
  return L.divIcon({
    className: 'll-truck-marker',
    html: `<div style="background:${color};width:${size}px;height:${size}px;border-radius:50%;border:3px solid white;box-shadow:${ring}"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function popupHtml(t: Truck): string {
  const s = phaseStyle(t);
  const lines = [
    `<strong>${esc(t.id)}</strong> <span style="color:${COLORS.muted}">${esc(t.registrationNumber ?? '')}</span>`,
    `<span style="color:${s.color};font-weight:600">${esc(t.movementState ?? s.label)}</span>`,
    `${esc(t.locationName)} → ${esc(t.destination)}`,
    esc(spaceText(t)),
  ];
  if (t.opportunity) lines.push(`<span style="color:${COLORS.sageDark}">${esc(t.opportunity)}</span>`);
  return `<div style="min-width:190px;line-height:1.5">${lines.filter(Boolean).join('<br/>')}</div>`;
}

export function TruckMap({
  trucks,
  onSelect,
  selectedId,
  refitKey,
  height = '100%',
}: {
  trucks: Truck[];
  onSelect?: (truck: Truck) => void;
  selectedId?: string | null;
  refitKey?: string;
  height?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const lineRef = useRef<L.Polyline | null>(null);
  const fittedRef = useRef(false);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, { center: [11.2, 78.0], zoom: 7, scrollWheelZoom: true });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap', maxZoom: 18 }).addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current.clear();
    };
  }, []);

  // A different filter should re-centre the map once; periodic refreshes should not move it.
  useEffect(() => {
    fittedRef.current = false;
  }, [refitKey]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const seen = new Set<string>();
    trucks.forEach((t) => {
      seen.add(t.id);
      const latlng: L.LatLngExpression = [t.location.lat, t.location.lng];
      const icon = truckIcon(t, t.id === selectedId);
      let m = markersRef.current.get(t.id);
      if (!m) {
        m = L.marker(latlng, { icon }).addTo(map);
        m.bindPopup(popupHtml(t));
        markersRef.current.set(t.id, m);
      } else {
        m.setLatLng(latlng);
        m.setIcon(icon);
        m.setPopupContent(popupHtml(t));
      }
      m.off('click');
      if (onSelect) m.on('click', () => onSelect(t));
    });
    markersRef.current.forEach((m, id) => {
      if (!seen.has(id)) {
        m.remove();
        markersRef.current.delete(id);
      }
    });
    if (!fittedRef.current && trucks.length > 0) {
      map.fitBounds(L.latLngBounds(trucks.map((t) => [t.location.lat, t.location.lng] as [number, number])).pad(0.25), { maxZoom: 9 });
      fittedRef.current = true;
    }
  }, [trucks, onSelect, selectedId]);

  // dashed line from the selected moving truck to where it is heading
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    lineRef.current?.remove();
    lineRef.current = null;
    const t = trucks.find((x) => x.id === selectedId);
    if (t && (t.phase === 'outbound' || t.phase === 'returning')) {
      lineRef.current = L.polyline(
        [[t.location.lat, t.location.lng], [t.destinationGeo.lat, t.destinationGeo.lng]],
        { color: phaseStyle(t).color, weight: 3, dashArray: '6 8', opacity: 0.8 },
      ).addTo(map);
    }
  }, [trucks, selectedId]);

  return <div ref={containerRef} style={{ height }} className="rounded-xl" />;
}

export function StaticRoute({ from, to }: { from: GeoPoint; to: GeoPoint }) {
  return (
    <span className="text-xs text-slate-500">
      {from.lat.toFixed(2)}, {from.lng.toFixed(2)} → {to.lat.toFixed(2)}, {to.lng.toFixed(2)}
    </span>
  );
}
