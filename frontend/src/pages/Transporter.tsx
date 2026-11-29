import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Clock, Inbox, Layers, Package, PiggyBank, Truck as TruckIcon } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { usePolling } from '@/hooks/usePolling';
import { getFleetLive, getShipments } from '@/api/service';
import { Card, CardBody, CardHeader } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { MetricCard } from '@/components/MetricCard';
import { LoadingState, ErrorState, EmptyState } from '@/components/States';
import { PageHeader } from '@/components/PageHeader';
import { ConsoleLayout, type ConsoleTab } from '@/components/ConsoleLayout';
import { DealCard, RouteMap } from '@/components/DealCard';
import { CargoDetailsModal } from '@/components/CargoDetails';
import { useNow } from '@/hooks/useNow';
import { cityDistanceKm } from '@/lib/constants';
import { formatCurrency, formatDateTime, formatTimeLeft, formatWeight } from '@/lib/format';
import {
  STAGES, acceptedDeal, biddingEndsAt, changeDeal, createDeal, freeKg, isActive, isAvailable, isDone, lowestBid, routeProgress,
  setAvailability, setSpaceLeft, shipmentCargo, useDeals, usePosted, useShareRequests, useTransporter,
  type CargoDetails, type Deal, type TransporterProfile,
} from '@/lib/portal';
import type { Truck } from '@/types';

const inputCls =
  'w-36 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-navy-800 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100';
const OPEN_STATUSES: string[] = ['Pending', 'Approved', 'Consolidated', 'Safety Review'];

/** Console shell plus the "new request" pop-up, shown on every transporter page. */
export function TransporterShell({ tabs }: { tabs: ConsoleTab[] }) {
  return (
    <>
      <ConsoleLayout roleLabel="Transporter" tabs={tabs} />
      <RequestPopup />
    </>
  );
}

function RequestPopup() {
  const me = useTransporter();
  const deals = useDeals();
  const navigate = useNavigate();
  const [seen, setSeen] = useState<string[]>([]);
  const next = me ? deals.find((d) => d.status === 'requested' && d.truckId === me.truckId && !seen.includes(d.id)) : undefined;
  if (!next) return null;
  const hide = () => setSeen((s) => [...s, next.id]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl animate-fade-in">
        <Badge tone="amber">New request</Badge>
        <h2 className="mt-3 text-lg font-bold text-navy-900">{next.merchant} wants you to carry cargo</h2>
        <p className="mt-1 text-sm text-slate-600">{next.from} → {next.to}</p>
        <p className="text-sm text-slate-600">{next.goods} · {formatWeight(next.weightKg)}</p>
        <p className="text-sm text-slate-600">{next.price === null ? 'You quote the price' : `Indicative price ${formatCurrency(next.price)}`}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={() => { hide(); navigate('/transporter/requests'); }}>View and reply</Button>
          <Button variant="danger" onClick={() => changeDeal(next.id, ['requested'], { status: 'rejected' })}>Reject</Button>
          <Button variant="ghost" onClick={hide}>Later</Button>
        </div>
      </div>
    </div>
  );
}

type Context = { me: TransporterProfile; truck: Truck; deals: Deal[]; mine: Deal[] };

/** Loads the transporter's truck, or asks them to set up their profile first. */
function WithTruck({ children }: { children: (ctx: Context) => ReactNode }) {
  const me = useTransporter();
  const deals = useDeals();
  const { data, error, loading, refresh } = usePolling(getFleetLive, 10000);

  if (!me) return <SetupPrompt message="Set up your profile first. Add your driver details and your truck details to start." />;
  if (loading) return <LoadingState label="Loading your truck…" />;
  if (!data) return <ErrorState message={error ?? 'No data'} onRetry={refresh} />;
  const truck = data.trucks.find((t) => t.id === me.truckId);
  if (!truck) return <SetupPrompt message={`Truck ${me.truckId} is no longer in the fleet. Save your profile again to register it.`} />;
  return <>{children({ me, truck, deals, mine: deals.filter((d) => d.truckId === truck.id) })}</>;
}

function SetupPrompt({ message }: { message: string }) {
  return (
    <Card>
      <CardBody className="flex flex-col items-center">
        <EmptyState message={message} />
        <Link to="/transporter/profile" className="mb-4 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">Go to My profile</Link>
      </CardBody>
    </Card>
  );
}

export function TransporterHome() {
  return <WithTruck>{(ctx) => <HomeBody ctx={ctx} />}</WithTruck>;
}

