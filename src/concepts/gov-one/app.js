import { createForm, oklch } from './form.js?v=5f96a6f1';
import * as engine from './engine.js?v=5f96a6f1';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dark = matchMedia('(prefers-color-scheme: dark)');
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 5.500 19.500 12 13 18.500"/></svg>';

// ---------------------------------------------------------------- Colour and form

// Hue, then the glaze: lightness and strength.
const GLAZE = {
  dot: [185, 0.8, 0.13], quiet: [230, 0.8, 0.012], umbrella: [255, 0.7, 0.16], rings: [8, 0.74, 0.15], briefcase: [292, 0.62, 0.17], duck: [95, 0.89, 0.17],
  teacup: [58, 0.8, 0.12], scales: [325, 0.68, 0.18], equals: [215, 0.76, 0.13], badge: [256, 0.55, 0.18], car: [27, 0.63, 0.21], mortarboard: [275, 0.55, 0.17],
  people: [45, 0.75, 0.16], tree: [148, 0.7, 0.16], house: [38, 0.69, 0.16], coin: [84, 0.8, 0.15], plane: [232, 0.72, 0.14],
  passport: [262, 0.48, 0.16], hardhat: [75, 0.83, 0.17],
};
const PALE = new Set(['duck', 'coin', 'hardhat', 'teacup']); // yellows need a lighter room or they turn to mustard

// What people type, and what it becomes. Checked in order, so the specific comes first.
// The first entry matters most. For grief, loss, abuse and crisis nothing should
// be playful: no object, no colour, no movement. Just the dot, and the help.
const WORDS = [
  ['quiet', /\b(died|dead|death|dies|dying|passed away|killed)\b|funeral|cremat|coroner|probate|bereave|widow|stillb|miscarr|abortion|terminat(ed|ion) (of )?(my |a )?pregnan|pregnancy loss|(lost|losing|loss of) (my |our |a |the )?(baby|babies|child|children|son|daughter|kids?|mum|dad|mother|father|husband|wife|partner|home|house)|terminal(ly)? ill|end of life|cancer|suicid|kill (my|him|her|them)sel|self.?harm|want to die|abuse|abusive|(hits?|hitting|hurts?|beats?|threatens?|threatening|controls?|stalk(s|ing)?) me|violen|rape|sexual(ly)? assault|assault|forced marriage|\bfgm\b|slavery|traffick|missing person|homeless|evict|repossess|divorc|separat(ed|ing|ion)|deport|food bank|bailiff|\bdebts?\b|in care|taken into care|custody/],
  ['badge', /blue bad|disabled (badge|park)|park.*disab/],
  ['passport', /passport|\bvisa|evisa|immigra|asylum|settle(d|ment)|citizenship test|sponsor|share code/],
  ['plane', /travel|abroad|holiday(s)? (in|to)|flight|fly|embassy|foreign|\beta\b|ehic|ghic/],
  ['car', /\bcar\b|\bcars\b|driv|vehicle|\bmot\b|road tax|car tax|licen[cs]e plate|number plate|parking|dvla|sorn|clean air|highway|dart ?charge|motorbike|van\b/],
  ['house', /hous(e|ing)|home|rent|landlord|\btenan|mortgage|council|deposit|evict|homeless|stamp duty|pothole|\bbins?\b|recycl|planning|neighbour/],
  ['duck', /child|baby|babies|nursery|matern|patern|pregnan|adopt|foster|\bkids?\b|toddler|midwife/],
  ['mortarboard', /student|school|universit|college|apprentic|\bstudy|degree|teacher|exam|gcse|a.?level|\bcourse/],
  ['rings', /marr(y|iage|ied)|wedding|civil partner|divorc|birth|death|died|funeral|probate|will\b|power of attorney|bereave|change (my|your)? ?name/],
  ['equals', /disab|\bpip\b|attendance allowance|wheelchair|carer|access to work/],
  ['umbrella', /benefit|universal credit|credit|allowance|cost of living|low income|\besa\b|jobseeker|winter fuel|food bank/],
  ['coin', /\btax|hmrc|\bvat\b|national insurance|self assess|\bmoney|debt|payment|refund|paye|bank holiday|savings|\bpay\b/],
  ['people', /employ(er|ing|ee|ees)|hir(e|ing)|staff|payroll|redundan|dismiss|minimum wage/],
  ['briefcase', /business|company|companies house|sole trader|self.?employ|start.?up|import|export|trade ?mark|patent/],
  ['hardhat', /\bjob|work|pension|retire|holiday|sick (pay|leave)|contract|career|\bcv\b|wage|salary/],
  ['scales', /court|crime|police|legal|\blaw|jury|prison|solicitor|victim|claim|appeal|tribunal|rights|fine\b|stolen/],
  ['tree', /flood|environment|farm|wildlife|tree|countryside|river|waste|fishing|energy|weather|garden/],
  ['teacup', /vot(e|ing)|elect(ion|oral)|citizen|volunteer|honours|life in the uk|parliament|census|king|tea\b/],
];
const formFor = (text) => { const t = ` ${text.toLowerCase()} `; return WORDS.find(([, re]) => re.test(t))?.[0]; };

