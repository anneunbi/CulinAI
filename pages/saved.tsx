import Link from 'next/link';
import { RecipePicture } from '../components/Food';
import Layout from '../components/Layout';
import { formatMinutes } from '../lib/amounts';
import { changeRecipe, useStore, type SavedRecipe } from '../lib/store';

function Cards({ recipes }: { recipes: SavedRecipe[] }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(290px,100%),1fr))] gap-7">
      {recipes.map((recipe) => (
        <li key={recipe.id} className="flex flex-col overflow-hidden rounded-[28px] border-4 border-leaf">
          <Link href={`/recipe?id=${recipe.id}`} className="flex flex-1 flex-col hover:underline">
            <div className="aspect-[3/2] border-b-4 border-leaf"><RecipePicture recipe={recipe} compact /></div>
            <h3 className="px-5 pt-4 text-[22px] font-bold leading-tight">{recipe.title}</h3>
          </Link>
          <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-1 text-[17px]">
            <span>{recipe.minutes ? formatMinutes(recipe.minutes) : ''}</span>
            <button type="button" aria-label={`${recipe.saved ? 'Remove' : 'Save'} ${recipe.title}`} onClick={() => changeRecipe(recipe.id, { saved: !recipe.saved })} className="link min-h-[44px]">
              {recipe.saved ? 'Remove' : 'Save'}
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function Saved() {
  const store = useStore();
  const saved = store?.recipes.filter((r) => r.saved) ?? [];
  const recent = store?.recipes.filter((r) => !r.saved) ?? [];
  return (
    <Layout title="Saved recipes | CulinAI" banner={<div className="wrap pb-10 pt-3"><h1 className="title text-[clamp(40px,5.4vw,70px)] leading-none">Saved recipes</h1></div>}>
      {store && (
        <div className="wrap py-12">
          {saved.length ? (
            <>
              <h2 className="sr-only">Your recipes</h2>
              <Cards recipes={saved} />
              <p className="mt-6 text-[17px]">Saved in this browser only. Clearing your browsing data removes them.</p>
            </>
          ) : (
            <div>
              <p className="mb-6 max-w-[30em] text-xl">Nothing saved yet. Tap “Save recipe” on any recipe and it will wait for you here, in this browser.</p>
              <Link href="/" className="btn-main">Make a recipe</Link>
            </div>
          )}
          {recent.length > 0 && (
            <section className="mt-14">
              <h2 className="title mb-1 text-[32px]">Recent</h2>
              <p className="mb-6 text-lg">We keep your last 12 unsaved recipes, so you can go back to one.</p>
              <Cards recipes={recent} />
            </section>
          )}
        </div>
      )}
    </Layout>
  );
}
