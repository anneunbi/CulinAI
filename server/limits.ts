import type { NextApiRequest } from 'next';
import { replicate } from './ai';

const number = (value: string | undefined, fallback: number, max: number) => {
  const n = Number(value);
  return value && Number.isInteger(n) && n > 0 ? Math.min(n, max) : fallback;
};

const WINDOW_MS = 10 * 60 * 1000;
const PER_VISITOR = number(process.env.CULINAI_VISITOR_LIMIT, 20, 1000);
/** Replicate lists its 100 latest runs at a time, so the cap can't go above that. */
const PER_HOUR = number(process.env.CULINAI_HOURLY_LIMIT, 60, 100);

const starts = new Map<string, number[]>();

export function visitor(req: NextApiRequest): string {
  const forwarded = req.headers['x-real-ip'] ?? req.headers['x-forwarded-for'];
  const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0].trim();
  return first || req.socket?.remoteAddress || 'unknown';
}

/**
 * Counts AI runs per visitor. The count lives in one server's memory, so it
 * slows a visitor down but is not exact; `siteIsBusy` is the firm limit.
 */
export function visitorIsOver(ip: string, now = Date.now()): boolean {
  if (starts.size > 5000) {
    for (const [key, times] of Array.from(starts)) if (now - times[times.length - 1] > WINDOW_MS) starts.delete(key);
  }
  const recent = (starts.get(ip) ?? []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= PER_VISITOR) return true;
  starts.set(ip, [...recent, now]);
  return false;
}

/**
 * Caps AI runs across all visitors and servers, by asking Replicate how many
 * ran on this account in the past hour. Throws if Replicate can't be asked, so
 * nothing is spent without a working limit.
 */
export async function siteIsBusy(now = Date.now()): Promise<boolean> {
  const { results } = await replicate().predictions.list();
  return results.filter((p) => now - Date.parse(p.created_at) < 60 * 60 * 1000).length >= PER_HOUR;
}
