import { useEffect, useState } from 'react';
import { Truck as TruckIcon, Search, CheckCircle2, XCircle, Star, Route } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { assignTruck, getConsolidationGroups, getTruckMatches } from '@/api/service';
import { Card, CardBody, CardHeader } from '@/components/Card';
import { Badge, statusTone } from '@/components/Badge';
import { Button } from '@/components/Button';
import { LoadingState, ErrorState, EmptyState } from '@/components/States';
import { PageHeader, MockBanner } from '@/components/PageHeader';
import { formatCurrency, formatWeight } from '@/lib/format';
import type { TruckMatch } from '@/types';

export function FindTruck() {
  const { data: allGroups, loading: groupsLoading } = useAsync(getConsolidationGroups);
  // Assigned / Held / Blocked groups can never be assigned (backend returns 409), so don't offer them.
  const groups = allGroups?.filter((g) => !g.status || g.status === 'Recommended');
  const [selectedGroup, setSelectedGroup] = useState<string>('');
  const [matches, setMatches] = useState<TruckMatch[] | null>(null);
  const [matchesLoading, setMatchesLoading] = useState(false);
  const [matchesError, setMatchesError] = useState<string | null>(null);
  const [assigning, setAssigning] = useState<string | null>(null);
  const [result, setResult] = useState<{ truckId: string; success: boolean; message: string } | null>(null);

  useEffect(() => {
    if (groups && groups.length > 0 && !selectedGroup) {
      setSelectedGroup(groups[0].id);
    }
  }, [groups, selectedGroup]);

  useEffect(() => {
    if (!selectedGroup) return;
    setMatches(null);
    setMatchesError(null);
    setMatchesLoading(true);
    getTruckMatches(selectedGroup)
      .then((m) => setMatches(m))
      .catch((e: unknown) => setMatchesError(e instanceof Error ? e.message : 'Failed to load truck matches.'))
      .finally(() => setMatchesLoading(false));
  }, [selectedGroup]);

  const bestMatch = matches && matches.length > 0 ? [...matches].sort((a, b) => b.matchingScore - a.matchingScore)[0] : null;

  const handleAssign = async (truckId: string) => {
    setAssigning(truckId);
    setResult(null);
    try {
      const r = await assignTruck(truckId, selectedGroup);
      setResult({ truckId, success: r.success, message: r.message });
    } catch (e: unknown) {
      // The axios interceptor in api/service.ts already converts backend errors into readable messages.
      setResult({ truckId, success: false, message: e instanceof Error && e.message ? e.message : 'Assignment request failed.' });
    } finally {
      setAssigning(null);
    }
  };

  if (groupsLoading) return <LoadingState label="Loading groups…" />;

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Find a Truck"
        description="Pick your cargo and see which trucks have space on your route. A higher fit score is a better fit."
        icon={<TruckIcon className="h-5 w-5" />}
        actions={<MockBanner />}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="text-sm font-medium text-slate-600">Choose cargo</label>
        <select
          value={selectedGroup}
          onChange={(e) => setSelectedGroup(e.target.value)}
          className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-navy-800 focus:border-brand-400 focus:outline-none"
        >
          {groups?.map((g) => (
            <option key={g.id} value={g.id}>{g.id} — {g.destination} ({g.shipmentCount} shipments)</option>
          ))}
        </select>
      </div>

      {groups && groups.length === 0 && (
        <Card><CardBody><EmptyState message="No cargo is waiting for a truck. Add cargo or find loads to share in Combine loads first." /></CardBody></Card>
      )}

      {result && (
        <div className={`flex items-start gap-3 rounded-lg px-4 py-3 text-sm ${result.success ? 'bg-success-50 text-success-800 ring-1 ring-inset ring-success-200' : 'bg-red-50 text-red-800 ring-1 ring-inset ring-red-200'}`}>
          {result.success ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>{result.message}</span>
        </div>
      )}

      {matchesLoading && <LoadingState label="Finding suitable trucks…" />}
      {matchesError && <ErrorState message={matchesError} />}
      {!matchesLoading && !matchesError && matches && matches.length === 0 && (
        <Card><CardBody><EmptyState message="No suitable trucks found for this group." /></CardBody></Card>
      )}

      {matches && matches.length > 0 && bestMatch && (
        <>
          {/* Best match highlight */}
          <Card className="border-brand-200 bg-brand-50/50">
            <CardHeader
              title="Best Match"
              subtitle="Highest fit score"
              icon={<Star className="h-5 w-5 text-brand-600" />}
              action={<Badge tone="green">{bestMatch.matchingScore}% match</Badge>}
            />
            <CardBody>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600 text-white">
                    <TruckIcon className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-lg font-bold text-navy-900">{bestMatch.truckId}</p>
                    <p className="text-sm text-slate-600">{bestMatch.driver}</p>
                    <p className="text-xs text-slate-500">{formatWeight(bestMatch.availableCapacityKg)} available · {formatCurrency(bestMatch.estimatedCost)}</p>
                  </div>
                </div>
                <Button onClick={() => handleAssign(bestMatch.truckId)} loading={assigning === bestMatch.truckId}>
                  Assign Truck
                </Button>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {bestMatch.matchReasoning.map((r, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success-600" /> {r}
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>

          {/* Comparison table */}
          <Card>
            <CardHeader title="Compare All Candidates" subtitle={`${matches.length} trucks evaluated`} icon={<Route className="h-5 w-5" />} />
            <CardBody className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-medium">Truck no.</th>
                      <th className="px-4 py-3 font-medium">Free space</th>
                      <th className="px-4 py-3 font-medium">On your route?</th>
                      <th className="px-4 py-3 font-medium">Detour</th>
                      <th className="px-4 py-3 font-medium">Feasible</th>
                      <th className="px-4 py-3 font-medium">Cost</th>
                      <th className="px-4 py-3 font-medium">Fit score (out of 100)</th>
                      <th className="px-4 py-3 font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {matches.map((m) => (
                      <tr key={m.truckId} className={m.truckId === bestMatch.truckId ? 'bg-brand-50/40' : 'hover:bg-slate-50'}>
                        <td className="px-4 py-3">
                          <div className="font-medium text-navy-800">{m.truckId}</div>
                          <div className="text-xs text-slate-400">{m.driver}</div>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{formatWeight(m.availableCapacityKg)}</td>
                        <td className="px-4 py-3">{m.routeCompatible ? <Badge tone="green">Yes</Badge> : <Badge tone="amber">No</Badge>}</td>
                        <td className="px-4 py-3 text-slate-600">{m.detourKm} km</td>
                        <td className="px-4 py-3">{m.deliveryFeasible ? <Badge tone="green">Yes</Badge> : <Badge tone="red">No</Badge>}</td>
                        <td className="px-4 py-3 text-slate-600">{formatCurrency(m.estimatedCost)}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-16 rounded-full bg-slate-100">
                              <div className={`h-2 rounded-full ${m.matchingScore >= 80 ? 'bg-success-500' : m.matchingScore >= 60 ? 'bg-amber-500' : 'bg-red-400'}`} style={{ width: `${m.matchingScore}%` }} />
                            </div>
                            <span className="text-xs font-medium text-navy-800">{m.matchingScore}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Button variant="ghost" className="px-3 py-1.5 text-xs" onClick={() => handleAssign(m.truckId)} loading={assigning === m.truckId}>
                            Assign
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardBody>
          </Card>
        </>
      )}
    </div>
  );
}
