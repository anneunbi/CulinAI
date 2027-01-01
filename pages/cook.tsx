import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Food, RecipePicture } from '../components/Food';
import Layout from '../components/Layout';
import RecipeNotFound from '../components/NotFound';
import { formatClock, ingredientLine } from '../lib/amounts';
import { ensurePicture } from '../lib/pictures';
import { changeRecipe, type SavedRecipe } from '../lib/store';
import { useRecipe } from '../lib/use-recipe';
import { useTimers } from '../lib/use-timers';

export default function CookPage() {
  const recipe = useRecipe();
  if (recipe) return <Cook key={recipe.id} recipe={recipe} />;
  if (recipe === null) return <Layout title="CulinAI"><p role="status" className="wrap py-16 text-xl">Opening your recipe</p></Layout>;
  return <RecipeNotFound />;
}

/** Keeps the screen on while cooking, where the browser allows it. */
function useScreenOn() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let left = false;
    const keep = async () => {
      if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
      try {
        lock = await navigator.wakeLock.request('screen');
        if (left) await lock.release();
      } catch {
        // Battery savers can refuse; cooking works the same without it.
      }
    };
    void keep();
    document.addEventListener('visibilitychange', keep);
    return () => {
      left = true;
      document.removeEventListener('visibilitychange', keep);
      void lock?.release().catch(() => {});
    };
  }, []);
}

const TALLEST = 'clamp(68px, 10.4vw, 134px)';
const PANEL = 'border-4 border-leaf rounded-[clamp(20px,2.4vw,32px)]';

