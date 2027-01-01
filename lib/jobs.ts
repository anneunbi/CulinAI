import type { Preferences, RecipeContent } from './recipe';

/** An error whose message is written for the cook. */
export class FriendlyError extends Error {}
class UnreadableReply extends FriendlyError {}

const OFFLINE = 'We couldn’t reach CulinAI. Check your connection and try again.';
const POLL_MS = 1500;

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const stop = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', stop);
      resolve();
    }, ms);
    signal.addEventListener('abort', stop, { once: true });
  });
}

async function call<T>(url: string, signal: AbortSignal, body?: unknown): Promise<T> {
  let response: Response;
  let data: { error?: string } | null = null;
  try {
    response = await fetch(url, {
      signal,
      ...(body !== undefined && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    });
    data = await response.json().catch(() => null);
  } catch (error) {
    if (signal.aborted) throw error;
    throw new FriendlyError(OFFLINE);
  }
  if (!response.ok || !data) throw new FriendlyError(data?.error ?? 'Something went wrong on our side. Please try again in a moment.');
  return data as T;
}

export const startJob = async (what: 'ingredients' | 'recipe' | 'picture', body: unknown, signal: AbortSignal) =>
  (await call<{ id: string }>(`/api/start/${what}`, signal, body)).id;

/** Waits for an AI run, and cancels it if the cook leaves or it takes too long. */
export async function finishJob<T>(id: string, seconds: number, signal: AbortSignal): Promise<T> {
  const deadline = Date.now() + seconds * 1000;
  let misses = 0;
  const cancel = () => void fetch(`/api/jobs/${id}`, { method: 'DELETE', keepalive: true }).catch(() => {});
  while (Date.now() < deadline) {
    try {
      await wait(POLL_MS, signal);
      const job = await call<{ status: 'working' | 'done' | 'failed' | 'unreadable'; result?: T }>(`/api/jobs/${id}`, signal);
      misses = 0;
      if (job.status === 'done') return job.result as T;
      if (job.status === 'failed') throw new UnfinishedJob('The AI stopped before it finished. Please try again.');
      if (job.status === 'unreadable') throw new UnreadableReply('The AI’s answer didn’t make sense, so we threw it away. Please try again.');
    } catch (error) {
      if (signal.aborted) {
        cancel();
        throw error;
      }
      // One dropped check, such as a phone changing networks, shouldn't lose the recipe.
      if (error instanceof UnreadableReply || error instanceof UnfinishedJob || ++misses >= 4) throw error;
    }
  }
  cancel();
  throw new FriendlyError('This is taking too long, so we stopped it. Please try again.');
}
class UnfinishedJob extends FriendlyError {}

async function run<T>(what: 'ingredients' | 'recipe', body: unknown, seconds: number, signal: AbortSignal): Promise<{ id: string; result: T }> {
  const once = async () => {
    const id = await startJob(what, body, signal);
    return { id, result: await finishJob<T>(id, seconds, signal) };
  };
  try {
    return await once();
  } catch (error) {
    if (error instanceof UnreadableReply) return once();
    throw error;
  }
}

export const spotIngredients = async (image: string, signal: AbortSignal) => (await run<string[]>('ingredients', { image }, 60, signal)).result;

export const writeRecipe = (ingredients: string[], preferences: Preferences, notThese: string[], signal: AbortSignal) =>
  run<RecipeContent>('recipe', { ingredients, preferences, notThese }, 120, signal);
