import { useState } from 'react';
import { Truck as TruckIcon, UserRound } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { createTruck, getFleetLive } from '@/api/service';
import { Card, CardBody, CardHeader } from '@/components/Card';
import { Button } from '@/components/Button';
import { LoadingState, ErrorState } from '@/components/States';
import { PageHeader } from '@/components/PageHeader';
import { CITY_NAMES, TRUCK_TYPES } from '@/lib/constants';
import { phaseStyle, spaceText } from '@/lib/fleet';
import { formatWeight } from '@/lib/format';
import { saveTransporter, useTransporter, type TransporterProfile } from '@/lib/portal';

const inputCls =
  'mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-navy-800 placeholder-slate-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100';

const PLATE = /^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{4})$/;
const normalizePlate = (s: string): string => s.toUpperCase().replace(/[\s-]/g, '');
/** TN38AB1234 -> TN 38 AB 1234, or null if it is not a full Indian number plate. */
function formatPlate(s: string): string | null {
  const m = normalizePlate(s).match(PLATE);
  return m ? m.slice(1).filter(Boolean).join(' ') : null;
}

/** Smallest truck class that carries the weight (refrigerated bodies use the Reefer class). */
function truckTypeFor(weightKg: number, reefer: boolean): string | null {
  const fits = TRUCK_TYPES.filter((t) => (t.name === 'Reefer Truck') === reefer && weightKg <= t.maxWeightKg);
  return fits.sort((a, b) => a.maxWeightKg - b.maxWeightKg)[0]?.name ?? null;
}

type Form = {
  name: string;
  phone: string;
  address: string;
  licence: string;
  plate: string;
  company: string;
  model: string;
  maxWeightKg: string;
  capacityM3: string;
  reefer: boolean;
  city: string;
};

const toForm = (p: TransporterProfile | null): Form => ({
  name: p?.name ?? '',
  phone: p?.phone ?? '',
  address: p?.address ?? '',
  licence: p?.licence ?? '',
  plate: p?.plate ?? '',
  company: p?.company ?? '',
  model: p?.model ?? '',
  maxWeightKg: p?.maxWeightKg ? String(p.maxWeightKg) : '',
  capacityM3: p?.capacityM3 ? String(p.capacityM3) : '',
  reefer: p?.reefer ?? false,
  city: p?.city ?? 'Coimbatore',
});

