import { useEffect, useRef, type ReactNode } from 'react';
import L from 'leaflet';
import { Card, CardBody, CardHeader } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { cityGeo } from '@/lib/constants';
import { formatCurrency, formatDateTime, formatWeight } from '@/lib/format';
import { COLORS } from '@/lib/theme';
import { STAGES, dealStatus, routeProgress, type Deal } from '@/lib/portal';
import type { Truck } from '@/types';

/** Pickup, drop and the truck's estimated position (from the trip stage, not GPS). */
export function RouteMap({ from, to, progress }: { from: string; to: string; progress: number }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const a = cityGeo(from);
    const b = cityGeo(to);
    const points: [number, number][] = [[a.lat, a.lng], [b.lat, b.lng]];
    const map = L.map(ref.current, { scrollWheelZoom: false });
    map.fitBounds(L.latLngBounds(points).pad(0.3));
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap', maxZoom: 18 }).addTo(map);
    L.polyline(points, { color: COLORS.terracotta, weight: 4 }).addTo(map);
    const stop = { radius: 7, color: COLORS.navy, fillColor: '#ffffff', fillOpacity: 1 };
    L.circleMarker(points[0], stop).bindTooltip(`${from} (pickup)`, { permanent: true, direction: 'top' }).addTo(map);
    L.circleMarker(points[1], stop).bindTooltip(`${to} (drop)`, { permanent: true, direction: 'bottom' }).addTo(map);
    L.circleMarker(
      [a.lat + (b.lat - a.lat) * progress, a.lng + (b.lng - a.lng) * progress],
      { radius: 9, color: '#ffffff', weight: 3, fillColor: COLORS.gold, fillOpacity: 1 },
    ).bindTooltip('Truck').addTo(map);
    return () => {
      map.remove();
    };
  }, [from, to, progress]);

  return (
    <div>
      <div className="h-72 w-full overflow-hidden rounded-xl">
        <div ref={ref} className="h-full w-full" />
      </div>
      <p className="mt-1 text-xs text-slate-400">Straight-line route. Truck position is estimated from the trip stage, not GPS.</p>
    </div>
  );
}

export function DealProgress({ stage }: { stage: number }) {
  return (
    <div>
      <div className="flex gap-1">
        {STAGES.map((s, i) => (
          <span key={s} title={s} className={`h-1.5 flex-1 rounded-full ${i <= stage ? 'bg-success-500' : 'bg-slate-200'}`} />
        ))}
      </div>
      <p className="mt-1.5 text-sm font-semibold text-navy-800">{STAGES[stage]}</p>
    </div>
  );
}

export function DealCard({
  deal,
  viewer,
  truck,
  showMap,
  children,
}: {
  deal: Deal;
  viewer: 'merchant' | 'transporter' | 'admin';
  truck?: Truck;
  showMap?: boolean;
  children?: ReactNode;
}) {
  const status = dealStatus(deal, viewer);
  const confirmed = deal.status === 'confirmed';
  const showPhones = confirmed || deal.status === 'offered';
  const rows: [string, string][] = [];
  if (viewer !== 'transporter') {
    rows.push(['Driver', deal.driver || 'Not named yet']);
    if (showPhones && deal.driverPhone) rows.push(['Driver phone', deal.driverPhone]);
  }
  if (viewer !== 'merchant') {
    rows.push(['Merchant', deal.merchant]);
    if (deal.merchantPhone) rows.push(['Merchant phone', deal.merchantPhone]);
  }
  rows.push(['Truck', truck ? `${deal.truckId}${truck.registrationNumber ? ` · ${truck.registrationNumber}` : ''}` : deal.truckId]);
  if (truck?.truckType) rows.push(['Truck type', truck.truckType]);
  rows.push([confirmed ? 'Agreed price' : 'Price', deal.price === null ? 'To be quoted' : formatCurrency(deal.price)]);

  return (
    <Card>
      <CardHeader
        title={`${deal.from} → ${deal.to}`}
        subtitle={`${deal.goods} · ${formatWeight(deal.weightKg)} · ${formatDateTime(deal.createdAt)}`}
        action={<Badge tone={status.tone}>{status.label}</Badge>}
      />
      <CardBody className="space-y-3">
        <dl className="grid grid-cols-1 gap-x-8 gap-y-1.5 text-sm sm:grid-cols-2">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 border-t border-slate-100 pt-1.5">
              <dt className="text-slate-500">{label}</dt>
              <dd className="text-right font-medium text-navy-800">{value}</dd>
            </div>
          ))}
        </dl>
        {confirmed && <DealProgress stage={deal.stage} />}
        {confirmed && showMap && <RouteMap from={deal.from} to={deal.to} progress={routeProgress(deal)} />}
        {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
      </CardBody>
    </Card>
  );
}
