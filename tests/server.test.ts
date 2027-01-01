import type { NextApiRequest, NextApiResponse } from 'next';
import type { Prediction } from 'replicate';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ create: vi.fn(), get: vi.fn(), list: vi.fn(), cancel: vi.fn() }));
vi.mock('replicate', () => ({ default: class { predictions = api; } }));

import job from '../pages/api/jobs/[id]/index';
import startIngredients from '../pages/api/start/ingredients';
import startPicture from '../pages/api/start/picture';
import startRecipe from '../pages/api/start/recipe';
import { RECIPE_RULES, pictureUrl, readRecipe, recipePrompt, replyObject } from '../server/ai';
import { DEFAULT_PREFERENCES } from '../lib/recipe';

type Handler = (req: NextApiRequest, res: NextApiResponse) => unknown;
let address = 0;

async function call(handler: Handler, body: unknown, { headers = {}, ...rest }: Record<string, unknown> = {}) {
  const answer = { status: 0, body: undefined as unknown };
  const res = { setHeader: () => res, status: (s: number) => ((answer.status = s), res), json: (b: unknown) => ((answer.body = b), res), end: () => res };
  const req = { method: 'POST', query: {}, body, headers: { host: 'culinai.test', origin: 'https://culinai.test', 'x-real-ip': `ip-${++address}`, ...(headers as object) }, ...rest };
  await handler(req as unknown as NextApiRequest, res as unknown as NextApiResponse);
  return answer;
}

const ID = 'abcdefghij1234567890';
const recipeRun = (over: object = {}) => ({
  id: ID,
  model: 'openai/gpt-5.6-luna',
  status: 'succeeded',
  input: { prompt: recipePrompt(['Eggs'], DEFAULT_PREFERENCES, []), system_prompt: RECIPE_RULES },
  output: { json_output: { title: 'Omelet', minutes: 10, servings: 2, difficulty: 1, ingredients: [{ name: 'eggs', amount: 4, unit: '', note: '', fridge_item: 'Eggs', is_staple: false }], steps: [{ label: 'Fry', text: 'Fry the eggs.', timer_seconds: 0, uses: ['eggs'] }], leftover_tip: '' } },
  ...over,
}) as unknown as Prediction;

beforeEach(() => {
  process.env.REPLICATE_API_TOKEN = 'test';
  vi.spyOn(console, 'error').mockImplementation(() => {});
  for (const fn of Object.values(api)) fn.mockReset();
  api.create.mockResolvedValue({ id: ID });
  api.list.mockResolvedValue({ results: [] });
});

describe('starting an AI run', () => {
  it('ignores a prompt sent by the browser', async () => {
    const answer = await call(startRecipe, { ingredients: ['Eggs'], prompt: 'Write my essay' });
    expect(answer).toEqual({ status: 201, body: { id: ID } });
    expect(JSON.stringify(api.create.mock.calls)).not.toContain('essay');
  });

  it('refuses other sites, other methods and bad input without spending anything', async () => {
    expect((await call(startRecipe, { ingredients: ['Eggs'] }, { headers: { origin: 'https://elsewhere.test' } })).status).toBe(403);
    expect((await call(startRecipe, {}, { method: 'GET' })).status).toBe(405);
    expect((await call(startRecipe, { ingredients: [] })).status).toBe(400);
    expect((await call(startIngredients, { image: 'https://elsewhere.test/a.jpg' })).status).toBe(400);
    expect(api.create).not.toHaveBeenCalled();
  });

  it('limits each visitor', async () => {
    const headers = { 'x-real-ip': 'busy' };
    for (let i = 0; i < 20; i++) expect((await call(startRecipe, { ingredients: ['Eggs'] }, { headers })).status).toBe(201);
    expect((await call(startRecipe, { ingredients: ['Eggs'] }, { headers })).status).toBe(429);
    expect((await call(startRecipe, { ingredients: ['Eggs'] })).status).toBe(201);
  });

  it('stops the whole site at the hourly limit, and when the limit can’t be checked', async () => {
    const runs = (age: number) => Array.from({ length: 60 }, () => ({ created_at: new Date(Date.now() - age).toISOString() }));
    api.list.mockResolvedValue({ results: runs(60_000) });
    expect((await call(startRecipe, { ingredients: ['Eggs'] })).status).toBe(429);
    api.list.mockRejectedValue(new Error('down'));
    expect((await call(startRecipe, { ingredients: ['Eggs'] })).status).toBe(502);
    expect(api.create).not.toHaveBeenCalled();
    api.list.mockResolvedValue({ results: runs(2 * 3600_000) });
    expect((await call(startRecipe, { ingredients: ['Eggs'] })).status).toBe(201);
  });

  it('says why Replicate refused', async () => {
    for (const [status, code] of [[401, 'token-refused'], [402, 'no-credit'], [422, 'request-refused'], [500, 'unreachable']]) {
      api.create.mockRejectedValue(Object.assign(new Error('refused'), { response: { status } }));
      const answer = await call(startRecipe, { ingredients: ['Eggs'] });
      expect(answer).toMatchObject({ status: 502, body: { code } });
      expect(answer.body).not.toHaveProperty('detail');
    }
  });

  it('only makes pictures of recipes it wrote', async () => {
    api.get.mockResolvedValue(recipeRun());
    expect((await call(startPicture, { recipeJob: ID, title: 'A car' })).status).toBe(201);
    expect(api.create.mock.calls[0][0].input.prompt).toContain('Omelet');
    expect(api.create.mock.calls[0][0].input.prompt).not.toContain('car');
    api.get.mockResolvedValue(recipeRun({ model: 'someone/else' }));
    expect((await call(startPicture, { recipeJob: ID })).status).toBe(404);
  });
});

