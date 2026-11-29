import { useEffect, useState } from 'react';
import { Calculator, TrendingDown, Info } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAsync } from '@/hooks/useAsync';
import { getConsolidationGroups, getCostBreakdown } from '@/api/service';
import { Card, CardBody, CardHeader } from '@/components/Card';
import { LoadingState, ErrorState, EmptyState } from '@/components/States';
import { PageHeader, MockBanner } from '@/components/PageHeader';
import { MetricCard } from '@/components/MetricCard';
import { formatCurrency, formatNumber } from '@/lib/format';
import { COLORS, PIE_COLORS } from '@/lib/theme';
import type { CostBreakdown } from '@/types';

export function TransportCost() {
  const { data: groups } = useAsync(getConsolidationGroups);
  const [selectedGroup, setSelectedGroup] = useState<string>('');
  const [breakdown, setBreakdown] = useState<CostBreakdown | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (groups && groups.length > 0 && !selectedGroup) {
      setSelectedGroup(groups[0].id);
    }
  }, [groups, selectedGroup]);

  useEffect(() => {
    if (!selectedGroup) return;
    setLoading(true);
    setError(null);
    getCostBreakdown(selectedGroup)
      .then((b) => setBreakdown(b))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Failed to load cost breakdown.'))
      .finally(() => setLoading(false));
  }, [selectedGroup]);

  const allocationPieData = breakdown?.allocations.map((a) => ({
    name: a.businessName,
    value: a.sharedCost,
  })) ?? [];

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Transport Cost"
        description="Compare individual vs. shared transport costs and view per-business allocation."
        icon={<Calculator className="h-5 w-5" />}
        actions={<MockBanner />}
      />

      <div className="flex items-start gap-2 rounded-lg bg-amber-50 px-4 py-3 text-xs text-amber-800 ring-1 ring-inset ring-amber-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        All costs shown are estimates calculated by the backend for this prototype. Final invoicing may differ.
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="text-sm font-medium text-slate-600">Consolidation group</label>
        <select
          value={selectedGroup}
          onChange={(e) => setSelectedGroup(e.target.value)}
          className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-navy-800 focus:border-brand-400 focus:outline-none"
        >
          {groups?.map((g) => (
            <option key={g.id} value={g.id}>{g.id} — {g.destination}</option>
          ))}
        </select>
      </div>

      {loading && <LoadingState label="Calculating costs…" />}
      {error && <ErrorState message={error} />}
      {!loading && !error && breakdown && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <MetricCard label="Individual Transport" value={formatCurrency(breakdown.individualCost)} icon={<Calculator className="h-5 w-5" />} tone="navy" />
            <MetricCard label="Shared Transport" value={formatCurrency(breakdown.sharedCost)} icon={<TrendingDown className="h-5 w-5" />} tone="blue" />
            <MetricCard label="Estimated Savings" value={formatCurrency(breakdown.savings)} icon={<TrendingDown className="h-5 w-5" />} tone="green" delta={`${breakdown.savingsPct}% reduction`} />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader title="Cost Comparison" subtitle="Individual vs. shared transport" icon={<Calculator className="h-5 w-5" />} />
              <CardBody>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={[{ name: breakdown.destination, Individual: breakdown.individualCost, Shared: breakdown.sharedCost }]} barGap={6}>
                    <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke={COLORS.axis} />
                    <YAxis tick={{ fontSize: 12 }} stroke={COLORS.axis} />
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="Individual" fill={COLORS.mauve} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Shared" fill={COLORS.terracotta} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
                <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Distance</p>
                    <p className="font-semibold text-navy-800">{formatNumber(breakdown.distanceKm)} km</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Cost per km</p>
                    <p className="font-semibold text-navy-800">{formatCurrency(breakdown.costPerKm)}</p>
                  </div>
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHeader title="Cost Allocation by Business" subtitle="Share of shared transport cost" icon={<TrendingDown className="h-5 w-5" />} />
              <CardBody>
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie data={allocationPieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={(e: { name?: string }) => e.name ?? ''}>
                      {allocationPieData.map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                  </PieChart>
                </ResponsiveContainer>
              </CardBody>
            </Card>
          </div>

          <Card>
            <CardHeader title="Cost Breakdown Table" subtitle="Per-business allocation (estimates)" />
            <CardBody className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-medium">Business</th>
                      <th className="px-4 py-3 font-medium">Shipments</th>
                      <th className="px-4 py-3 font-medium">Weight share</th>
                      <th className="px-4 py-3 font-medium">Individual cost</th>
                      <th className="px-4 py-3 font-medium">Shared cost</th>
                      <th className="px-4 py-3 font-medium">Savings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {breakdown.allocations.map((a) => (
                      <tr key={a.businessName} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium text-navy-800">{a.businessName}</td>
                        <td className="px-4 py-3 text-slate-600">{a.shipmentIds.join(', ')}</td>
                        <td className="px-4 py-3 text-slate-600">{a.weightSharePct}%</td>
                        <td className="px-4 py-3 text-slate-600">{formatCurrency(a.individualCost)}</td>
                        <td className="px-4 py-3 text-slate-600">{formatCurrency(a.sharedCost)}</td>
                        <td className="px-4 py-3 font-semibold text-success-600">{formatCurrency(a.savings)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardBody>
          </Card>
        </>
      )}
      {!loading && !error && !breakdown && <EmptyState message="Select a group to view cost breakdown." />}
    </div>
  );
}
