import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Card, CardBody, CardHeader } from '@/components/Card';
import { Button } from '@/components/Button';
import { PageHeader } from '@/components/PageHeader';

type Goods = 'General' | 'Perishable' | 'Fragile' | 'Hazmat';
type Verdict = 'safe' | 'care' | 'check' | 'blocked';

const TYPES: Goods[] = ['General', 'Perishable', 'Fragile', 'Hazmat'];
const TYPE_INFO: Record<Goods, { label: string; icon: string; text: string }> = {
  General: { label: 'Normal', icon: '📦', text: 'Everyday goods that need no special care' },
  Perishable: { label: 'Spoils easily (food)', icon: '🥬', text: 'Food and things that go bad if hot or smelly' },
  Fragile: { label: 'Breakable', icon: '🥂', text: 'Things that break easily' },
  Hazmat: { label: 'Dangerous', icon: '☣️', text: 'Things that can burn, leak or explode' },
};

const ITEMS: [string, Goods, string][] = [
  ['Cloth and textiles', 'General', '👕'], ['Rice and grain bags', 'General', '🌾'], ['Cement', 'General', '🧱'],
  ['Steel pipes', 'General', '🔩'], ['Books and paper', 'General', '📚'], ['Furniture', 'General', '🪑'],
  ['Milk', 'Perishable', '🥛'], ['Vegetables', 'Perishable', '🥬'], ['Fruits', 'Perishable', '🍎'],
  ['Fish', 'Perishable', '🐟'], ['Meat', 'Perishable', '🥩'], ['Ice cream', 'Perishable', '🍦'],
  ['Glass sheets', 'Fragile', '🪟'], ['Television', 'Fragile', '📺'], ['Pottery', 'Fragile', '🏺'],
  ['Laptops', 'Fragile', '💻'], ['Light bulbs', 'Fragile', '💡'],
  ['Petrol', 'Hazmat', '⛽'], ['Gas cylinders', 'Hazmat', '🔥'], ['Paint thinner', 'Hazmat', '🎨'],
  ['Chemicals', 'Hazmat', '🧪'], ['Fireworks', 'Hazmat', '🎆'], ['Batteries', 'Hazmat', '🔋'],
];

const RULES: Record<string, [Verdict, string]> = {
  'General|General': ['safe', 'Same kind of goods.'],
  'General|Perishable': ['care', 'Keep them apart. Keep food away from smells and keep it cool.'],
  'General|Fragile': ['care', 'Load breakable items last and tie them down well.'],
  'General|Hazmat': ['check', 'An expert must check this first.'],
  'Perishable|Perishable': ['safe', 'Both need the same temperature.'],
  'Perishable|Fragile': ['safe', 'No known problem.'],
  'Perishable|Hazmat': ['blocked', 'Dangerous goods can spoil the food.'],
  'Fragile|Fragile': ['safe', 'No known problem.'],
  'Fragile|Hazmat': ['blocked', 'Breakable goods can break and dangerous goods can leak.'],
  'Hazmat|Hazmat': ['check', 'Rules are different for each kind, so a person must check.'],
};

const rule = (a: Goods, b: Goods): [Verdict, string] =>
  RULES[`${a}|${b}`] ?? RULES[`${b}|${a}`] ?? ['check', 'We are not sure, so we never say it is safe.'];

const VERDICTS: Record<Verdict, { icon: string; label: string; short: string; advice: string; cls: string }> = {
  safe: { icon: '✅', label: 'Safe together', short: 'Safe', advice: 'You can load these together.', cls: 'border-success-400 bg-success-50' },
  care: { icon: '⚠️', label: 'Safe with care', short: 'Care', advice: 'You can load these together if you follow the care step above.', cls: 'border-amber-400 bg-amber-50' },
  check: { icon: '🔍', label: 'Needs a person to check', short: 'Check', advice: 'Ask a person to check before you load these together.', cls: 'border-amber-400 bg-amber-50' },
  blocked: { icon: '⛔', label: 'Not allowed together', short: 'No', advice: 'Do not load these together. Use different trucks.', cls: 'border-red-400 bg-red-50' },
};

/** Matches a typed item name or goods type. Unknown text stays unknown (never guessed as safe). */
function find(text: string): { name: string; type: Goods; icon: string } | null {
  const x = text.trim().toLowerCase();
  if (!x) return null;
  const item = ITEMS.find(([n]) => n.toLowerCase() === x) ?? (x.length > 2 ? ITEMS.find(([n]) => n.toLowerCase().startsWith(x)) : undefined);
  if (item) return { name: item[0], type: item[1], icon: item[2] };
  const type = TYPES.find((t) => t.toLowerCase() === x || TYPE_INFO[t].label.toLowerCase() === x);
  return type ? { name: TYPE_INFO[type].label, type, icon: TYPE_INFO[type].icon } : null;
}

