import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Plus, RefreshCw, UserCog, Wand2 } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { adminAssign, autoAssign, cancelShipment, deleteTruck, getAdminOverview, getLoadSuggestions, releaseTruck } from '@/api/service';
import { Card, CardBody, CardHeader } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { MetricCard } from '@/components/MetricCard';
import { LoadingState, ErrorState, EmptyState } from '@/components/States';
import { PageHeader } from '@/components/PageHeader';
import { AddTruckModal } from '@/components/AddTruckModal';
import { phaseStyle, spaceText } from '@/lib/fleet';
import { formatCurrency, formatDateTime, formatWeight } from '@/lib/format';
import type { AutoAssignResult, LoadSuggestions, OpenLoad } from '@/types';

const urgencyTone = (level: string) => (level === 'Critical' ? 'red' : level === 'High' ? 'amber' : 'slate');
const outcomeTone = (o: string) => (o === 'assigned' || o === 'proposed' ? 'green' : o === 'failed' ? 'red' : 'amber');

export function AdminConsole() {
  const { data, loading, error, refetch } = useAsync(getAdminOverview);
  const [filter, setFilter] = useState<'All' | 'Critical' | 'High' | 'Normal'>('All');
  const [picked, setPicked] = useState<OpenLoad | null>(null);
  const [sugg, setSugg] = useState<LoadSuggestions | null>(null);
  const [suggLoading, setSuggLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [auto, setAuto] = useState<AutoAssignResult | null>(null);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [adding, setAdding] = useState(false);
  const say = (ok: boolean, text: string) => setToast({ ok, text });

  if (loading && !data) return <LoadingState label="Loading admin console…" />;
  if (error || !data) return <ErrorState message={error ?? 'No data'} onRetry={refetch} />;

  const loads = data.loads.filter((l) => filter === 'All' || l.urgency.level === filter);
  const s = data.summary;

  const findTrucks = async (load: OpenLoad) => {
    setPicked(load);
    setSugg(null);
    setSuggLoading(true);
    try {
      setSugg(await getLoadSuggestions(load.id));
    } catch (e) {
      say(false, e instanceof Error ? e.message : 'Could not load suggestions.');
    } finally {
      setSuggLoading(false);
    }
  };

  const assign = async (truckId: string, kind: 'forward' | 'return') => {
    if (!picked) return;
    setBusy(truckId);
    try {
      const r = await adminAssign(truckId, picked.id, kind);
      say(true, `${picked.id} assigned to ${truckId}.${r.dissolvedGroup ? ` Combined group ${r.dissolvedGroup} was dissolved.` : ''}`);
      setPicked(null);
      setSugg(null);
      refetch();
    } catch (e) {
      say(false, e instanceof Error ? e.message : 'Assignment failed.');
    } finally {
      setBusy(null);
    }
  };

  /** Accept = give the load its best truck (pick 0). Alternate = the next most efficient truck (pick 1). */
  const quickAssign = async (load: OpenLoad, pick: 0 | 1) => {
    const key = `${load.id}:${pick}`;
    setBusy(key);
    try {
      const r = await getLoadSuggestions(load.id);
      const t = r.blocked ? undefined : r.suggestions[pick];
      if (!t) {
        say(false, r.blocked ? r.message : pick === 0 ? 'No vehicle on this route has space. Reject or wait for a new vehicle.' : 'No alternate vehicle available.');
        return;
      }
      await adminAssign(t.truckId, load.id, t.kind);
      say(true, `${load.id} assigned to ${t.truckId}.`);
      if (picked?.id === load.id) { setPicked(null); setSugg(null); }
      refetch();
    } catch (e) {
      say(false, e instanceof Error ? e.message : 'Assignment failed.');
    } finally {
      setBusy(null);
    }
  };

  const reject = async (load: OpenLoad) => {
    if (!window.confirm(`Reject ${load.cargoName} (${load.origin} → ${load.destination})?`)) return;
    setBusy(`${load.id}:x`);
    try {
      await cancelShipment(load.id);
      say(true, `${load.id} rejected.`);
      if (picked?.id === load.id) { setPicked(null); setSugg(null); }
      refetch();
    } catch (e) {
      say(false, e instanceof Error ? e.message : 'Could not reject this request.');
    } finally {
      setBusy(null);
    }
  };

  const runAuto = async (dryRun: boolean) => {
    setBusy('auto');
    try {
      const r = await autoAssign(dryRun);
      setAuto(r);
      if (!dryRun) {
        say(true, `Auto-assign finished: ${r.counts.assigned ?? 0} assigned.`);
        refetch();
      }
    } catch (e) {
      say(false, e instanceof Error ? e.message : 'Auto-assign failed.');
    } finally {
      setBusy(null);
    }
  };

  const release = async (id: string) => {
    if (!window.confirm(`Release truck ${id}? Bookings that have not started are cancelled and the loads go back to the waiting list.`)) return;
    setBusy(id);
    try {
      say(true, (await releaseTruck(id, 'released from admin console')).message);
      refetch();
    } catch (e) {
      say(false, e instanceof Error ? e.message : 'Release failed.');
    } finally {
      setBusy(null);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm(`Remove truck ${id} from the fleet permanently?`)) return;
    setBusy(id);
    try {
      await deleteTruck(id);
      say(true, `Truck ${id} removed.`);
      refetch();
    } catch (e) {
      say(false, e instanceof Error ? e.message : 'Could not remove the truck.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Admin Console"
        description="Give the most urgent loads a truck, and free up trucks when plans change."
        icon={<UserCog className="h-5 w-5" />}
        actions={
          <>
            <Button variant="ghost" onClick={refetch}><RefreshCw className="h-4 w-4" /> Refresh</Button>
            <Button variant="ghost" onClick={() => setAdding(true)}><Plus className="h-4 w-4" /> Add truck</Button>
            <Link to="/admin/loads" className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"><Plus className="h-4 w-4" /> Add load</Link>
          </>
        }
      />

      {toast && (
        <div className={`rounded-lg px-4 py-3 text-sm ring-1 ring-inset ${toast.ok ? 'bg-success-50 text-success-700 ring-success-200' : 'bg-red-50 text-red-700 ring-red-200'}`}>
          {toast.text}
          <button className="ml-3 underline" onClick={() => setToast(null)}>Dismiss</button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <MetricCard label="Loads waiting" value={String(s.openLoads)} icon={<UserCog className="h-5 w-5" />} tone="navy" />
        <MetricCard label="Critical" value={String(s.criticalLoads)} icon={<UserCog className="h-5 w-5" />} tone="red" delta={`${s.highLoads} more are high`} />
        <MetricCard label="Free trucks" value={String(s.parkedFree)} icon={<UserCog className="h-5 w-5" />} tone="green" />
        <MetricCard label="Empty runs" value={String(s.emptyRuns)} icon={<UserCog className="h-5 w-5" />} tone="amber" />
        <MetricCard label="Space to share" value={formatWeight(Math.round(s.spaceAvailableKg))} icon={<UserCog className="h-5 w-5" />} tone="blue" delta={`${s.withSpaceToShare} moving trucks`} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader
            title="Shipment requests"
            subtitle="Most urgent first. Accept gives a load its most efficient truck, Alternate gives the next best one, Reject cancels it."
            action={
              <div className="flex gap-1">
                {(['All', 'Critical', 'High', 'Normal'] as const).map((f) => (
                  <button key={f} onClick={() => setFilter(f)} className={`rounded-md px-2.5 py-1 text-xs font-medium ${filter === f ? 'bg-navy-800 text-white' : 'bg-slate-100 text-slate-600'}`}>{f}</button>
                ))}
              </div>
            }
          />
          <div className="max-h-[520px] overflow-auto">
            {loads.length === 0 ? <EmptyState message="No loads in this list." /> : (
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr><th className="px-4 py-2">Load</th><th className="px-4 py-2">Route</th><th className="px-4 py-2">Deadline</th><th className="px-4 py-2">Urgency</th><th className="px-4 py-2" /></tr>
                </thead>
                <tbody>
                  {loads.map((l) => (
                    <tr key={l.id} className={`border-t border-slate-100 ${picked?.id === l.id ? 'bg-brand-50' : ''}`}>
                      <td className="px-4 py-2"><p className="font-medium text-navy-800">{l.cargoName}</p><p className="text-xs text-slate-500">{l.id} · {formatWeight(l.weightKg)}{l.groupId ? ` · in ${l.groupId}` : ''}</p></td>
                      <td className="px-4 py-2 text-xs text-slate-600">{l.origin} → {l.destination}{l.returnLoad && <Badge tone="purple" className="ml-1">Return load</Badge>}</td>
                      <td className="px-4 py-2 text-xs text-slate-600">{formatDateTime(l.deliveryDeadline)}</td>
                      <td className="px-4 py-2"><Badge tone={urgencyTone(l.urgency.level)}>{l.urgency.level}</Badge><p className="mt-0.5 text-[11px] text-slate-400">{l.urgency.note}</p></td>
                      <td className="px-4 py-2">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <Button className="px-3 py-1.5 text-xs" loading={busy === `${l.id}:0`} onClick={() => quickAssign(l, 0)}>Accept</Button>
                          <Button variant="ghost" className="px-3 py-1.5 text-xs" loading={busy === `${l.id}:1`} onClick={() => quickAssign(l, 1)}>Alternate with efficient</Button>
                          <Button variant="danger" className="px-3 py-1.5 text-xs" loading={busy === `${l.id}:x`} onClick={() => reject(l)}>Reject</Button>
                          <Button variant="ghost" className="px-3 py-1.5 text-xs" onClick={() => findTrucks(l)}>Find truck</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </Card>

        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader title={picked ? `Trucks for ${picked.id}` : 'Truck suggestions'} subtitle={picked ? `${picked.origin} → ${picked.destination} · ${formatWeight(picked.weightKg)}` : 'Pick a load on the left'} />
            <CardBody className="space-y-2">
              {suggLoading && <LoadingState label="Finding trucks…" />}
              {sugg?.blocked && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">{sugg.message}</p>}
              {sugg && !sugg.blocked && sugg.suggestions.length === 0 && <p className="text-sm text-slate-500">{sugg.message}</p>}
              {sugg?.suggestions.map((t) => (
                <div key={t.truckId} className="rounded-lg border border-slate-200 p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-navy-800">{t.truckId} <span className="font-normal text-slate-500">· {t.truckType}</span></p>
                    <Badge tone="green">Match {Math.round(t.score)}%</Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{t.reason}</p>
                  <p className="mt-1 text-xs text-slate-500">{t.state} · {Math.round(t.spaceLeftKg).toLocaleString('en-IN')} kg free · {formatCurrency(t.estimatedCost)}</p>
                  <Button className="mt-2 px-3 py-1.5 text-xs" loading={busy === t.truckId} onClick={() => assign(t.truckId, t.kind)}>Assign this truck</Button>
                </div>
              ))}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Auto-assign by urgency" subtitle="Preview first, then confirm" icon={<Wand2 className="h-5 w-5" />} />
            <CardBody className="space-y-3">
              <div className="flex gap-2">
                <Button variant="ghost" loading={busy === 'auto'} onClick={() => runAuto(true)}><Eye className="h-4 w-4" /> Preview</Button>
                <Button loading={busy === 'auto'} disabled={!auto || !auto.dryRun || !auto.counts.proposed} onClick={() => runAuto(false)}>Assign all proposed</Button>
              </div>
              {auto && (
                <ul className="max-h-60 space-y-1.5 overflow-auto text-xs">
                  {auto.results.map((r) => (
                    <li key={r.shipmentId} className="rounded-md bg-slate-50 p-2">
                      <Badge tone={outcomeTone(r.outcome)}>{r.outcome.replace('_', ' ')}</Badge> <span className="font-medium">{r.shipmentId}</span> {r.route}{r.truckId && <> → <b>{r.truckId}</b></>}
                      <p className="text-slate-500">{r.reason ?? r.message}</p>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader title="Fleet" subtitle="Relieve a truck to cancel bookings that have not started and free it for new loads" />
        <div className="overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr><th className="px-4 py-2">Truck</th><th className="px-4 py-2">State</th><th className="px-4 py-2">Where</th><th className="px-4 py-2">Space</th><th className="px-4 py-2" /></tr>
            </thead>
            <tbody>
              {data.fleet.map((t) => (
                <tr key={t.id} className="border-t border-slate-100">
                  <td className="px-4 py-2"><p className="font-medium text-navy-800">{t.id}</p><p className="text-xs text-slate-500">{t.truckType} {t.driver && `· ${t.driver}`}</p></td>
                  <td className="px-4 py-2"><Badge tone={phaseStyle(t).tone}>{t.movementState}</Badge></td>
                  <td className="px-4 py-2 text-xs text-slate-600">{t.locationName} → {t.destination}</td>
                  <td className="px-4 py-2 text-xs text-slate-600">{spaceText(t)}</td>
                  <td className="space-x-2 px-4 py-2 text-right">
                    <Button variant="ghost" className="px-3 py-1.5 text-xs" loading={busy === t.id} onClick={() => release(t.id)}>Relieve</Button>
                    <Button variant="danger" className="px-3 py-1.5 text-xs" loading={busy === t.id} onClick={() => remove(t.id)}>Remove</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {adding && <AddTruckModal onClose={() => setAdding(false)} onCreated={(id) => { setAdding(false); say(true, `Truck ${id} added.`); refetch(); }} />}
    </div>
  );
}
