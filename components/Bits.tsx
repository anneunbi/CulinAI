import { LEVELS } from '../lib/recipe';

export function DifficultyBars({ level }: { level: number }) {
  return (
    <div aria-hidden="true" className="mb-3.5 flex gap-[5px]">
      {LEVELS.map((name, at) => (
        <span key={name} className={`h-3.5 max-w-[34px] flex-1 rounded-full ${at < level ? 'bg-sprout' : 'bg-mint'}`} />
      ))}
    </div>
  );
}

/** What the AI is doing right now, with a way out. */
export function Working({ title, detail, onCancel }: { title: string; detail?: string; onCancel: () => void }) {
  return (
    <div className="max-w-[460px]">
      <div role="status">
        <p className="text-2xl font-bold">{title}</p>
        {detail && <p className="mt-1 text-lg">{detail}</p>}
      </div>
      <div aria-hidden="true" className="relative my-5 h-3.5 overflow-hidden rounded-full border-2 border-leaf bg-white">
        <span className="absolute inset-y-0 left-0 w-2/5 animate-slide rounded-full bg-leaf" />
      </div>
      <button type="button" onClick={onCancel} className="btn-small">Cancel</button>
    </div>
  );
}

export function Problem({ message, onRetry, onDismiss }: { message: string; onRetry?: () => void; onDismiss?: () => void }) {
  return (
    <div role="alert" className="mb-7 max-w-[520px] rounded-[22px] border-2 border-tomato bg-white p-5">
      <p className="text-lg font-semibold">{message}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        {onRetry && <button type="button" onClick={onRetry} className="btn-small bg-leaf text-white">Try again</button>}
        {onDismiss && <button type="button" onClick={onDismiss} className="btn-small">Dismiss</button>}
      </div>
    </div>
  );
}

export function Stepper({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (value: number) => void }) {
  const button = 'flex h-12 w-12 items-center justify-center rounded-full border-2 border-leaf bg-white text-2xl font-bold leading-none';
  return (
    <div role="group" aria-label={label} className="flex items-center gap-3 text-xl font-semibold">
      <button type="button" aria-label="One fewer" disabled={value <= 1} onClick={() => onChange(value - 1)} className={button}>−</button>
      <span aria-live="polite" className="min-w-[5.5em] text-center tabular-nums">{value} serving{value === 1 ? '' : 's'}</span>
      <button type="button" aria-label="One more" disabled={value >= max} onClick={() => onChange(value + 1)} className={button}>+</button>
    </div>
  );
}
