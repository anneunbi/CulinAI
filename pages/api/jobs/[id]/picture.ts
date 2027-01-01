import type { NextApiRequest, NextApiResponse } from 'next';
import { jobKind, pictureUrl, replicate } from '../../../../server/ai';
import { jobId } from '../../../../server/start';

/**
 * Passes a finished picture through this site, so the browser can keep its own
 * copy: Replicate deletes the original after about an hour.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const id = jobId(req.query.id);
  if (!id) return res.status(400).json({ error: 'Unknown picture.' });
  try {
    const prediction = await replicate().predictions.get(id);
    const url = jobKind(prediction) === 'picture' && prediction.status === 'succeeded' ? pictureUrl(prediction) : null;
    if (!url) return res.status(404).json({ error: 'Unknown picture.' });
    const picture = await fetch(url);
    const type = picture.headers.get('content-type') ?? '';
    if (!picture.ok || !/^image\/(jpeg|png|webp)$/.test(type)) throw new Error(`Picture answered ${picture.status} ${type}`);
    res.setHeader('Content-Type', type);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    return res.status(200).send(Buffer.from(await picture.arrayBuffer()));
  } catch (error) {
    console.error('Could not fetch a picture:', error);
    return res.status(502).json({ error: 'The picture could not be loaded.' });
  }
}
