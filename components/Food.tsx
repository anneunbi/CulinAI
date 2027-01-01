/* eslint-disable @next/next/no-img-element -- small local drawings and pictures kept in the browser */
import { foodArt } from '../lib/food-art';
import { SAMPLE_ID } from '../lib/sample';
import type { SavedRecipe } from '../lib/store';

/** A drawing of an ingredient, standing on its shelf. `tallest` is the height of a milk bottle. */
export function Food({ name, tallest }: { name: string; tallest: string }) {
  const { src, size } = foodArt(name);
  return <img src={src} alt="" className="block w-auto max-w-full object-contain object-bottom" style={{ height: `calc(${size} * ${tallest})` }} />;
}

export function FoodIcon({ name }: { name: string }) {
  return (
    <span className="flex w-[60px] flex-none justify-center">
      <img src={foodArt(name).src} alt="" className="block max-h-12 max-w-14" />
    </span>
  );
}

/** The recipe's picture, or its ingredients on a shelf while there is none. */
export function RecipePicture({ recipe, compact }: { recipe: SavedRecipe; compact?: boolean }) {
  if (recipe.id === SAMPLE_ID) {
    return <img src="/food/skillet.svg" alt="Frittata in a black skillet with tomato slices and spinach leaves" width={760} height={500} className={compact ? 'h-full w-full bg-lime object-contain p-4' : 'block h-auto w-full max-w-[600px]'} />;
  }
  const frame = compact ? 'h-full w-full' : 'aspect-[3/2] w-full max-w-[600px] rounded-[32px] border-4 border-leaf';
  if (recipe.picture.data) {
    return <img src={recipe.picture.data} alt={`AI-made picture of ${recipe.title}`} className={`block object-cover ${frame}`} />;
  }
  const seen = new Set<string>();
  const shown = recipe.ingredients.filter(({ name }) => !seen.has(foodArt(name).src) && seen.add(foodArt(name).src)).slice(0, 4);
  return (
    <div className={`flex flex-col justify-end overflow-hidden bg-ice px-4 pb-6 ${frame}`}>
      <div aria-hidden="true" className="flex items-end justify-around gap-2 border-b-8 border-shelf">
        {shown.map(({ name }) => (
          <span key={name} className="flex min-w-0 flex-1 justify-center">
            <Food name={name} tallest={compact ? '100px' : 'clamp(90px, 14vw, 170px)'} />
          </span>
        ))}
      </div>
    </div>
  );
}
