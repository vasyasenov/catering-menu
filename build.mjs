// Prints the PDF, then reads the page, the drop-downs and the PDF back and compares them
import { chrome, serve } from './tools/chrome.mjs'; import { writeFileSync, readFileSync, existsSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { resolve, compare } from './menu.js';
const menu = resolve(JSON.parse(readFileSync('menu.json'))), today = JSON.parse(readFileSync('today-diff.json'));
if (!existsSync('check.json')) writeFileSync('check.json', JSON.stringify({ sections: [], today }));
const s = await serve('.'), c = await chrome();
try {
  const p = await c.page(s.url + 'print.html', { width: 794, height: 1123 });
  const over = await p.run(`[...document.querySelectorAll('.p')].map(p=>{const r=p.getBoundingClientRect();return Math.max(...[...p.querySelectorAll('.i,.intro')].map(i=>i.getBoundingClientRect().bottom),0)-(r.top+r.height*.885)}).filter(x=>x>0)`);
  if (over.length) throw new Error('PDF text runs into the footer: ' + over);
  writeFileSync('menu-draft.pdf', await p.pdf());
  const pages = execFileSync('pdftotext', ['-raw', 'menu-draft.pdf', '-']).toString().split('\f');
  const pdf = Object.fromEntries(menu.map((m, k) => [m.id, pages[[1, 2, 3, 3, 4, 4, 5, 6][k]]]));
  const q = await c.page(s.url);
  const read = await q.run(`Object.fromEntries([...document.querySelectorAll('.sec')].map(s=>{s.querySelector('.body').hidden=false;const b=s.querySelector('.body').cloneNode(true);b.querySelectorAll('mark').forEach(m=>m.remove());return[s.dataset.id,[s.querySelector('button .t').textContent+' '+(s.querySelector('button .price')?.textContent??''),s.querySelector('button .t').textContent+' '+b.textContent]]}))`);
  const sections = compare(menu, { page: Object.fromEntries(Object.entries(read).map(([k, v]) => [k, v[0]])), drop: Object.fromEntries(Object.entries(read).map(([k, v]) => [k, v[1]])), pdf });
  for (const x of sections) for (const r of x.rows) if (!['Section', 'Price'].includes(r.what)) r.page = null;
  writeFileSync('check.json', JSON.stringify({ sections, today }, null, 1));
  const rows = sections.flatMap((x) => x.rows.map((r) => ({ s: x.id, ...r }))), bad = rows.filter((r) => [r.page, r.drop, r.pdf].includes(false));
  console.log(pages.length - 1, 'pages,', rows.length, 'lines, mismatches:', bad); console.log('page errors:', q.errors, p.errors); process.exitCode = bad.length ? 1 : 0;
} finally { await c.close(); s.close(); }
