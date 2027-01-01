import { cleanNames, cleanPreferences } from '../../../lib/recipe';
import { startRecipe } from '../../../server/ai';
import { Refusal, startRoute } from '../../../server/start';

export const config = { api: { bodyParser: { sizeLimit: '20kb' } } };

export default startRoute((body) => {
  const ingredients = cleanNames(body.ingredients);
  if (!ingredients.length) throw new Refusal(400, 'Add at least one ingredient first.');
  return () => startRecipe(ingredients, cleanPreferences(body.preferences), cleanNames(body.notThese, 6));
});
