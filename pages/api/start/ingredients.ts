import { startIngredients } from '../../../server/ai';
import { Refusal, startRoute } from '../../../server/start';

// The browser shrinks photos to well under this before sending them.
export const config = { api: { bodyParser: { sizeLimit: '2mb' } } };

const PHOTO = /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/;

export default startRoute(({ image }) => {
  if (typeof image !== 'string' || !PHOTO.test(image)) {
    throw new Refusal(400, 'That file isn’t a photo we can read. Please use a JPG, PNG, WebP or GIF.');
  }
  return () => startIngredients(image);
});
