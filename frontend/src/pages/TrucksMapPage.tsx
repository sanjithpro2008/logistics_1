import { useMemo, useState } from 'react';
import { Map as MapIcon, Search, Truck as TruckIcon } from 'lucide-react';
import { usePolling } from '@/hooks/usePolling';
import { apiMode, getFleetLive } from '@/api/service';
import { Card, CardBody, CardHeader } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { LoadingState, ErrorState } from '@/components/States';
import { PageHeader, MockBanner } from '@/components/PageHeader';
import { TruckMap } from '@/components/TruckMap';
import { LEGEND, matchesView, phaseStyle, spaceText, type FleetView } from '@/lib/fleet';
import { formatNumber, formatWeight } from '@/lib/format';
import type { Truck } from '@/types';

const REFRESH_MS = 10000;

export function TrucksMapPage() {
  // Always live. Trucks registered from the transporter's My profile page show up on the next refresh.
  const { data, error, loading, updatedAt, refresh } = usePolling(getFleetLive, REFRESH_MS);
  const [query, setQuery] = useState('');
  const [view, setView] = useState<FleetView>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const trucks = data?.trucks ?? [];
  const summary = data?.summary;

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return trucks.filter(
      (t) => matchesView(t, view) && (t.id.toLowerCase().includes(q) || t.driver.toLowerCase().includes(q) || (t.registrationNumber ?? '').toLowerCase().includes(q)),
    );
  }, [trucks, query, view]);

  const selected = trucks.find((t) => t.id === selectedId) ?? null;

  if (loading) return <LoadingState label="Loading fleet…" />;
  if (error && !data) return <ErrorState message={error} onRetry={refresh} />;

  const chips: { key: FleetView; label: string; count: number | undefined }[] = [
    { key: 'all', label: 'All trucks', count: summary?.total },
    { key: 'moving', label: 'Moving with shipment', count: summary ? summary.movingWithShipment + summary.movingEmpty : undefined },
    { key: 'returning', label: 'Returning', count: summary ? summary.returningWithShipment + summary.returningEmpty : undefined },
    { key: 'empty', label: 'Empty run', count: summary?.emptyRuns },
    { key: 'space', label: 'Has space on the way', count: summary?.withSpaceToShare },
    { key: 'parked', label: 'Parked & free', count: summary?.parkedFree },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Trucks on the Map"
        description="Which trucks are moving with a shipment, coming back empty, or have room for another load. Trucks registered by transporters appear here automatically."
        icon={<MapIcon className="h-5 w-5" />}
        actions={apiMode === 'mock' ? <MockBanner /> : undefined}
      />

      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-success-500" />
        {`Live · refreshes every ${REFRESH_MS / 1000} s`}
        {updatedAt && <span>· last update {updatedAt.toLocaleTimeString('en-IN')}</span>}
        {error && <span className="text-red-600">· {error}</span>}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by truck ID, registration or driver…"
            className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-navy-800 placeholder-slate-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {chips.map((c) => (
          <button
            key={c.key}
            onClick={() => setView(c.key)}
            className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
              view === c.key ? 'bg-navy-800 text-white' : 'bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-50'
            }`}
          >
            {c.label}
            {c.count !== undefined && <span className="ml-1.5 opacity-70">{c.count}</span>}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <CardHeader title="Live Fleet Map" subtitle={`${filtered.length} trucks shown · green ring = room for another load`} icon={<MapIcon className="h-5 w-5" />} />
          <div className="h-[480px] w-full">
            <TruckMap trucks={filtered} onSelect={(t) => setSelectedId(t.id)} selectedId={selectedId} refitKey={`${view}|${query}`} />
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-100 px-5 py-3 text-xs text-slate-600">
            {LEGEND.map((l) => (
              <span key={l.label} className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-full" style={{ background: l.color }} />
                {l.label}
              </span>
            ))}
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Truck List" subtitle="Click a truck for details" icon={<TruckIcon className="h-5 w-5" />} />
            <CardBody className="max-h-[360px] space-y-2 overflow-y-auto p-3">
              {filtered.map((t) => (
                <TruckRow key={t.id} t={t} active={selectedId === t.id} onClick={() => setSelectedId(t.id)} />
              ))}
              {filtered.length === 0 && <p className="py-6 text-center text-sm text-slate-400">No trucks match the filters.</p>}
            </CardBody>
          </Card>

          {selected && <TruckDetail t={selected} />}
        </div>
      </div>

    </div>
  );
}

function SpaceBar({ t }: { t: Truck }) {
  const used = 100 - (t.spaceLeftPct ?? 0);
  return (
    <div className="mt-1.5">
      <div className="h-1.5 w-full rounded-full bg-slate-100">
        <div className="h-1.5 rounded-full bg-brand-500" style={{ width: `${Math.min(100, Math.max(0, used))}%` }} />
      </div>
    </div>
  );
}

function TruckRow({ t, active, onClick }: { t: Truck; active: boolean; onClick: () => void }) {
  const s = phaseStyle(t);
  return (
    <button
      onClick={onClick}
      className={`w-full rounded-lg border p-3 text-left transition-colors ${active ? 'border-brand-300 bg-brand-50' : 'border-slate-200 hover:bg-slate-50'}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-navy-800">{t.id}</p>
        <Badge tone={s.tone}>{t.movementState ?? s.label}</Badge>
      </div>
      <p className="mt-0.5 text-xs text-slate-500">{t.locationName} → {t.destination}</p>
      {t.spaceLeftKg !== undefined && (
        <>
          <p className="mt-1 text-xs text-slate-600">{spaceText(t)}</p>
          <SpaceBar t={t} />
        </>
      )}
    </button>
  );
}

function TruckDetail({ t }: { t: Truck }) {
  const s = phaseStyle(t);
  return (
    <Card className="animate-fade-in">
      <CardHeader title={t.id} subtitle={`${t.driver || 'No driver set'}${t.registrationNumber ? ` · ${t.registrationNumber}` : ''}`} icon={<TruckIcon className="h-5 w-5" />} />
      <CardBody className="space-y-3 text-sm">
        <Row label="State"><Badge tone={s.tone}>{t.movementState ?? s.label}</Badge></Row>
        {t.opportunity && (
          <p className="rounded-lg bg-success-50 px-3 py-2 text-xs font-medium text-success-700 ring-1 ring-inset ring-success-200">{t.opportunity}</p>
        )}
        {(t.company || t.model) && <Row label="Vehicle">{[t.company, t.model].filter(Boolean).join(' ')}</Row>}
        <Row label="Current location">{t.locationName}</Row>
        <Row label="Heading to">{t.destination}</Row>
        <Row label="Cargo on board">{formatWeight(t.cargoOnboardKg ?? t.loadedWeightKg)}</Row>
        <Row label="Space left">{t.spaceLeftKg !== undefined ? `${formatWeight(t.spaceLeftKg)}${t.spaceLeftM3 !== undefined ? ` · ${t.spaceLeftM3} m³` : ''}` : formatWeight(t.remainingCapacityKg)}</Row>
        <Row label="Speed">{t.speedKmh > 0 ? `${formatNumber(t.speedKmh)} km/h` : 'Stationary'}</Row>
        <Row label="ETA">{t.etaHours > 0 ? `${t.etaHours} h` : '—'}</Row>
        {t.activeLoads && t.activeLoads.length > 0 && (
          <div>
            <p className="mb-1 text-xs font-medium text-slate-500">Loads on this truck</p>
            <ul className="space-y-1">
              {t.activeLoads.map((l) => (
                <li key={l.shipmentId} className="rounded-md bg-slate-50 px-2 py-1.5 text-xs text-slate-700">
                  <span className="font-semibold">{l.shipmentId}</span> · {l.cargoName} · {formatWeight(l.weightKg)}
                  <br />{l.origin} → {l.destination}{l.returnLoad ? ' (return load)' : ''}
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardBody>
    </Card>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-slate-500">{label}</span>
      <span className="text-right font-medium text-navy-800">{children}</span>
    </div>
  );
}
