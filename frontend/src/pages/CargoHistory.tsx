import { useState } from 'react';
import { History } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { getShipments } from '@/api/service';
import { Card, CardBody, CardHeader } from '@/components/Card';
import { Button } from '@/components/Button';
import { RouteMap } from '@/components/DealCard';
import { Badge } from '@/components/Badge';
import { EmptyState } from '@/components/States';
import { PageHeader } from '@/components/PageHeader';
import { formatCurrency, formatWeight } from '@/lib/format';
import { isActive, isDone, routeProgress, useDeals, type Deal } from '@/lib/portal';
import { profileBusinessName } from '@/lib/profile';

type Group = 'Waiting' | 'In progress' | 'Completed' | 'Rejected';
type Row = { key: string; route: string; goods: string; weightKg: number; truck: string; price: number | null; group: Group; deal?: Deal };

const GROUPS: Group[] = ['Waiting', 'In progress', 'Completed', 'Rejected'];
const tone = { Waiting: 'amber', 'In progress': 'blue', Completed: 'green', Rejected: 'red' } as const;
const inputCls =
  'rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-navy-800 focus:border-brand-400 focus:outline-none';

export function CargoHistory() {
  const deals = useDeals();
  const { data: shipments, error } = useAsync(getShipments);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Group | 'All'>('All');
  const [selKey, setSelKey] = useState<string | null>(null);
  const business = profileBusinessName().trim().toLowerCase();

  const dealRows: Row[] = deals.map((d) => ({
    key: d.id,
    route: `${d.from} → ${d.to}`,
    goods: d.goods,
    weightKg: d.weightKg,
    truck: d.truckId,
    price: d.price,
    deal: d,
    group: isDone(d) ? 'Completed' : isActive(d) ? 'In progress' : d.status === 'rejected' || d.status === 'cancelled' ? 'Rejected' : 'Waiting',
  }));

  const shipmentRows: Row[] = (shipments ?? [])
    .filter((s) => business !== '' && s.businessName.trim().toLowerCase() === business)
    .map((s) => {
      const status: string = s.status;
      return {
        key: s.id,
        route: `${s.pickupLocation} → ${s.destination}`,
        goods: `${s.cargoName} (${s.category})`,
        weightKg: s.weightKg,
        truck: '—',
        price: null,
        group:
          status === 'Delivered' ? 'Completed'
          : status === 'Cancelled' ? 'Rejected'
          : status === 'Assigned' || status === 'In Transit' ? 'In progress'
          : 'Waiting',
      };
    });

  const q = query.toLowerCase();
  const rows = [...dealRows, ...shipmentRows].filter(
    (r) => (filter === 'All' || r.group === filter) && `${r.key} ${r.route} ${r.goods} ${r.truck}`.toLowerCase().includes(q),
  );

  const sel = selKey ? rows.find((r) => r.key === selKey) : undefined;

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Cargo History"
        description="Every cargo you asked a driver or transporter to carry, and whether it is waiting or completed. Loads posted under your business name are included."
        icon={<History className="h-5 w-5" />}
      />

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">Posted loads could not be loaded: {error}</p>}

      <div className="flex flex-col gap-3 sm:flex-row">
        <input className={`${inputCls} flex-1`} placeholder="Search cargo…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select className={inputCls} value={filter} onChange={(e) => setFilter(e.target.value as Group | 'All')}>
          <option value="All">All</option>
          {GROUPS.map((g) => <option key={g}>{g}</option>)}
        </select>
      </div>

      <Card>
        <CardBody className="p-0">
          {rows.length === 0 ? (
            <EmptyState message="No cargo found." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    {['Reference', 'Route', 'Goods', 'Weight', 'Truck no.', 'Price', 'Status', ''].map((h) => (
                      <th key={h} className="px-4 py-3 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((r) => (
                    <tr key={r.key} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-xs text-slate-400">{r.key}</td>
                      <td className="px-4 py-3 font-medium text-navy-800">{r.route}</td>
                      <td className="px-4 py-3 text-slate-600">{r.goods}</td>
                      <td className="px-4 py-3 text-slate-600">{formatWeight(r.weightKg)}</td>
                      <td className="px-4 py-3 text-slate-600">{r.truck}</td>
                      <td className="px-4 py-3 text-slate-600">{r.price === null ? '—' : formatCurrency(r.price)}</td>
                      <td className="px-4 py-3"><Badge tone={tone[r.group]}>{r.group}</Badge></td>
                      <td className="px-4 py-3">
                        <Button variant="ghost" onClick={() => setSelKey(selKey === r.key ? null : r.key)}>{selKey === r.key ? 'Hide' : 'View details'}</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      {sel && (
        <Card>
          <CardHeader
            title={`Details · ${sel.route}`}
            subtitle={sel.key}
            action={<Badge tone={tone[sel.group]}>{sel.group}</Badge>}
          />
          <CardBody className="space-y-4">
            <div className="grid grid-cols-1 gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
              {([
                ['Goods', sel.goods],
                ['Weight', formatWeight(sel.weightKg)],
                ['Truck no.', sel.truck],
                ['Price', sel.price === null ? '—' : formatCurrency(sel.price)],
                ...(sel.deal ? [
                  ['Driver', sel.deal.driver || 'Not named yet'],
                  ['Driver phone', sel.deal.driverPhone || '—'],
                ] : []),
              ] as [string, string][]).map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3 border-t border-slate-100 pt-1.5">
                  <span className="text-slate-500">{label}</span>
                  <span className="text-right font-medium text-navy-800">{value}</span>
                </div>
              ))}
            </div>
            {sel.deal?.status === 'confirmed' ? (
              <RouteMap from={sel.deal.from} to={sel.deal.to} progress={routeProgress(sel.deal)} />
            ) : (
              <p className="text-sm text-slate-500">The map appears only after the driver and you both accept.</p>
            )}
          </CardBody>
        </Card>
      )}
    </div>
  );
}
