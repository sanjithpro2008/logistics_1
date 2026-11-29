import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { formatDateTime, formatNumber, formatWeight } from '@/lib/format';
import type { CargoDetails } from '@/lib/portal';

/** Every field the merchant filled in when adding the cargo. */
export function CargoDetailsList({ cargo }: { cargo: CargoDetails }) {
  const rows: [string, string][] = [
    ['Business', cargo.businessName],
    ['Cargo', cargo.cargoName],
    ['Category', cargo.category],
    ['Weight', formatWeight(cargo.weightKg)],
    ['Volume', `${formatNumber(cargo.volumeM3)} m³`],
    ['Pickup from', cargo.pickupLocation],
    ['Deliver to', cargo.destination],
    ['Pickup date', formatDateTime(cargo.pickupAt)],
    ['Deliver by', formatDateTime(cargo.deliveryDeadline)],
    ['Handling', cargo.handling || '—'],
    ['Temperature', cargo.temperatureRequirements || 'No special temperature'],
    ['Packaging', cargo.packaging || '—'],
    ['Dangerous goods', cargo.hazardous ? `Yes · ${cargo.unNumber || 'UN number not given'} · class ${cargo.hazardClass || '—'}` : 'No'],
  ];
  return (
    <dl className="grid grid-cols-1 gap-x-8 gap-y-1.5 text-sm sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-3 border-t border-slate-100 pt-1.5">
          <dt className="text-slate-500">{label}</dt>
          <dd className="text-right font-medium text-navy-800">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Pop-up with the full cargo details and room for actions (e.g. a bid form). */
export function CargoDetailsModal({
  title,
  subtitle,
  cargo,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  cargo: CargoDetails;
  onClose: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl animate-fade-in scroll-thin" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-navy-900">{title}</h2>
            {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-4 px-5 py-4">
          <CargoDetailsList cargo={cargo} />
          {children}
        </div>
      </div>
    </div>
  );
}