const inputCls =
  'min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-navy-800 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100';

export function GoodsChecker() {
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const a = find(first);
  const b = find(second);
  const unknown = first.trim() && !a ? first : second.trim() && !b ? second : '';

  const pick = (name: string) => {
    if (!first.trim()) setFirst(name);
    else if (!second.trim()) setSecond(name);
    else {
      setFirst(name);
      setSecond('');
    }
  };

  const result = a && b ? rule(a.type, b.type) : null;

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Safe to load together?"
        description="Search any two items to see if they can go in the same truck. This is a quick check only, not an official safety approval."
        icon={<ShieldCheck className="h-5 w-5" />}
      />

      <Card>
        <CardBody className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input list="goods-items" className={inputCls} placeholder="First item, e.g. Milk" value={first} onChange={(e) => setFirst(e.target.value)} />
            <span className="text-center font-bold text-slate-400">+</span>
            <input list="goods-items" className={inputCls} placeholder="Second item, e.g. Petrol" value={second} onChange={(e) => setSecond(e.target.value)} />
            <Button variant="ghost" onClick={() => { setFirst(''); setSecond(''); }}>Clear</Button>
          </div>
          <datalist id="goods-items">
            {ITEMS.map(([n]) => <option key={n} value={n} />)}
          </datalist>

          {a && b && result ? (
            <div className={`rounded-xl border-2 p-4 ${VERDICTS[result[0]].cls}`}>
              <p className="text-3xl">{a.icon} + {b.icon}</p>
              <p className="mt-2 text-lg font-bold text-navy-900">{VERDICTS[result[0]].icon} {VERDICTS[result[0]].label}</p>
              <p className="text-sm text-slate-500">{a.name} and {b.name}</p>
              <p className="mt-2 text-sm text-navy-800"><strong>Why:</strong> {result[1]}</p>
              <p className="text-sm text-navy-800">{VERDICTS[result[0]].advice}</p>
            </div>
          ) : unknown ? (
            <p className="rounded-xl border-2 border-amber-400 bg-amber-50 p-4 text-sm text-navy-800">
              ❓ We do not know &quot;{unknown}&quot;. Pick an item below or type a goods type. If you are not sure, ask a person to check.
            </p>
          ) : (
            <p className="text-sm text-slate-500">Type two items, or tap one item below and then a second one.</p>
          )}
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {TYPES.map((t) => (
          <Card key={t}>
            <CardHeader title={`${TYPE_INFO[t].icon} ${TYPE_INFO[t].label}`} subtitle={TYPE_INFO[t].text} />
            <CardBody className="flex flex-wrap gap-2">
              {ITEMS.filter((i) => i[1] === t).map(([n, , icon]) => (
                <button key={n} onClick={() => pick(n)} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm text-navy-800 hover:border-brand-500">
                  {icon} {n}
                </button>
              ))}
            </CardBody>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader title="All goods types at a glance" subtitle="Tap any box to see the reason." />
        <CardBody className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-separate border-spacing-1.5 text-sm">
            <thead>
              <tr>
                <th />
                {TYPES.map((t) => <th key={t} className="text-xs font-medium text-slate-500">{TYPE_INFO[t].icon}<br />{TYPE_INFO[t].label}</th>)}
              </tr>
            </thead>
            <tbody>
              {TYPES.map((row) => (
                <tr key={row}>
                  <th className="text-left text-xs font-medium text-slate-500">{TYPE_INFO[row].icon} {TYPE_INFO[row].label}</th>
                  {TYPES.map((col) => {
                    const v = VERDICTS[rule(row, col)[0]];
                    const on = !!a && !!b && ((a.type === row && b.type === col) || (a.type === col && b.type === row));
                    return (
                      <td key={col}>
                        <button
                          onClick={() => { setFirst(TYPE_INFO[row].label); setSecond(TYPE_INFO[col].label); }}
                          className={`w-full rounded-lg border py-3 font-semibold text-navy-800 ${v.cls} ${on ? 'ring-2 ring-navy-800' : ''}`}
                        >
                          {v.icon} {v.short}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </CardBody>
      </Card>
    </div>
  );
}
