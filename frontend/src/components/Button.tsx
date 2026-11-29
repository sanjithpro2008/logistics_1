import type { ReactNode } from 'react';
import { cn } from '@/lib/format';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

const variants: Record<Variant, string> = {
  primary:
    'bg-brand-600 text-white hover:bg-brand-700 disabled:bg-brand-300 shadow-sm',
  secondary:
    'bg-navy-800 text-white hover:bg-navy-700 disabled:bg-navy-400 shadow-sm',
  ghost:
    'bg-white text-navy-700 ring-1 ring-inset ring-slate-200 hover:bg-slate-50 disabled:text-slate-400',
  danger:
    'bg-white text-red-700 ring-1 ring-inset ring-red-200 hover:bg-red-50 disabled:text-slate-400',
};

export function Button({
  variant = 'primary',
  className,
  children,
  loading,
  ...props
}: {
  variant?: Variant;
  loading?: boolean;
} & React.ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed',
        variants[variant],
        className,
      )}
      disabled={loading || props.disabled}
      {...props}
    >
      {children}
    </button>
  );
}