function HomeBody({ ctx }: { ctx: Context }) {
  const { me, truck, deals, mine } = ctx;
  const { data: shipments } = useAsync(getShipments);
  const done = mine.filter(isDone);
  const available = isAvailable(me);
  const taken = new Set(deals.filter((d) => d.status === 'confirmed').map((d) => d.shipmentId));
  const canCarry = shipments
    ? shipments.filter((s) => OPEN_STATUSES.includes(s.status) && !taken.has(s.id) && problems(shipmentCargo(s), ctx, s.status).length === 0).length
    : null;
  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title={`Welcome, ${me.name}`}
        description={`${me.plate ?? truck.id} · ${formatWeight(Math.max(0, freeKg(truck, deals)))} free · now in ${truck.locationName}`}
        icon={<TruckIcon className="h-5 w-5" />}
      />
      <Card>
        <CardBody className="flex flex-wrap items-center gap-3">
          <div>
            <p className="text-sm font-semibold text-navy-800">{available ? 'Your truck is available' : 'Your truck is unavailable'}</p>
            <p className="text-sm text-slate-500">
              {available ? 'Merchants can find you and send requests.' : 'Merchants cannot find you, and you cannot send offers, until you switch back.'}
            </p>
          </div>
          <Button className="ml-auto" variant={available ? 'primary' : 'ghost'} onClick={() => setAvailability(!available)}>
            {available ? 'Available · tap to go unavailable' : 'Unavailable · tap to go available'}
          </Button>
        </CardBody>
      </Card>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <MetricCard label="Requests I can carry" value={canCarry === null ? '—' : String(canCarry)} icon={<Package className="h-5 w-5" />} tone="navy" />
        <MetricCard label="Pending bids" value={String(mine.filter((d) => d.status === 'offered').length)} icon={<PiggyBank className="h-5 w-5" />} tone="amber" />
        <MetricCard label="Requests to answer" value={String(mine.filter((d) => d.status === 'requested').length)} icon={<Inbox className="h-5 w-5" />} tone="amber" />
        <MetricCard label="Active deliveries" value={String(mine.filter(isActive).length)} icon={<TruckIcon className="h-5 w-5" />} tone="blue" />
        <MetricCard label="Completed" value={String(done.length)} icon={<CheckCircle2 className="h-5 w-5" />} tone="green" />
        <MetricCard label="Recorded earnings" value={formatCurrency(done.reduce((a, d) => a + (d.price ?? 0), 0))} icon={<PiggyBank className="h-5 w-5" />} tone="green" delta="No payments are processed" />
      </div>
      <Card>
        <CardHeader title="Recent activity" />
        <CardBody className="space-y-2 text-sm">
          {mine.length === 0 && <p className="text-slate-500">Nothing yet. New requests from merchants pop up here.</p>}
          {mine.slice(0, 5).map((d) => (
            <p key={d.id} className="border-t border-slate-100 pt-2 text-slate-700">{d.from} → {d.to} · {d.merchant} · {formatWeight(d.weightKg)}</p>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}

/** Space the driver said is free, or the fleet's figure if they have not said yet. */
const spaceLeft = ({ me, truck, deals }: Context): number => me.spaceLeftKg ?? Math.max(0, freeKg(truck, deals));

/**
 * Quick on-screen check. The backend's own rules still apply when a load is assigned there.
 * Combine cargo shares the truck with other cargo, so a running delivery does not block it.
 */
function problems(c: CargoDetails, ctx: Context, status?: string, shared = false): string[] {
  const { me, truck, mine } = ctx;
  const out: string[] = [];
  if (!isAvailable(me)) out.push('Your truck is marked unavailable. Switch it on from Home.');
  if (!shared && !(truck.canTakeMoreLoad ?? truck.status === 'Available')) out.push('Your truck cannot take more load right now.');
  if (!shared && mine.some(isActive)) out.push('Finish your current delivery first.');
  const maxKg = me.maxWeightKg ?? truck.totalCapacityKg;
  if (c.weightKg > maxKg) out.push(`Heavier than the ${formatWeight(maxKg)} your truck can carry.`);
  else if (spaceLeft(ctx) < c.weightKg) out.push(`Needs ${formatWeight(c.weightKg)}; you have ${formatWeight(spaceLeft(ctx))} free.`);
  if (me.capacityM3 !== undefined && c.volumeM3 > me.capacityM3) out.push(`Needs ${c.volumeM3} m³; your truck holds ${me.capacityM3} m³.`);
  if (truck.status !== 'Available' && truck.destination !== c.destination) out.push(`Your truck is heading to ${truck.destination}, not ${c.destination}.`);
  if ((c.category === 'Refrigerated' || c.category === 'Food' || !!c.temperatureRequirements) && truck.truckType !== 'Reefer Truck') out.push('Needs a Reefer Truck.');
  if (c.hazardous || c.category === 'Hazardous') out.push('Dangerous goods need a manual review.');
  if (status === 'Safety Review') out.push('This load is waiting for a safety review.');
  return out;
}

/** One request a transporter can bid on: a normal Add cargo request or a combine (shared truck) request. */
type Job = {
  id: string;
  kind: 'single' | 'shared';
  cargo: CargoDetails;
  merchant: string;
  merchantPhone: string;
  postedAt?: string;
  status?: string;
};

const jobProblems = (j: Job, ctx: Context) => problems(j.cargo, ctx, j.status, j.kind === 'shared');

/** Share of the truck's free space this cargo would fill, 0 to 100. */
const spaceUse = (c: CargoDetails, ctx: Context): number => Math.round(100 * Math.min(1, c.weightKg / Math.max(1, spaceLeft(ctx))));

/**
 * Best fit first, using the weight, load space, type and city saved in My profile:
 * cargo the truck can carry, then pickups in the truck's own city, then the fullest use of its free space.
 */
function sortByFit<T>(items: T[], cargoOf: (item: T) => CargoDetails, problemsOf: (item: T) => number, ctx: Context): T[] {
  const key = (item: T) => {
    const c = cargoOf(item);
    return [problemsOf(item) > 0 ? 1 : 0, c.pickupLocation === ctx.truck.locationName ? 0 : 1, -spaceUse(c, ctx), problemsOf(item)];
  };
  return [...items].sort((a, b) => {
    const ka = key(a);
    const kb = key(b);
    for (let i = 0; i < ka.length; i += 1) if (ka[i] !== kb[i]) return ka[i] - kb[i];
    return 0;
  });
}

/** Asked before any combine cargo is shown, so only cargo that fits is offered. */
function SpaceQuestion({ ctx }: { ctx: Context }) {
  const known = ctx.me.spaceLeftKg;
  const [editing, setEditing] = useState(known === undefined);
  const [value, setValue] = useState(String(known ?? Math.max(0, Math.round(freeKg(ctx.truck, ctx.deals)))));
  const [error, setError] = useState<string | null>(null);
  const maxKg = ctx.me.maxWeightKg ?? ctx.truck.totalCapacityKg;

  if (!editing && known !== undefined) {
    return (
      <Card>
        <CardBody className="flex flex-wrap items-center gap-3">
          <div>
            <p className="text-sm font-semibold text-navy-800">Space left in your truck: {formatWeight(known)}</p>
            <p className="text-sm text-slate-500">You see combine cargo that fits in this space. Change it after you load or unload.</p>
          </div>
          <Button variant="ghost" className="ml-auto" onClick={() => setEditing(true)}>Change</Button>
        </CardBody>
      </Card>
    );
  }

  const save = () => {
    const kg = Number(value);
    if (value.trim() === '' || Number.isNaN(kg) || kg < 0) return setError('Enter the free space in kg.');
    if (kg > maxKg) return setError(`Your truck holds at most ${formatWeight(maxKg)}.`);
    setSpaceLeft(Math.round(kg));
    setError(null);
    setEditing(false);
  };

  return (
    <Card>
      <CardHeader title="How much space is left in your truck?" subtitle="Tell us first, and we show only the cargo that fits." icon={<TruckIcon className="h-5 w-5" />} />
      <CardBody className="flex flex-wrap items-center gap-2">
        <input type="number" min={0} className={inputCls} aria-label="Free space in kg" value={value} onChange={(e) => setValue(e.target.value)} />
        <span className="text-sm text-slate-600">kg free</span>
        <Button onClick={save}>Save</Button>
        {known !== undefined && <Button variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>}
        {error && <span className="text-xs text-red-600">{error}</span>}
        <p className="w-full text-xs text-slate-400">Your {ctx.me.company ? `${ctx.me.company} ${ctx.me.model ?? ''}`.trim() : ctx.truck.truckType ?? 'truck'} holds {formatWeight(maxKg)} in total.</p>
      </CardBody>
    </Card>
  );
}

/** Timer, lowest bid so far and the bid form, shown inside the cargo details pop-up. */
function BidBox({ job, ctx, now }: { job: Job; ctx: Context; now: number }) {
  const [price, setPrice] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const blocked = jobProblems(job, ctx);
  const endsAt = biddingEndsAt(job.id, ctx.deals, job.postedAt);
  const closed = endsAt !== null && now >= endsAt;
  const myBid = ctx.mine.find((d) => d.shipmentId === job.id && d.status === 'offered');
  const best = lowestBid(job.id, ctx.deals);

  const send = () => {
    const value = Number(price);
    if (!(value > 0)) return setNote('Enter your price in rupees.');
    const c = job.cargo;
    const ok = createDeal({
      shipmentId: job.id, merchant: job.merchant, merchantPhone: job.merchantPhone, truckId: ctx.truck.id, driver: ctx.me.name,
      driverPhone: ctx.me.phone, from: c.pickupLocation, to: c.destination, weightKg: c.weightKg,
      goods: `${c.cargoName} (${c.category})${job.kind === 'shared' ? ' · combine cargo' : ''}`, price: value, status: 'offered', startedBy: 'transporter',
    });
    setNote(ok ? null : 'You already have a bid or delivery for this cargo.');
    if (ok) setPrice('');
  };

  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-navy-800">
        <Clock className="h-4 w-4 text-brand-600" />
        {endsAt === null ? 'No bids yet. You get one day to bid once the first bid is in.' : closed ? 'Bidding has closed.' : `Bidding closes in ${formatTimeLeft(endsAt - now)}.`}
      </p>
      {best && (
        <p className="text-sm text-slate-600">
          Lowest bid so far: <strong>{formatCurrency(best.price ?? 0)}</strong>{best.truckId === ctx.truck.id ? ' (yours)' : ''}. The merchant sees the lowest bid.
        </p>
      )}
      {blocked.map((b) => <p key={b} className="text-xs text-amber-700">• {b}</p>)}
      {myBid ? (
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="amber">Your bid: {formatCurrency(myBid.price ?? 0)} · waiting for the merchant</Badge>
          <Button variant="ghost" onClick={() => { if (window.confirm('Withdraw this bid?')) changeDeal(myBid.id, ['offered'], { status: 'cancelled' }); }}>Withdraw</Button>
        </div>
      ) : closed ? null : blocked.length === 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <input type="number" min={1} className={inputCls} placeholder="Your price (₹)" aria-label="Your price in rupees" value={price} onChange={(e) => setPrice(e.target.value)} />
          <Button onClick={send}>Send bid</Button>
        </div>
      ) : (
        <p className="text-xs text-slate-500">You cannot bid on this cargo until the points above are fixed.</p>
      )}
      {note && <p className="text-xs text-red-600">{note}</p>}
    </div>
  );
}

function JobCard({ job, ctx, now, onOpen }: { job: Job; ctx: Context; now: number; onOpen: () => void }) {
  const c = job.cargo;
  const blocked = jobProblems(job, ctx);
  const endsAt = biddingEndsAt(job.id, ctx.deals, job.postedAt);
  const myBid = ctx.mine.find((d) => d.shipmentId === job.id && d.status === 'offered');
  const best = lowestBid(job.id, ctx.deals);
  return (
    <button onClick={onOpen} className="w-full text-left">
      <Card className="h-full cursor-pointer hover:-translate-y-0.5 transition-transform">
        <CardHeader
          title={`${c.pickupLocation} → ${c.destination}`}
          subtitle={`${job.id} · ${job.merchant} · ${c.cargoName}`}
          icon={job.kind === 'shared' ? <Layers className="h-5 w-5" /> : <Package className="h-5 w-5" />}
          action={<Badge tone={blocked.length === 0 ? 'green' : 'slate'}>{blocked.length === 0 ? 'Fits your truck' : 'Cannot bid'}</Badge>}
        />
        <CardBody className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <Badge tone={job.kind === 'shared' ? 'purple' : 'blue'}>{job.kind === 'shared' ? 'Combine cargo · shares the truck' : 'Single cargo'}</Badge>
            {endsAt !== null && <Badge tone="amber"><Clock className="h-3 w-3" /> {formatTimeLeft(endsAt - now)} left to bid</Badge>}
            {myBid && <Badge tone="amber">Your bid {formatCurrency(myBid.price ?? 0)}</Badge>}
          </div>
          <p className="text-sm text-slate-600">{c.category} · {formatWeight(c.weightKg)} · {c.volumeM3} m³ · deliver by {formatDateTime(c.deliveryDeadline)}</p>
          <p className="text-xs text-slate-500">
            Fills {spaceUse(c, ctx)}% of your free space{c.pickupLocation === ctx.truck.locationName ? ' · pickup is in your city' : ''}
          </p>
          {best && <p className="text-xs text-slate-500">Lowest bid so far {formatCurrency(best.price ?? 0)}</p>}
          <p className="text-xs font-medium text-brand-600">Tap to see all details and bid</p>
        </CardBody>
      </Card>
    </button>
  );
}

/**
 * Cargo a transporter can bid on, sorted by how well it fits the truck in My profile.
 * `single`: normal Add cargo requests. `shared`: combine cargo, shown only if it fits the space the driver said is free.
 */
function JobsList({ ctx, kind }: { ctx: Context; kind: 'single' | 'shared' }) {
  const { data, loading, error, refetch } = useAsync(getShipments);
  const shares = useShareRequests();
  const posted = usePosted();
  const now = useNow();
  const [query, setQuery] = useState('');
  const [onlyFit, setOnlyFit] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  if (kind === 'shared' && ctx.me.spaceLeftKg === undefined) return <SpaceQuestion ctx={ctx} />;
  if (kind === 'single' && loading) return <LoadingState label="Loading requests…" />;
  if (kind === 'single' && (error || !data)) return <ErrorState message={error ?? 'No data'} onRetry={refetch} />;

  const space = spaceLeft(ctx);
  const taken = new Set(ctx.deals.filter((d) => d.status === 'confirmed').map((d) => d.shipmentId));
  const stillOpen = (j: Job) => {
    const ends = biddingEndsAt(j.id, ctx.deals, j.postedAt);
    return ends === null || now < ends || ctx.mine.some((d) => d.shipmentId === j.id && d.status === 'offered');
  };

  let all: Job[];
  let tooBig = 0;
  if (kind === 'single') {
    all = (data ?? [])
      .filter((s) => OPEN_STATUSES.includes(s.status) && !taken.has(s.id))
      .map((s): Job => ({ id: s.id, kind: 'single', cargo: shipmentCargo(s), merchant: s.businessName, merchantPhone: '', postedAt: posted[s.id], status: s.status }));
  } else {
    const sharedAll = shares
      .filter((r) => !r.cancelled && !acceptedDeal(r.id, ctx.deals))
      .map((r): Job => ({ id: r.id, kind: 'shared', cargo: r.cargo, merchant: r.merchant, merchantPhone: r.merchantPhone, postedAt: r.createdAt }));
    // Combine cargo is shown only when it fits in the space the driver said is free.
    all = sharedAll.filter((j) => j.cargo.weightKg <= space);
    tooBig = sharedAll.length - all.length;
  }
  all = all.filter(stillOpen);

  const q = query.toLowerCase();
  const filtered = all
    .filter((j) => `${j.cargo.pickupLocation} ${j.cargo.destination} ${j.cargo.cargoName} ${j.cargo.category} ${j.merchant}`.toLowerCase().includes(q))
    .filter((j) => !onlyFit || jobProblems(j, ctx).length === 0);
  const jobs = sortByFit(filtered, (j) => j.cargo, (j) => jobProblems(j, ctx).length, ctx);
  const openJob = openId ? all.find((j) => j.id === openId) : undefined;
  const noun = kind === 'shared' ? 'combine cargo' : 'requests';

  return (
    <div className="space-y-4">
      {kind === 'shared' && <SpaceQuestion ctx={ctx} />}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-navy-800 focus:border-brand-400 focus:outline-none" placeholder="Search by city, cargo or merchant…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" checked={onlyFit} onChange={(e) => setOnlyFit(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-brand-600" />
          Show only cargo I can carry
        </label>
      </div>
      <p className="text-sm text-slate-500">
        {jobs.length} {noun} shown, best fit for your truck first.
        {tooBig > 0 && ` ${tooBig} combine cargo ${tooBig === 1 ? 'request is' : 'requests are'} hidden because ${tooBig === 1 ? 'it needs' : 'they need'} more than your ${formatWeight(space)} of free space.`}
      </p>
      {jobs.length === 0 ? (
        <Card><CardBody><EmptyState message={kind === 'shared' ? 'No combine cargo to carry right now.' : 'No available requests right now.'} /></CardBody></Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {jobs.map((j) => <JobCard key={j.id} job={j} ctx={ctx} now={now} onOpen={() => setOpenId(j.id)} />)}
        </div>
      )}
      {openJob && (
        <CargoDetailsModal
          title={`${openJob.cargo.pickupLocation} → ${openJob.cargo.destination}`}
          subtitle={`${openJob.id} · ${openJob.kind === 'shared' ? 'Combine cargo (shares the truck with other cargo)' : 'Single cargo'} · ${openJob.merchant}${openJob.merchantPhone ? ` · ${openJob.merchantPhone}` : ''}`}
          cargo={openJob.cargo}
          onClose={() => setOpenId(null)}
        >
          <BidBox job={openJob} ctx={ctx} now={now} />
        </CargoDetailsModal>
      )}
    </div>
  );
}

function IncomingRequest({ deal, ctx }: { deal: Deal; ctx: Context }) {
  const [price, setPrice] = useState(deal.price === null ? '' : String(Math.round(deal.price)));
  const [error, setError] = useState<string | null>(null);

  const accept = () => {
    const value = Number(price);
    if (!(value > 0)) return setError('Enter your price in rupees.');
    if (freeKg(ctx.truck, ctx.deals) < deal.weightKg) return setError('Not enough free space on your truck.');
    const ok = changeDeal(deal.id, ['requested'], { status: 'offered', price: value, driver: ctx.me.name, driverPhone: ctx.me.phone });
    if (!ok) setError('This request is no longer open.');
  };

  return (
    <DealCard deal={deal} viewer="transporter" truck={ctx.truck}>
      <input type="number" min={1} className={inputCls} placeholder="Your price (₹)" aria-label="Your price in rupees" value={price} onChange={(e) => setPrice(e.target.value)} />
      <Button onClick={accept}>Accept</Button>
      <Button variant="ghost" onClick={() => changeDeal(deal.id, ['requested'], { status: 'rejected' })}>Reject</Button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </DealCard>
  );
}

/** Requests merchants sent straight to this truck, then every open request this truck could bid on. */
export function TransporterRequests() {
  return (
    <WithTruck>
      {(ctx) => {
        const space = spaceLeft(ctx);
        // Requests that fit the truck first, then pickups in the truck's city, then the heaviest load.
        const incoming = [...ctx.mine.filter((d) => d.status === 'requested')].sort(
          (a, b) =>
            Number(a.weightKg > space) - Number(b.weightKg > space) ||
            Number(a.from !== ctx.truck.locationName) - Number(b.from !== ctx.truck.locationName) ||
            b.weightKg - a.weightKg,
        );
        const others = ctx.mine.filter((d) => d.status !== 'requested' && d.status !== 'confirmed');
        return (
          <div className="space-y-6 animate-fade-in">
            <PageHeader
              title="Requests"
              description="Requests merchants sent to your truck, and open requests you can bid on. Both are sorted by how well they fit your truck. A deal is made only when you and the merchant both accept."
              icon={<Inbox className="h-5 w-5" />}
            />

            <section className="space-y-3">
              <h2 className="text-base font-semibold text-navy-800">Requests from merchants ({incoming.length})</h2>
              {incoming.length === 0 ? (
                <Card><CardBody><EmptyState message="No requests from merchants yet. New requests pop up here." /></CardBody></Card>
              ) : (
                incoming.map((d) => <IncomingRequest key={d.id} deal={d} ctx={ctx} />)
              )}
            </section>

            <section className="space-y-3">
              <h2 className="text-base font-semibold text-navy-800">Available requests</h2>
              <JobsList ctx={ctx} kind="single" />
            </section>

            {others.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-base font-semibold text-navy-800">Offers sent and closed requests</h2>
                {others.map((d) => (
                  <DealCard key={d.id} deal={d} viewer="transporter" truck={ctx.truck}>
                    {d.status === 'offered' ? (
                      <Button variant="ghost" onClick={() => changeDeal(d.id, ['offered'], { status: 'cancelled' })}>Withdraw offer</Button>
                    ) : null}
                  </DealCard>
                ))}
              </section>
            )}
          </div>
        );
      }}
    </WithTruck>
  );
}