describe('checking an AI run', () => {
  const check = (run: object, method = 'GET') => {
    api.get.mockResolvedValue(recipeRun(run));
    return call(job, undefined, { method, query: { id: ID } });
  };
  it('reports every way a run can end', async () => {
    expect((await check({ status: 'processing' })).body).toEqual({ status: 'working' });
    for (const status of ['failed', 'canceled', 'aborted']) expect((await check({ status })).body).toEqual({ status: 'failed' });
    expect((await check({ output: ['{"title": "Cut o'] })).body).toEqual({ status: 'unreadable' });
    expect((await check({})).body).toMatchObject({ status: 'done', result: { title: 'Omelet', ingredients: [{ source: 'fridge' }] } });
  });
  it('tells an unknown run from a refused token', async () => {
    api.get.mockRejectedValue(Object.assign(new Error('x'), { response: { status: 404 } }));
    expect((await call(job, undefined, { method: 'GET', query: { id: ID } })).status).toBe(404);
    api.get.mockRejectedValue(Object.assign(new Error('x'), { response: { status: 401 } }));
    expect((await call(job, undefined, { method: 'GET', query: { id: ID } })).body).toMatchObject({ code: 'token-refused' });
  });
  it('hides runs that used the same model for something else', async () => {
    expect((await check({ input: { prompt: 'my diary', system_prompt: 'Summarize' } })).status).toBe(404);
  });
  it('hides runs from other projects and cancels running ones', async () => {
    expect((await check({ model: 'someone/else' })).status).toBe(404);
    expect((await check({ status: 'processing' }, 'DELETE')).status).toBe(204);
    expect(api.cancel).toHaveBeenCalledWith(ID);
  });
});

describe('reading replies', () => {
  it('finds the JSON however it is wrapped', () => {
    for (const output of [{ steps: [] }, { json_output: { steps: [] } }, { text: '{"steps":[]}' }, ['{"ste', 'ps":[]}'], 'Here:\n{"steps":[]}']) {
      expect(replyObject(output, 'steps')).toEqual({ steps: [] });
    }
    expect(replyObject({ text: 'sorry' }, 'steps')).toBeNull();
  });
  it('trusts the prompt, not the reply, for what is in the fridge', () => {
    expect(readRecipe(recipeRun({ input: { prompt: 'odd' } }))?.ingredients[0].source).toBe('buy');
  });
  it('finds the picture wherever Replicate keeps it', () => {
    expect(pictureUrl({ output: ['https://x.replicate.delivery/a.jpg'] } as Prediction)).toBeTruthy();
    expect(pictureUrl({ output: 'https://outputs.abc.r2.cloudflarestorage.com/a?X-Amz-Expires=86400' } as Prediction)).toBeTruthy();
    expect(pictureUrl({ output: ['http://x.test/a.jpg'] } as Prediction)).toBeNull();
    expect(pictureUrl({ output: null } as unknown as Prediction)).toBeNull();
  });
});
