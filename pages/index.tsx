/* eslint-disable @next/next/no-img-element -- the cook's own photo, never uploaded to an image host */
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { DifficultyBars, Problem, Working } from '../components/Bits';
import Fridge, { type FridgeItem } from '../components/Fridge';
import Layout from '../components/Layout';
import PreferencesForm from '../components/PreferencesForm';
import { FriendlyError, spotIngredients, writeRecipe } from '../lib/jobs';
import { PHOTO_TYPES, shrinkPhoto } from '../lib/photo';
import { DEFAULT_PREFERENCES, LEVELS, MAX_INGREDIENTS, MAX_NAME_LENGTH, cleanNames, type Preferences } from '../lib/recipe';
import { SAMPLE_ID, SAMPLE_INGREDIENTS, SAMPLE_RECIPE } from '../lib/sample';
import { addRecipe, getStore, updateStore, useStore } from '../lib/store';
import { useTask } from '../lib/use-task';

const LEVEL_NOTES = [
  'No cooking experience needed. Simple steps, basic techniques.',
  'Simple chopping, stirring and basic timing.',
  'Knife skills, temperature control, multi-step processes.',
  'Complex techniques, precise timing, ingredient balancing.',
  'Professional-level skills and artistic presentation.',
];

const allOn = (names: string[]): FridgeItem[] => names.map((name) => ({ name, on: true }));

