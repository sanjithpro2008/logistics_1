import { COLORS } from '@/lib/theme';
import type { Truck } from '@/types';

export type FleetView = 'all' | 'moving' | 'returning' | 'empty' | 'space' | 'parked';

export type PhaseStyle = {
  label: string;
  color: string;
  tone: 'green' | 'amber' | 'red' | 'blue' | 'slate' | 'purple';
};

/** One plain-language state + colour per truck, used by the map, the list and the legend. */
export function phaseStyle(t: Truck): PhaseStyle {
  const phase = t.phase ?? ({ Available: 'idle', Loading: 'loading', Unloading: 'unloading', 'In Transit': 'outbound', Returning: 'returning' } as const)[t.status];
  const loaded = t.hasCargo ?? t.loadedWeightKg > 0;
  switch (phase) {
    case 'outbound':
      return loaded ? { label: 'Moving with shipment', color: COLORS.blue, tone: 'blue' } : { label: 'Moving empty', color: COLORS.teal, tone: 'blue' };
    case 'returning':
      return loaded ? { label: 'Returning with shipment', color: COLORS.plum, tone: 'purple' } : { label: 'Returning empty (empty run)', color: COLORS.orange, tone: 'amber' };
    case 'loading':
      return { label: 'Loading', color: COLORS.gold, tone: 'amber' };
    case 'unloading':
      return { label: 'Unloading', color: COLORS.gold, tone: 'amber' };
    default:
      return { label: 'Parked - free', color: COLORS.sage, tone: 'green' };
  }
}

export const LEGEND: { label: string; color: string }[] = [
  { label: 'Moving with shipment', color: COLORS.blue },
  { label: 'Returning with shipment', color: COLORS.plum },
  { label: 'Returning empty (empty run)', color: COLORS.orange },
  { label: 'Parked - free', color: COLORS.sage },
  { label: 'Loading / unloading', color: COLORS.gold },
];

export function matchesView(t: Truck, view: FleetView): boolean {
  switch (view) {
    case 'moving': return t.phase === 'outbound';
    case 'returning': return t.phase === 'returning';
    case 'empty': return !!t.emptyRun;
    case 'space': return !!t.canTakeMoreLoad && t.phase !== 'idle';
    case 'parked': return t.phase === 'idle';
    default: return true;
  }
}

export const spaceText = (t: Truck): string =>
  t.spaceLeftKg === undefined ? '' : `${Math.round(t.spaceLeftKg).toLocaleString('en-IN')} kg free (${t.spaceLeftPct ?? 0}%)`;
