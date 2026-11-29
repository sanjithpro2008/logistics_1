import { useState } from 'react';
import { AlertCircle, Plus } from 'lucide-react';
import { createShipment } from '@/api/service';
import { Button } from '@/components/Button';
import { CITY_NAMES, cityGeo } from '@/lib/constants';
import { cn } from '@/lib/format';
import type { CargoDetails } from '@/lib/portal';
import type { CargoCategory, Shipment } from '@/types';

const CATEGORIES: CargoCategory[] = ['General', 'Refrigerated', 'Hazardous', 'Fragile', 'Oversized', 'Liquids', 'Electronics', 'Food'];

type FormState = {
  businessName: string;
  cargoName: string;
  category: CargoCategory;
  weightKg: string;
  volumeM3: string;
  pickupLocation: string;
  destination: string;
  pickupAt: string;
  deliveryDeadline: string;
  handling: string;
  temperatureRequirements: string;
  hazardous: boolean;
  unNumber: string;
  hazardClass: string;
  packaging: string;
};

const emptyForm: FormState = {
  businessName: '',
  cargoName: '',
  category: 'General',
  weightKg: '',
  volumeM3: '',
  pickupLocation: '',
  destination: '',
  pickupAt: '',
  deliveryDeadline: '',
  handling: '',
  temperatureRequirements: '',
  hazardous: false,
  unNumber: '',
  hazardClass: '',
  packaging: '',
};

const inputCls =
  'w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-navy-800 placeholder-slate-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100 disabled:bg-slate-50 disabled:text-slate-400';

/** Turns the form into numbers and trimmed text (what is saved or sent). */
function toCargoDetails(form: FormState): CargoDetails {
  return {
    businessName: form.businessName.trim(),
    cargoName: form.cargoName.trim(),
    category: form.category,
    weightKg: Number(form.weightKg),
    volumeM3: Number(form.volumeM3),
    pickupLocation: form.pickupLocation,
    destination: form.destination,
    pickupAt: form.pickupAt,
    deliveryDeadline: form.deliveryDeadline,
    handling: form.handling.trim(),
    temperatureRequirements: form.temperatureRequirements.trim() || undefined,
    hazardous: form.hazardous,
    unNumber: form.unNumber.trim() || undefined,
    hazardClass: form.hazardClass.trim() || undefined,
    packaging: form.packaging.trim(),
  };
}

/**
 * The "Add cargo" form, shared by the merchant Add cargo and Combine loads pages and the admin Loads pop-up.
 * By default it creates a backend shipment; pass `onSubmitDetails` to do something else with the details.
 */