const small = () => innerWidth < 861;
const canvas = $('#room');
const room = createForm(canvas, { calm, onColour: (css) => { pageColour = css; paint(); } });
let pageColour = '';
// On a phone the page itself takes the room's colour, right to the edges of the screen.
function paint() { document.documentElement.style.backgroundColor = room && small() ? pageColour : ''; }
let shown = 'dot';
function show(name, neutral = false) {
  shown = name;
  const [h, L, C] = GLAZE[name];
  const plain = name === 'dot' || name === 'quiet' || neutral;
  const bg = dark.matches
    ? oklch(plain ? 0.215 : 0.3, plain ? 0.003 : 0.062, h)
    : oklch(plain ? 0.92 : PALE.has(name) ? 0.925 : 0.885, plain ? 0.002 : PALE.has(name) ? 0.075 : 0.062, h);
  const ob = dark.matches ? oklch(L * 0.93, C, h) : oklch(L, C, h);
  room?.become(name === 'quiet' ? 'dot' : name);
  room?.still(name === 'quiet');
  room?.room(bg, ob, dark.matches);
}

// ---------------------------------------------------------------- Where the form sits

let asking = false;
let current = null; // the service in the middle of the screen
const services = $$('.service');

// On a phone the porcelain is part of the page: it scrolls with the question, is
// pinned above the services, and sits at the top of an answer. The browser does
// the moving, so it can never lag behind the words.
const SLOTS = { hero: $('#slot-hero'), services: $('#slot-services'), answer: $('#slot-answer') };
function settle() {
  const phone = small();
  const home = !phone ? document.body : asking ? SLOTS.answer : SLOTS.hero.getBoundingClientRect().bottom < 0 ? SLOTS.services : SLOTS.hero;
  if (canvas.parentNode === home && phone === settle.phone) return;
  settle.phone = phone;
  room?.flat(phone);
  if (canvas.parentNode !== home) home.prepend(canvas);
  paint();
  room?.moved();
}

function arrange() {
  const vh = innerHeight;
  const list = $('#services').getBoundingClientRect();
  const rest = $('.rest').getBoundingClientRect();
  let lift = 0;
  settle();
  if (small()) room?.place(0.5, 0.55, 0.32);
  else if (asking) {
    room?.place(0.78, 0.53, 0.235);
  } else if (list.top > vh * 0.45) {
    room?.place(0.775, 0.535, 0.275);
  } else {
    room?.place(0.76, 0.53, 0.245);
    lift = Math.max(0, (vh * 0.98 - rest.top) / vh); // leaves with the page
  }
  room?.lift(lift);

  // The service nearest the middle of the screen is the one the porcelain becomes.
  const inList = !asking && list.top < vh * 0.45 && rest.top > vh * 0.3;
  $('#services').classList.toggle('live', inList);
  let best = null;
  if (inList) {
    const middle = vh * (small() ? 0.62 : 0.5);
    let near = Infinity;
    for (const s of services) {
      const r = s.getBoundingClientRect();
      const d = Math.max(r.top - middle, middle - r.bottom, 0);
      if (d < near) { near = d; best = s; }
    }
  }
  if (best !== current) {
    current?.classList.remove('on');
    best?.classList.add('on');
    current = best;
    if (best) show(best.dataset.form);
    else if (!asking && list.top >= vh * 0.45) show(formFor(input.value) || 'dot');
    else if (!asking && small()) show('dot'); // the page goes back to its own grey
  }
}
// Words slide under the pinned porcelain. Once they are well behind it they fade,
// or they would show again above it, behind the phone's clock.
const under = new IntersectionObserver((all) => {
  for (const { target, isIntersecting, boundingClientRect: r, rootBounds } of all) target.classList.toggle('gone', !isIntersecting && r.bottom <= (rootBounds?.top ?? 0) + 1);
}, { rootMargin: '-14% 0px 0px 0px' });
for (const n of $$('#h-services, .service h3, .service > p, .reveal, .topics li')) under.observe(n);

