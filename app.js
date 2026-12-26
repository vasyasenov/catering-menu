import { resolve, priceText, changes } from './menu.js';
const get = async (f) => (await fetch(f)).json(), $ = (s) => document.querySelector(s);
const e = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const [raw, now, check] = await Promise.all(['menu.json', 'now.json', 'check.json'].map(get));
const menu = resolve(raw), diff = changes(menu, now);
const tag = (id) => (diff.get(id) ? `<mark>${diff.get(id) === 'new' ? 'New' : 'Changed'}</mark>` : '');
const old = now.map((s, k) => ({ id: 'now' + k, title: s.title, note: s.note, prices: [], items: s.items.map((i) => ({ ...i, prices: [], options: [] })) }));
const item = (i, m) => `<div class="it"><h3>${e(i.name)}${m ? tag(i.id) : ''}</h3>${i.prices.map((p) => `<p class="price">${priceText(p)}</p>`).join('')}${i.desc ? `<p>${e(i.desc)}</p>` : ''}${i.options.length ? `<ul>${i.options.map((o) => `<li>${e(o)}</li>`).join('')}</ul>` : ''}</div>`;
const open = new Set(['salads']);
function draw(after) {
  $('#was').setAttribute('aria-pressed', !after); $('#new').setAttribute('aria-pressed', after);
  const list = after ? menu : old, dishes = menu.flatMap((s) => s.items);
  $('#lead').textContent = after ? `${dishes.filter((i) => diff.get(i.id) === 'new').length} new or rewritten entries and three new sections, with prices shown before a section is opened.` : 'This is the menu as it stands on your Catering page today, with no prices.';
  $('#pdf').hidden = !after;
  $('#menu').innerHTML = list.map((s) => { const on = open.has(s.id); const top = s.prices.length ? s.prices : s.items.flatMap((i) => i.prices);
    return `<div class="sec" data-id="${s.id}"><button aria-expanded="${on}" aria-controls="b-${s.id}"><span class="t">${e(s.title)}</span>${top.length ? `<span class="price">${[...new Set(top.map((p) => (s.id === 'canapes' || s.prices.length ? priceText(p) : p.amount + ' ' + p.unit)))].join(', ')}</span>` : ''}${after ? tag(s.id) : ''}</button><div class="body" id="b-${s.id}" ${on ? '' : 'hidden'}>${s.prices.length || s.note ? `<p class="note">${[...s.prices.map(priceText), s.note].filter(Boolean).map(e).join('. ')}</p>` : ''}${s.intro ? `<p class="intro">${e(s.intro)}</p>` : ''}<div class="items">${s.items.map((i) => item(i, after)).join('')}</div></div></div>`; }).join('');
}
$('#menu').onclick = (ev) => { const b = ev.target.closest('.sec>button'); if (!b) return; const id = b.parentNode.dataset.id, on = !open.has(id); on ? open.add(id) : open.delete(id); b.setAttribute('aria-expanded', on); b.nextElementSibling.hidden = !on; };
$('#was').onclick = () => { open.add('now0'); draw(false); }; $('#new').onclick = () => draw(true);
draw(true);
const cell = (v) => (v === null ? '<td></td>' : v ? '<td class="ok">Matches</td>' : '<td class="no">Differs</td>');
const rows = check.sections.flatMap((s) => s.rows), bad = rows.filter((r) => [r.page, r.drop, r.pdf].includes(false));
$('#verdict').innerHTML = bad.length ? `<b>${bad.length} of ${rows.length} lines differ.</b> Details are below.` : `<b>Yes. All ${rows.length} lines match.</b> I read the text back from the finished page, the drop-downs and the PDF, then compared titles, prices, dishes and descriptions. The page itself shows titles and prices, the dishes are inside the drop-downs.`;
$('#table').innerHTML = check.sections.map((s) => `<details><summary><b>${e(s.title)}</b>, ${s.rows.length} ${s.rows.length === 1 ? 'line' : 'lines'}${s.prices.length ? ', ' + s.prices.join(', ') : ''}</summary><div class="scroll"><table><thead><tr><th>Line</th><th>Catering page</th><th>Drop-down</th><th>PDF</th></tr></thead><tbody>${s.rows.map((r) => `<tr><td>${e(r.text)}</td>${cell(r.page)}${cell(r.drop)}${cell(r.pdf)}</tr>`).join('')}</tbody></table></div></details>`).join('');
$('#nowlead').textContent = `${check.today.length} dishes on your Mains list are different on the page and in the PDF you have online now.`;
$('#diff').innerHTML = '<thead><tr><th>Dish</th><th>Page</th><th>PDF</th></tr></thead><tbody>' + check.today.map((d) => `<tr><td><b>${e(d.name)}</b></td><td data-l="Page">${e(d.page)}</td><td data-l="PDF">${d.pdf ? e(d.pdf) : 'Not in the PDF'}</td></tr>`).join('') + '</tbody>';
document.body.dataset.ready = 1;
