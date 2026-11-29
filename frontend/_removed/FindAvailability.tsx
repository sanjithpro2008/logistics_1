import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { searchAvailability } from '@/api/service';
import { Card, CardBody } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { EmptyState, ErrorState } from '@/components/States';
import { PageHeader } from '@/components/PageHeader';
import { CITY_NAMES } from '@/lib/constants';
import { formatCurrency } from '@/lib/format';
import { createDeal, isAvailable, loadTransporter } from '@/lib/portal';
import { loadProfile, profileBusinessName } from '@/lib/profile';
import type { AvailabilityKind, AvailabilityResponse, AvailabilityResult, CargoCategory } from '@/types';

const GOODS: CargoCategory[] = ['General', 'Refrigerated', 'Hazardous', 'Fragile', 'Oversized', 'Liquids', 'Electronics', 'Food'];

const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-navy-800 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100';

const kindTone: Record<AvailabilityKind, 'green' | 'amber' | 'blue' | 'purple'> = {
  free: 'green',
  empty_return: 'amber',
  return_space: 'purple',
  on_the_way: 'blue',
};

export function FindAvailability() {
  const [from, setFrom] = useState('Coimbatore');
  const [to, setTo] = useState('');
  const [weight, setWeight] = useState('');
  const [volume, setVolume] = useState('');
  const [result, setResult] = useState<AvailabilityResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [goods, setGoods] = useState<CargoCategory>('General');
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const sendRequest = (r: AvailabilityResult) => {
    const me = loadProfile();
    if (!me) return setNotice({ ok: false, text: 'Fill in your Profile tab first, so the transporter knows who is asking.' });
    const query = result?.query;
    if (!query?.to || !query.weightKg) return setNotice({ ok: false, text: 'Pick a drop city, enter the weight and search again to send a request.' });
    const sent = createDeal({
      merchant: profileBusinessName(),
      merchantPhone: me.phone,
      truckId: r.truckId,
      driver: r.driver,
      driverPhone: '',
      from: query.from,
      to: query.to,
      weightKg: query.weightKg,
      goods,
      price: r.indicativePrice,
      status: 'requested',
      startedBy: 'merchant',
    });
    setNotice(sent
      ? { ok: true, text: `Request sent to the driver of truck ${r.truckId}. The driver will see it as a pop-up. Follow it under My cargo.` }
      : { ok: false, text: 'You already asked this driver.' });
  };

  const run = async () => {
    if (to && to === from) return setError('Pickup and drop city must be different.');
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      setResult(
        await searchAvailability({ from, to: to || undefined, weightKg: weight ? Number(weight) : undefined, volumeM3: volume ? Number(volume) : undefined }),
      );
    } catch (e) {
      setResult(null);
      setError(e instanceof Error ? e.message : 'Search failed.');
    } finally {
      setLoading(false);
    }
  };

  // A transporter who switched their truck to unavailable (in this browser) is left out of the search.
  const away = loadTransporter();
  const shown = result ? result.results.filter((r) => !(away && !isAvailable(away) && away.truckId === r.truckId)) : [];

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Find a Driver"
        description="Type the pickup point and the drop point, then find drivers on your route. When you send a request, it pops up in the driver's console and the driver can accept or reject it."
        icon={<Search className="h-5 w-5" />}
      />

      <Card>
        <CardBody className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-xs font-medium text-slate-600">
            Pickup point
            <select className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)}>
              {CITY_NAMES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="text-xs font-medium text-slate-600">
            Drop point (optional)
            <select className={inputCls} value={to} onChange={(e) => setTo(e.target.value)}>
              <option value="">Anywhere</option>
              {CITY_NAMES.filter((c) => c !== from).map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="text-xs font-medium text-slate-600">
            Weight in kg (optional)
            <input type="number" min={1} className={inputCls} value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="e.g. 800" />
          </label>
          <label className="text-xs font-medium text-slate-600">
            Volume in m³ (optional)
            <input type="number" min={0.1} step="0.1" className={inputCls} value={volume} onChange={(e) => setVolume(e.target.value)} placeholder="e.g. 4" />
          </label>
          <label className="text-xs font-medium text-slate-600">
            Goods
            <select className={inputCls} value={goods} onChange={(e) => setGoods(e.target.value as CargoCategory)}>
              {GOODS.map((g) => <option key={g}>{g}</option>)}
            </select>
          </label>
          <div className="flex items-end">
            <Button className="w-full" onClick={run} loading={loading}>
              <Search className="h-4 w-4" /> {loading ? 'Searching…' : 'Find drivers'}
            </Button>
          </div>
        </CardBody>
      </Card>

      {error && <ErrorState message={error} onRetry={run} />}

      {notice && (
        <p className={`rounded-lg px-4 py-3 text-sm ring-1 ring-inset ${notice.ok ? 'bg-success-50 text-success-700 ring-success-200' : 'bg-amber-50 text-amber-800 ring-amber-200'}`}>
          {notice.text}
          {notice.ok && <Link to="/merchant" className="ml-2 underline">Open My cargo</Link>}
        </p>
      )}

      {result && !error && (
        <>
          <p className="text-sm text-slate-600">
            {shown.length} driver{shown.length === 1 ? '' : 's'} found for {result.query.from}
            {result.query.to ? ` → ${result.query.to}` : ''}.
            {result.hiddenTooSmall > 0 && ` ${result.hiddenTooSmall} hidden because they don't have enough room.`}
            {result.hiddenOffRoute > 0 && ` ${result.hiddenOffRoute} hidden because they are too far from your route.`}
          </p>

          {shown.length === 0 ? (
            <EmptyState message="No driver on this route has enough space right now. Try a different weight or route." />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {shown.map((r) => (
                <Card key={r.truckId}>
                  <CardBody className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-navy-800">{r.headline}</p>
                        <p className="text-xs text-slate-500">
                          {r.truckId} · {r.truckType}
                          {r.registrationNumber ? ` · ${r.registrationNumber}` : ''}
                          {r.driver ? ` · ${r.driver}` : ''}
                        </p>
                      </div>
                      <Badge tone={kindTone[r.kind]}>{r.kindLabel}</Badge>
                    </div>
                    <p className="text-sm text-slate-700">{r.detail}</p>
                    <div className="h-1.5 w-full rounded-full bg-slate-100">
                      <div className="h-1.5 rounded-full bg-success-500" style={{ width: `${r.spaceLeftPct}%` }} />
                    </div>
                    <div className="flex flex-wrap justify-between gap-2 pt-1 text-xs text-slate-500">
                      <span>Now in {r.locationName}</span>
                      {r.extraKm > 0 && <span>Extra distance for this truck: about {Math.round(r.extraKm)} km</span>}
                      {r.indicativePrice !== null && <span className="font-medium text-navy-800">Indicative full-truck price {formatCurrency(r.indicativePrice)}</span>}
                    </div>
                    <Button className="w-full" onClick={() => sendRequest(r)}>Send request</Button>
                  </CardBody>
                </Card>
              ))}
            </div>
          )}
          <p className="text-xs text-slate-400">{result.note} A request reaches the transporter console in this browser. For a booking in the backend, add your load under <Link to="/merchant/loads" className="underline">Post cargo</Link>; the admin can then assign it.</p>
        </>
      )}
    </div>
  );
}
