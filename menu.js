// One source for the page, the drop-downs and the PDF
export const norm = (s) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9£.]+/g, '').replace(/\.(?!\d)/g, '');
export function resolve(menu) {
  const all = new Map(menu.flatMap((s) => s.items.map((i) => [i.id, i])));
  return menu.map((s) => ({ ...s, prices: s.prices ?? [], items: s.items.map((i) => {
    if (i.from && !all.has(i.from)) throw new Error(`${i.name}: no dish "${i.from}" to take the description from`);
    return { ...i, desc: i.from ? all.get(i.from).desc : i.desc, prices: i.prices ?? (i.price ? [i.price] : []), options: i.options ?? [] };
  }) }));
}
export const priceText = (p) => `${p.label ? p.label + ' ' : ''}${p.amount} ${p.unit}`;
export const amounts = (s) => [...s.prices, ...s.items.flatMap((i) => i.prices)].map(priceText);
// What changed against today's page: 'new', 'changed' or ''
export function changes(menu, now) {
  const alias = { 'Stuffed Pittas': "Stuffed Pitta's", Canapés: 'Canapes' };
  return new Map(menu.flatMap((s) => {
    const old = now.find((n) => n.title === (alias[s.title] ?? s.title));
    return [[s.id, !old ? 'new' : ''], ...s.items.map((i) => {
      const was = old?.items.find((o) => norm(o.name) === norm(i.name));
      return [i.id, !was ? 'new' : norm(was.desc) !== norm(i.desc) ? 'changed' : ''];
    })];
  }));
}
// Every string a reader has to be able to find in a section
export const expected = (s) => [
  { what: 'Section', text: s.title }, ...s.prices.map((p) => ({ what: 'Price', text: priceText(p) })),
  ...(s.note ? [{ what: 'Note', text: s.note }] : []), ...(s.intro ? [{ what: 'Text', text: s.intro }] : []),
  ...s.items.flatMap((i) => [{ what: 'Dish', text: i.name + i.prices.map(priceText).join('') + (i.desc ?? ''), show: i.name }, ...i.options.map((o) => ({ what: 'Option', text: o }))]),
];
// Compares what was read back from each place with the menu
export function compare(menu, places) {
  return menu.map((s) => ({ id: s.id, title: s.title, prices: amounts(s), rows: expected(s).map((e) => ({ what: e.what, text: e.show ?? e.text, ...Object.fromEntries(Object.entries(places).map(([k, v]) => [k, norm(v[s.id] ?? '').includes(norm(e.text))])) })) }));
}
