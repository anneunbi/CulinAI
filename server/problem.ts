import type { NextApiResponse } from 'next';

/** What went wrong, by the status Replicate answered with. */
const PROBLEMS: Record<number, [code: string, message: string]> = {
  401: ['token-refused', 'CulinAI’s AI account didn’t let us in, so recipes are off for now. Trying again won’t help yet.'],
  402: ['no-credit', 'CulinAI has run out of AI credit, so recipes are off for now. Trying again won’t help yet.'],
  403: ['token-refused', 'CulinAI’s AI account didn’t let us in, so recipes are off for now. Trying again won’t help yet.'],
  404: ['model-missing', 'The AI CulinAI uses isn’t available right now. Please try again later.'],
  422: ['request-refused', 'The AI didn’t accept our request. This is a fault in CulinAI, not your photo or ingredients.'],
  429: ['too-busy', 'The AI is getting too many requests. Please wait a minute and try again.'],
};

export function replicateStatus(error: unknown): number | null {
  const status = (error as { response?: { status?: unknown } } | null)?.response?.status;
  return typeof status === 'number' ? status : null;
}

/** Answers for a failed call to Replicate, and logs the details for the site's owner. */
export function answerProblem(res: NextApiResponse, doing: string, error: unknown) {
  const status = replicateStatus(error);
  const [code, message] = PROBLEMS[status ?? 0] ?? ['unreachable', 'CulinAI can’t reach its AI right now. Please try again in a moment.'];
  console.error(`${doing} failed (${code}, Replicate answered ${status ?? 'nothing'}):`, error instanceof Error ? error.message : error);
  // Previews also say exactly what Replicate answered, to make testing easier.
  const detail = process.env.VERCEL_ENV === 'preview' && error instanceof Error ? { detail: error.message.slice(0, 600) } : {};
  return res.status(502).json({ error: message, code, ...detail });
}
