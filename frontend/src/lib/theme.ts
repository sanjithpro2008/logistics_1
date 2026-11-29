// Raw colour values for charts and maps, which cannot use Tailwind class names.
// Keep in step with the scales in tailwind.config.js.
export const COLORS = {
  navy: '#1f2142',
  terracotta: '#b0572f',
  orange: '#d9702f',
  gold: '#d9a945',
  plum: '#96506f',
  blue: '#546da6',
  teal: '#4f93a0',
  sage: '#4b8a6b',
  sageDark: '#2f5b47',
  red: '#bd4658',
  mauve: '#b8adbd', // "before" bars in comparisons
  grid: '#e7e0e2',
  axis: '#a39aa8',
  muted: '#6f6880',
} as const;

export const PIE_COLORS: string[] = [COLORS.terracotta, COLORS.blue, COLORS.gold, COLORS.plum, COLORS.sage, COLORS.mauve];

/** Truck capacity bars: nearly full, healthy, under-used. */
export const utilizationColor = (pct: number): string =>
  pct > 80 ? COLORS.red : pct > 50 ? COLORS.sage : COLORS.gold;
