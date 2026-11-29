import { useState } from 'react';
import { Layers, RefreshCw, MapPin, Truck as TruckIcon, ChevronRight, X } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { getConsolidationGroups, getShipments, runConsolidation } from '@/api/service';
import { Card, CardBody, CardHeader } from '@/components/Card';
import { Badge, statusTone } from '@/components/Badge';
import { Button } from '@/components/Button';
import { LoadingState, ErrorState, EmptyState } from '@/components/States';
import { PageHeader, MockBanner } from '@/components/PageHeader';
import { formatCurrency, formatNumber, formatWeight } from '@/lib/format';
import type { ConsolidationGroup } from '@/types';

export function CombineLoads() {
  const { data: groups, loading, error, refetch } = useAsync(getConsolidationGroups);
  const { data: shipments } = useAsync(getShipments);
  const [running, setRunning] = useState(false);
  const [selected, setSelected] = useState<ConsolidationGroup | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const handleRun = async () => {
    setRunning(true);
    try {
      await runConsolidation();
      setToast('Checked which loads can share a truck.');
      refetch();
      setTimeout(() => setToast(null), 3000);
    } catch {
      setToast('Could not check which loads can share a truck. Please try again.');
    } finally {
      setRunning(false);
    }
  };

  if (loading) return <LoadingState label="Loading consolidation groups…" />;
  if (error || !groups) return <ErrorState message={error ?? 'No data'} onRetry={refetch} />;

  const groupShipments = (g: ConsolidationGroup) =>
    shipments?.filter((s) => g.shipmentIds.includes(s.id)) ?? [];

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Combine Loads"
        description="Puts small loads going the same way into one truck to save money."
        icon={<Layers className="h-5 w-5" />}
        actions={
          <div className="flex items-center gap-2">
            <MockBanner />
            <Button onClick={handleRun} loading={running}>
              <RefreshCw className="h-4 w-4" /> Find loads to share
            </Button>
          </div>
        }
      />

      <div className="rounded-lg bg-blue-50 px-4 py-3 text-xs text-blue-800 ring-1 ring-inset ring-blue-200">
        Loads that can share a truck are worked out by the backend. When the backend is unavailable, sample groups are shown. Backend results always take priority.
      </div>

      {groups.length === 0 ? (
        <Card><CardBody><EmptyState message="No loads can share a truck right now. Tap Find loads to share to check again." /></CardBody></Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {groups.map((g) => (
            <Card key={g.id} className="cursor-pointer hover:shadow-card-hover" >
              <button onClick={() => setSelected(g)} className="w-full text-left">
                <CardHeader
                  title={g.id}
                  subtitle={`${g.shipmentCount} shipments → ${g.destination}`}
                  icon={<Layers className="h-5 w-5" />}
                  action={<Badge tone={statusTone(g.safetyStatus)}>{g.safetyStatus}</Badge>}
                />
                <CardBody className="grid grid-cols-2 gap-3 text-sm">
                  <Stat label="Total weight" value={formatWeight(g.totalWeightKg)} />
                  <Stat label="Total volume" value={`${formatNumber(g.totalVolumeM3)} m³`} />
                  <Stat label="Estimated cost" value={formatCurrency(g.estimatedCost)} />
                  <Stat label="Individual cost" value={formatCurrency(g.individualCost)} tone="muted" />
                  <Stat label="Money saved" value={formatCurrency(g.potentialSavings)} tone="green" />
                  <Stat label="Best truck" value={g.suggestedTruckId ?? '—'} />
                  <div className="col-span-2 flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3 w-3" /> {g.route}
                  </div>
                  <div className="col-span-2 flex items-center justify-end text-xs font-medium text-brand-600">
                    View details <ChevronRight className="h-3.5 w-3.5" />
                  </div>
                </CardBody>
              </button>
            </Card>
          ))}
        </div>
      )}

      {/* Group detail drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-navy-950/50">
          <div className="h-full w-full max-w-md overflow-y-auto bg-white shadow-xl animate-fade-in scroll-thin">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-navy-900">{selected.id}</h2>
                <p className="text-sm text-slate-500">{selected.route}</p>
              </div>
              <button onClick={() => setSelected(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4 px-5 py-4">
              <div className="grid grid-cols-2 gap-3">
                <Stat label="Destination" value={selected.destination} />
                <Stat label="Shipments" value={String(selected.shipmentCount)} />
                <Stat label="Total weight" value={formatWeight(selected.totalWeightKg)} />
                <Stat label="Total volume" value={`${formatNumber(selected.totalVolumeM3)} m³`} />
                <Stat label="Estimated cost" value={formatCurrency(selected.estimatedCost)} />
                <Stat label="Money saved" value={formatCurrency(selected.potentialSavings)} tone="green" />
                <Stat label="Safe together?" value={selected.safetyStatus} />
                <Stat label="Best truck" value={selected.suggestedTruckId ?? '—'} />
              </div>

              <div>
                <h3 className="mb-2 text-sm font-semibold text-navy-800">Shipments in this group</h3>
                <div className="space-y-2">
                  {groupShipments(selected).map((s) => (
                    <div key={s.id} className="rounded-lg border border-slate-200 p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-navy-800">{s.cargoName}</span>
                        <Badge tone="slate">{s.category}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{s.id} · {s.businessName}</p>
                      <p className="text-xs text-slate-500">{formatWeight(s.weightKg)} · {formatNumber(s.volumeM3)} m³ · {s.pickupLocation} → {s.destination}</p>
                      {s.hazardous && <p className="mt-1 text-xs text-red-600">Hazardous — {s.unNumber} class {s.hazardClass}</p>}
                    </div>
                  ))}
                  {groupShipments(selected).length === 0 && (
                    <p className="text-sm text-slate-400">Shipment details unavailable.</p>
                  )}
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 p-3">
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <TruckIcon className="h-4 w-4 text-brand-600" />
                  {selected.suggestedTruckId
                    ? `Suggested truck: ${selected.suggestedTruckId}`
                    : 'No truck suggested yet. The admin will assign one.'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-navy-900 px-4 py-3 text-sm text-white shadow-lg animate-fade-in">
          {toast}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, tone = 'default' }: { label: string; value: string; tone?: 'default' | 'green' | 'muted' }) {
  const valueCls = tone === 'green' ? 'text-success-600' : tone === 'muted' ? 'text-slate-400 line-through' : 'text-navy-800';
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`text-sm font-semibold ${valueCls}`}>{value}</p>
    </div>
  );
}
