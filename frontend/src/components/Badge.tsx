import type { ReactNode } from 'react';
import { cn } from '@/lib/format';

type Tone = 'green' | 'amber' | 'red' | 'blue' | 'slate' | 'purple';

const toneStyles: Record<Tone, string> = {
  green: 'bg-success-50 text-success-700 ring-success-200',
  amber: 'bg-amber-50 text-amber-700 ring-amber-200',
  red: 'bg-red-50 text-red-700 ring-red-200',
  blue: 'bg-blue-50 text-blue-700 ring-blue-200',
  slate: 'bg-slate-100 text-slate-600 ring-slate-200',
  purple: 'bg-purple-50 text-purple-700 ring-purple-200',
};

export function Badge({
  tone = 'slate',
  children,
  className,
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        toneStyles[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function statusTone(status: string): Tone {
  const s = status.toLowerCase();
  if (['approved', 'available', 'delivered', 'approved for further review'].includes(s)) return 'green';
  if (['conditional', 'loading', 'unloading', 'in transit', 'consolidated', 'assigned'].includes(s))
    return 'blue';
  if (['blocked', 'safety review', 'review required'].includes(s)) return 'amber';
  if (['returning', 'pending'].includes(s)) return 'slate';
  return 'slate';
}

export function severityTone(severity: 'High' | 'Medium' | 'Low'): Tone {
  if (severity === 'High') return 'red';
  if (severity === 'Medium') return 'amber';
  return 'slate';
}
