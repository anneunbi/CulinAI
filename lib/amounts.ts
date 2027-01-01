import type { Ingredient } from './recipe';

const FRACTIONS: [number, string][] = [
  [0, ''], [1 / 8, '⅛'], [1 / 4, '¼'], [1 / 3, '⅓'], [3 / 8, '⅜'], [1 / 2, '½'],
  [5 / 8, '⅝'], [2 / 3, '⅔'], [3 / 4, '¾'], [7 / 8, '⅞'], [1, ''],
];
const METRIC = /^(g|kg|mg|ml|cl|dl|l|grams?|kilograms?|millilit(er|re)s?|lit(er|re)s?)$/i;

/** 1.5 becomes "1½" for cups and counts, and "1.5" for metric units. */
export function formatAmount(amount: number, unit = ''): string {
  if (METRIC.test(unit)) return String(amount >= 10 ? Math.round(amount) : Math.round(amount * 10) / 10 || amount);
  if (amount < 1 / 16) return String(Number(amount.toPrecision(1)));
  const whole = Math.floor(amount);
  const rest = amount - whole;
  const [value, glyph] = FRACTIONS.reduce((best, f) => (Math.abs(f[0] - rest) < Math.abs(best[0] - rest) ? f : best));
  const total = value === 1 ? whole + 1 : whole;
  return `${total || ''}${glyph}` || '⅛';
}

const PLURALS: Record<string, string> = { cup: 'cups', clove: 'cloves', slice: 'slices', can: 'cans', stalk: 'stalks', sprig: 'sprigs', handful: 'handfuls', pinch: 'pinches', piece: 'pieces', fillet: 'fillets', bunch: 'bunches', head: 'heads' };
const SINGULARS = Object.fromEntries(Object.entries(PLURALS).map(([one, many]) => [many, one]));

function unitFor(unit: string, amount: number): string {
  const key = unit.toLowerCase();
  if (amount > 1) return PLURALS[key] ?? unit;
  return SINGULARS[key] ?? unit;
}

/** "2 cups spinach, chopped", with the amount multiplied by `scale`. */
export function ingredientLine(item: Ingredient, scale = 1): string {
  const amount = item.amount === null ? null : item.amount * scale;
  const parts = amount === null ? [item.name] : [formatAmount(amount, item.unit), unitFor(item.unit, amount), item.name];
  return parts.filter(Boolean).join(' ') + (item.note ? `, ${item.note}` : '');
}

export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const h = hours ? `${hours} hour${hours > 1 ? 's' : ''}` : '';
  const m = rest ? `${rest} minute${rest > 1 ? 's' : ''}` : '';
  return [h, m].filter(Boolean).join(' ');
}

export function formatClock(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = String(seconds % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}
