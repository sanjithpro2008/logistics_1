import { AlertTriangle, Clock, Truck as TruckIcon } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { getShipments } from '@/api/service';
import { Card, CardBody, CardHeader } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { MetricCard } from '@/components/MetricCard';
import { LoadingState, ErrorState } from '@/components/States';
import { PageHeader } from '@/components/PageHeader';
import { tripArrival, BREAKDOWN_HOURS } from '@/components/TripTracking';
import { formatDateTime } from '@/lib/format';
import { isActive, useDeals, useShareRequests } from '@/lib/portal';
import type { Shipment } from '@/types';

type Warning = { shipment: Shipment; level: 'High' | 'Medium'; reason: string };

/** Open shipments whose deadline has passed or is less than a day away. */
function lateWarnings(shipments: Shipment[]): Warning[] {
  const out: Warning[] = [];
  shipments.forEach((shipment) => {
    const status: string = shipment.status;
    if (status === 'Delivered' || status === 'Cancelled') return;
    const hours = (new Date(shipment.deliveryDeadline).getTime() - Date.now()) / 36e5;
    if (hours < 0) out.push({ shipment, level: 'High', reason: 'The delivery deadline has passed' });
    else if (hours < 24) out.push({ shipment, level: 'Medium', reason: `Only about ${Math.max(1, Math.round(hours))} h left` });
  });
  return out.sort((a, b) => a.shipment.deliveryDeadline.localeCompare(b.shipment.deliveryDeadline));
}

/** Warnings only: cargo close to its deadline, and accepted trips that are running late or broke down. */
export function AdminRequests() {
  const deals = useDeals();
  const shares = useShareRequests();
  const { data, loading, error, refetch } = useAsync(getShipments);
  const warnings = lateWarnings(data ?? []);
  const deadlineOf = (shipmentId?: string) =>
    data?.find((s) => s.id === shipmentId)?.deliveryDeadline ?? shares.find((r) => r.id === shipmentId)?.cargo.deliveryDeadline;
  const lateTrips = deals
    .filter(isActive)
    .map((d) => ({ d, a: tripArrival(d, deadlineOf(d.shipmentId)) }))
    .filter(({ a }) => a.delayed);

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="Warnings" description="Cargo close to its deadline, and trips that are running late." icon={<AlertTriangle className="h-5 w-5" />} />

      <div className="grid grid-cols-2 gap-4">
        <MetricCard label="Deadline warnings" value={data ? String(warnings.length) : '—'} icon={<Clock className="h-5 w-5" />} tone="red" />
        <MetricCard label="Trips running late" value={String(lateTrips.length)} icon={<TruckIcon className="h-5 w-5" />} tone="red" />
      </div>

      <Card>
        <CardHeader title="Trips running late" subtitle="Accepted deliveries that may miss their deadline" icon={<TruckIcon className="h-5 w-5" />} />
        <CardBody className="space-y-2">
          {lateTrips.length === 0 && <p className="text-sm text-slate-500">No trips are running late.</p>}
          {lateTrips.map(({ d, a }) => (
            <div key={d.id} className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2 text-sm">
              <Badge tone="red">{d.brokenDown ? 'Breakdown' : 'Late'}</Badge>
              <span className="font-medium text-navy-800">{d.from} → {d.to}</span>
              <span className="text-slate-500">
                {d.merchant} · truck {d.truckId} · {d.brokenDown ? `about ${BREAKDOWN_HOURS} h extra` : `about ${a.lateBy} h after the deadline`}
              </span>
            </div>
          ))}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Deadline warnings" subtitle="Cargo whose deadline has passed or is less than a day away" icon={<AlertTriangle className="h-5 w-5" />} />
        <CardBody className="max-h-96 space-y-2 overflow-y-auto scroll-thin">
          {loading && <LoadingState label="Checking cargo…" />}
          {error && <ErrorState message={error} onRetry={refetch} />}
          {data && warnings.length === 0 && <p className="text-sm text-slate-500">No warnings.</p>}
          {warnings.map((w) => (
            <div key={w.shipment.id} className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2 text-sm">
              <Badge tone={w.level === 'High' ? 'red' : 'amber'}>{w.level}</Badge>
              <span className="font-medium text-navy-800">{w.shipment.pickupLocation} → {w.shipment.destination}</span>
              <span className="text-slate-500">{w.shipment.id} · {w.reason} · due {formatDateTime(w.shipment.deliveryDeadline)}</span>
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}
