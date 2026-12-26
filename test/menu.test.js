import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process';
import { resolve, compare, norm, amounts } from '../menu.js';
const load = (f) => JSON.parse(readFileSync(new URL('../' + f, import.meta.url))), raw = load('menu.json'), now = load('now.json'), menu = resolve(raw);
const sec = (id) => menu.find((s) => s.id === id), dish = (id, n) => sec(id).items.find((i) => norm(i.name) === norm(n));
const pages = execFileSync('pdftotext', ['-raw', new URL('../menu-draft.pdf', import.meta.url).pathname, '-']).toString().split('\f'), at = [1, 2, 3, 3, 4, 4, 5, 6];
const pdf = Object.fromEntries(menu.map((m, k) => [m.id, pages[at[k]]]));
test('prices from the brief', () => {
  assert.deepEqual(menu.map((s) => [s.id, amounts(s)]), [['salads', ['£2.50 per person']], ['pittas', ['£7.50 per person']], ['focaccia', ['£7.50 per person']], ['grab-go', []], ['breakfast', ['£2.50 per person', '£3.50 per person']], ['canapes', ['Vegetarian £1.75 each', 'Meat or fish £2.50 each']], ['mains', []], ['sweets', []]]);
});
test('focaccia list: eight sandwiches, seven share the pitta descriptions', () => {
  assert.deepEqual(sec('focaccia').items.map((i) => i.name), ['CLASSIC CHICKEN CAESAR', 'KOREAN CHICKEN', 'CAPRESE', 'CHEESE & PICKLE', 'LEBANESE HALLOUMI CAESAR', 'CHICKEN MILANESE', 'CHICKEN BANH MI', 'AUBERGINE']);
  for (const i of sec('focaccia').items.slice(1)) assert.equal(i.desc, sec('pittas').items.find((p) => p.id === i.from).desc);
});
test('texts from the brief are word for word', () => {
  assert.equal(dish('salads', 'coleslaw').desc, 'A classic crunchy coleslaw made with fresh shredded cabbage, carrots and onion, with rich mayonnaise.');
  assert.equal(sec('grab-go').intro, 'Make lunch easy with our individually packaged catering options. Most of our menu can be prepared as convenient single portions for occasions when platters don’t work. Perfect for meetings or busy days on the go.');
  assert.equal(dish('canapes', 'Fresh vegetable crudités, breadsticks and Middle Eastern dips').desc, 'Thinly sliced vegetables served with dips such as Shatta, Harissa, Chermoula, Tzatziki, Hummus and Labneh.');
  assert.equal(dish('canapes', 'Crostini & Croustades').options.length, 9);
});
test('no dish from today is lost, apart from the canapés the brief replaces', () => {
  const have = new Set(menu.flatMap((s) => s.items.map((i) => norm(i.name))));
  assert.deepEqual(now.flatMap((s) => s.items).filter((i) => !have.has(norm(i.name))).map((i) => i.name), ['MIXED CROSTINI AND/OR CRISPBREADS', 'MIXED CROUSTADES AND/OR TARTLETS', 'FRESH VEGETABLE CRUDITÉ & MIDDLE EASTERN DIPS', 'BREADSTICKS, CRISPBREADS & CRACKERS']);
});
test('the finished PDF matches the menu', () => assert.deepEqual(compare(menu, { pdf }).flatMap((s) => s.rows).filter((r) => !r.pdf), []));
test('a wrong price or word in the PDF is caught', () => {
  const bad = (id, a, b) => { assert.ok(pdf[id].includes(a)); return compare(menu, { pdf: { ...pdf, [id]: pdf[id].replace(a, b) } }).flatMap((s) => s.rows).filter((r) => !r.pdf).length; };
  assert.equal(bad('pittas', '£7.50', '£7.00'), 1); assert.equal(bad('canapes', '£1.75', '£17.5'), 1); assert.equal(bad('mains', 'Omani', 'Roman'), 1);
});
test('saved check is clean and covers every line', () => { const rows = load('check.json').sections.flatMap((s) => s.rows); assert.ok(rows.length > 110); assert.equal(rows.filter((r) => [r.page, r.drop, r.pdf].includes(false)).length, 0); });
