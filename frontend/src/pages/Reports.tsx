import { useState } from 'react';
import { BarChart3, TrendingDown, Truck as TruckIcon, Package, Layers, Undo2, ShieldAlert, PiggyBank, Users, Gauge } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAsync } from '@/hooks/useAsync';
import { getAnalytics } from '@/api/service';
import { Card, CardBody, CardHeader } from '@/components/Card';
import { MetricCard } from '@/components/MetricCard';
import { LoadingState, ErrorState } from '@/components/States';
import { PageHeader, MockBanner } from '@/components/PageHeader';
import { formatCurrency, formatNumber } from '@/lib/format';
import { COLORS, utilizationColor } from '@/lib/theme';

const RANGES = [
  { key: '30d', label: 'Last 30 days' },
  { key: '90d', label: 'Last 90 days' },
  { key: '12m', label: 'Last 12 months' },
];

export function Reports() {
  const { data, loading, error, refetch } = useAsync(getAnalytics);
  const [range, setRange] = useState('12m');

  if (loading) return <LoadingState label="Loading analytics…" />;
  if (error || !data) return <ErrorState message={error ?? 'No data'} onRetry={refetch} />;

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Reports & Savings"
        description="Performance analytics derived from backend data."
        icon={<BarChart3 className="h-5 w-5" />}
        actions={
          <div className="flex items-center gap-2">
            <MockBanner />
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-navy-800 focus:border-brand-400 focus:outline-none"
            >
              {RANGES.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
            </select>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 xl:grid-cols-5">
        <MetricCard label="Total Shipments" value={formatNumber(data.totalShipments)} icon={<Package className="h-5 w-5" />} tone="navy" />
        <MetricCard label="Consolidated Trips" value={formatNumber(data.consolidatedTrips)} icon={<Layers className="h-5 w-5" />} tone="green" />
        <MetricCard label="Capacity Utilization" value={`${data.capacityUtilizationPct}%`} icon={<Gauge className="h-5 w-5" />} tone="blue" />
        <MetricCard label="Return Loads Matched" value={formatNumber(data.returnLoadsMatched)} icon={<Undo2 className="h-5 w-5" />} tone="navy" />
        <MetricCard label="Empty Return Dist." value={`${formatNumber(data.emptyReturnDistanceKm)} km`} icon={<TruckIcon className="h-5 w-5" />} tone="amber" />
        <MetricCard label="Estimated Savings" value={formatCurrency(data.estimatedSavings)} icon={<PiggyBank className="h-5 w-5" />} tone="green" />
        <MetricCard label="Avg. Savings / Business" value={formatCurrency(data.averageSavingsPerBusiness)} icon={<Users className="h-5 w-5" />} tone="green" />
        <MetricCard label="Safety Holds" value={formatNumber(data.safetyHolds)} icon={<ShieldAlert className="h-5 w-5" />} tone="amber" />
        <MetricCard label="Match Success Rate" value={`${data.truckMatchingSuccessRatePct}%`} icon={<TrendingDown className="h-5 w-5" />} tone="blue" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Shipments & Savings Trend" subtitle="Monthly performance" icon={<BarChart3 className="h-5 w-5" />} />
          <CardBody>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={data.monthlyTrend}>
                <defs>
                  <linearGradient id="shipGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={COLORS.blue} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={COLORS.blue} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="savGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={COLORS.terracotta} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={COLORS.terracotta} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke={COLORS.axis} />
                <YAxis tick={{ fontSize: 12 }} stroke={COLORS.axis} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="shipments" name="Shipments" stroke={COLORS.blue} fill="url(#shipGrad)" strokeWidth={2} />
                <Area type="monotone" dataKey="savings" name="Savings (₹)" stroke={COLORS.terracotta} fill="url(#savGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Capacity Utilization by Truck" subtitle="Loaded vs. total capacity" icon={<Gauge className="h-5 w-5" />} />
          <CardBody>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={data.utilizationByTruck} barSize={22}>
                <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} vertical={false} />
                <XAxis dataKey="truckId" tick={{ fontSize: 11 }} stroke={COLORS.axis} />
                <YAxis tick={{ fontSize: 12 }} stroke={COLORS.axis} unit="%" />
                <Tooltip formatter={(v: number) => `${v}%`} />
                <Bar dataKey="utilization" name="Utilization" radius={[4, 4, 0, 0]}>
                  {data.utilizationByTruck.map((entry, idx) => (
                    <Cell key={idx} fill={utilizationColor(entry.utilization)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Savings by Cargo Category" subtitle="Where consolidation saves most" icon={<PiggyBank className="h-5 w-5" />} />
          <CardBody>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={data.savingsByCategory} layout="vertical" barSize={18}>
                <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 12 }} stroke={COLORS.axis} />
                <YAxis type="category" dataKey="category" tick={{ fontSize: 11 }} stroke={COLORS.axis} width={90} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Bar dataKey="savings" name="Savings" fill={COLORS.terracotta} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Matching Success Rate" subtitle="Truck assignment outcomes" icon={<TrendingDown className="h-5 w-5" />} />
          <CardBody>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={data.monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke={COLORS.axis} />
                <YAxis tick={{ fontSize: 12 }} stroke={COLORS.axis} domain={[70, 100]} unit="%" />
                <Tooltip />
                <Line type="monotone" dataKey="shipments" name="Match success %" stroke={COLORS.sage} strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
            <p className="mt-3 text-center text-sm text-slate-500">
              Overall success rate: <span className="font-semibold text-success-600">{data.truckMatchingSuccessRatePct}%</span>
            </p>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
