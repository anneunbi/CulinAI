import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import { Problem, Stepper, Working } from '../components/Bits';
import { FoodIcon, RecipePicture } from '../components/Food';
import Layout from '../components/Layout';
import RecipeNotFound from '../components/NotFound';
import { formatMinutes, ingredientLine } from '../lib/amounts';
import { writeRecipe } from '../lib/jobs';
import { ensurePicture } from '../lib/pictures';
import { LEVELS, MAX_SERVINGS, type Ingredient } from '../lib/recipe';
import { SAMPLE_ID } from '../lib/sample';
import { packRecipe, unpackRecipe } from '../lib/share';
import { addRecipe, addToShopping, changeRecipe, getStore, newId, useStore, type SavedRecipe } from '../lib/store';
import { useRecipe } from '../lib/use-recipe';
import { useTask } from '../lib/use-task';

const SHARED = '#r=';
const NOT_KEPT = 'Your browser is out of room or blocks storage, so this will be lost when you close the page. You can print or share the recipe instead.';

export default function RecipePage() {
  const router = useRouter();
  const recipe = useRecipe();
  const [badLink, setBadLink] = useState(false);
  const [opening, setOpening] = useState(true);

  // A shared link carries the whole recipe after the "#". Keep a copy, then show it like any other.
  useEffect(() => {
    if (!router.isReady) return;
    const open = async () => {
      if (!window.location.hash.startsWith(SHARED)) return setOpening(false);
      const content = await unpackRecipe(window.location.hash.slice(SHARED.length));
      if (!content) {
        setBadLink(true);
        return setOpening(false);
      }
      const same = getStore().recipes.find((r) => r.title === content.title && JSON.stringify(r.steps) === JSON.stringify(content.steps));
      const id = same?.id ?? newId();
      if (!same) addRecipe(content, { id });
      await router.replace(`/recipe?id=${id}`);
      setOpening(false);
    };
    void open();
    window.addEventListener('hashchange', open);
    return () => window.removeEventListener('hashchange', open);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the address is known
  }, [router.isReady]);

  if (badLink) return <RecipeNotFound shared />;
  if (recipe) return <Recipe key={recipe.id} recipe={recipe} />;
  if (recipe === null || opening) return <Layout title="CulinAI"><p role="status" className="wrap py-16 text-xl">Opening your recipe</p></Layout>;
  return <RecipeNotFound />;
}

function Lines({ items, scale }: { items: Ingredient[]; scale: number }) {
  return (
    <ul className="mb-8">
      {items.map((item, at) => (
        <li key={at} className="flex min-h-16 items-center gap-[18px] border-b-2 border-line py-1.5 text-[19px]">
          <FoodIcon name={item.name} />
          <span>{ingredientLine(item, scale)}</span>
        </li>
      ))}
    </ul>
  );
}

