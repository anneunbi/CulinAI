import { finishJob, startJob } from './jobs';
import { thumbnail } from './photo';
import { changeRecipe, type SavedRecipe } from './store';

const running = new Set<string>();

/** Makes the recipe's picture in the background, or picks up one already started. Never holds up the recipe. */
export async function ensurePicture(recipe: SavedRecipe): Promise<void> {
  if (recipe.picture.state !== 'waiting' || running.has(recipe.id)) return;
  running.add(recipe.id);
  const signal = new AbortController().signal;
  try {
    let { job } = recipe.picture;
    if (!job) {
      job = await startJob('picture', { recipeJob: recipe.picture.recipeJob }, signal);
      changeRecipe(recipe.id, { picture: { ...recipe.picture, job } });
    }
    await finishJob(job, 90, signal);
    const response = await fetch(`/api/jobs/${job}/picture`);
    if (!response.ok) throw new Error('No picture');
    changeRecipe(recipe.id, { picture: { state: 'done', data: await thumbnail(await response.blob()) } });
  } catch {
    changeRecipe(recipe.id, { picture: { state: 'failed', recipeJob: recipe.picture.recipeJob } });
  } finally {
    running.delete(recipe.id);
  }
}
