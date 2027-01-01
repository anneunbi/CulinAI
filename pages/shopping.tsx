import { useState, type FormEvent } from 'react';
import Layout from '../components/Layout';
import { cleanText } from '../lib/recipe';
import { addToShopping, updateStore, useStore } from '../lib/store';

export default function Shopping() {
  const items = useStore()?.shopping;
  const [text, setText] = useState('');
  const bought = items?.filter((item) => item.done).length ?? 0;

  const add = (event: FormEvent) => {
    event.preventDefault();
    const item = cleanText(text, 80);
    if (item) addToShopping([item]);
    setText('');
  };
  const toggle = (id: string) => updateStore((s) => ({ ...s, shopping: s.shopping.map((i) => (i.id === id ? { ...i, done: !i.done } : i)) }));

  return (
    <Layout title="Shopping list | CulinAI" banner={<div className="wrap pb-10 pt-3"><h1 className="title text-[clamp(40px,5.4vw,70px)] leading-none">Shopping list</h1></div>}>
      {items && (
        <div className="wrap py-12">
          <div className="max-w-[620px]">
            <form onSubmit={add} className="no-print mb-8">
              <label htmlFor="item" className="mb-2 block text-lg font-semibold">Add something</label>
              <div className="flex gap-2.5">
                <input id="item" className="field" value={text} maxLength={80} autoComplete="off" enterKeyHint="done" onChange={(e) => setText(e.target.value)} />
                <button type="submit" className="btn-small h-[54px]">Add</button>
              </div>
            </form>
            {items.length ? (
              <ul>
                {items.map((item) => (
                  <li key={item.id} className="border-b-2 border-line">
                    <label className="flex min-h-16 cursor-pointer items-center gap-4 py-2 text-xl">
                      <input type="checkbox" checked={item.done} onChange={() => toggle(item.id)} className="h-7 w-7 flex-none accent-leaf" />
                      <span className={item.done ? 'line-through opacity-70' : ''}>{item.text}</span>
                    </label>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xl">Your list is empty. When a recipe needs something you don’t have, you can add it here with one tap.</p>
            )}
            {items.length > 0 && (
              <div className="no-print mt-7 flex flex-wrap gap-3">
                {bought > 0 && (
                  <button type="button" className="btn-small" onClick={() => updateStore((s) => ({ ...s, shopping: s.shopping.filter((i) => !i.done) }))}>
                    Clear {bought} bought
                  </button>
                )}
                <button type="button" className="btn-small" onClick={() => window.print()}>Print</button>
              </div>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
}
