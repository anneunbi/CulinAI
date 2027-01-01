import { useSyncExternalStore } from 'react';
import { DEFAULT_PREFERENCES, cleanPreferences, parseRecipeContent, type Preferences, type RecipeContent } from './recipe';

// Recipes, the shopping list and preferences, kept in this browser only.

export interface SavedRecipe extends RecipeContent {
  id: string;
  createdAt: number;
  saved: boolean;
  /** How many people it is being cooked for now. */
  cookFor: number | null;
  /** What it was made from, so another recipe can be made from the same food. */
  request: { ingredients: string[]; preferences: Preferences } | null;
  picture: { state: 'waiting' | 'done' | 'failed' | 'none'; job?: string; recipeJob?: string; data?: string };
}

export interface ShoppingItem {
  id: string;
  text: string;
  done: boolean;
}

export interface Store {
  recipes: SavedRecipe[];
  shopping: ShoppingItem[];
  preferences: Preferences;
}

const KEY = 'culinai.v1';
const RECENT_LIMIT = 12;
const EMPTY: Store = { recipes: [], shopping: [], preferences: DEFAULT_PREFERENCES };

let current: Store | undefined;
let kept = true;
const listeners = new Set<() => void>();

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

function readRecipe(value: unknown): SavedRecipe[] {
  const content = parseRecipeContent(value);
  if (!content || !isObject(value) || typeof value.id !== 'string') return [];
  const picture = isObject(value.picture) ? (value.picture as SavedRecipe['picture']) : { state: 'none' as const };
  const request = isObject(value.request) ? (value.request as SavedRecipe['request']) : null;
  return [{
    ...content,
    id: value.id,
    createdAt: Number(value.createdAt) || 0,
    saved: value.saved === true,
    cookFor: typeof value.cookFor === 'number' ? value.cookFor : content.servings,
    request,
    picture,
  }];
}

function read(): Store {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!isObject(raw)) return EMPTY;
    return {
      recipes: Array.isArray(raw.recipes) ? raw.recipes.flatMap(readRecipe) : [],
      shopping: Array.isArray(raw.shopping) ? raw.shopping.filter((i): i is ShoppingItem => isObject(i) && typeof i.id === 'string' && typeof i.text === 'string') : [],
      preferences: cleanPreferences(raw.preferences),
    };
  } catch {
    return EMPTY;
  }
}

function write(store: Store): boolean {
  // When the browser is out of room, give up pictures of unsaved recipes, then those recipes.
  const attempts: Store[] = [
    store,
    { ...store, recipes: store.recipes.map((r) => (r.saved || !r.picture.data ? r : { ...r, picture: { state: 'none' } })) },
    { ...store, recipes: store.recipes.filter((r, at) => r.saved || at === 0) },
  ];
  for (const attempt of attempts) {
    try {
      localStorage.setItem(KEY, JSON.stringify(attempt));
      return true;
    } catch {
      // Try the next, smaller version.
    }
  }
  return false;
}

export function getStore(): Store {
  return (current ??= read());
}

/** Returns false when the change only lasts until the page closes. */
export function updateStore(change: (store: Store) => Store): boolean {
  // Another tab may have written since this one last read.
  const next = change(kept ? read() : getStore());
  const recent = next.recipes.filter((r) => !r.saved).slice(0, RECENT_LIMIT);
  current = { ...next, recipes: next.recipes.filter((r) => r.saved || recent.includes(r)) };
  kept = write(current);
  listeners.forEach((listener) => listener());
  return kept;
}

function subscribe(listener: () => void) {
  const fromOtherTab = (event: StorageEvent) => {
    if (event.key !== KEY && event.key !== null) return;
    current = undefined;
    listener();
  };
  listeners.add(listener);
  window.addEventListener('storage', fromOtherTab);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', fromOtherTab);
  };
}

/** null until the browser's storage can be read, which is after the first render. */
export function useStore(): Store | null {
  return useSyncExternalStore<Store | null>(subscribe, getStore, () => null);
}

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export function addRecipe(content: RecipeContent, extra: Partial<SavedRecipe> = {}): SavedRecipe {
  const recipe: SavedRecipe = {
    ...content,
    id: newId(),
    createdAt: Date.now(),
    saved: false,
    cookFor: content.servings,
    request: null,
    picture: { state: 'none' },
    ...extra,
  };
  updateStore((s) => ({ ...s, recipes: [recipe, ...s.recipes.filter((r) => r.id !== recipe.id)] }));
  return recipe;
}

export const changeRecipe = (id: string, change: Partial<SavedRecipe>) =>
  updateStore((s) => ({ ...s, recipes: s.recipes.map((r) => (r.id === id ? { ...r, ...change } : r)) }));

export function addToShopping(texts: string[]): boolean {
  return updateStore((s) => {
    const open = new Set(s.shopping.filter((i) => !i.done).map((i) => i.text.toLowerCase()));
    const fresh = texts.filter((text) => !open.has(text.toLowerCase()));
    return { ...s, shopping: [...s.shopping, ...fresh.map((text) => ({ id: newId(), text, done: false }))] };
  });
}
