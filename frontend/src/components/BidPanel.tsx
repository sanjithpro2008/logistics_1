import { useState, type ReactNode } from 'react';
import { Clock, Gavel } from 'lucide-react';
import { Card, CardBody, CardHeader } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { CargoDetailsList } from '@/components/CargoDetails';
import { useNow } from '@/hooks/useNow';
import { cityDistanceKm } from '@/lib/constants';
import { formatCurrency, formatTimeLeft, formatWeight } from '@/lib/format';
import { bidsFor, biddingEndsAt, changeDeal, confirmDeal, repost, type CargoDetails, type Deal } from '@/lib/portal';
import type { Truck } from '@/types';

const SPEED_KMH = 50;

/**
 * Merchant view of one request: the one-day bidding timer, the lowest bid with the bidder's details,
 * and Accept / Deny. Denying shows the next lowest bid.
 */
export function BidPanel({
  requestId,
  title,
  subtitle,
  cargo,
  postedAt,
  soloCost,
  deals,
  trucks,
  extra,
  onCancel,
  onNotice,
}: {
  requestId: string;
  title: string;
  subtitle?: string;
  cargo?: CargoDetails;
  postedAt?: string;
  /** Estimated cost of sending the cargo alone, to show how much the bid saves. */
  soloCost?: number;
  deals: Deal[];
  trucks?: Truck[];
  extra?: ReactNode;
  onCancel?: () => void;
  onNotice?: (message: string) => void;
}) {
  const now = useNow();
  const [showDetails, setShowDetails] = useState(false);
  const bids = bidsFor(requestId, deals);
  const best = bids[0];
  const endsAt = biddingEndsAt(requestId, deals, postedAt);
  const closed = endsAt !== null && now >= endsAt;
  const truck = best ? trucks?.find((t) => t.id === best.truckId) : undefined;
  const arrivesIn = truck && best ? Math.max(1, Math.round(cityDistanceKm(truck.locationName, best.from) / SPEED_KMH)) : null;

  const accept = (d: Deal) => {
    if (!window.confirm(`Accept ${d.driver || 'this transporter'}'s bid of ${formatCurrency(d.price ?? 0)}? Tracking starts after you accept.`)) return;
    onNotice?.(confirmDeal(d.id) ? 'Bid accepted. The map and tracking are now live.' : 'This bid is no longer open.');
  };
  const deny = (d: Deal) => {
    if (!window.confirm('Deny this bid? The next lowest bid will be shown.')) return;
    changeDeal(d.id, ['offered'], { status: 'rejected' });
  };

  return (
    <Card>
      <CardHeader
        title={title}
        subtitle={subtitle}
        icon={<Gavel className="h-5 w-5" />}
        action={
          endsAt === null ? <Badge tone="slate">Waiting for the first bid</Badge>
          : closed ? <Badge tone="red">Bidding closed</Badge>
          : <Badge tone="amber"><Clock className="h-3 w-3" /> {formatTimeLeft(endsAt - now)} left</Badge>
        }
      />
      <CardBody className="space-y-3">
        {extra}
        <p className="text-sm text-slate-500">
          {bids.length === 0 ? 'No bids yet.' : `${bids.length} bid${bids.length > 1 ? 's' : ''} received.`}{' '}
          {closed
            ? 'Bidding has closed. Accept or deny the lowest bid below.'
            : 'Transporters can bid for one day. You can accept the lowest bid now or wait for a lower one.'}
        </p>

        {best ? (
          <div className="rounded-xl border-2 border-success-300 bg-success-50/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-success-700">Lowest bid</p>
              <p className="text-2xl font-bold text-navy-900">{formatCurrency(best.price ?? 0)}</p>
            </div>
            <dl className="mt-2 grid grid-cols-1 gap-x-8 gap-y-1.5 text-sm sm:grid-cols-2">
              {([
                ['Transporter', best.driver || 'Not named'],
                ['Phone', best.driverPhone || '—'],
                ['Truck no.', truck?.registrationNumber ? `${best.truckId} · ${truck.registrationNumber}` : best.truckId],
                ['Truck type', truck?.truckType ?? '—'],
                ['Truck now in', truck?.locationName ?? '—'],
                ['Reaches pickup in', arrivesIn === null ? '—' : `about ${arrivesIn} h`],
              ] as [string, string][]).map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3 border-t border-success-100 pt-1.5">
                  <dt className="text-slate-500">{label}</dt>
                  <dd className="text-right font-medium text-navy-800">{value}</dd>
                </div>
              ))}
            </dl>
            {soloCost !== undefined && best.price !== null && (
              <p className={`mt-2 text-sm font-medium ${soloCost - best.price > 0 ? 'text-success-700' : 'text-slate-600'}`}>
                {soloCost - best.price > 0
                  ? `You save ${formatCurrency(soloCost - best.price)} compared to sending it alone (about ${formatCurrency(soloCost)}).`
                  : `This bid is not cheaper than sending it alone (about ${formatCurrency(soloCost)}).`}
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <Button onClick={() => accept(best)}>Accept</Button>
              <Button variant="danger" onClick={() => deny(best)}>Deny</Button>
            </div>
          </div>
        ) : closed ? (
          <div className="flex flex-wrap items-center gap-2 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-inset ring-amber-200">
            No transporter bid within one day.
            <Button variant="ghost" onClick={() => repost(requestId)}>Post again for one more day</Button>
          </div>
        ) : null}

        {bids.length > 1 && (
          <p className="text-xs text-slate-500">Other bids: {bids.slice(1).map((b) => formatCurrency(b.price ?? 0)).join(', ')}</p>
        )}

        <div className="flex flex-wrap gap-2">
          {cargo && <Button variant="ghost" onClick={() => setShowDetails((v) => !v)}>{showDetails ? 'Hide cargo details' : 'View cargo details'}</Button>}
          {onCancel && <Button variant="ghost" onClick={() => { if (window.confirm('Cancel this request? Open bids will be closed.')) onCancel(); }}>Cancel request</Button>}
        </div>
        {cargo && showDetails && <CargoDetailsList cargo={cargo} />}
        {!cargo && best && <p className="text-xs text-slate-400">{best.goods} · {formatWeight(best.weightKg)}</p>}
      </CardBody>
    </Card>
  );
}
