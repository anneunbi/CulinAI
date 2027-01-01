import { parseRecipeContent, type RecipeContent } from './recipe';

// A shared recipe travels inside the link itself, after the "#", so it never
// reaches the server and needs no database. The picture is left out.

const MAX_JSON = 60_000;

async function pipe(bytes: Uint8Array, through: CompressionStream | DecompressionStream, max = Infinity): Promise<Uint8Array> {
  const reader = new Blob([bytes as BlobPart]).stream().pipeThrough(through as ReadableWritablePair<Uint8Array, BufferSource>).getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) throw new Error('Too large');
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    all.set(chunk, at);
    at += chunk.length;
  }
  return all;
}

export async function packRecipe(recipe: RecipeContent): Promise<string> {
  const { title, minutes, servings, difficulty, ingredients, steps } = recipe;
  // What is left in the sender's fridge is no use to the person who gets the link.
  const json = JSON.stringify({ title, minutes, servings, difficulty, ingredients, steps });
  const bytes = await pipe(new TextEncoder().encode(json), new CompressionStream('deflate-raw'));
  return btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function unpackRecipe(packed: string): Promise<RecipeContent | null> {
  try {
    if (packed.length > MAX_JSON) return null;
    const bytes = Uint8Array.from(atob(packed.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const json = await pipe(bytes, new DecompressionStream('deflate-raw'), MAX_JSON);
    const recipe = parseRecipeContent(JSON.parse(new TextDecoder().decode(json)));
    // The sender's fridge isn't the reader's, so there is nothing to sort into "have" and "buy".
    return recipe && { ...recipe, ingredients: recipe.ingredients.map((i) => (i.source === 'buy' ? { ...i, source: 'fridge' } : i)) };
  } catch {
    return null;
  }
}