export default function Home() {
  const router = useRouter();
  const store = useStore();
  const preferences = store?.preferences ?? DEFAULT_PREFERENCES;
  const { stage, error, run, cancel, clearError } = useTask<'reading' | 'writing'>();

  /** null until there are ingredients to check. */
  const [items, setItems] = useState<FridgeItem[] | null>(null);
  const [from, setFrom] = useState<'photo' | 'sample' | 'typed'>('photo');
  const [photo, setPhoto] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const [dropping, setDropping] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const typedInput = useRef<HTMLInputElement>(null);

  const chosen = items?.filter((item) => item.on).map((item) => item.name) ?? [];

  // "Change ingredients" on a recipe comes back here with that recipe's list.
  const { change } = router.query;
  useEffect(() => {
    const request = getStore().recipes.find((r) => r.id === change)?.request;
    if (!request) return;
    setItems(allOn(request.ingredients));
    setFrom('typed');
  }, [change]);

  const read = (data: string) =>
    run('reading', async (signal) => {
      const names = await spotIngredients(data, signal);
      if (!names.length) throw new FriendlyError('We couldn’t spot any food in that photo. Try one with more light, or type what you have.');
      setItems(allOn(names));
      setFrom('photo');
    });

  const readFile = async (file: File | undefined) => {
    if (!file || stage) return;
    setItems(null);
    setPhoto(null);
    let data = '';
    await run('reading', async () => {
      data = await shrinkPhoto(file);
      setPhoto(data);
    });
    if (data) await read(data);
  };

  // A list already on screen stays unless a new photo is picked.
  const uploadPhoto = () => {
    window.scrollTo({ top: 0 });
    if (!stage) fileInput.current?.click();
  };

  const write = () =>
    run('writing', async (signal) => {
      const untouched = from === 'sample' && JSON.stringify(chosen) === JSON.stringify(SAMPLE_INGREDIENTS);
      if (untouched && JSON.stringify(preferences) === JSON.stringify(DEFAULT_PREFERENCES)) {
        if (!getStore().recipes.some((r) => r.id === SAMPLE_ID)) addRecipe(SAMPLE_RECIPE, { id: SAMPLE_ID });
        await router.push(`/recipe?id=${SAMPLE_ID}`);
        return;
      }
      const { id, result } = await writeRecipe(chosen, preferences, [], signal);
      const recipe = addRecipe(result, {
        request: { ingredients: chosen, preferences },
        picture: { state: 'waiting', recipeJob: id },
      });
      await router.push(`/recipe?id=${recipe.id}`);
    });

  const startTyping = () => {
    clearError();
    setItems([]);
    setFrom('typed');
    setTimeout(() => typedInput.current?.focus());
  };

  const add = (event: FormEvent) => {
    event.preventDefault();
    // "eggs, milk" adds both.
    const names = cleanNames(typed.split(','));
    if (!names.length) return;
    setItems((now) => {
      const next = [...(now ?? [])];
      for (const name of names) {
        const at = next.findIndex((item) => item.name.toLowerCase() === name.toLowerCase());
        if (at >= 0) next[at] = { ...next[at], on: true };
        else if (next.length < MAX_INGREDIENTS) next.push({ name: name[0].toUpperCase() + name.slice(1), on: true });
      }
      return next;
    });
    setTyped('');
  };

  const startOver = () => {
    clearError();
    setItems(null);
    setPhoto(null);
    if (router.query.change) void router.replace('/', undefined, { shallow: true });
  };

  const drag = {
    onDragOver: (event: DragEvent) => {
      if (!event.dataTransfer.types.includes('Files')) return;
      event.preventDefault();
      setDropping(!stage);
    },
    onDragLeave: (event: DragEvent) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropping(false);
    },
    onDrop: (event: DragEvent) => {
      if (!event.dataTransfer.types.includes('Files')) return;
      event.preventDefault();
      setDropping(false);
      void readFile(event.dataTransfer.files[0]);
    },
  };

  const full = (items?.length ?? 0) >= MAX_INGREDIENTS;

  const checking = items !== null && !stage;
  let lead = 'Show us your fridge. CulinAI spots the ingredients and writes a recipe around them.';
  if (items) lead = 'Type what you have and we’ll write a recipe around it.';
  if (items?.length) lead = `${from === 'typed' ? 'Here is your list.' : 'Here is what we spotted.'} Tap anything you don’t want to use.`;

  let controls;
  if (stage === 'reading') {
    controls = (
      <div className="flex flex-wrap items-start gap-6">
        {photo && <img src={photo} alt="Your photo" className="h-36 w-36 rounded-[22px] border-4 border-leaf object-cover" />}
        <Working title="Reading your photo" detail="Looking for food we recognize." onCancel={cancel} />
      </div>
    );
  } else if (stage === 'writing') {
    controls = <Working title="Writing your recipe" detail="This can take up to a minute. The picture comes afterwards." onCancel={cancel} />;
  } else if (items) {
    controls = (
      <>
        <form onSubmit={add} className="mb-7 max-w-[520px]">
          <label htmlFor="missed" className="mb-2 block text-lg font-semibold">
            {from === 'typed' ? 'What do you have?' : 'Did we miss something?'}
          </label>
          <div className="flex gap-2.5">
            <input id="missed" ref={typedInput} className="field" value={typed} onChange={(e) => setTyped(e.target.value)} disabled={full} maxLength={(MAX_NAME_LENGTH + 1) * 5} autoComplete="off" enterKeyHint="done" placeholder="Type an ingredient" />
            <button type="submit" className="btn-small h-[54px]" disabled={full}>Add</button>
          </div>
          {full && <p className="mt-2 text-[17px]">That’s the most we can use in one recipe.</p>}
        </form>
        <PreferencesForm value={preferences} onChange={(next: Preferences) => updateStore((s) => ({ ...s, preferences: next }))} />
        {error && <Problem message={error} onRetry={chosen.length ? write : undefined} onDismiss={clearError} />}
        <div className="flex flex-wrap items-center gap-3.5">
          <button type="button" onClick={write} disabled={!chosen.length} className="btn-main">
            {chosen.length ? `Make a recipe with ${chosen.length} ingredient${chosen.length === 1 ? '' : 's'}` : 'Make a recipe'}
          </button>
          <button type="button" onClick={startOver} className="btn">Start over</button>
        </div>
      </>
    );
  } else {
    controls = (
      <>
        {error && (
          <div className="flex flex-wrap items-start gap-5">
            {photo && <img src={photo} alt="Your photo" className="h-36 w-36 rounded-[22px] border-4 border-leaf object-cover" />}
            <div className="min-w-0 flex-1 basis-72">
              <Problem message={error} onRetry={photo ? () => read(photo) : undefined} onDismiss={startOver} />
            </div>
          </div>
        )}
        <div className="flex flex-wrap gap-3.5">
          <button type="button" onClick={() => fileInput.current?.click()} className="btn-main">Add a fridge photo</button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              clearError();
              setItems(allOn(SAMPLE_INGREDIENTS));
              setFrom('sample');
            }}
          >
            Try a sample
          </button>
        </div>
        <p className="mt-4 text-[17px]">
          Any size of JPG, PNG, WebP or GIF. You can also drop a photo on this page, or{' '}
          <button type="button" onClick={startTyping} className="link">type your ingredients</button>.
        </p>
      </>
    );
  }

  return (
    <Layout title="CulinAI: what can I cook with what I have?" seamless onUploadPhoto={uploadPhoto}>
      <Head>
        <meta name="description" content="Take a photo of your fridge. CulinAI spots the ingredients and writes a recipe around them." />
      </Head>
      <div className="bg-lime" {...drag}>
        {/* On a phone the fridge moves above the form once there are ingredients to check in it. */}
        <section className="wrap grid gap-x-16 pt-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.18fr)] md:grid-rows-[1fr_auto_auto_1fr]">
          <div className="min-w-0 md:row-start-2">
            <h1 className="title text-[clamp(44px,6.2vw,82px)] leading-[.98]">What can I cook with what I have?</h1>
            {!stage && <p className="mt-6 max-w-[26em] text-[22px] leading-snug">{lead}</p>}
          </div>
          <div className={`min-w-0 pb-10 pt-8 md:order-none md:row-start-3 md:pb-12 ${checking ? 'order-3' : ''}`}>
            <input
              ref={fileInput}
              type="file"
              accept={PHOTO_TYPES}
              className="hidden"
              onChange={(event) => {
                void readFile(event.target.files?.[0]);
                event.target.value = '';
              }}
            />
            {controls}
          </div>
          <div className={`min-w-0 self-end pt-1 md:sticky md:bottom-0 md:col-start-2 md:row-span-4 md:row-start-1 md:mt-0 md:pt-6 ${checking ? 'mt-8' : ''}`}>
            <Fridge
              items={items ?? allOn(SAMPLE_INGREDIENTS)}
              dropping={dropping}
              onToggle={checking ? (name) => setItems(items.map((item) => (item.name === name ? { ...item, on: !item.on } : item))) : undefined}
            />
          </div>
        </section>
      </div>
      <section className="border-t-4 border-leaf">
        <div className="wrap py-[72px]">
          <h2 className="title mb-2 text-4xl leading-tight sm:text-[40px]">Every recipe tells you how hard it is</h2>
          <p className="mb-9 max-w-[36em] text-[19px]">New to cooking? Start with level 1 or 2 and work your way up.</p>
          <ol className="grid grid-cols-[repeat(auto-fit,minmax(min(190px,100%),1fr))] gap-6">
            {LEVELS.map((level, at) => (
              <li key={level}>
                <DifficultyBars level={at + 1} />
                <h3 className="mb-1 text-[21px] font-bold">{at + 1}. {level}</h3>
                <p className="text-[17px]">{LEVEL_NOTES[at]}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </Layout>
  );
}
