import type { ReactNode } from 'react';
import { BannerScene } from '@/components/Scenery';

export function PageHeader({
  title,
  description,
  actions,
  icon,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="relative overflow-hidden rounded-3xl text-white shadow-card-hover">
      <BannerScene />
      <div className="relative flex flex-col gap-4 px-5 pb-12 pt-7 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="flex items-center gap-4">
          {icon && (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-amber-100 ring-1 ring-inset ring-white/30 backdrop-blur">
              {icon}
            </div>
          )}
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight drop-shadow sm:text-3xl">{title}</h1>
            {description && <p className="mt-1 max-w-xl text-sm text-orange-50 drop-shadow">{description}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

// The "simulated demo data" banner has been removed; kept as a no-op so existing imports keep working.
export function MockBanner() {
  return null;
}
