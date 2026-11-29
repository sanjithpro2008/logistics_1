import { useMemo, useState } from 'react';
import { Package, Plus, Search, Sparkles, X } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { generateSimulation, getShipments } from '@/api/service';
import { Card, CardBody, CardHeader } from '@/components/Card';
import { Badge, statusTone } from '@/components/Badge';
import { Button } from '@/components/Button';
import { LoadingState, ErrorState, EmptyState } from '@/components/States';
import { PageHeader, MockBanner } from '@/components/PageHeader';
import { AddCargoForm } from '@/components/AddCargoForm';
import { formatDateTime, formatNumber, formatWeight } from '@/lib/format';
import type { CargoCategory, Shipment, ShipmentStatus } from '@/types';

const CATEGORIES: CargoCategory[] = ['General', 'Refrigerated', 'Hazardous', 'Fragile', 'Oversized', 'Liquids', 'Electronics', 'Food'];
const STATUSES: ShipmentStatus[] = ['Pending', 'Safety Review', 'Approved', 'Consolidated', 'Assigned', 'In Transit', 'Delivered'];

/** Admin list of every shipment request, with search, filters and an Add cargo pop-up. (Merchants use the Add cargo page.) */
export function AvailableLoads() {
  const { data: shipments, loading, error, refetch } = useAsync(getShipments);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ShipmentStatus | 'All'>('All');
  const [categoryFilter, setCategoryFilter] = useState<CargoCategory | 'All'>('All');
  const [showForm, setShowForm] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!shipments) return [];
    return shipments.filter((s) => {
      const q = query.toLowerCase();
      const matchesQuery =
        s.id.toLowerCase().includes(q) ||
        s.businessName.toLowerCase().includes(q) ||
        s.cargoName.toLowerCase().includes(q) ||
        s.destination.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'All' || s.status === statusFilter;
      const matchesCategory = categoryFilter === 'All' || s.category === categoryFilter;
      return matchesQuery && matchesStatus && matchesCategory;
    });
  }, [shipments, query, statusFilter, categoryFilter]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      await generateSimulation(5);
      setToast('5 sample shipment requests generated.');
      refetch();
      setTimeout(() => setToast(null), 3000);
    } catch {
      setToast('Failed to generate sample shipments.');
    } finally {
      setGenerating(false);
    }
  };

  if (loading) return <LoadingState label="Loading shipments…" />;
  if (error || !shipments) return <ErrorState message={error ?? 'No data'} onRetry={refetch} />;

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Cargo"
        description="Search, filter and manage cargo requests."
        icon={<Package className="h-5 w-5" />}
        actions={
          <div className="flex items-center gap-2">
            <MockBanner />
            <Button variant="ghost" onClick={handleGenerate} loading={generating}>
              <Sparkles className="h-4 w-4" /> Generate samples
            </Button>
            <Button onClick={() => setShowForm(true)}>
              <Plus className="h-4 w-4" /> Add cargo
            </Button>
          </div>
        }
      />

      {/* Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by ID, business, cargo or destination…"
            className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-navy-800 placeholder-slate-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as CargoCategory | 'All')}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-navy-800 focus:border-brand-400 focus:outline-none"
        >
          <option value="All">All categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ShipmentStatus | 'All')}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-navy-800 focus:border-brand-400 focus:outline-none"
        >
          <option value="All">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Table */}
      <Card>
        <CardHeader title={`Cargo (${filtered.length})`} subtitle="All cargo requests" />
        <CardBody className="p-0">
          {filtered.length === 0 ? (
            <EmptyState message="No cargo found." />
          ) : (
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
                    <th className="px-4 py-3 font-medium">Deadline</th>
                    <th className="px-4 py-3 font-medium">Urgency</th>
                    <th className="px-4 py-3 font-medium">Hazmat</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="font-medium text-navy-800">{s.cargoName}</div>
                        <div className="text-xs text-slate-400">{s.id}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{s.businessName}</td>
                      <td className="px-4 py-3"><Badge tone="slate">{s.category}</Badge></td>
                      <td className="px-4 py-3 text-slate-600">{formatWeight(s.weightKg)}</td>
                      <td className="px-4 py-3 text-slate-600">{formatNumber(s.volumeM3)} m³</td>
                      <td className="px-4 py-3 text-xs text-slate-600">{s.pickupLocation} → {s.destination}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">{formatDateTime(s.deliveryDeadline)}</td>
                      <td className="px-4 py-3">{s.urgency ? <Badge tone={s.urgency === 'Critical' ? 'red' : s.urgency === 'High' ? 'amber' : 'slate'}>{s.urgency}</Badge> : '—'}</td>
                      <td className="px-4 py-3">{s.hazardous ? <Badge tone="red">Yes</Badge> : <Badge tone="slate">No</Badge>}</td>
                      <td className="px-4 py-3"><Badge tone={statusTone(s.status)}>{s.status}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Add cargo pop-up */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy-950/50 p-4">
          <div className="mt-8 w-full max-w-2xl rounded-2xl bg-white shadow-xl animate-fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-navy-900">Add cargo</h2>
                <p className="text-sm text-slate-500">Add cargo so a driver or transporter can carry it.</p>
              </div>
              <button onClick={() => setShowForm(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            <AddCargoForm
              className="max-h-[70vh] overflow-y-auto px-6 py-5 scroll-thin"
              onCancel={() => setShowForm(false)}
              onCreated={() => {
                setShowForm(false);
                setToast('Cargo added');
                refetch();
                setTimeout(() => setToast(null), 3000);
              }}
            />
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

// Re-export type for form alignment
export type { Shipment };
