/** Spreads items over shelves of up to `most`, with the fuller shelves below. */
export function shelves<T>(items: T[], most = 4): T[][] {
  const count = Math.ceil(items.length / most);
  const rows: T[][] = [];
  let at = 0;
  for (let row = 0; row < count; row++) {
    const size = Math.floor((items.length - at) / (count - row));
    rows.push(items.slice(at, at + size));
    at += size;
  }
  return rows;
}