/** Driver details and truck details in one place. Saving puts the truck into the live fleet. */
export function TransporterTruck() {
  const { data, loading, error, refetch } = useAsync(getFleetLive);
  const current = useTransporter();
  const [form, setForm] = useState<Form>(() => toForm(current));
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));

  if (loading && !data) return <LoadingState label="Loading your profile…" />;
  if (error || !data) return <ErrorState message={error ?? 'No data'} onRetry={refetch} />;

  const truck = current ? data.trucks.find((t) => t.id === current.truckId) : undefined;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const fail = (text: string) => setMessage({ ok: false, text });

    const name = form.name.trim();
    const phone = form.phone.trim();
    const address = form.address.trim();
    const licence = form.licence.trim();
    const company = form.company.trim();
    const model = form.model.trim();
    const weight = Number(form.maxWeightKg);
    const capacity = Number(form.capacityM3);
    const plate = formatPlate(form.plate);

    if (name.length < 2) return fail('Enter your full name.');
    if (!/^\d{10}$/.test(phone)) return fail('Enter a 10-digit phone number.');
    if (!address) return fail('Enter your address.');
    if (!licence) return fail('Enter your driving licence number.');
    if (!plate) return fail('Type the full number plate, for example TN 38 AB 1234.');
    if (!company) return fail('Enter the company that made the vehicle, for example Tata or Ashok Leyland.');
    if (!model) return fail('Enter the vehicle model.');
    if (!form.maxWeightKg || Number.isNaN(weight) || weight <= 0) return fail('Enter the weight your truck can carry, in kg.');
    if (!form.capacityM3 || Number.isNaN(capacity) || capacity <= 0) return fail('Enter the load space of your truck, in m³.');
    const truckType = truckTypeFor(weight, form.reefer);
    if (!truckType) {
      const top = TRUCK_TYPES.filter((t) => (t.name === 'Reefer Truck') === form.reefer).reduce((m, t) => Math.max(m, t.maxWeightKg), 0);
      return fail(`${form.reefer ? 'Refrigerated trucks' : 'Trucks'} carry up to ${formatWeight(top)} here. Enter a smaller weight.`);
    }

    setSaving(true);
    setMessage(null);
    try {
      // Reuse the fleet truck with this plate (this profile's own truck, or one added earlier); otherwise create it.
      const known = data.trucks.find((t) => t.registrationNumber && normalizePlate(t.registrationNumber) === normalizePlate(plate));
      let truckId = known?.id;
      let created = false;
      if (!truckId) {
        const t = await createTruck({
          truckType,
          locationName: form.city,
          driver: name,
          registrationNumber: plate,
          company,
          model,
          maxWeightKg: Math.round(weight),
          maxVolumeM3: capacity,
          status: 'Available',
        });
        truckId = t.id;
        created = true;
      }
      saveTransporter({
        ...(current ?? { available: true }),
        name,
        phone,
        address,
        licence,
        truckId,
        plate,
        company,
        model,
        maxWeightKg: Math.round(weight),
        capacityM3: capacity,
        reefer: form.reefer,
        city: form.city,
      });
      set({ plate });
      setMessage({
        ok: true,
        text: created
          ? 'Profile saved. Your truck now appears in Live fleet, and requests for it will reach you.'
          : 'Profile saved. Requests for your truck will reach you.',
      });
      refetch();
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Could not save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="My profile"
        description="Your driver details and your truck. We use them to list the requests and combine cargo that fit your truck."
        icon={<UserRound className="h-5 w-5" />}
      />

      {message && (
        <p className={`rounded-lg px-4 py-3 text-sm ring-1 ring-inset ${message.ok ? 'bg-success-50 text-success-700 ring-success-200' : 'bg-red-50 text-red-700 ring-red-200'}`}>
          {message.text}
        </p>
      )}

      <form onSubmit={save}>
        <Card>
          <CardHeader title="Driver details" subtitle="Merchants see these when you bid" icon={<UserRound className="h-5 w-5" />} />
          <CardBody className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="text-xs font-medium text-slate-600">
              Full name
              <input className={inputCls} value={form.name} onChange={(e) => set({ name: e.target.value })} />
            </label>
            <label className="text-xs font-medium text-slate-600">
              Phone number (10 digits)
              <input className={inputCls} inputMode="numeric" maxLength={10} value={form.phone} onChange={(e) => set({ phone: e.target.value })} />
            </label>
            <label className="text-xs font-medium text-slate-600">
              Address
              <input className={inputCls} value={form.address} onChange={(e) => set({ address: e.target.value })} />
            </label>
            <label className="text-xs font-medium text-slate-600">
              Driving licence number
              <input className={inputCls} value={form.licence} onChange={(e) => set({ licence: e.target.value })} />
            </label>
          </CardBody>
        </Card>

        <Card className="mt-6">
          <CardHeader title="Truck details" subtitle="Requests are sorted by how well they fit this truck" icon={<TruckIcon className="h-5 w-5" />} />
          <CardBody className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="text-xs font-medium text-slate-600">
              Vehicle number plate
              <input
                className={`${inputCls} uppercase`}
                value={form.plate}
                onChange={(e) => set({ plate: e.target.value })}
                placeholder="e.g. TN 38 AB 1234"
                maxLength={16}
                autoCapitalize="characters"
              />
            </label>
            <label className="text-xs font-medium text-slate-600">
              Currently in
              <select className={inputCls} value={form.city} onChange={(e) => set({ city: e.target.value })}>
                {CITY_NAMES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label className="text-xs font-medium text-slate-600">
              Company of the vehicle
              <input className={inputCls} value={form.company} onChange={(e) => set({ company: e.target.value })} placeholder="e.g. Tata, Ashok Leyland, Mahindra" />
            </label>
            <label className="text-xs font-medium text-slate-600">
              Model
              <input className={inputCls} value={form.model} onChange={(e) => set({ model: e.target.value })} placeholder="e.g. Ace Gold, Dost, 1109" />
            </label>
            <label className="text-xs font-medium text-slate-600">
              Weight it can carry (kg)
              <input type="number" min={1} className={inputCls} value={form.maxWeightKg} onChange={(e) => set({ maxWeightKg: e.target.value })} placeholder="e.g. 3500" />
            </label>
            <label className="text-xs font-medium text-slate-600">
              Capacity it can carry (m³)
              <input type="number" min={0.1} step="0.1" className={inputCls} value={form.capacityM3} onChange={(e) => set({ capacityM3: e.target.value })} placeholder="e.g. 18" />
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-600 sm:col-span-2">
              <input type="checkbox" checked={form.reefer} onChange={(e) => set({ reefer: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-brand-600" />
              My truck has a refrigerated body (for food and cold cargo)
            </label>
            <div className="sm:col-span-2">
              <Button type="submit" loading={saving}>{saving ? 'Saving…' : 'Save profile'}</Button>
            </div>
          </CardBody>
        </Card>
      </form>

      {truck && current && (
        <Card>
          <CardHeader
            title={`${current.plate ?? truck.registrationNumber ?? truck.id}`}
            subtitle={`${[current.company, current.model].filter(Boolean).join(' ') || truck.truckType || 'Truck'} · ${truck.id}`}
            icon={<TruckIcon className="h-5 w-5" />}
          />
          <CardBody className="space-y-1 text-sm text-slate-600">
            <p>{truck.movementState ?? phaseStyle(truck).label} · in the live fleet</p>
            <p>{truck.locationName} → {truck.destination}</p>
            <p>
              Carries up to {formatWeight(current.maxWeightKg ?? truck.totalCapacityKg)}
              {current.capacityM3 ? ` · ${current.capacityM3} m³` : ''}
              {truck.spaceLeftKg !== undefined ? ` · ${spaceText(truck)}` : ''}
            </p>
          </CardBody>
        </Card>
      )}
      {current === null && !truck && (
        <p className="text-xs text-slate-400">Your truck is added to Live fleet as soon as you save.</p>
      )}
    </div>
  );
}