/** Combine cargo: requests that share a truck with other cargo, sorted by fit. */
export function TransporterCombine() {
  return (
    <WithTruck>
      {(ctx) => (
        <div className="space-y-6 animate-fade-in">
          <PageHeader
            title="Combine cargo"
            description="Cargo from merchants who want to share a truck with other cargo going the same way. Tap a request to see everything the merchant entered, then bid."
            icon={<Layers className="h-5 w-5" />}
          />
          <JobsList ctx={ctx} kind="shared" />
        </div>
      )}
    </WithTruck>
  );
}

const BID_LABEL: Record<string, { label: string; tone: 'amber' | 'green' | 'red' }> = {
  offered: { label: 'Pending', tone: 'amber' },
  confirmed: { label: 'Accepted', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'red' },
  cancelled: { label: 'Withdrawn', tone: 'red' },
};

/** Every offer you sent to a merchant, and what the merchant did with it. */
export function TransporterBids() {
  return (
    <WithTruck>
      {({ mine }) => {
        const bids = mine.filter((d) => d.status !== 'requested');
        return (
          <div className="space-y-6 animate-fade-in">
            <PageHeader title="Bids" description="Offers you sent to merchants. You can withdraw an offer until the merchant accepts it." icon={<PiggyBank className="h-5 w-5" />} />
            <Card>
              <CardHeader title="My bids" />
              <CardBody>
                {bids.length === 0 ? (
                  <EmptyState message="No bids yet." />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
                        <tr>{['Route', 'Merchant', 'Price', 'Sent', 'Status', ''].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {bids.map((d) => {
                          const s = BID_LABEL[d.status] ?? { label: d.status, tone: 'amber' as const };
                          return (
                            <tr key={d.id}>
                              <td className="whitespace-nowrap px-3 py-3 font-medium text-navy-800">{d.from} → {d.to}</td>
                              <td className="whitespace-nowrap px-3 py-3 text-slate-600">{d.merchant}</td>
                              <td className="whitespace-nowrap px-3 py-3 text-slate-600">{d.price === null ? 'To be quoted' : formatCurrency(d.price)}</td>
                              <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-500">{formatDateTime(d.createdAt)}</td>
                              <td className="whitespace-nowrap px-3 py-3"><Badge tone={s.tone}>{s.label}</Badge></td>
                              <td className="whitespace-nowrap px-3 py-3">
                                {d.status === 'offered' && (
                                  <Button variant="ghost" onClick={() => { if (window.confirm('Withdraw this bid?')) changeDeal(d.id, ['offered'], { status: 'cancelled' }); }}>Withdraw</Button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardBody>
            </Card>
          </div>
        );
      }}
    </WithTruck>
  );
}

const SPEED_KMH = 50;

/** Pickup-to-drop path of every delivery you are running, with total distance and drive time. */
export function TransporterPath() {
  return (
    <WithTruck>
      {({ truck, mine }) => {
        const trips = mine.filter(isActive);
        const total = trips.reduce((a, d) => a + cityDistanceKm(d.from, d.to), 0);
        return (
          <div className="space-y-6 animate-fade-in">
            <PageHeader title="Path" description="The route of each confirmed delivery." icon={<TruckIcon className="h-5 w-5" />} />
            {trips.length === 0 ? (
              <Card><CardBody><EmptyState message="The path and map appear only after you and a merchant both accept a deal." /></CardBody></Card>
            ) : (
              <Card>
                <CardHeader title={`Path · ${truck.id}`} />
                <CardBody className="space-y-4">
                  {trips.map((d) => <RouteMap key={d.id} from={d.from} to={d.to} progress={routeProgress(d)} />)}
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
                        <tr>{['Pickup', 'Drop', 'Distance', 'Stage'].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {trips.map((d) => (
                          <tr key={d.id}>
                            <td className="px-3 py-2 text-slate-700">{d.from}</td>
                            <td className="px-3 py-2 text-slate-700">{d.to}</td>
                            <td className="px-3 py-2 text-slate-700">{Math.round(cityDistanceKm(d.from, d.to))} km</td>
                            <td className="px-3 py-2 text-slate-700">{STAGES[d.stage]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-sm text-navy-800">Total <strong>{Math.round(total)} km</strong> · about {Math.max(1, Math.round(total / SPEED_KMH))} h at {SPEED_KMH} km/h</p>
                  <p className="text-xs text-slate-400">Straight lines, not real roads.</p>
                </CardBody>
              </Card>
            )}
          </div>
        );
      }}
    </WithTruck>
  );
}
