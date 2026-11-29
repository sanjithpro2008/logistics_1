import {
  Truck as TruckIcon,
  Package,
  Layers,
  Undo2,
  ShieldAlert,
  PiggyBank,
  MapPin,
  ArrowRight,
  AlertTriangle,
  Clock,
  TrendingDown,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Link } from 'react-router-dom';
import { useAsync } from '@/hooks/useAsync';
import { getDashboard, getFleetLive, getShipments } from '@/api/service';
import { Card, CardBody, CardHeader } from '@/components/Card';
import { MetricCard } from '@/components/MetricCard';
import { Badge, severityTone, statusTone } from '@/components/Badge';
import { LoadingState, ErrorState } from '@/components/States';
import { PageHeader, MockBanner } from '@/components/PageHeader';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { COLORS, PIE_COLORS, utilizationColor } from '@/lib/theme';
import { useDeals } from '@/lib/portal';

export function Dashboard() {
  const { data, loading, error, refetch } = useAsync(getDashboard);
  const { data: shipments } = useAsync(getShipments);
  const { data: fleet } = useAsync(getFleetLive);
  const deals = useDeals();

  if (loading) return <LoadingState label="Loading dashboard…" />;
  if (error || !data) return <ErrorState message={error ?? 'No data'} onRetry={refetch} />;

  const { metrics, recentShipments, recommendedCombinations, recentMatches, safetyAlerts, costComparison, capacityUtilization } = data;

  // Plain-language summary numbers for the "Platform at a glance" section.
  const list = shipments ?? [];
  const count = (statuses: string[]) => list.filter((s) => statuses.includes(s.status)).length;
  const waiting = count(['Pending', 'Safety Review', 'Approved', 'Consolidated']);
  const booked = count(['Assigned', 'In Transit']);
  const delivered = count(['Delivered']);
  const declined = count(['Cancelled']);
  const goingOn = count(['In Transit']);
  const trucksFree = fleet ? fleet.trucks.filter((t) => t.canTakeMoreLoad ?? t.status === 'Available').length : null;
  const howFull = capacityUtilization.length
    ? Math.round(capacityUtilization.reduce((a, c) => a + c.utilization, 0) / capacityUtilization.length)
    : 0;
  const statusBars: [string, number][] = [['Waiting', waiting], ['Booked', booked], ['Delivered', delivered], ['Declined', declined]];
  const barMax = Math.max(1, ...statusBars.map(([, n]) => n));
  const warnings = list
    .filter((s) => !['Delivered', 'Cancelled'].includes(s.status))
    .map((s) => ({ s, hours: (new Date(s.deliveryDeadline).getTime() - Date.now()) / 36e5 }))
    .filter((x) => x.hours < 24)
    .sort((a, b) => a.hours - b.hours)
    .slice(0, 4);
  const pendingShipments = count(['Pending', 'Safety Review']);
  const awaitingTruck = count(['Approved', 'Consolidated']);

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Platform at a glance"
        description="Live overview of cargo, trucks, warnings and savings."
        actions={<MockBanner />}
      />

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricCard label="All cargo" value={shipments ? String(list.length) : '—'} icon={<Package className="h-5 w-5" />} tone="navy" />
        <MetricCard label="In progress" value={shipments ? String(booked) : '—'} icon={<Layers className="h-5 w-5" />} tone="blue" />
        <MetricCard label="Trucks free" value={trucksFree === null ? '—' : String(trucksFree)} icon={<TruckIcon className="h-5 w-5" />} tone="green" />
        <MetricCard label="Deliveries going on" value={shipments ? String(goingOn) : '—'} icon={<Undo2 className="h-5 w-5" />} tone="navy" />
        <MetricCard label="Delivered" value={shipments ? String(delivered) : '—'} icon={<ShieldAlert className="h-5 w-5" />} tone="green" />
        <MetricCard label="Money saved (estimate)" value={formatCurrency(metrics.estimatedSavings)} icon={<PiggyBank className="h-5 w-5" />} tone="green" />
        <MetricCard label="How full trucks are" value={`${howFull}%`} icon={<TruckIcon className="h-5 w-5" />} tone="amber" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Cargo status" />
          <CardBody className="space-y-2">
            {statusBars.map(([label, n]) => (
              <div key={label} className="flex items-center gap-3 text-sm">
                <span className="w-20 text-slate-600">{label}</span>
                <div className="h-1.5 flex-1 rounded-full bg-slate-100">
                  <div className="h-1.5 rounded-full bg-brand-500" style={{ width: `${(n / barMax) * 100}%` }} />
                </div>
                <span className="w-6 text-right text-navy-800">{n}</span>
              </div>
            ))}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Warnings" />
          <CardBody className="space-y-2">
            {warnings.length === 0 && <p className="text-sm text-slate-500">No alerts.</p>}
            {warnings.map(({ s, hours }) => (
              <div key={s.id} className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2 text-sm">
                <Badge tone={hours < 0 ? 'red' : 'amber'}>{hours < 0 ? 'High' : 'Medium'}</Badge>
                <span className="text-navy-800">{s.pickupLocation} → {s.destination}</span>
                <span className="text-slate-500">{hours < 0 ? 'deadline has passed' : `only about ${Math.max(1, Math.round(hours))} h left`}</span>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="What happened lately" />
        <CardBody className="space-y-2 text-sm">
          {deals.length === 0 && <p className="text-slate-500">No activity yet.</p>}
          {deals.slice(0, 6).map((d) => (
            <p key={d.id} className="border-t border-slate-100 pt-2 text-slate-700">{d.from} → {d.to} · {d.merchant} · {d.status}</p>
          ))}
        </CardBody>
      </Card>

      <h2 className="text-base font-semibold text-navy-800">Things to approve</h2>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <MetricCard label="Pending shipments" value={shipments ? String(pendingShipments) : '—'} icon={<Package className="h-5 w-5" />} tone="amber" />
        <MetricCard label="Active vehicles" value={fleet ? String(fleet.trucks.length) : '—'} icon={<TruckIcon className="h-5 w-5" />} tone="blue" />
        <MetricCard label="Awaiting a truck" value={shipments ? String(awaitingTruck) : '—'} icon={<Clock className="h-5 w-5" />} tone="amber" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent shipments */}
        <Card className="lg:col-span-2">
          <CardHeader title="Recent Shipment Requests" subtitle="Latest loads submitted by businesses" icon={<Package className="h-5 w-5" />} />
          <CardBody className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">Shipment</th>
                    <th className="px-5 py-3 font-medium">Business</th>
                    <th className="px-5 py-3 font-medium">Destination</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentShipments.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <div className="font-medium text-navy-800">{s.cargoName}</div>
                        <div className="text-xs text-slate-400">{s.id}</div>
                      </td>
                      <td className="px-5 py-3 text-slate-600">{s.businessName}</td>
                      <td className="px-5 py-3 text-slate-600">{s.destination}</td>
                      <td className="px-5 py-3"><Badge tone={statusTone(s.status)}>{s.status}</Badge></td>
                      <td className="px-5 py-3 text-xs text-slate-500">{formatDateTime(s.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>

        {/* Safety alerts */}
        <Card>
          <CardHeader title="Safety Alerts" subtitle="Loads needing attention" icon={<AlertTriangle className="h-5 w-5" />} />
          <CardBody className="space-y-3">
            {safetyAlerts.length === 0 && <p className="text-sm text-slate-500">No active alerts.</p>}
            {safetyAlerts.map((a) => (
              <div key={a.shipmentId} className="rounded-lg border border-slate-200 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-navy-800">{a.cargoName}</span>
                  <Badge tone={severityTone(a.severity)}>{a.severity}</Badge>
                </div>
                <p className="mt-1 text-xs text-slate-500">{a.concern}</p>
                <p className="mt-1 text-xs text-slate-400">{a.shipmentId} · {a.category}</p>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Cost comparison chart */}
        <Card>
          <CardHeader title="Individual vs. Combined Transport Cost" subtitle="Estimated savings from consolidation" icon={<TrendingDown className="h-5 w-5" />} />
          <CardBody>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={costComparison} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke={COLORS.axis} />
                <YAxis tick={{ fontSize: 12 }} stroke={COLORS.axis} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="individual" name="Individual" fill={COLORS.mauve} radius={[4, 4, 0, 0]} />
                <Bar dataKey="combined" name="Combined" fill={COLORS.terracotta} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        {/* Capacity utilization */}
        <Card>
          <CardHeader title="Truck Capacity Utilization" subtitle="Loaded vs. total capacity" icon={<TruckIcon className="h-5 w-5" />} />
          <CardBody>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={capacityUtilization} layout="vertical" barSize={16}>
                <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12 }} stroke={COLORS.axis} unit="%" />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} stroke={COLORS.axis} width={80} />
                <Tooltip formatter={(v: number) => `${v}%`} />
                <Bar dataKey="utilization" name="Utilization" radius={[0, 4, 4, 0]}>
                  {capacityUtilization.map((entry, idx) => (
                    <Cell key={idx} fill={utilizationColor(entry.utilization)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recommended combinations */}
        <Card>
          <CardHeader
            title="Recommended Load Combinations"
            subtitle="Consolidation groups ready for review"
            icon={<Layers className="h-5 w-5" />}
            action={<Link to="/admin/combine" className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700">View all <ArrowRight className="h-3.5 w-3.5" /></Link>}
          />
          <CardBody className="space-y-3">
            {recommendedCombinations.map((g) => (
              <div key={g.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-navy-800">{g.id}</span>
                    <Badge tone={statusTone(g.safetyStatus)}>{g.safetyStatus}</Badge>
                  </div>
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><MapPin className="h-3 w-3" /> {g.destination} · {g.shipmentCount} shipments · {g.totalWeightKg} kg</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-success-600">{formatCurrency(g.potentialSavings)}</p>
                  <p className="text-xs text-slate-400">est. savings</p>
                </div>
              </div>
            ))}
          </CardBody>
        </Card>

        {/* Recent matches */}
        <Card>
          <CardHeader title="Recent Truck Matches" subtitle="Latest assignments" icon={<TruckIcon className="h-5 w-5" />} />
          <CardBody className="space-y-3">
            {recentMatches.map((m, i) => (
              <div key={i} className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-50 text-navy-700"><TruckIcon className="h-4 w-4" /></div>
                  <div>
                    <p className="text-sm font-medium text-navy-800">{m.truckId} → {m.groupId}</p>
                    <p className="text-xs text-slate-500">{m.destination}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-success-600">{m.score}%</p>
                  <p className="text-xs text-slate-400">{formatDateTime(m.assignedAt)}</p>
                </div>
              </div>
            ))}
            <div className="flex justify-center pt-2">
              <ResponsiveContainer width="100%" height={120}>
                <PieChart>
                  <Pie data={capacityUtilization.slice(0, 3)} dataKey="utilization" nameKey="name" cx="50%" cy="50%" innerRadius={28} outerRadius={48} paddingAngle={2}>
                    {capacityUtilization.slice(0, 3).map((_, idx) => <Cell key={idx} fill={PIE_COLORS[idx]} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
