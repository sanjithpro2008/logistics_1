import type { ReactNode } from 'react';
import { cn } from '@/lib/format';

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-[#e8d9d8] bg-white shadow-card transition-shadow hover:shadow-card-hover',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
  icon,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-t-[15px] border-b border-[#eee0dc] bg-gradient-to-r from-[#fbf0e8] via-[#fdf9f8] to-[#f3ecf5] px-5 py-4">
      <div className="flex items-start gap-3">
        {icon && <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm">{icon}</div>}
        <div>
          <h3 className="text-sm font-semibold text-navy-800">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

export function CardBody({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('px-5 py-4', className)}>{children}</div>;
}