export function AddCargoForm({
  defaultBusinessName = '',
  onCreated,
  onCancel,
  onSubmitDetails,
  onValuesChange,
  submitLabel = 'Add cargo',
  extra,
  className,
}: {
  defaultBusinessName?: string;
  onCreated: (shipment?: Shipment) => void;
  onCancel?: () => void;
  onSubmitDetails?: (details: CargoDetails) => void | Promise<void>;
  /** Called on every change, e.g. to show a live cost estimate. */
  onValuesChange?: (details: CargoDetails) => void;
  submitLabel?: string;
  /** Shown just above the submit button. */
  extra?: React.ReactNode;
  className?: string;
}) {
  const [form, setFormState] = useState<FormState>({ ...emptyForm, businessName: defaultBusinessName });
  const setForm = (next: FormState) => {
    setFormState(next);
    onValuesChange?.(toCargoDetails(next));
  };
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!form.businessName.trim()) errs.businessName = 'Business name is required';
    if (!form.cargoName.trim()) errs.cargoName = 'Cargo name is required';
    const w = Number(form.weightKg);
    if (!form.weightKg || Number.isNaN(w) || w <= 0) errs.weightKg = 'Enter a valid weight in kg';
    if (w > 30000) errs.weightKg = 'Weight exceeds typical truck capacity (30,000 kg)';
    const v = Number(form.volumeM3);
    if (!form.volumeM3 || Number.isNaN(v) || v <= 0) errs.volumeM3 = 'Enter a valid volume in m³';
    if (!form.pickupLocation.trim()) errs.pickupLocation = 'Pickup location is required';
    if (!form.destination.trim()) errs.destination = 'Destination is required';
    else if (form.destination === form.pickupLocation) errs.destination = 'Destination must be different from pickup';
    if (!form.pickupAt) errs.pickupAt = 'Pickup date/time is required';
    if (!form.deliveryDeadline) errs.deliveryDeadline = 'Delivery deadline is required';
    if (form.pickupAt && form.deliveryDeadline && new Date(form.deliveryDeadline) < new Date(form.pickupAt)) {
      errs.deliveryDeadline = 'Deadline must be after pickup time';
    }
    if (!form.handling.trim()) errs.handling = 'Handling requirements are required';
    if (form.hazardous) {
      if (!form.unNumber.trim()) errs.unNumber = 'UN number required for hazardous cargo';
      if (!form.hazardClass.trim()) errs.hazardClass = 'Hazard class required for hazardous cargo';
    }
    if (!form.packaging.trim()) errs.packaging = 'Packaging information is required';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      if (onSubmitDetails) {
        await onSubmitDetails(toCargoDetails(form));
        onCreated();
        return;
      }
      const created = await createShipment({
        businessName: form.businessName,
        cargoName: form.cargoName,
        category: form.category,
        weightKg: Number(form.weightKg),
        volumeM3: Number(form.volumeM3),
        pickupLocation: form.pickupLocation,
        pickupGeo: cityGeo(form.pickupLocation),
        destination: form.destination,
        destinationGeo: cityGeo(form.destination),
        pickupAt: form.pickupAt,
        deliveryDeadline: form.deliveryDeadline,
        handling: form.handling,
        temperatureRequirements: form.temperatureRequirements || undefined,
        hazardous: form.hazardous,
        unNumber: form.unNumber || undefined,
        hazardClass: form.hazardClass || undefined,
        packaging: form.packaging,
      });
      onCreated(created);
    } catch (err) {
      setSubmitError(err instanceof Error ? `Could not save the cargo: ${err.message}` : 'Could not save the cargo. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={cn('space-y-4', className)}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Business name" required error={formErrors.businessName}>
          <input className={inputCls} value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} />
        </Field>
        <Field label="Cargo name" required error={formErrors.cargoName}>
          <input className={inputCls} value={form.cargoName} onChange={(e) => setForm({ ...form, cargoName: e.target.value })} />
        </Field>
        <Field label="Cargo category" required>
          <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as CargoCategory })}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Hazardous?">
          <label className="flex items-center gap-2 pt-2">
            <input type="checkbox" checked={form.hazardous} onChange={(e) => setForm({ ...form, hazardous: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-brand-600" />
            <span className="text-sm text-slate-600">Mark as hazardous cargo</span>
          </label>
        </Field>
        <Field label="Weight (kg)" required error={formErrors.weightKg}>
          <input type="number" min="1" className={inputCls} value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: e.target.value })} />
        </Field>
        <Field label="Volume (m³)" required error={formErrors.volumeM3}>
          <input type="number" min="0.1" step="0.1" className={inputCls} value={form.volumeM3} onChange={(e) => setForm({ ...form, volumeM3: e.target.value })} />
        </Field>
        <Field label="Pickup location" required error={formErrors.pickupLocation}>
          <select className={inputCls} value={form.pickupLocation} onChange={(e) => setForm({ ...form, pickupLocation: e.target.value })}>
            <option value="">Select a city</option>
            {CITY_NAMES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Destination" required error={formErrors.destination}>
          <select className={inputCls} value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })}>
            <option value="">Select a city</option>
            {CITY_NAMES.filter((c) => c !== form.pickupLocation).map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Pickup date" required error={formErrors.pickupAt}>
          <input type="datetime-local" className={inputCls} value={form.pickupAt} onChange={(e) => setForm({ ...form, pickupAt: e.target.value })} />
        </Field>
        <Field label="Deliver by" required error={formErrors.deliveryDeadline}>
          <input type="datetime-local" className={inputCls} value={form.deliveryDeadline} onChange={(e) => setForm({ ...form, deliveryDeadline: e.target.value })} />
        </Field>
        <Field label="Handling requirements" required error={formErrors.handling}>
          <input className={inputCls} value={form.handling} onChange={(e) => setForm({ ...form, handling: e.target.value })} placeholder="e.g. Keep dry, stack max 3 high" />
        </Field>
        <Field label="Temperature requirements">
          <input className={inputCls} value={form.temperatureRequirements} onChange={(e) => setForm({ ...form, temperatureRequirements: e.target.value })} placeholder="e.g. -18°C frozen (if applicable)" />
        </Field>
        <Field label="UN number" error={formErrors.unNumber}>
          <input className={inputCls} value={form.unNumber} onChange={(e) => setForm({ ...form, unNumber: e.target.value })} placeholder="e.g. UN1090" disabled={!form.hazardous} />
        </Field>
        <Field label="Hazard class" error={formErrors.hazardClass}>
          <input className={inputCls} value={form.hazardClass} onChange={(e) => setForm({ ...form, hazardClass: e.target.value })} placeholder="e.g. 3" disabled={!form.hazardous} />
        </Field>
        <Field label="Packaging information" required error={formErrors.packaging}>
          <input className={inputCls} value={form.packaging} onChange={(e) => setForm({ ...form, packaging: e.target.value })} placeholder="e.g. Pallets, stretch-wrapped" />
        </Field>
      </div>

      {extra}

      {submitError && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-inset ring-red-200">{submitError}</p>}

      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
        {onCancel && <Button variant="ghost" type="button" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" loading={submitting}><Plus className="h-4 w-4" /> {submitLabel}</Button>
      </div>
    </form>
  );
}

function Field({ label, required, error, children }: { label: string; required?: boolean; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-slate-600">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
      {error && (
        <p className="mt-1 flex items-center gap-1 text-xs text-red-600">
          <AlertCircle className="h-3 w-3" /> {error}
        </p>
      )}
    </div>
  );
}
