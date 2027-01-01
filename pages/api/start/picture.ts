import { jobKind, readRecipe, replicate, startPicture } from '../../../server/ai';
import { Refusal, jobId, startRoute } from '../../../server/start';

export const config = { api: { bodyParser: { sizeLimit: '1kb' } } };

// Takes the recipe's job, not a title, so only dishes CulinAI wrote get a picture.
export default startRoute(async ({ recipeJob }) => {
  const id = jobId(recipeJob);
  if (!id) throw new Refusal(400, 'Unknown recipe.');
  const prediction = await replicate().predictions.get(id);
  const recipe = jobKind(prediction) === 'recipe' ? readRecipe(prediction) : null;
  if (!recipe) throw new Refusal(404, 'This recipe is too old to make a picture for.');
  return () => startPicture(recipe.title, recipe.ingredients.map((i) => i.name));
});
