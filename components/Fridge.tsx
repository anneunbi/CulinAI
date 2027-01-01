import { useSyncExternalStore } from 'react';
import { shelves } from '../lib/shelves';
import { Food } from './Food';

export interface FridgeItem {
  name: string;
  on: boolean;
}

const NARROW = '(max-width: 479px)';
const watchNarrow = (changed: () => void) => {
  const query = window.matchMedia(NARROW);
  query.addEventListener('change', changed);
  return () => query.removeEventListener('change', changed);
};

interface Props {
  items: FridgeItem[];
  /** Left out when the fridge is only a picture. */
  onToggle?: (name: string) => void;
  dropping: boolean;
}

export default function Fridge({ items, onToggle, dropping }: Props) {
  // Names need more room than a phone gives four of them.
  const narrow = useSyncExternalStore(watchNarrow, () => window.matchMedia(NARROW).matches, () => false);
  const rows: (FridgeItem[] | null)[] = shelves(items, narrow && onToggle ? 3 : 4);
  while (rows.length < 2) rows.push(null);
  return (
    <div className="relative rounded-t-[44px] bg-white px-[22px] pt-[22px] shadow-[0_0_0_4px_#0F4D22]" aria-hidden={onToggle ? undefined : true}>
      <div className="flex flex-col gap-3.5 rounded-t-[26px] bg-ice px-3 pt-3.5 sm:px-[18px]">
        {rows.map((row, at) => (
          <div key={at} className="flex min-h-[148px] items-end justify-around gap-1 border-b-8 border-shelf sm:gap-2">
            {row?.map((item) => {
              const inside = (
                <>
                  <span
                    className={`max-w-full rounded-[14px] px-1.5 py-[5px] text-center text-[15px] font-semibold leading-tight [overflow-wrap:anywhere] sm:px-3 ${onToggle ? '' : 'invisible'} ${item.on ? 'bg-lime' : 'bg-white line-through'}`}
                  >
                    {item.name}
                  </span>
                  <span className={`flex w-full justify-center ${item.on ? '' : 'opacity-25'}`}>
                    <Food name={item.name} tallest="108px" />
                  </span>
                </>
              );
              const box = 'flex min-w-0 flex-1 flex-col items-center gap-2';
              return onToggle ? (
                <button key={item.name} type="button" aria-pressed={item.on} onClick={() => onToggle(item.name)} className={box}>
                  {inside}
                </button>
              ) : (
                <span key={item.name} className={box}>{inside}</span>
              );
            })}
          </div>
        ))}
        <div aria-hidden="true" className="grid grid-cols-2 gap-3.5">
          {[0, 1].map((drawer) => (
            <div key={drawer} className="h-[84px] rounded-t-[14px] bg-drawer pt-3.5">
              <div className="mx-auto h-2 w-[72px] rounded-full bg-white" />
            </div>
          ))}
        </div>
      </div>
      {dropping && (
        <div className="absolute inset-0 flex items-center justify-center rounded-t-[44px] border-4 border-dashed border-leaf bg-lime/90 p-6 text-center text-3xl font-extrabold">
          Drop your photo here
        </div>
      )}
    </div>
  );
}