function Cook({ recipe }: { recipe: SavedRecipe }) {
  const { steps } = recipe;
  const [at, setAt] = useState(0);
  const { timers, toggle, clear } = useTimers(recipe.id);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  useScreenOn();

  useEffect(() => {
    void ensurePicture(recipe);
  }, [recipe]);

  // Start each step at its top, and have screen readers read it out.
  useEffect(() => {
    if (!moved.current) return;
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [at]);

  const go = (step: number) => {
    moved.current = true;
    setAt(Math.max(0, Math.min(steps.length, step)));
  };

  const done = at >= steps.length;
  const step = steps[Math.min(at, steps.length - 1)];
  const scale = recipe.servings && recipe.cookFor ? recipe.cookFor / recipe.servings : 1;
  const needs = step.uses.map((i) => recipe.ingredients[i]).slice(0, 8);
  const full = step.timerSeconds;
  const timer = timers[at] ?? { left: full, end: null };
  const others = steps
    .map((s, i) => ({ step: s, i, timer: timers[i] }))
    .filter(({ i, timer: t }) => i !== at && t && (t.end !== null || t.left === 0));
  const timerLabel = timer.end !== null ? 'Pause' : timer.left === 0 ? 'Reset timer' : timer.left < full ? 'Resume' : 'Start timer';

  return (
    <div className="flex min-h-[100dvh] flex-col gap-[clamp(18px,2.4vw,30px)] bg-lime px-[clamp(20px,4vw,56px)] pb-[clamp(18px,2.6vw,36px)] pt-[clamp(14px,2vw,26px)] leading-[1.3]">
      <Head>
        <title>{`Cooking: ${recipe.title} | CulinAI`}</title>
      </Head>
      <header className="flex items-center justify-between gap-4">
        <p className="text-[clamp(17px,1.7vw,21px)] font-semibold [text-wrap:balance]">{recipe.title}</p>
        <Link href={`/recipe?id=${recipe.id}`} className="flex min-h-[44px] flex-none items-center gap-2.5 text-lg font-semibold">
          Close
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
            <path d="M2 2l12 12M14 2L2 14" />
          </svg>
        </Link>
      </header>

      {!done && (
        <>
          <ol aria-label="Steps" className="grid gap-[clamp(6px,1vw,14px)]" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
            {steps.map((s, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-current={i === at ? 'step' : undefined}
                  aria-label={`Step ${i + 1}: ${s.label}`}
                  className={`flex min-h-[48px] w-full flex-col gap-2 text-left text-[clamp(14px,1.5vw,19px)] ${i === at ? 'font-extrabold' : 'font-medium'}`}
                >
                  <span className={`block h-3.5 w-full rounded-full border-2 border-leaf ${i <= at ? 'bg-leaf' : 'bg-white'}`} />
                  <span className={`max-w-full truncate ${steps.length > 5 ? 'hidden md:block' : ''}`}>{s.label}</span>
                </button>
              </li>
            ))}
          </ol>
          {steps.length > 5 && <p className="-mt-6 text-[17px] font-semibold md:hidden">Step {at + 1} of {steps.length}: {step.label}</p>}

          <main className="flex flex-1 flex-wrap items-stretch gap-[clamp(16px,3vw,44px)]">
            <section className="flex min-w-0 flex-[999_1_min(500px,100%)] flex-col justify-between gap-[clamp(18px,2.4vw,32px)]">
              <h1 ref={heading} tabIndex={-1} className={`font-extrabold leading-[1.06] tracking-[-0.018em] outline-none [text-wrap:pretty] ${step.text.length > 130 ? 'text-[clamp(26px,3.8vw,50px)]' : 'text-[clamp(31px,5vw,66px)]'}`}>
                {step.text}
              </h1>
              {needs.length > 0 && (
                <div className={`${PANEL} bg-ice px-[clamp(10px,2vw,28px)] pt-[clamp(14px,1.8vw,24px)]`}>
                  <ul aria-label="For this step" className="grid grid-cols-[repeat(var(--phone),minmax(0,1fr))] gap-x-2.5 md:grid-cols-[repeat(var(--wide),minmax(0,1fr))]" style={{ '--phone': Math.min(needs.length, 4), '--wide': needs.length } as React.CSSProperties}>
                    {needs.map((item, i) => (
                      <li key={i}>
                        <span className="-mx-[5px] flex h-[clamp(80px,11.8vw,150px)] items-end justify-center border-b-8 border-shelf">
                          <Food name={item.name} tallest={TALLEST} />
                        </span>
                        <span className="block pb-3.5 pt-3 text-center text-[clamp(15px,1.7vw,21px)] font-semibold leading-[1.2] [overflow-wrap:anywhere]">{ingredientLine(item, scale)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
            {full > 0 && (
              <section aria-label="Timer" className={`${PANEL} flex flex-[1_1_300px] flex-wrap content-center items-center justify-center gap-[clamp(14px,2vw,26px)] bg-white p-[clamp(12px,2vw,28px)]`}>
                <div className="relative aspect-square w-[clamp(104px,20vw,256px)]">
                  <svg aria-hidden="true" viewBox="0 0 200 200" className="block w-full -rotate-90">
                    <circle cx="100" cy="100" r="88" fill="none" stroke="#DDEBD3" strokeWidth="16" />
                    {timer.left < full && (
                      <circle cx="100" cy="100" r="88" fill="none" stroke="#E5432D" strokeWidth="16" strokeLinecap="round" strokeDasharray="553" strokeDashoffset={Math.round((553 * timer.left) / full)} />
                    )}
                  </svg>
                  <span role="timer" className={`absolute inset-0 flex items-center justify-center font-extrabold tabular-nums tracking-[-0.02em] ${timer.left >= 3600 ? 'text-[clamp(22px,3.6vw,46px)]' : 'text-[clamp(28px,5vw,64px)]'}`}>
                    {timer.left ? formatClock(timer.left) : 'Done'}
                  </span>
                </div>
                <button type="button" onClick={() => toggle(at, full)} className="min-h-[56px] rounded-[18px] border-2 border-leaf bg-white px-[26px] text-xl font-bold">{timerLabel}</button>
              </section>
            )}
          </main>
        </>
      )}

      {done && (
        <main className="flex flex-1 flex-wrap content-center items-center gap-x-14 gap-y-10">
          <div className="min-w-0 flex-[1_1_320px]">
            <h1 ref={heading} tabIndex={-1} className="title mb-4 text-[clamp(46px,7vw,92px)] leading-[.98] outline-none">It’s ready</h1>
            <p className="mb-7 max-w-[24em] text-[21px] leading-[1.4]">
              {recipe.saved ? 'This recipe is saved, so you can make it again.' : 'Would you make it again? Save it and it will be waiting for you.'}
            </p>
            <div className="flex flex-wrap gap-3.5">
              {recipe.saved ? (
                <Link href="/saved" className="btn-main" onClick={clear}>See saved recipes</Link>
              ) : (
                <button type="button" onClick={() => changeRecipe(recipe.id, { saved: true })} className="btn-main">Save recipe</button>
              )}
              <button type="button" onClick={() => go(steps.length - 1)} className="btn">Back to the last step</button>
            </div>
          </div>
          <div className="min-w-0 flex-[1_1_320px]"><RecipePicture recipe={recipe} /></div>
        </main>
      )}

      {others.length > 0 && (
        <div className="flex flex-wrap gap-2.5">
          {others.map(({ step: s, i, timer: t }) => (
            <button key={i} type="button" onClick={() => go(i)} className={`min-h-[48px] rounded-full px-5 text-lg font-semibold tabular-nums ${t.left ? 'bg-white' : 'bg-leaf text-white'}`}>
              {s.label} {t.left ? `timer ${formatClock(t.left)}` : 'timer done'}
            </button>
          ))}
        </div>
      )}
      <p role="status" className="sr-only">
        {steps.filter((_, i) => timers[i]?.left === 0).map((s) => `${s.label} timer done.`).join(' ')}
      </p>

      {!done && (
        <nav aria-label="Move between steps" className="sticky bottom-0 -mx-2 mt-auto flex flex-wrap items-center gap-3 bg-lime px-2 py-2">
          {at > 0 && <button type="button" onClick={() => go(at - 1)} className="min-h-[66px] rounded-[20px] border-2 border-leaf px-[26px] text-[21px] font-semibold">Back</button>}
          <button type="button" onClick={() => go(at + 1)} className="ml-auto min-h-[66px] rounded-[20px] bg-leaf px-[clamp(26px,4vw,52px)] text-[21px] font-bold text-white">
            {at >= steps.length - 1 ? 'Finish' : `Next: ${steps[at + 1].label.toLowerCase()}`}
          </button>
        </nav>
      )}
    </div>
  );
}