let queued = false;
const rearrange = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; arrange(); }); } };
addEventListener('scroll', () => { room?.scrolling(); rearrange(); }, { passive: true });
addEventListener('resize', rearrange);
dark.addEventListener('change', () => show(shown));

for (const b of $$('.reveal')) {
  b.addEventListener('click', () => {
    const open = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(open));
    const box = document.getElementById(b.getAttribute('aria-controls'));
    box.hidden = !open;
    if (open && !calm) box.animate([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
    rearrange();
  });
}

// Lean towards the pointer. Drag to turn it over.
addEventListener('pointermove', (e) => { if (!calm && e.pointerType === 'mouse') room?.lean(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5); }, { passive: true });
{
  const pad = $('#touch');
  let at = null;
  pad.addEventListener('pointerdown', (e) => { at = [e.clientX, e.clientY]; pad.setPointerCapture(e.pointerId); });
  pad.addEventListener('pointermove', (e) => {
    if (!at) return;
    room?.push((e.clientX - at[0]) * 0.009, (e.clientY - at[1]) * 0.005);
    at = [e.clientX, e.clientY];
  });
  for (const end of ['pointerup', 'pointercancel']) pad.addEventListener(end, () => { at = null; });
}

// ---------------------------------------------------------------- Just type

const input = $('#q');
const say = $('#say');
let intro = [];
const REST = 'What do you need?';
const fit = (text) => { say.dataset.long = text.length <= 19 ? 0 : text.length <= 44 ? 1 : 2; };
const stopIntro = () => { intro.forEach(clearTimeout); intro = []; if (input.placeholder !== REST) { input.placeholder = REST; fit(input.value || REST); } };

// While you type, GOV.UK's own pages appear underneath. No AI and no waiting:
// if one is what you came for, go.
// When someone may be in danger, the number comes before everything else.
function urgent(text) {
  const t = text.toLowerCase();
  const call = (n) => el('a', { href: `tel:${n.replace(/ /g, '')}`, textContent: n });
  if (/suicid|kill myself|self.?harm|want to die|end my life/.test(t)) return ['You can talk to Samaritans now, free, day or night, on ', call('116 123'), '. If your life is in danger, call ', call('999'), '.'];
  if (/domestic|abus|(hits?|hitting|hurts?|beats?|threatens?|threatening|controls?) me|violen|forced marriage/.test(t)) return ['If you are in danger now, call ', call('999'), '. For confidential help, call ', call(HELP[place.nation || 'england'][0]), `, free, 24 hours a day${place.nation ? '' : ' in England'}.`];
  if (/rape|assault|stalk|traffick|slavery|\bfgm\b/.test(t)) return ['If you are in danger now, call ', call('999'), '.'];
  return null;
}
const matches = $('#matches');
let looking = null, lookTimer = 0;
function suggest(value) {
  clearTimeout(lookTimer);
  looking?.abort();
  const q = value.replace(/\s+/g, ' ').trim();
  const blank = q.length < 2;
  if (blank) { matches.hidden = true; $('#popular').hidden = false; $('#found').textContent = ''; return; }
  lookTimer = setTimeout(async () => {
    const mine = looking = new AbortController();
    try {
      const { pages, meant } = await engine.suggest(q, formFor(q) === 'quiet', mine.signal);
      if (mine.signal.aborted || asking) return;
      const fresh = matches.hidden;
      $('ul', matches).replaceChildren(...pages.map((p) => el('li', {}, el('a', { href: safe(p.url) }, el('span', { textContent: p.title }), ' ', el('small', { textContent: p.description })))));
      matches.hidden = !pages.length; $('#popular').hidden = !!pages.length || formFor(q) === 'quiet';
      $('#found').textContent = pages.length ? `${pages.length} matching ${pages.length === 1 ? 'page' : 'pages'}. Press Return for an answer.` : '';
      if (fresh && pages.length && !calm) matches.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
      // Half a word is enough: "passp" already means passport.
      if (!formFor(q)) { const f = formFor(meant || '') || formFor(pages[0]?.title || ''); if (f) show(f); }
    } catch {}
  }, 130);
}
// Point at a route and the porcelain shows you where it goes.
for (const a of $$('#popular a')) {
  const on = () => { stopIntro(); if (!input.value) show(a.dataset.form); };
  const off = () => { if (!input.value && !asking) show('dot'); };
  a.addEventListener('pointerenter', on); a.addEventListener('focus', on);
  a.addEventListener('pointerleave', off); a.addEventListener('blur', off);
}
$('.ask').addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  const links = $$('.ways:not([hidden]) a');
  const i = links.indexOf(document.activeElement);
  if (e.target === input && (e.key === 'ArrowUp' || input.selectionStart < input.value.length)) return;
  e.preventDefault();
  const to = i + (e.key === 'ArrowDown' ? 1 : -1);
  (to < 0 ? input : links[Math.min(to, links.length - 1)])?.focus();
});

