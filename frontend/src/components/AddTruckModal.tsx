import { useState } from 'react';
import { X } from 'lucide-react';
import { createTruck } from '@/api/service';
import { Button } from '@/components/Button';
import { CITY_NAMES, TRUCK_TYPES } from '@/lib/constants';
import type { NewTruckInput, TruckStatus } from '@/types';

const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-navy-800 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100';

const STATUSES: TruckStatus[] = ['Available', 'Loading', 'In Transit', 'Returning'];

export function AddTruckModal({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const [form, setForm] = useState({
    truckType: 'LCV',
    locationName: 'Coimbatore',
    driver: '',
    registrationNumber: '',
    status: 'Available' as TruckStatus,
    loadedWeightKg: '',
    loadedVolumeM3: '',
    destination: 'Chennai',
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const type = TRUCK_TYPES.find((t) => t.name === form.truckType) ?? TRUCK_TYPES[1];
  const onTrip = form.status === 'In Transit' || form.status === 'Returning';
  const hasCargoFields = form.status !== 'Available';
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  const submit = async () => {
    const w = Number(form.loadedWeightKg || 0);
    const v = Number(form.loadedVolumeM3 || 0);
    if (hasCargoFields && (w < 0 || v < 0)) return setError('Cargo weight and volume cannot be negative.');
    if (w > type.maxWeightKg) return setError(`${type.name} carries at most ${type.maxWeightKg} kg.`);
    if (v > type.maxVolumeM3) return setError(`${type.name} carries at most ${type.maxVolumeM3} m³.`);
    if (onTrip && form.destination === form.locationName) return setError('Destination must be different from the current city.');

    const payload: NewTruckInput = {
      truckType: form.truckType,
      locationName: form.locationName,
      driver: form.driver.trim() || undefined,
      registrationNumber: form.registrationNumber.trim() || undefined,
      status: form.status,
    };
    if (hasCargoFields) {
      payload.loadedWeightKg = w;
      payload.loadedVolumeM3 = v;
    }
    if (onTrip) {
      payload.destination = form.destination;
      payload.returnDestination = form.status === 'Returning' ? form.destination : form.locationName;
    }
    setSaving(true);
    setError(null);
    try {
      const t = await createTruck(payload);
      onCreated(t.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add the truck.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/50 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="text-base font-semibold text-navy-800">Add a truck</h3>
          <button onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-100" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="grid grid-cols-1 gap-4 px-5 py-4 sm:grid-cols-2">
          <label className="text-xs font-medium text-slate-600">
            Truck type
            <select className={inputCls} value={form.truckType} onChange={(e) => set({ truckType: e.target.value })}>
              {TRUCK_TYPES.map((t) => <option key={t.name}>{t.name}</option>)}
            </select>
            <span className="mt-1 block font-normal text-slate-400">Up to {type.maxWeightKg.toLocaleString('en-IN')} kg · {type.maxVolumeM3} m³</span>
          </label>
          <label className="text-xs font-medium text-slate-600">
            Currently in
            <select className={inputCls} value={form.locationName} onChange={(e) => set({ locationName: e.target.value })}>
              {CITY_NAMES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="text-xs font-medium text-slate-600">
            Driver name
            <input className={inputCls} value={form.driver} onChange={(e) => set({ driver: e.target.value })} placeholder="e.g. Ravi Kumar" maxLength={60} />
          </label>
          <label className="text-xs font-medium text-slate-600">
            Registration number
            <input className={inputCls} value={form.registrationNumber} onChange={(e) => set({ registrationNumber: e.target.value })} placeholder="e.g. TN 38 AB 1234" maxLength={20} />
          </label>
          <label className="text-xs font-medium text-slate-600">
            What is it doing now?
            <select className={inputCls} value={form.status} onChange={(e) => set({ status: e.target.value as TruckStatus })}>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          {onTrip && (
            <label className="text-xs font-medium text-slate-600">
              {form.status === 'Returning' ? 'Returning to' : 'Heading to'}
              <select className={inputCls} value={form.destination} onChange={(e) => set({ destination: e.target.value })}>
                {CITY_NAMES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
          )}
          {hasCargoFields && (
            <>
              <label className="text-xs font-medium text-slate-600">
                Cargo on board (kg)
                <input type="number" min={0} className={inputCls} value={form.loadedWeightKg} onChange={(e) => set({ loadedWeightKg: e.target.value })} placeholder="0 = empty" />
              </label>
              <label className="text-xs font-medium text-slate-600">
                Cargo on board (m³)
                <input type="number" min={0} className={inputCls} value={form.loadedVolumeM3} onChange={(e) => set({ loadedVolumeM3: e.target.value })} placeholder="0 = empty" />
              </label>
            </>
          )}
        </div>
        {error && <p className="mx-5 mb-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-3">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} loading={saving}>{saving ? 'Adding…' : 'Add truck'}</Button>
        </div>
      </div>
    </div>
  );
}
