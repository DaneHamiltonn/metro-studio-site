// Translates the page from ready-made files in /translations, so it is instant
// and uses none of the AI allowance. Each piece of text is looked up whole, with
// links kept as <0>numbered tags</0> so sentences stay in one piece.

const SKIP = '#stories, #turns, #languages, [data-keep], script, style, svg';
const ATTRIBUTES = ['placeholder', 'aria-label', 'alt'];
const tidy = (s) => s.replace(/\s+/g, ' ').trim();

const units = new Map(); // element -> { key, nodes, kids }
const labels = [];       // { el, name, key }

function serialise(el) {
  let n = 0;
  return tidy([...el.childNodes].map((c) => (c.nodeType === 3 ? c.data : c.nodeType !== 1 ? '' : c.localName === 'br' ? ' <br> ' : `<${n}>${tidy(c.textContent)}</${n++}>`)).join(''));
}

export function collect(root = document.body) {
  const walk = (el) => {
    if (el.matches(SKIP)) return;
    for (const name of ATTRIBUTES) if (el.getAttribute(name)) labels.push({ el, name, key: el.getAttribute(name) });
    if ([...el.childNodes].some((c) => c.nodeType === 3 && /\p{L}/u.test(c.data))) {
      if (!units.has(el)) units.set(el, { key: serialise(el), nodes: [...el.childNodes] });
    } else for (const c of el.children) walk(c);
  };
  walk(root);
  return [...new Set([...[...units.values()].map((u) => u.key), ...labels.map((l) => l.key)])];
}

let words = {};
const original = new WeakMap();
function put(el, { nodes }, text) {
  const kids = nodes.filter((n) => n.nodeType === 1 && n.localName !== 'br');
  for (const k of kids) if (!original.has(k)) original.set(k, [...k.childNodes]);
  if (text === undefined) { // back to English
    for (const k of kids) k.replaceChildren(...original.get(k));
    return el.replaceChildren(...nodes);
  }
  const out = [];
  let at = 0;
  for (const m of text.matchAll(/<(\d+)>([\s\S]*?)<\/\1>|<br>/g)) {
    out.push(text.slice(at, m.index));
    if (m[1] === undefined) out.push(document.createElement('br'));
    else if (kids[m[1]]) { kids[m[1]].textContent = m[2]; out.push(kids[m[1]]); }
    at = m.index + m[0].length;
  }
  out.push(text.slice(at));
  el.replaceChildren(...out);
}

export async function translate(code) {
  words = {};
  if (code) {
    const res = await fetch(`translations/${code}.json`);
    if (!res.ok) throw new Error('No translation');
    words = await res.json();
  }
  for (const [el, unit] of units) put(el, unit, code ? words[unit.key] : undefined);
  for (const { el, name, key } of labels) el.setAttribute(name, words[key] || key);
}

// For text written by the page itself. {name} marks a value to fill in.
export const t = (text, values = {}) => (words[text] || text).replace(/\{(\w+)\}/g, (_, k) => values[k] ?? '');
