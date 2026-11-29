import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Calculator, CheckCircle2, Layers, PiggyBank, TrendingDown } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { getFleetLive } from '@/api/service';
import { Card, CardBody, CardHeader } from '@/components/Card';
import { Button } from '@/components/Button';
import { MetricCard } from '@/components/MetricCard';
import { PageHeader } from '@/components/PageHeader';
import { EmptyState } from '@/components/States';
import { AddCargoForm } from '@/components/AddCargoForm';
import { BidPanel } from '@/components/BidPanel';
import { TripTracking } from '@/components/TripTracking';
import { estimateCost, type CostEstimate } from '@/lib/cost';
import { formatCurrency, formatDateTime, formatWeight } from '@/lib/format';
import { loadProfile, profileBusinessName } from '@/lib/profile';
import { COLORS, PIE_COLORS } from '@/lib/theme';
import {
  acceptedDeal, cancelShareRequest, createShareRequest, isDone, useDeals, useShareRequests, type CargoDetails, type ShareRequest,
} from '@/lib/portal';

/** Alone vs. shared cost, shown on every request the merchant has already sent. */
function CostCompare({ solo, shared, note }: { solo: number; shared: number; note?: string }) {
  const saved = solo - shared;
  return (
    <div className="rounded-xl border border-success-200 bg-success-50/60 p-4">
      <div className="grid grid-cols-3 gap-3 text-center">
        <div>
          <p className="text-xs text-slate-500">If sent alone</p>
          <p className="text-lg font-semibold text-slate-400 line-through">{formatCurrency(solo)}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">If you share a truck</p>
          <p className="text-lg font-semibold text-navy-900">{formatCurrency(shared)}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">You save</p>
          <p className="text-lg font-bold text-success-700">{formatCurrency(saved)}</p>
          <p className="text-xs text-success-700">{solo > 0 ? Math.round((100 * saved) / solo) : 0}% less</p>
        </div>
      </div>
      {note && <p className="mt-2 text-xs text-slate-500">{note}</p>}
    </div>
  );
}

/**
 * Step 2 of sending a combine request: the transport cost worked out from what the merchant just entered
 * (individual vs. shared, with charts), and a last confirmation before anything is sent.
 */
