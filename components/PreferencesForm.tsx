import { CUISINES, DIETS, MAX_SERVINGS, TIME_LIMITS, type Preferences } from '../lib/recipe';
import { Stepper } from './Bits';

function summary(p: Preferences): string {
  return [
    ...p.diets,
    p.avoid && `no ${p.avoid}`,
    p.cuisine,
    p.maxMinutes && `up to ${p.maxMinutes} minutes`,
    `${p.servings} serving${p.servings === 1 ? '' : 's'}`,
  ].filter(Boolean).join(', ');
}

export default function PreferencesForm({ value, onChange }: { value: Preferences; onChange: (value: Preferences) => void }) {
  const set = (change: Partial<Preferences>) => onChange({ ...value, ...change });
  const label = 'mb-2 block text-lg font-semibold';
  return (
    <details className="group mb-7 max-w-[520px] rounded-[22px] border-2 border-leaf bg-white">
      <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 rounded-[20px] px-5 py-3 text-lg [&::-webkit-details-marker]:hidden">
        <span>
          <span className="block font-bold">Diet, allergies, time and servings</span>
          <span className="block">{summary(value)}</span>
        </span>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" className="flex-none group-open:rotate-180">
          <path d="M2 5l6 6 6-6" />
        </svg>
      </summary>
      <div className="flex flex-col gap-6 border-t-2 border-line p-5">
        <fieldset>
          <legend className={label}>Diet</legend>
          <div className="flex flex-wrap gap-2">
            {DIETS.map((diet) => {
              const on = value.diets.includes(diet);
              return (
                <button
                  key={diet}
                  type="button"
                  aria-pressed={on}
                  onClick={() => set({ diets: on ? value.diets.filter((d) => d !== diet) : [...value.diets, diet] })}
                  className={`min-h-[44px] rounded-full border-2 border-leaf px-4 text-[17px] font-semibold ${on ? 'bg-leaf text-white' : 'bg-white'}`}
                >
                  {diet}
                </button>
              );
            })}
          </div>
        </fieldset>
        <div>
          <label htmlFor="avoid" className={label}>Allergies and foods to leave out</label>
          <input id="avoid" className="field" maxLength={200} autoComplete="off" placeholder="Peanuts, shellfish" value={value.avoid} onChange={(e) => set({ avoid: e.target.value })} />
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <label htmlFor="time" className={label}>Time</label>
            <select id="time" className="field" value={value.maxMinutes ?? ''} onChange={(e) => set({ maxMinutes: Number(e.target.value) || null })}>
              <option value="">Any</option>
              {TIME_LIMITS.map((limit) => <option key={limit} value={limit}>Up to {limit} minutes</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="cuisine" className={label}>Cuisine</label>
            <select id="cuisine" className="field" value={value.cuisine} onChange={(e) => set({ cuisine: e.target.value })}>
              <option value="">Any</option>
              {CUISINES.map((cuisine) => <option key={cuisine}>{cuisine}</option>)}
            </select>
          </div>
        </div>
        <Stepper label="Servings" value={value.servings} max={MAX_SERVINGS} onChange={(servings) => set({ servings })} />
      </div>
    </details>
  );
}
