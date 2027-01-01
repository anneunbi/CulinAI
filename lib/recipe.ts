// The shape of a recipe, and the checks that turn untrusted data (an AI reply,
// a shared link, browser storage) into one. Nothing is made up here: a fact
// that is missing stays null, and a recipe without the essentials is rejected.

export const DIETS = ['Vegetarian', 'Vegan', 'Pescatarian', 'Gluten-free', 'Dairy-free', 'Nut-free'] as const;
export const CUISINES = ['Italian', 'Mexican', 'Chinese', 'Korean', 'Japanese', 'Thai', 'Indian', 'Mediterranean', 'Middle Eastern', 'French', 'American'] as const;
export const TIME_LIMITS = [15, 30, 45, 60] as const;
export const LEVELS = ['Beginner', 'Easy', 'Intermediate', 'Advanced', 'Expert'] as const;

export const MAX_INGREDIENTS = 30;
export const MAX_NAME_LENGTH = 60;
export const MAX_SERVINGS = 12;

export interface Preferences {
  diets: string[];
  avoid: string;
  maxMinutes: number | null;
  cuisine: string;
  servings: number;
}

export const DEFAULT_PREFERENCES: Preferences = { diets: [], avoid: '', maxMinutes: null, cuisine: '', servings: 2 };

export type Source = 'fridge' | 'cupboard' | 'buy';

export interface Ingredient {
  name: string;
  /** null when the recipe gives no amount, such as "black pepper". */
  amount: number | null;
  unit: string;
  note: string;
  source: Source;
}

export interface Step {
  label: string;
  text: string;
  timerSeconds: number;
  /** Positions in the recipe's ingredient list. */
  uses: number[];
}

export interface RecipeContent {
  title: string;
  minutes: number | null;
  servings: number | null;
  difficulty: number | null;
  ingredients: Ingredient[];
  steps: Step[];
  leftovers: string[];
  leftoverTip: string;
}

type Loose = Record<string, unknown>;

const isObject = (value: unknown): value is Loose => typeof value === 'object' && value !== null && !Array.isArray(value);

export function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength)
    .trim();
}

function numberBetween(value: unknown, min: number, max: number): number | null {
  const n = typeof value === 'string' && value.trim() ? Number(value) : value;
  return typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max ? n : null;
}

function wholeBetween(value: unknown, min: number, max: number): number | null {
  const n = numberBetween(value, min, max);
  return n === null ? null : Math.round(n);
}

/** Cleans a list of ingredient names and drops blanks and repeats. */
export function cleanNames(value: unknown, max = MAX_INGREDIENTS): string[] {
  if (!Array.isArray(value)) return [];
  const names: string[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    const name = cleanText(item, MAX_NAME_LENGTH);
    const key = name.toLowerCase();
    if (!name || seen.has(key)) continue;
    seen.add(key);
    names.push(name);
    if (names.length === max) break;
  }
  return names;
}

export function cleanPreferences(value: unknown): Preferences {
  const v = isObject(value) ? value : {};
  const minutes = wholeBetween(v.maxMinutes, 5, 600);
  return {
    diets: DIETS.filter((diet) => Array.isArray(v.diets) && v.diets.includes(diet)),
    avoid: cleanText(v.avoid, 200),
    maxMinutes: TIME_LIMITS.find((limit) => limit === minutes) ?? null,
    cuisine: CUISINES.find((cuisine) => cuisine === v.cuisine) ?? '',
    servings: wholeBetween(v.servings, 1, MAX_SERVINGS) ?? DEFAULT_PREFERENCES.servings,
  };
}

/**
 * Reads the recipe out of an AI reply. `available` is what the cook said they
 * have: only those can be listed as coming from the fridge, whatever the AI says.
 */
export function recipeFromReply(reply: unknown, available: string[]): RecipeContent | null {
  if (!isObject(reply) || !Array.isArray(reply.ingredients) || !Array.isArray(reply.steps)) return null;

  const have = new Map(available.map((name) => [name.toLowerCase(), name]));
  const used = new Set<string>();
  const ingredients: Ingredient[] = [];
  for (const raw of reply.ingredients.slice(0, 40)) {
    if (!isObject(raw)) continue;
    const name = cleanText(raw.name, 80);
    if (!name) continue;
    const match = have.get(cleanText(raw.fridge_item, MAX_NAME_LENGTH).toLowerCase()) ?? have.get(name.toLowerCase());
    if (match) used.add(match);
    ingredients.push({
      name,
      amount: numberBetween(raw.amount, 0.001, 100000),
      unit: cleanText(raw.unit, 20),
      note: cleanText(raw.note, 80),
      source: match ? 'fridge' : raw.is_staple === true ? 'cupboard' : 'buy',
    });
  }

  const steps: Step[] = [];
  for (const raw of reply.steps.slice(0, 20)) {
    if (!isObject(raw)) continue;
    const text = cleanText(raw.text, 600);
    if (!text) continue;
    const uses = cleanNames(raw.uses, 12).map((n) => ingredients.findIndex((i) => i.name.toLowerCase() === n.toLowerCase()));
    steps.push({
      label: cleanText(raw.label, 24) || `Step ${steps.length + 1}`,
      text,
      timerSeconds: wholeBetween(raw.timer_seconds, 1, 24 * 3600) ?? 0,
      uses: uses.filter((i, at) => i >= 0 && uses.indexOf(i) === at),
    });
  }

  const title = cleanText(reply.title, 120);
  if (!title || !ingredients.length || !steps.length) return null;

  const leftovers = available.filter((name) => !used.has(name));
  return {
    title,
    minutes: wholeBetween(reply.minutes, 1, 1440),
    servings: wholeBetween(reply.servings, 1, MAX_SERVINGS),
    difficulty: wholeBetween(reply.difficulty, 1, 5),
    ingredients,
    steps,
    leftovers,
    leftoverTip: leftovers.length ? cleanText(reply.leftover_tip, 200) : '',
  };
}

/** Checks a recipe that was already in our own shape, such as one from a shared link. */
export function parseRecipeContent(value: unknown): RecipeContent | null {
  if (!isObject(value) || !Array.isArray(value.ingredients) || !Array.isArray(value.steps)) return null;
  const title = cleanText(value.title, 120);
  const ingredients = value.ingredients.slice(0, 40).filter(isObject).map((i): Ingredient => ({
    name: cleanText(i.name, 80),
    amount: numberBetween(i.amount, 0.001, 100000),
    unit: cleanText(i.unit, 20),
    note: cleanText(i.note, 80),
    source: i.source === 'fridge' || i.source === 'cupboard' ? i.source : 'buy',
  }));
  const steps = value.steps.slice(0, 20).filter(isObject).map((s, at): Step => ({
    label: cleanText(s.label, 24) || `Step ${at + 1}`,
    text: cleanText(s.text, 600),
    timerSeconds: wholeBetween(s.timerSeconds, 1, 24 * 3600) ?? 0,
    uses: Array.isArray(s.uses) ? s.uses.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < ingredients.length) : [],
  }));
  if (!title || !ingredients.length || !steps.length) return null;
  if (ingredients.some((i) => !i.name) || steps.some((s) => !s.text)) return null;
  const leftovers = cleanNames(value.leftovers);
  return {
    title,
    minutes: wholeBetween(value.minutes, 1, 1440),
    servings: wholeBetween(value.servings, 1, MAX_SERVINGS),
    difficulty: wholeBetween(value.difficulty, 1, 5),
    ingredients,
    steps,
    leftovers,
    leftoverTip: leftovers.length ? cleanText(value.leftoverTip, 200) : '',
  };
}