function Recipe({ recipe }: { recipe: SavedRecipe }) {
  const router = useRouter();
  const store = useStore();
  const { stage, error, run, cancel, clearError } = useTask<'writing'>();
  const [notice, setNotice] = useState('');

  useEffect(() => {
    void ensurePicture(recipe);
  }, [recipe]);

  const { request, servings, picture } = recipe;
  const cookFor = recipe.cookFor ?? servings;
  const scale = servings && cookFor ? cookFor / servings : 1;
  const bySource = (source: Ingredient['source']) => recipe.ingredients.filter((i) => i.source === source);
  const fridge = bySource('fridge');
  const cupboard = bySource('cupboard');
  const buy = bySource('buy');

  const facts = [
    recipe.minutes && formatMinutes(recipe.minutes),
    servings && `serves ${cookFor}`,
    recipe.difficulty && `level ${recipe.difficulty} (${LEVELS[recipe.difficulty - 1].toLowerCase()})`,
  ].filter(Boolean).join(', ');

  const siblings = request
    ? (store?.recipes ?? []).filter((r) => r.id !== recipe.id && r.request && JSON.stringify(r.request.ingredients) === JSON.stringify(request.ingredients))
    : [];

  const another = () =>
    request &&
    run('writing', async (signal) => {
      const notThese = [recipe, ...siblings].map((r) => r.title).slice(0, 6);
      const { id, result } = await writeRecipe(request.ingredients, request.preferences, notThese, signal);
      const next = addRecipe(result, { request, picture: { state: 'waiting', recipeJob: id } });
      await router.push(`/recipe?id=${next.id}`);
    });

  const save = () => {
    const kept = changeRecipe(recipe.id, { saved: !recipe.saved });
    setNotice(kept ? '' : NOT_KEPT);
  };

  const share = async () => {
    let url: string;
    try {
      url = `${window.location.origin}/recipe${SHARED}${await packRecipe(recipe)}`;
    } catch {
      return setNotice('This browser is too old to make a share link. Try printing the recipe instead.');
    }
    try {
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) return await navigator.share({ title: recipe.title, url });
      await navigator.clipboard.writeText(url);
      setNotice('Link copied. Anyone who opens it can see this recipe.');
    } catch (problem) {
      if (!(problem instanceof DOMException && problem.name === 'AbortError')) window.prompt('Copy this link to share the recipe:', url);
    }
  };

  const shop = () => {
    const kept = addToShopping(buy.map((item) => ingredientLine({ ...item, note: '' }, scale)));
    setNotice(kept ? 'Added to your shopping list.' : NOT_KEPT);
  };

  const heading = 'title mb-4 text-[32px] leading-tight';
  return (
    <Layout
      title={`${recipe.title} | CulinAI`}
      banner={
        <div className="wrap flex flex-wrap items-center gap-x-14 gap-y-8 pb-12 pt-3">
          <div className="min-w-0 flex-[1_1_420px]">
            <h1 className="title mb-5 text-[clamp(40px,5.4vw,70px)] leading-none">{recipe.title}</h1>
            {facts && <p className="mb-7 text-[21px]">{facts[0].toUpperCase() + facts.slice(1)}</p>}
            <div className="no-print flex flex-wrap gap-3.5">
              <Link href={`/cook?id=${recipe.id}`} className="btn-main">Start cooking</Link>
              <button type="button" onClick={save} aria-pressed={recipe.saved} className="btn">{recipe.saved ? 'Saved' : 'Save recipe'}</button>
            </div>
            <div className="no-print mt-5 flex flex-wrap gap-x-6 text-lg">
              <button type="button" onClick={share} className="link min-h-[44px]">Share</button>
              <button type="button" onClick={() => window.print()} className="link min-h-[44px]">Print</button>
            </div>
            <p role="status" className="no-print max-w-[30em] text-lg font-semibold">{notice}</p>
          </div>
          <div className="no-print min-w-0 flex-[1_1_420px]">
            <RecipePicture recipe={recipe} />
            {picture.state === 'waiting' && <p role="status" className="mt-3 text-lg">Making the picture. You can start cooking now.</p>}
            {picture.state === 'done' && <p className="mt-3 text-[17px]">Picture made by AI. Yours may look different.</p>}
            {picture.state === 'failed' && (
              <p className="mt-3 text-lg">
                The picture didn’t work out.{' '}
                {picture.recipeJob && Date.now() - recipe.createdAt < 50 * 60 * 1000 && (
                  <button type="button" className="link" onClick={() => changeRecipe(recipe.id, { picture: { state: 'waiting', recipeJob: picture.recipeJob } })}>Try the picture again</button>
                )}
              </p>
            )}
          </div>
        </div>
      }
    >
      <div className="wrap flex flex-wrap items-start gap-x-[72px] gap-y-14 pb-[72px] pt-14">
        <div className="min-w-0 flex-[1_1_320px]">
          {servings && cookFor && (
            <div className="no-print mb-9">
              <Stepper label="Servings" value={cookFor} max={Math.max(MAX_SERVINGS, servings)} onChange={(n) => changeRecipe(recipe.id, { cookFor: n })} />
              {scale !== 1 && <p className="mt-3 text-[17px]">Amounts are adjusted from {servings}. Cooking times and pan sizes may need adjusting too.</p>}
            </div>
          )}
          {fridge.length > 0 && (
            <section>
              <h2 className={heading}>{request || recipe.id === SAMPLE_ID ? 'From your fridge' : 'Ingredients'}</h2>
              <Lines items={fridge} scale={scale} />
            </section>
          )}
          {buy.length > 0 && (
            <section className="mb-8">
              <h2 className={heading}>Need to buy</h2>
              <Lines items={buy} scale={scale} />
              <button type="button" onClick={shop} className="btn-small no-print -mt-2">Add to shopping list</button>
            </section>
          )}
          {cupboard.length > 0 && (
            <section>
              <h2 className="mb-2 text-2xl font-bold">From the cupboard</h2>
              <p className="text-[19px]">{cupboard.map((item) => ingredientLine(item, scale)).join(', ')}</p>
            </section>
          )}
        </div>
        <section className="min-w-0 flex-[2_1_460px]">
          <h2 className="title mb-1 text-[32px]">Method</h2>
          <ol className="mb-7">
            {recipe.steps.map((step, at) => (
              <li key={at} className="flex items-start gap-5 border-b-2 border-line py-[18px]">
                <span aria-hidden="true" className="print-plain flex h-11 w-11 flex-none items-center justify-center rounded-full bg-lime text-[22px] font-extrabold">{at + 1}</span>
                <p className="pt-2 text-xl [text-wrap:pretty]">{step.text}</p>
              </li>
            ))}
          </ol>
          {recipe.leftovers.length > 0 && (
            <div className="print-plain mb-5 flex items-center gap-[18px] rounded-[22px] bg-ice px-[22px] py-5">
              <FoodIcon name={recipe.leftovers[0]} />
              <p className="text-lg">Still in the fridge: {recipe.leftovers.join(', ').toLowerCase()}. {recipe.leftoverTip}</p>
            </div>
          )}
          <p className="text-[17px]">
            {recipe.id === SAMPLE_ID
              ? 'This is our sample recipe. Recipes made from your own ingredients are written by AI.'
              : 'Written by AI. Check every ingredient and label yourself if you have an allergy, and make sure meat, fish and eggs are cooked through.'}
          </p>

          <div className="no-print mt-10">
            {stage ? (
              <Working title="Writing another recipe" detail="This one stays here until the new one is ready." onCancel={cancel} />
            ) : (
              request && (
                <>
                  <h2 className="mb-4 text-2xl font-bold">Not quite it?</h2>
                  {error && <Problem message={error} onRetry={another} onDismiss={clearError} />}
                  <div className="flex flex-wrap gap-3">
                    <button type="button" onClick={another} className="btn-small">Try another recipe</button>
                    <Link href={`/?change=${recipe.id}`} className="btn-small">Change ingredients</Link>
                  </div>
                </>
              )
            )}
            {siblings.length > 0 && (
              <div className="mt-8">
                <h3 className="mb-2 text-xl font-bold">Also from these ingredients</h3>
                <ul>
                  {siblings.map((r) => (
                    <li key={r.id}><Link href={`/recipe?id=${r.id}`} className="link inline-flex min-h-[44px] items-center text-lg">{r.title}</Link></li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      </div>
    </Layout>
  );
}
