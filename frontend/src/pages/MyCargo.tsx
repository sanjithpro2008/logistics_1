import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Clock, Package, PackagePlus, Truck as TruckIcon } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { getFleetLive, getShipments } from '@/api/service';
import { Card, CardBody, CardHeader } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { MetricCard } from '@/components/MetricCard';
import { EmptyState } from '@/components/States';
import { PageHeader } from '@/components/PageHeader';
import { BidPanel } from '@/components/BidPanel';
import { TripTracking, tripArrival } from '@/components/TripTracking';
import { estimateCost } from '@/lib/cost';
import { formatWeight } from '@/lib/format';
import {
  acceptedDeal, changeDeal, isActive, isDone, isOpen, shipmentCargo, useDeals, usePosted, useShareRequests, type Deal,
} from '@/lib/portal';
import type { Truck } from '@/types';

export function MyCargo() {
  const deals = useDeals();
  const posted = usePosted();
  const shares = useShareRequests();
  const { data: fleet } = useAsync(getFleetLive);
  const { data: shipments } = useAsync(getShipments);
  const [notice, setNotice] = useState<string | null>(null);
  const truckOf = (id: string): Truck | undefined => fleet?.trucks.find((t) => t.id === id);
  const shipmentOf = (id?: string) => shipments?.find((s) => s.id === id);
  const deadlineOf = (d: Deal) =>
    shipmentOf(d.shipmentId)?.deliveryDeadline ?? shares.find((r) => r.id === d.shipmentId)?.cargo.deliveryDeadline;

  // Add cargo requests still waiting for a deal: posted here, or with open bids. Combine cargo requests live on their own page.
  const isShare = (id: string) => shares.some((r) => r.id === id);
  const requestIds = Array.from(
    new Set([
      ...Object.keys(posted),
      ...deals.filter((d) => d.status === 'offered' && d.shipmentId).map((d) => d.shipmentId as string),
    ]),
  )
    // In mock mode a page reload forgets new shipments, so skip ids with nothing left to show.
    .filter((id) => !!shipmentOf(id) || deals.some((d) => d.shipmentId === id))
    .filter((id) => !isShare(id) && !acceptedDeal(id, deals) && (shipmentOf(id)?.status ?? 'Pending') !== 'Delivered');

  const waiting = deals.filter((d) => d.status === 'requested');
  const active = deals.filter(isActive);
  const done = deals.filter(isDone).length;
  const delayed = active.filter((d) => tripArrival(d, deadlineOf(d)).delayed).length;

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="My Cargo"
        description="Bids on your cargo, and deliveries you can track."
        icon={<Package className="h-5 w-5" />}
        actions={
          <Link to="/merchant/loads" className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
            <PackagePlus className="h-4 w-4" /> Add cargo
          </Link>
        }
      />

      {notice && <p className="rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-800 ring-1 ring-inset ring-blue-200">{notice}</p>}
      {delayed > 0 && (
        <p className="flex items-center gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700 ring-1 ring-inset ring-red-200" role="alert">
          <AlertTriangle className="h-4 w-4" /> {delayed} {delayed === 1 ? 'delivery is' : 'deliveries are'} running late. See the tracking below.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Being delivered" value={String(active.length)} icon={<TruckIcon className="h-5 w-5" />} tone="blue" />
        <MetricCard label="Waiting for a deal" value={String(requestIds.length + waiting.length)} icon={<Clock className="h-5 w-5" />} tone="amber" />
        <MetricCard label="Delayed" value={String(delayed)} icon={<AlertTriangle className="h-5 w-5" />} tone="red" />
      </div>

      <section className="space-y-4">
        <h2 className="text-base font-semibold text-navy-800">Bids on my cargo</h2>
        {requestIds.length === 0 && (
          <Card><CardBody><EmptyState message="No open requests. Add your cargo, then transporters can bid on it for one day." /></CardBody></Card>
        )}
        {requestIds.map((id) => {
          const s = shipmentOf(id);
          const anyDeal = deals.find((d) => d.shipmentId === id);
          const cargo = s ? shipmentCargo(s) : undefined;
          return (
            <BidPanel
              key={id}
              requestId={id}
              title={s ? `${s.pickupLocation} → ${s.destination}` : anyDeal ? `${anyDeal.from} → ${anyDeal.to}` : id}
              subtitle={s ? `${id} · ${s.cargoName} · ${formatWeight(s.weightKg)}` : id}
              cargo={cargo}
              postedAt={posted[id]}
              soloCost={cargo ? estimateCost(cargo)?.soloCost : undefined}
              deals={deals}
              trucks={fleet?.trucks}
              onNotice={setNotice}
            />
          );
        })}
      </section>

      {waiting.length > 0 && (
        <Card>
          <CardHeader title="Requests sent to a truck" />
          <CardBody className="space-y-2">
            {waiting.map((d) => (
              <div key={d.id} className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-2 text-sm">
                <span className="font-medium text-navy-800">{d.from} → {d.to}</span>
                <span className="text-slate-600">{formatWeight(d.weightKg)} · {d.truckId}</span>
                <Badge tone="amber">Waiting for reply</Badge>
                <Button
                  variant="ghost"
                  className="ml-auto"
                  onClick={() => {
                    if (window.confirm('Cancel this request?') && !changeDeal(d.id, ['requested'], { status: 'cancelled' })) setNotice('This request has already changed.');
                  }}
                >
                  Cancel request
                </Button>
              </div>
            ))}
          </CardBody>
        </Card>
      )}

      <section className="space-y-4">
        <h2 className="text-base font-semibold text-navy-800">Tracking</h2>
        {active.length === 0 ? (
          <Card>
            <CardBody><EmptyState message="No accepted bid yet. The map, route and arrival time appear here after you accept a bid." /></CardBody>
          </Card>
        ) : (
          active.map((d, i) => (
            <TripTracking
              key={d.id}
              deal={d}
              truck={truckOf(d.truckId)}
              deadline={deadlineOf(d)}
              label={`${isShare(d.shipmentId ?? '') ? 'Combine cargo' : 'Cargo'} No. ${i + 1}`}
            />
          ))
        )}
      </section>
      {done > 0 && <p className="text-sm text-slate-500">{done} delivered. See Cargo history for the full list.</p>}
      {deals.some(isOpen) && <p className="text-xs text-slate-400">A deal is made only when you accept a transporter's bid.</p>}
    </div>
  );
}