function typed() {
  stopIntro();
  const value = input.value;
  fit(value || input.placeholder);
  const now = urgent(value);
  $('#now').hidden = !now;
  if (now) $('#now').replaceChildren(...now);
  if (formFor(value) === 'quiet') $('#popular').hidden = true; // nobody in crisis needs a tax return
  suggest(value);
  if (!CSS.supports('field-sizing', 'content')) { input.style.height = 'auto'; input.style.height = `${input.scrollHeight}px`; }
  const f = formFor(value);
  if (f || !value.trim()) show(f || 'dot'); // otherwise hold still until GOV.UK works out what was meant
}
input.addEventListener('input', typed);
input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); say.requestSubmit(); } });
say.addEventListener('submit', (e) => {
  e.preventDefault();
  const q = input.value.replace(/\s+/g, ' ').trim();
  if (!q) return input.focus();
  ask(q);
});

show('dot');
arrange();
// A link can arrive with the question already typed: ?q=passport
const given = new URLSearchParams(location.search).get('q')?.slice(0, 200);
if (given) { input.value = given; typed(); }
// Once, on arrival, it shows what it can do. Then it waits.
if (!calm && room && !given && scrollY < 40) {
  [['Renew my passport', 'passport'], ['Tax my car', 'car'], ['Rent a home', 'house'], ['What do you need?', 'dot']].forEach(([text, name], i) => {
    intro.push(setTimeout(() => {
      if (scrollY > innerHeight * 0.4 || asking) return;
      input.placeholder = text; fit(text);
      show(name);
    }, 1500 + i * 2300));
  });
}
if (matchMedia('(pointer: fine)').matches && scrollY < 40 && !location.hash) input.focus({ preventScroll: true });

// ---------------------------------------------------------------- Today

