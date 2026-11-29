import { AlertTriangle } from 'lucide-react';
import { Card, CardBody, CardHeader } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { DealProgress, RouteMap } from '@/components/DealCard';
import { cityDistanceKm } from '@/lib/constants';
import { formatCurrency, formatDateTime, formatWeight } from '@/lib/format';
import { routeProgress, type Deal } from '@/lib/portal';
import type { Truck } from '@/types';

const SPEED_KMH = 50;
/** Extra hours added to a trip while its truck is reported broken down. */
export const BREAKDOWN_HOURS = 5;

const hours = (h: number) => (h < 1 ? 'less than 1 h' : `about ${Math.round(h)} h`);

/** Hours left to drive for a confirmed trip, and whether that misses the deliver-by time. */
export function tripArrival(d: Deal, deadline?: string) {
  const left = (cityDistanceKm(d.from, d.to) * (1 - routeProgress(d))) / SPEED_KMH + (d.brokenDown ? BREAKDOWN_HOURS : 0);
  const eta = Date.now() + left * 36e5;
  const due = deadline ? new Date(deadline).getTime() : null;
  const late = due !== null && !Number.isNaN(due) && eta > due;
  return { left, eta, due, late, delayed: late || !!d.brokenDown, lateBy: due ? Math.ceil((eta - due) / 36e5) : 0 };
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 border-t border-slate-100 pt-1.5 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className="text-right font-medium text-navy-800">{value}</span>
    </div>
  );
}

/** Map, route, arrival time and driver details for a deal the merchant accepted. Warns when the truck is running late. */
export function TripTracking({ deal: d, truck, deadline, label }: { deal: Deal; truck?: Truck; deadline?: string; label?: string }) {
  const a = tripArrival(d, deadline);
  return (
    <div className="space-y-3">
      {a.delayed && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-inset ring-red-200" role="alert">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <strong>Delay warning · {d.from} → {d.to}:</strong>{' '}
            {d.brokenDown
              ? `the truck broke down, so about ${BREAKDOWN_HOURS} extra hours are added.`
              : `the transporter may arrive about ${a.lateBy} h after your deliver-by time.`}
          </span>
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader
            title={`${label ? `${label} · ` : ''}${d.from} → ${d.to}`}
            subtitle={`${d.merchant} · ${d.goods} · ${formatWeight(d.weightKg)}`}
            action={<Badge tone={a.delayed ? 'red' : 'green'}>{a.delayed ? 'Delayed' : 'On time'}</Badge>}
          />
          <CardBody className="space-y-3">
            <RouteMap from={d.from} to={d.to} progress={routeProgress(d)} />
            <DealProgress stage={d.stage} />
            <div className="flex flex-wrap gap-8 text-sm">
              <div>
                <p className="text-slate-500">Route</p>
                <p className="font-semibold text-navy-800">{d.from} → {d.to} · {Math.round(cityDistanceKm(d.from, d.to))} km</p>
              </div>
              <div>
                <p className="text-slate-500">Estimated arrival</p>
                <p className="font-semibold text-navy-800">{formatDateTime(new Date(a.eta).toISOString())}</p>
                {d.stage < 5 && <p className="text-xs text-slate-500">in {hours(a.left)}</p>}
              </div>
              {a.due !== null && !Number.isNaN(a.due) && (
                <div>
                  <p className="text-slate-500">Deliver by</p>
                  <p className="font-semibold text-navy-800">{formatDateTime(new Date(a.due).toISOString())}</p>
                </div>
              )}
            </div>
            {!a.delayed && <p className="text-sm text-success-600">No delay.</p>}
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Transporter details" />
          <CardBody className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-success-50 text-2xl">🧑‍✈️</span>
              <div>
                <p className="text-lg font-bold text-navy-900">{d.driver || 'Not named yet'}</p>
                <p className="text-sm text-slate-500">Driver</p>
              </div>
            </div>
            <div className="space-y-1.5">
              {d.driverPhone && <Row label="Phone" value={d.driverPhone} />}
              <Row label="Truck no." value={truck?.registrationNumber ? `${d.truckId} · ${truck.registrationNumber}` : d.truckId} />
              {truck?.truckType && <Row label="Truck type" value={truck.truckType} />}
              {truck && <Row label="Now in" value={truck.locationName} />}
            </div>
            <div className="rounded-xl border border-slate-200 p-3">
              <p className="text-xs text-slate-500">Agreed price</p>
              <p className="text-2xl font-bold text-navy-900">{d.price === null ? 'To be quoted' : formatCurrency(d.price)}</p>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
