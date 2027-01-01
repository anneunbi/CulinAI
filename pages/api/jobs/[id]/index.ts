import type { NextApiRequest, NextApiResponse } from 'next';
import { jobKind, pictureUrl, readIngredients, readRecipe, replicate } from '../../../../server/ai';
import { answerProblem, replicateStatus } from '../../../../server/problem';
import { jobId } from '../../../../server/start';

/** GET reports on an AI run. DELETE cancels it, so a visitor who leaves stops the spending too. */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.method !== 'DELETE') {
    res.setHeader('Allow', 'GET, DELETE');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const id = jobId(req.query.id);
  if (!id) return res.status(400).json({ error: 'Unknown job.' });

  try {
    const prediction = await replicate().predictions.get(id);
    const kind = jobKind(prediction);
    if (!kind) return res.status(404).json({ error: 'Unknown job.' });

    if (req.method === 'DELETE') {
      if (prediction.status === 'starting' || prediction.status === 'processing') await replicate().predictions.cancel(id);
      return res.status(204).end();
    }
    if (prediction.status === 'starting' || prediction.status === 'processing') return res.status(200).json({ status: 'working' });
    if (prediction.status !== 'succeeded') {
      console.error(`AI run ${id} (${kind}) ended as ${prediction.status}:`, prediction.error);
      return res.status(200).json({ status: 'failed' });
    }

    const result =
      kind === 'ingredients' ? readIngredients(prediction) : kind === 'recipe' ? readRecipe(prediction) : pictureUrl(prediction) && true;
    if (!result) {
      const sample = JSON.stringify(prediction.output ?? null).slice(0, 300);
      console.error(`AI run ${id} (${kind}) gave a reply we can't read:`, sample);
      return res.status(200).json({ status: 'unreadable', ...(process.env.VERCEL_ENV === 'preview' && { detail: sample }) });
    }
    return res.status(200).json({ status: 'done', result });
  } catch (error) {
    if (replicateStatus(error) === 404) return res.status(404).json({ error: 'Unknown job.' });
    return answerProblem(res, 'Checking an AI run', error);
  }
}
