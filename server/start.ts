import type { NextApiRequest, NextApiResponse } from 'next';
import type { Prediction } from 'replicate';
import { siteIsBusy, visitor, visitorIsOver } from './limits';

const fromThisSite = (req: NextApiRequest) => {
  const { origin, host } = req.headers;
  if (!origin) return req.headers['sec-fetch-site'] === undefined || req.headers['sec-fetch-site'] === 'same-origin';
  return URL.canParse(origin) && new URL(origin).host === host;
};

/** An answer for the visitor, in place of starting an AI run. */
export class Refusal extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Wraps a route that starts one AI run: `prepare` checks the request and returns what to start. */
export function startRoute(prepare: (body: Record<string, unknown>) => Promise<() => Promise<Prediction>> | (() => Promise<Prediction>)) {
  return async function handler(req: NextApiRequest, res: NextApiResponse) {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return res.status(405).json({ error: 'Method not allowed' });
    }
    if (!fromThisSite(req)) return res.status(403).json({ error: 'This request did not come from CulinAI.' });
    if (!process.env.REPLICATE_API_TOKEN) {
      console.error('REPLICATE_API_TOKEN is not set');
      return res.status(503).json({ error: 'CulinAI can’t reach its AI right now. Please try again later.' });
    }
    try {
      const body = typeof req.body === 'object' && req.body !== null ? req.body : {};
      const start = await prepare(body);
      if (visitorIsOver(visitor(req))) {
        throw new Refusal(429, 'That’s a lot of recipes at once. Please wait ten minutes and try again.');
      }
      if (await siteIsBusy()) {
        throw new Refusal(429, 'CulinAI has reached its limit for this hour. Please try again a little later.');
      }
      const prediction = await start();
      return res.status(201).json({ id: prediction.id });
    } catch (error) {
      if (error instanceof Refusal) return res.status(error.status).json({ error: error.message });
      console.error('Could not start an AI run:', error);
      return res.status(502).json({ error: 'CulinAI can’t reach its AI right now. Please try again in a moment.' });
    }
  };
}

const JOB_ID = /^[a-z0-9]{10,64}$/;
export const jobId = (value: unknown): string | null => (typeof value === 'string' && JOB_ID.test(value) ? value : null);
