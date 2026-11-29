import { useState } from 'react';
import { AlertTriangle, Wrench } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { getFleetLive, getShipments } from '@/api/service';
import { Card, CardBody, CardHeader } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { EmptyState, ErrorState, LoadingState } from '@/components/States';
import { PageHeader } from '@/components/PageHeader';
import { cityDistanceKm } from '@/lib/constants';
import { formatWeight } from '@/lib/format';
import { freeKg, isActive, isAvailable, replaceTruck, reportBreakdown, useDeals, useTransporter, type Deal } from '@/lib/portal';
import type { Shipment, Truck } from '@/types';

type Risk = { score: number; level: 'Low' | 'Medium' | 'High'; reasons: string[] };

const levelTone = { Low: 'green', Medium: 'amber', High: 'red' } as const;

const isOpenShipment = (s: Shipment): boolean => {
  const status: string = s.status;
  return status !== 'Delivered' && status !== 'Cancelled';
};

/** Rough 0 to 100 guess of how likely a shipment is to arrive late, from its deadline, distance and goods. */
function risk(s: Shipment): Risk {
  const reasons: string[] = [];
  const km = cityDistanceKm(s.pickupLocation, s.destination);
  const left = (new Date(s.deliveryDeadline).getTime() - Date.now()) / 36e5;
  const hoursLeft = Number.isFinite(left) ? left : 120;
  const days = Math.max(1, hoursLeft / 24);
  let score = Math.round((km / (days * 450)) * 100);
  if (km / days > 300) reasons.push('Long way to go in a short time');
  if (hoursLeft < 0) {
    score = Math.max(score, 90);
    reasons.push('The delivery deadline has passed');
  }
  const category: string = s.category;
  if (category === 'Refrigerated' || category === 'Food') {
    score += 15;
    reasons.push('Food that spoils must arrive quickly');
  }
  const status: string = s.status;
  if (status !== 'Assigned' && status !== 'In Transit') {
    score += 10;
    reasons.push('No driver chosen yet');
  }
  score = Math.min(95, score);
  return {
    score,
    level: score < 40 ? 'Low' : score < 70 ? 'Medium' : 'High',
    reasons: reasons.length ? reasons : ['No big problems seen'],
  };
}

const needsReefer = (d: Deal): boolean => /refrigerated|food|perishable/i.test(d.goods);

const inputCls =
  'rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-navy-800 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100';

