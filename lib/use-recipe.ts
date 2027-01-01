import { useRouter } from 'next/router';
import { useEffect } from 'react';
import { SAMPLE_ID, SAMPLE_RECIPE } from './sample';
import { addRecipe, getStore, useStore, type SavedRecipe } from './store';

/** The recipe named in the address: null while loading, undefined if this browser doesn't have it. */
export function useRecipe(): SavedRecipe | null | undefined {
  const { isReady, query } = useRouter();
  const store = useStore();
  const id = typeof query.id === 'string' ? query.id : '';
  const recipe = store?.recipes.find((r) => r.id === id);
  const needsSample = isReady && id === SAMPLE_ID && !recipe;

  useEffect(() => {
    if (needsSample && !getStore().recipes.some((r) => r.id === SAMPLE_ID)) addRecipe(SAMPLE_RECIPE, { id: SAMPLE_ID });
  }, [needsSample]);

  return !isReady || !store || needsSample ? null : recipe;
}
