import { useEffect, useState } from 'react';
import { Undo2, Search, MapPin, Truck as TruckIcon } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { getTrucks, searchReturnLoads } from '@/api/service';
import { Card, CardBody, CardHeader } from '@/components/Card';
import { Badge, statusTone } from '@/components/Badge';
import { Button } from '@/components/Button';
import { LoadingState, ErrorState, EmptyState } from '@/components/States';
import { PageHeader, MockBanner } from '@/components/PageHeader';
import { formatCurrency, formatNumber, formatWeight } from '@/lib/format';
import type { ReturnLoad } from '@/types';

export function ReturnLoads() {
  const { data: trucks } = useAsync(getTrucks);
  const [selectedTruck, setSelectedTruck] = useState<string>('');
  const [loads, setLoads] = useState<ReturnLoad[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    if (trucks && trucks.length > 0 && !selectedTruck) {
      setSelectedTruck(trucks[0].id);
    }
  }, [trucks, selectedTruck]);

  const handleSearch = async () => {
    setLoading(true);
    setError(null);
    setSearched(true);
    try {
      const result = await searchReturnLoads(selectedTruck || undefined);
      setLoads(result);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to search return loads.');
      setLoads(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Return Loads"
        description="Find return cargo for trucks heading back empty."
        icon={<Undo2 className="h-5 w-5" />}
        actions={<MockBanner />}
      />

      <div className="rounded-lg bg-blue-50 px-4 py-3 text-xs text-blue-800 ring-1 ring-inset ring-blue-200">
        Return cargo undergoes the same safety screening and capacity checks as outbound loads before a match is confirmed.
      </div>

      <Card>
        <CardHeader title="Select a Truck" subtitle="Find return loads for a specific vehicle" icon={<TruckIcon className="h-5 w-5" />} />
        <CardBody>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="mb-1 block text-xs font-medium text-slate-600">Truck</label>
              <select
                value={selectedTruck}
                onChange={(e) => setSelectedTruck(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-navy-800 focus:border-brand-400 focus:outline-none"
              >
                {trucks?.map((t) => (
                  <option key={t.id} value={t.id}>{t.id} — {t.locationName} → {t.destination} ({t.status})</option>
                ))}
              </select>
            </div>
            <Button onClick={handleSearch} loading={loading}>
              <Search className="h-4 w-4" /> Search Return Loads
            </Button>
          </div>
        </CardBody>
      </Card>

      {loading && <LoadingState label="Searching return loads…" />}
      {error && <ErrorState message={error} />}
      {!loading && !error && searched && loads && loads.length === 0 && (
        <Card><CardBody><EmptyState message="No return loads found for this truck." /></CardBody></Card>
      )}
      {!loading && !error && loads && loads.length > 0 && (
        <Card>
          <CardHeader title={`Return Loads (${loads.length})`} subtitle={`Matches for ${selectedTruck}`} icon={<Undo2 className="h-5 w-5" />} />
          <CardBody className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Shipment</th>
                    <th className="px-4 py-3 font-medium">Business</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 font-medium">Weight</th>
                    <th className="px-4 py-3 font-medium">Volume</th>
                    <th className="px-4 py-3 font-medium">Route</th>
                    <th className="px-4 py-3 font-medium">Add. distance</th>
                    <th className="px-4 py-3 font-medium">Add. cost</th>
                    <th className="px-4 py-3 font-medium">Safety</th>
                    <th className="px-4 py-3 font-medium">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loads.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="font-medium text-navy-800">{r.id}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{r.businessName}</td>
                      <td className="px-4 py-3"><Badge tone="slate">{r.cargoCategory}</Badge></td>
                      <td className="px-4 py-3 text-slate-600">{formatWeight(r.weightKg)}</td>
                      <td className="px-4 py-3 text-slate-600">{formatNumber(r.volumeM3)} m³</td>
                      <td className="px-4 py-3 text-xs text-slate-600"><span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{r.pickup} → {r.destination}</span></td>
                      <td className="px-4 py-3 text-slate-600">{r.additionalDistanceKm} km</td>
                      <td className="px-4 py-3 text-slate-600">{formatCurrency(r.estimatedAdditionalCost)}</td>
                      <td className="px-4 py-3"><Badge tone={statusTone(r.safetyStatus)}>{r.safetyStatus}</Badge></td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-14 rounded-full bg-slate-100">
                            <div className={`h-2 rounded-full ${r.matchingScore >= 80 ? 'bg-success-500' : r.matchingScore >= 60 ? 'bg-amber-500' : 'bg-red-400'}`} style={{ width: `${r.matchingScore}%` }} />
                          </div>
                          <span className="text-xs font-medium text-navy-800">{r.matchingScore}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