export function AdminProblems() {
  const deals = useDeals();
  const me = useTransporter();
  const { data: shipments, loading, error, refetch } = useAsync(getShipments);
  const { data: fleet } = useAsync(getFleetLive);
  const [sel, setSel] = useState('');
  const [finding, setFinding] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const active = deals.filter(isActive);
  const picked = active.find((d) => d.id === sel) ?? active[0];

  const rows = (shipments ?? [])
    .filter(isOpenShipment)
    .map((s) => ({ s, r: risk(s) }))
    .sort((a, b) => b.r.score - a.r.score);

  /** Free trucks with enough space, nearest to the pickup first. */
  const replacements = (d: Deal): Truck[] =>
    (fleet?.trucks ?? [])
      .filter(
        (t) =>
          t.id !== d.truckId &&
          (t.canTakeMoreLoad ?? t.status === 'Available') &&
          !(me && me.truckId === t.id && !isAvailable(me)) &&
          freeKg(t, deals) >= d.weightKg &&
          (!needsReefer(d) || t.truckType === 'Reefer Truck'),
      )
      .sort((a, b) => cityDistanceKm(a.locationName, d.from) - cityDistanceKm(b.locationName, d.from));

  const options = picked && finding === picked.id ? replacements(picked) : [];

  const report = (d: Deal) => {
    if (!window.confirm('Report a breakdown for this delivery?')) return;
    setNotice(
      reportBreakdown(d.id)
        ? { ok: true, text: `Breakdown reported for ${d.from} → ${d.to}. The merchant now sees about 5 extra hours.` }
        : { ok: false, text: 'This delivery is no longer under way.' },
    );
  };

  const swap = (d: Deal, t: Truck) => {
    if (!window.confirm(`Use ${t.id} instead?`)) return;
    const done = replaceTruck(d.id, t.id, t.driver || `Driver of ${t.id}`);
    setFinding(null);
    setNotice(
      done
        ? { ok: true, text: `Replacement confirmed: ${t.id} now carries ${d.from} → ${d.to}.` }
        : { ok: false, text: 'This delivery is no longer under way.' },
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Problems"
        description="Shipments that may arrive late, and what to do when a truck breaks down."
        icon={<AlertTriangle className="h-5 w-5" />}
      />

      {notice && (
        <p className={`rounded-lg px-4 py-3 text-sm ring-1 ring-inset ${notice.ok ? 'bg-success-50 text-success-700 ring-success-200' : 'bg-red-50 text-red-700 ring-red-200'}`}>
          {notice.text}
          <button className="ml-3 underline" onClick={() => setNotice(null)}>Dismiss</button>
        </p>
      )}

      <Card>
        <CardHeader
          title="Late delivery warning"
          subtitle="A rough guess from the deadline, the distance and the goods. It does not mean the truck will really be late."
          icon={<AlertTriangle className="h-5 w-5" />}
        />
        <CardBody className="p-0">
          {loading && <LoadingState label="Checking shipments…" />}
          {error && <ErrorState message={error} onRetry={refetch} />}
          {shipments && rows.length === 0 && <EmptyState message="No open shipments to check." />}
          {rows.length > 0 && (
            <div className="max-h-96 overflow-auto scroll-thin">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    {['Cargo', 'Late chance (0 to 100)', 'Level', 'Why'].map((h) => (
                      <th key={h} className="px-4 py-3 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map(({ s, r }) => (
                    <tr key={s.id}>
                      <td className="whitespace-nowrap px-4 py-3">
                        <p className="font-medium text-navy-800">{s.pickupLocation} → {s.destination}</p>
                        <p className="text-xs text-slate-400">{s.id} · {s.cargoName}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{r.score}</td>
                      <td className="whitespace-nowrap px-4 py-3"><Badge tone={levelTone[r.level]}>{r.level}</Badge></td>
                      <td className="px-4 py-3 text-slate-600">{r.reasons.join('; ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Truck broke down?"
          subtitle="Report it, then pick another truck to finish the trip."
          icon={<Wrench className="h-5 w-5" />}
        />
        <CardBody className="space-y-4">
          {active.length === 0 ? (
            <p className="text-sm text-slate-500">No active deliveries. A trip appears here after a merchant and a transporter both accept a deal.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  className={inputCls}
                  aria-label="Choose a delivery"
                  value={picked.id}
                  onChange={(e) => { setSel(e.target.value); setFinding(null); }}
                >
                  {active.map((d) => (
                    <option key={d.id} value={d.id}>{d.from} → {d.to} · {d.truckId}</option>
                  ))}
                </select>
                <Button variant="danger" disabled={!!picked.brokenDown} onClick={() => report(picked)}>
                  {picked.brokenDown ? 'Breakdown reported' : 'Report breakdown'}
                </Button>
              </div>

              {picked.brokenDown && (
                <div className="space-y-3 rounded-xl border border-red-200 bg-red-50/60 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-navy-800">Problem: {picked.from} → {picked.to} · {picked.truckId}</p>
                    <Badge tone="red">Reported</Badge>
                  </div>
                  {finding !== picked.id ? (
                    <Button onClick={() => setFinding(picked.id)}>Find another truck</Button>
                  ) : !fleet ? (
                    <LoadingState label="Finding trucks…" />
                  ) : options.length === 0 ? (
                    <p className="text-sm text-slate-600">No other truck can take this trip.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
                          <tr>
                            {['Truck no.', 'Free space', 'Now near', 'Distance to pickup', ''].map((h) => (
                              <th key={h} className="px-3 py-2 font-medium">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-red-100">
                          {options.map((t) => (
                            <tr key={t.id}>
                              <td className="whitespace-nowrap px-3 py-3 font-medium text-navy-800">{t.id}</td>
                              <td className="whitespace-nowrap px-3 py-3 text-slate-600">{formatWeight(Math.max(0, Math.round(freeKg(t, deals))))}</td>
                              <td className="whitespace-nowrap px-3 py-3 text-slate-600">{t.locationName}</td>
                              <td className="whitespace-nowrap px-3 py-3 text-slate-600">{Math.round(cityDistanceKm(t.locationName, picked.from))} km</td>
                              <td className="whitespace-nowrap px-3 py-3"><Button onClick={() => swap(picked, t)}>Confirm</Button></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
