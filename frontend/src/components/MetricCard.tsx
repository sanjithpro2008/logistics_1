import type { ReactNode } from 'react';
import { cn } from '@/lib/format';

const tones = {
  navy: { top: 'border-t-[#3b2a5a]', wash: 'to-[#f1edf6]', chip: 'bg-[#3b2a5a]' },
  green: { top: 'border-t-[#4b8a6b]', wash: 'to-[#edf5f0]', chip: 'bg-[#4b8a6b]' },
  amber: { top: 'border-t-[#d9a945]', wash: 'to-[#fcf4e1]', chip: 'bg-[#b9852c]' },
  red: { top: 'border-t-[#bd4658]', wash: 'to-[#fbecee]', chip: 'bg-[#bd4658]' },
  blue: { top: 'border-t-[#546da6]', wash: 'to-[#ecf0f8]', chip: 'bg-[#546da6]' },
};

export function MetricCard({
  label,
  value,
  icon,
  delta,
  tone = 'navy',
}: {
  label: string;
  value: string;
  icon: ReactNode;
  delta?: string;
  tone?: keyof typeof tones;
}) {
  const t = tones[tone];
  return (
    <div
      className={cn(
        'rounded-2xl border border-t-[5px] border-[#e8d9d8] bg-gradient-to-br from-white p-4 shadow-card transition duration-200 hover:-translate-y-1 hover:shadow-card-hover',
        t.top,
        t.wash,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
        <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm', t.chip)}>{icon}</div>
      </div>
      <p className="mt-3 text-3xl font-extrabold text-navy-900">{value}</p>
      {delta && <p className="mt-1 text-xs text-slate-500">{delta}</p>}
    </div>
  );
}