const NAMES = { england: 'England', scotland: 'Scotland', wales: 'Wales', 'northern-ireland': 'Northern Ireland' };
const HELP = {
  england: ['0808 2000 247', 'National Domestic Abuse Helpline for England. Free, 24 hours a day.'],
  scotland: ['0800 027 1234', 'Domestic Abuse and Forced Marriage Helpline for Scotland. Free, 24 hours a day.'],
  wales: ['0808 80 10 800', 'Live Fear Free helpline for Wales, in Welsh or English. Free, 24 hours a day.'],
  'northern-ireland': ['0808 802 1414', 'Domestic and Sexual Abuse Helpline for Northern Ireland. Free, 24 hours a day.'],
};
let place = {};
try { place = JSON.parse(localStorage.getItem('gov-one-place')) || {}; } catch {}
if (!NAMES[place.nation]) delete place.nation;
if (!Array.isArray(place.councils)) delete place.councils;
let holidays = {};
const DAY = 86400000;
const link = (href, text) => el('a', { href, textContent: text });
const gov = (path, text) => link(`https://www.gov.uk${path}`, text);

function showToday() {
  const today = Date.parse(new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/London' }));
  const year = new Date(today).getUTCFullYear();
  const next = (make) => [year, year + 1].map(make).find((t) => t >= today);
  const lastSunday = (y, m) => { const d = new Date(Date.UTC(y, m + 1, 0)); return d.getTime() - d.getUTCDay() * DAY; };
  const long = (t) => new Date(t).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const away = (t) => { const d = Math.round((t - today) / DAY); return d === 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`; };
  const region = place.nation === 'scotland' || place.nation === 'northern-ireland' ? place.nation : 'england-and-wales';
  const list = (holidays[region] || []).map((h) => ({ ...h, t: Date.parse(h.date) })).filter((h) => h.t >= today);
  const isToday = list[0]?.t === today;
  $('#today').replaceChildren(`It is ${long(today)}${isToday ? ', and a ' : '. '}`,
    ...(isToday ? [gov('/bank-holidays', 'bank holiday'), '. Many phone lines and offices may be closed.'] : []));

  const soon = isToday ? list[1] : list[0];
  const tax = next((y) => Date.UTC(y, 0, 31));
  const spring = next((y) => lastSunday(y, 2)), autumn = next((y) => lastSunday(y, 9));
  const clocks = Math.min(spring, autumn);
  const parts = [];
  if (soon) parts.push({ t: soon.t, nodes: [gov('/bank-holidays', soon.title), ` is ${away(soon.t)}. `] });
  parts.push({ t: tax, nodes: [gov('/self-assessment-tax-returns/deadlines', 'Online tax returns'), ` are due ${away(tax)}. `] });
  parts.push({ t: clocks, nodes: ['The ', gov('/when-do-the-clocks-change', `clocks go ${clocks === spring ? 'forward' : 'back'}`), ` ${away(clocks)}. `] });
  $('#next').replaceChildren(...parts.sort((a, b) => a.t - b.t).flatMap((p) => p.nodes));
}
function showPlace(message) {
  const { nation, councils } = place;
  $('#nation').value = nation || '';
  for (const item of $$('[data-nations]')) {
    const list = item.dataset.nations.split(' ');
    item.hidden = nation ? !list.includes(nation) : list[0] === 'only';
  }
  const [number, text] = HELP[nation || 'england'];
  Object.assign($('#abuse-number'), { textContent: number, href: `tel:${number.replace(/ /g, '')}` });
  $('#abuse-text').textContent = text;
  $('#forget').hidden = !nation && !councils;
  const to = (c) => (/^https?:\/\//.test(c.url || '') ? link(c.url, c.name) : c.name);
  const nodes = message ? [message] : (councils || []).flatMap((c, i) => (c.parent
    ? [to(c), ' looks after your bins, housing and Council Tax. ', to(c.parent), ' looks after schools and roads.']
    : [i ? ' or ' : 'Your council is ', to(c), i === councils.length - 1 ? '.' : '']));
  if (!message && councils && !nation) nodes.push(' You are near a border, so choose your nation above.');
  $('#council').replaceChildren(...nodes);
  $('#council').hidden = !nodes.length;
  showToday();
}
function savePlace(nextPlace) {
  place = nextPlace;
  try { place.nation || place.councils ? localStorage.setItem('gov-one-place', JSON.stringify(place)) : localStorage.removeItem('gov-one-place'); } catch {}
  showPlace();
}
$('#nation').addEventListener('change', (e) => savePlace({ nation: e.target.value || undefined, councils: place.nation ? undefined : place.councils }));
$('#forget').addEventListener('click', () => { savePlace({}); $('#nation').focus(); });
$('#where').addEventListener('submit', async (e) => {
  e.preventDefault();
  const box = $('#postcode');
  try {
    const found = await engine.council(box.value);
    box.value = ''; box.removeAttribute('aria-invalid');
    savePlace({ nation: found.nation || place.nation, councils: found.councils || undefined });
    if (found.elsewhere) { $('#council').replaceChildren('Council lookup is not available here right now. ', gov('/find-local-council', 'Find your council on GOV.UK'), '.'); $('#council').hidden = false; }
  } catch (err) {
    box.setAttribute('aria-invalid', 'true'); box.focus();
    showPlace(err instanceof TypeError ? 'The connection dropped. Check you are online, then try again.' : err.message);
  }
});
showPlace();
engine.holidays().then((d) => { holidays = d; showToday(); }).catch(() => {});
engine.news().then((items) => {
  $('#news').append(...items.slice(0, 4).map((n) => el('li', {}, link(n.url, n.title),
    el('p', { textContent: [n.from, new Date(n.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'Europe/London' })].filter(Boolean).join(', ') }))));
}).catch(() => {});
const NOTES = {
  ai: 'The words are GOV.UK’s own. AI chose which to show, and it can miss something, so read the full page before you act.',
  page: 'These are GOV.UK’s own words. Read the full page before you act.',
};
const LIMITS = {
  minute: 'You are asking quickly, so this is how GOV.UK’s page begins. More precise answers are back in a minute.',
  day: 'You have reached today’s limit for AI answers, so this is how GOV.UK’s page begins. You can keep searching as much as you like.',
  site: 'AI answers have run out for everyone today, so this is how GOV.UK’s page begins. They are back after midnight.',
  fault: 'AI answers are not available right now, so this is how GOV.UK’s page begins.',
};
const note = (how, limit) => $('#engine').replaceChildren(`${LIMITS[limit] || NOTES[how] || NOTES.page} `, el('a', { href: 'about.html', textContent: 'Privacy and limits' }), '.');

// ---------------------------------------------------------------- Asking

const answer = $('#answer');
const turnsEl = $('#turns');
const status = $('#status');
let turns = [];
let running = null;
let back = 0;

function openAnswer() {
  if (asking) return;
  asking = true; back = scrollY;
  document.body.classList.add('asking');
  $('#main').inert = $('#bar').inert = true;
  answer.hidden = false;
  if (!calm) answer.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 200, fill: 'backwards' });
  arrange();
}
function closeAnswer() {
  running?.abort(); running = null;
  asking = false; turns = [];
  answer.hidden = true; turnsEl.replaceChildren(); status.textContent = '';
  document.body.classList.remove('asking');
  $('#main').inert = $('#bar').inert = false;
  input.value = ''; fit(REST); suggest(''); $('#now').hidden = true;
  current = null;
  scrollTo({ top: back, behavior: 'instant' });
  show('dot'); arrange();
  if (!small()) input.focus({ preventScroll: true });
}
$('#done').addEventListener('click', closeAnswer);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && asking) closeAnswer(); });
$('#follow').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = $('#f').value.trim();
  if (!q) return $('#f').focus();
  $('#f').value = '';
  ask(q);
});

// Only links to government sites are ever made clickable.
function safe(url) {
  try { const u = new URL(url, 'https://www.gov.uk'); return u.protocol === 'https:' && u.hostname.endsWith('.gov.uk') ? u.href : null; } catch { return null; }
}
function inline(text) {
  const out = []; let at = 0;
  for (const m of text.matchAll(/\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g)) {
    out.push(text.slice(at, m.index));
    if (m[1]) out.push(el('strong', { textContent: m[1] }));
    else { const href = safe(m[3]); out.push(href ? el('a', { href, target: '_blank', rel: 'noopener', textContent: m[2] }) : m[2]); }
    at = m.index + m[0].length;
  }
  return [...out, text.slice(at).replace(/\*\*/g, '')];
}
function blocks(text) {
  const nodes = []; let list = null;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const item = line.match(/^([-*•]|\d+[.)])\s+(.*)/);
    if (item) {
      const tag = /\d/.test(item[1]) ? 'ol' : 'ul';
      if (list?.localName !== tag) nodes.push(list = el(tag));
      list.append(el('li', {}, ...inline(item[2])));
    } else { list = null; nodes.push(/^#+\s/.test(line) ? el('h3', { textContent: line.replace(/^#+\s*/, '') }) : el('p', {}, ...inline(line))); }
  }
  return nodes;
}
const action = (text, url) => { const a = el('a', { className: 'act', href: url, target: '_blank', rel: 'noopener' }, text); a.insertAdjacentHTML('beforeend', ARROW); return a; };

async function ask(question) {
  stopIntro();
  running?.abort();
  const mine = running = new AbortController();
  looking?.abort(); clearTimeout(lookTimer);
  show(formFor(question) || shown);
  openAnswer();
  if (turns.at(-1)?.role === 'user') turns.pop();
  turns.push({ role: 'user', text: question });

  const reply = el('div', { className: 'reply' }, el('p', { className: 'wait', textContent: 'One moment.' }));
  const sources = el('p', { className: 'sources', hidden: true });
  const now = urgent(question);
  const turn = el('article', { className: 'turn' }, el('h2', { textContent: question }), ...(now ? [el('p', { className: 'now' }, ...now)] : []), reply, sources);
  turnsEl.append(turn);
  $('#f').placeholder = shown === 'quiet' ? 'Ask something else' : 'And then?';
  $('#engine').hidden = shown === 'quiet';
  turn.scrollIntoView({ block: turns.length > 1 ? 'start' : 'nearest', behavior: calm ? 'auto' : 'smooth' });
  if (small()) { const h = $('h2', turn); h.tabIndex = -1; h.focus({ preventScroll: true }); } // puts the keyboard away, so you can read
  else $('#f').focus({ preventScroll: true });
  status.textContent = 'Finding the answer';

  const sourcesFrom = (pages) => {
    sources.replaceChildren('From ', ...pages.slice(0, 3).flatMap((p, i, all) => [el('a', { href: safe(p.url), target: '_blank', rel: 'noopener', textContent: p.title }), i < all.length - 2 ? ', ' : i === all.length - 2 ? ' and ' : '.']));
    sources.hidden = false;
  };
  const elsewhere = action('Search GOV.UK', `https://www.gov.uk/search/all?keywords=${encodeURIComponent(question)}`);
  try {
    const previous = turns.filter((t) => t.role === 'user').at(-2)?.text;
    const { how, text, ai, pages, action: next, limit } = await engine.ask({ question, previous, nation: place.nation, gentle: formFor(question) === 'quiet', signal: mine.signal });
    if (mine.signal.aborted) return;
    if (!pages.length) {
      if (now) reply.remove(); // the number above is the answer
      else reply.replaceChildren(el('p', { textContent: 'GOV.UK has no page that matches. Try different words.' }), elsewhere);
    } else {
      if (shown === 'dot') { const f = formFor(`${pages[0].title} ${pages[0].description}`); if (f) show(f); }
      const title = how === 'unsure' ? `GOV.UK does not answer that directly. The closest page is “${pages[0].title}”.` : pages[0].title;
      reply.replaceChildren(...(text ? blocks(text) : [el('p', { textContent: title }), el('p', { textContent: pages[0].description })]));
      if (next && safe(next.url)) reply.append(action(next.label, safe(next.url)));
      sourcesFrom(pages);
    }
    note(ai ? 'ai' : 'page', limit);
    if (limit) $('#engine').hidden = false;
    turns.push({ role: 'assistant', text });
    status.textContent = 'Answer ready';
    if (!calm) reply.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
  } catch (err) {
    if (mine.signal.aborted) return;
    reply.replaceChildren(el('p', { textContent: 'GOV.UK could not be reached. Check you are online, then ask again.' }), elsewhere);
    status.textContent = 'No answer';
  }
}