function CostReview({
  cargo,
  estimate,
  sending,
  onBack,
  onConfirm,
}: {
  cargo: CargoDetails;
  estimate: CostEstimate | null;
  sending: boolean;
  onBack: () => void;
  onConfirm: () => void;
}) {
  const share = estimate
    ? [
        { name: 'Your cargo', value: estimate.sharePct },
        { name: 'Space left for other cargo', value: Math.max(0, 100 - estimate.sharePct) },
      ]
    : [];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="Transport cost" subtitle="Worked out from the cargo you just entered" icon={<Calculator className="h-5 w-5" />} />
        <CardBody className="space-y-6">
          {estimate ? (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <MetricCard label="Individual Transport" value={formatCurrency(estimate.soloCost)} icon={<Calculator className="h-5 w-5" />} tone="navy" delta={`Alone in a ${estimate.soloVehicle}`} />
                <MetricCard label="Shared Transport" value={formatCurrency(estimate.sharedCost)} icon={<TrendingDown className="h-5 w-5" />} tone="blue" delta={`Your part of a ${estimate.sharedVehicle}`} />
                <MetricCard label="Estimated Savings" value={formatCurrency(estimate.savings)} icon={<PiggyBank className="h-5 w-5" />} tone="green" delta={`${estimate.savingsPct}% reduction`} />
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div>
                  <p className="text-sm font-semibold text-navy-800">Cost comparison</p>
                  <p className="mb-2 text-xs text-slate-500">Individual vs. shared transport</p>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={[{ name: `${cargo.pickupLocation} → ${cargo.destination}`, Individual: estimate.soloCost, Shared: estimate.sharedCost }]} barGap={6}>
                      <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke={COLORS.axis} />
                      <YAxis tick={{ fontSize: 12 }} stroke={COLORS.axis} />
                      <Tooltip formatter={(v: number) => formatCurrency(v)} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="Individual" fill={COLORS.mauve} radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Shared" fill={COLORS.terracotta} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div>
                  <p className="text-sm font-semibold text-navy-800">Your share of the shared truck</p>
                  <p className="mb-2 text-xs text-slate-500">Split by weight and volume</p>
                  <ResponsiveContainer width="100%" height={260}>
                    <PieChart>
                      <Pie data={share} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={(e: { name?: string; value?: number }) => `${e.name ?? ''} ${e.value ?? 0}%`}>
                        {share.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v: number) => `${v}%`} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                {([
                  ['Distance', `${estimate.distanceKm} km`],
                  ['Alone', estimate.soloVehicle],
                  ['Shared truck', estimate.sharedVehicle],
                  ['Whole shared truck', formatCurrency(estimate.sharedTruckCost)],
                ] as [string, string][]).map(([label, value]) => (
                  <div key={label} className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">{label}</p>
                    <p className="font-semibold text-navy-800">{value}</p>
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-400">Estimates only. The final price is the bid you accept.</p>
            </>
          ) : (
            <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-500">A cost estimate could not be worked out for this route. You can still send the request and transporters will bid.</p>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Confirm your request" subtitle="Transporters with enough free space can bid for 24 hours" icon={<CheckCircle2 className="h-5 w-5" />} />
        <CardBody className="space-y-4">
          <dl className="grid grid-cols-1 gap-x-8 gap-y-1.5 text-sm sm:grid-cols-2">
            {([
              ['Business', cargo.businessName],
              ['Cargo', `${cargo.cargoName} (${cargo.category})`],
              ['Route', `${cargo.pickupLocation} → ${cargo.destination}`],
              ['Weight and volume', `${formatWeight(cargo.weightKg)} · ${cargo.volumeM3} m³`],
              ['Pickup', formatDateTime(cargo.pickupAt)],
              ['Deliver by', formatDateTime(cargo.deliveryDeadline)],
            ] as [string, string][]).map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3 border-t border-slate-100 pt-1.5">
                <dt className="text-slate-500">{label}</dt>
                <dd className="text-right font-medium text-navy-800">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-slate-600">Do you want to send this combine request to transporters now?</p>
          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
            <Button variant="ghost" onClick={onBack} disabled={sending}>Back to edit</Button>
            <Button onClick={onConfirm} loading={sending}>Yes, send combine request</Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

export function ShareLoads() {
  const requests = useShareRequests();
  const deals = useDeals();
  const { data: fleet } = useAsync(getFleetLive);
  const [formKey, setFormKey] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  // Step 1 is the form; once it is filled in, step 2 shows the cost and asks for confirmation.
  const [pending, setPending] = useState<CargoDetails | null>(null);
  const [step, setStep] = useState<'form' | 'review'>('form');
  const [sending, setSending] = useState(false);

  const open = requests.filter((r) => !r.cancelled);
  const truckOf = (id: string) => fleet?.trucks.find((t) => t.id === id);
  const totalSaved = open.reduce((sum, r) => {
    const d = acceptedDeal(r.id, deals);
    return d && d.price !== null ? sum + Math.max(0, r.soloCost - d.price) : sum;
  }, 0);

  const estimate = pending ? estimateCost(pending) : null;

  const send = () => {
    if (!pending) return;
    setSending(true);
    createShareRequest({
      merchant: pending.businessName,
      merchantPhone: loadProfile()?.phone ?? '',
      cargo: pending,
      soloCost: estimate?.soloCost ?? 0,
      sharedCost: estimate?.sharedCost ?? 0,
    });
    setSending(false);
    setNotice('Combine request sent. Transporters with enough free space can bid for the next 24 hours.');
    setPending(null);
    setStep('form');
    setFormKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Combine cargo"
        description="Share a truck with other cargo going the same way and pay only for your part. Fill in your cargo, check the transport cost, then confirm to send. Transporters with free space bid for one day."
        icon={<Layers className="h-5 w-5" />}
      />

      {notice && <p className="rounded-lg bg-success-50 px-4 py-3 text-sm text-success-700 ring-1 ring-inset ring-success-200">{notice}</p>}

      {/* The form stays mounted while the cost is reviewed, so "Back to edit" keeps everything the merchant typed. */}
      <div className={step === 'review' ? 'hidden' : undefined}>
        <Card>
          <CardHeader title="Step 1 · Cargo to share" subtitle="Same details as Add cargo. Transporters see all of this before they bid." icon={<PiggyBank className="h-5 w-5" />} />
          <CardBody>
            <AddCargoForm
              key={formKey}
              defaultBusinessName={profileBusinessName()}
              submitLabel="Check transport cost"
              onSubmitDetails={(details) => setPending(details)}
              onCreated={() => {
                setNotice(null);
                setStep('review');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </CardBody>
        </Card>
      </div>

      {step === 'review' && pending && (
        <CostReview
          cargo={pending}
          estimate={estimate}
          sending={sending}
          onBack={() => setStep('form')}
          onConfirm={send}
        />
      )}

      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-navy-800">My combine cargo requests</h2>
          {totalSaved > 0 && <p className="text-sm font-medium text-success-700">Saved so far on accepted bids: {formatCurrency(totalSaved)}</p>}
        </div>
        {open.length === 0 && <Card><CardBody><EmptyState message="No combine cargo requests yet. Fill in the form above to send one." /></CardBody></Card>}
        {open.map((r: ShareRequest) => {
          const deal = acceptedDeal(r.id, deals);
          const title = `${r.cargo.pickupLocation} → ${r.cargo.destination}`;
          const subtitle = `${r.id} · ${r.cargo.cargoName} · ${formatWeight(r.cargo.weightKg)}`;
          if (deal && isDone(deal)) {
            return (
              <Card key={r.id}>
                <CardHeader title={title} subtitle={subtitle} icon={<CheckCircle2 className="h-5 w-5" />} />
                <CardBody className="text-sm text-slate-600">
                  Delivered by {deal.driver || deal.truckId} for {formatCurrency(deal.price ?? 0)}.
                  {deal.price !== null && r.soloCost > deal.price && <span className="ml-1 font-medium text-success-700">You saved {formatCurrency(r.soloCost - deal.price)}.</span>}
                </CardBody>
              </Card>
            );
          }
          if (deal) {
            return (
              <div key={r.id} className="space-y-2">
                {deal.price !== null && r.soloCost > deal.price && (
                  <p className="text-sm font-medium text-success-700">{title}: you save {formatCurrency(r.soloCost - deal.price)} compared to sending it alone.</p>
                )}
                <TripTracking deal={deal} truck={truckOf(deal.truckId)} deadline={r.cargo.deliveryDeadline} label="Combine cargo" />
              </div>
            );
          }
          return (
            <BidPanel
              key={r.id}
              requestId={r.id}
              title={title}
              subtitle={subtitle}
              cargo={r.cargo}
              postedAt={r.createdAt}
              soloCost={r.soloCost}
              deals={deals}
              trucks={fleet?.trucks}
              onNotice={setNotice}
              onCancel={() => cancelShareRequest(r.id)}
              extra={r.soloCost > 0 ? <CostCompare solo={r.soloCost} shared={r.sharedCost} note="Estimate when you posted. The bid you accept is the final price." /> : undefined}
            />
          );
        })}
      </section>
    </div>
  );
}
