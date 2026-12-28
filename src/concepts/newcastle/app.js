import { collect, translate, t } from './translate.js';
import { API } from './config.js';

const $ = (s, el = document) => el.querySelector(s);
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const remember = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch {} };
const recall = (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };

// ------------------------------------------------------------ The "design idea" banner

const notice = $('.notice');
// Rounded down, so whatever sits below tucks just under it and no sliver shows between them.
const measure = () => document.documentElement.style.setProperty('--notice', `${Math.floor(notice.getBoundingClientRect().height)}px`);
measure();
new ResizeObserver(measure).observe(notice);

// ------------------------------------------------------------ Header

const menu = $('#menu-button'), nav = $('#nav');
const setMenu = (open) => { menu.ariaExpanded = String(open); nav.classList.toggle('open', open); };
menu.addEventListener('click', () => setMenu(menu.ariaExpanded !== 'true'));
nav.addEventListener('click', () => setMenu(false));
$('#top').addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.ariaExpanded === 'true') { setMenu(false); menu.focus(); } });
// The ask bar follows down the page once the main question box is out of sight.
const dock = $('#dock');
let askInView = true;
const showDock = () => { dock.inert = askInView || !$('#player').hidden; };
new IntersectionObserver(([e]) => { askInView = e.isIntersecting; showDock(); }, { rootMargin: '-72px 0px 0px' }).observe($('#hero-ask'));

// The bar is always in view, so a plain link to it would not scroll.
$('.to-top').addEventListener('click', (e) => {
  e.preventDefault();
  scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
  $('.wordmark').focus({ preventScroll: true });
});

// ------------------------------------------------------------ Panels and the Back button

// Panels sit in the browser's history, so Back closes one instead of leaving
// the site, and coming back from a council page reopens the panel you left.
function openPanel(d, record = true) {
  if (d.open) return;
  d.showModal();
  if (record) history.pushState({ panel: d.id }, '');
}
function closePanel(d, record = true) {
  d.close();
  if (d === chat) reset(); // closing clears the conversation
  if (record && history.state?.panel === d.id) history.back();
}
const panels = [...document.querySelectorAll('dialog')];
for (const d of panels) {
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) closePanel(d); });
  d.addEventListener('cancel', (e) => { e.preventDefault(); closePanel(d); }); // the Escape key
}
addEventListener('popstate', (e) => {
  for (const d of panels) if (d.open && d.id !== e.state?.panel) closePanel(d, false);
  const wanted = panels.find((d) => d.id === e.state?.panel);
  if (wanted) openPanel(wanted, false);
});
for (const b of document.querySelectorAll('[data-panel]')) b.addEventListener('click', () => openPanel(document.getElementById(b.dataset.panel)));
for (const b of document.querySelectorAll('[data-open]')) b.addEventListener('click', () => openPanel(document.getElementById(b.dataset.open)));

// ------------------------------------------------------------ I want to…

const wants = [...document.querySelectorAll('.want [role=tab]')];
function want(tab, focus) {
  for (const b of wants) {
    b.ariaSelected = String(b === tab);
    b.tabIndex = b === tab ? 0 : -1;
    document.getElementById(b.getAttribute('aria-controls')).hidden = b !== tab;
  }
  if (focus) tab.focus();
  try { sessionStorage.setItem('want', tab.id); } catch {} // so coming back shows the same list
}
try { const last = wants.find((b) => b.id === sessionStorage.getItem('want')); if (last) want(last); } catch {}
wants.forEach((tab, i) => {
  tab.addEventListener('click', () => want(tab));
  tab.addEventListener('keydown', (e) => {
    const to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: -1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    want(wants.at(to % wants.length), true);
  });
});

// ------------------------------------------------------------ Text size and contrast

// The layout has to change with the text, not just the screen, so the width at
// which it switches to fewer columns grows with the chosen size.
const root = document.documentElement;
const breakpoints = [...document.styleSheets].filter((s) => s.href?.startsWith(location.origin))
  .flatMap((s) => [...s.cssRules]).filter((r) => r.media && /max-width: [\d.]+rem/.test(r.media.mediaText))
  .map((r) => ({ rule: r, rem: parseFloat(r.media.mediaText.match(/max-width: ([\d.]+)rem/)[1]) }));
const sizes = [...document.querySelectorAll('[name=size]')];
function setSize(size) {
  root.style.fontSize = size === 1 ? '' : `${size * 100}%`;
  root.dataset.text = size;
  for (const { rule, rem } of breakpoints) rule.media.mediaText = `(max-width: ${rem * size}rem)`;
  for (const b of sizes) b.checked = Number(b.value) === size;
  remember('size', size === 1 ? '' : String(size));
  measure(); // the banner grows with the text
}
for (const b of sizes) b.addEventListener('change', () => setSize(Number(b.value)));
setSize(sizes.some((b) => b.value === recall('size')) ? Number(recall('size')) : 1);

const contrast = $('#contrast');
function setContrast(on) {
  root.classList.toggle('contrast', on);
  contrast.checked = on;
  remember('contrast', on ? 'yes' : 'no');
}
setContrast(recall('contrast') ? recall('contrast') === 'yes' : matchMedia('(prefers-contrast: more)').matches);
contrast.addEventListener('change', () => setContrast(contrast.checked));
$('#reset').addEventListener('click', () => { setSize(1); setContrast(false); });

// ------------------------------------------------------------ News and dates

fetch(`${API}/api/news`).then((r) => (r.ok ? r.json() : [])).catch(() => []).then((items) => {
  $('#stories').replaceChildren(...(items.length ? items.map((n) => el('article', { className: 'story' },
    ...(n.image ? [el('img', { src: n.image, alt: n.alt, loading: 'lazy' })] : []),
    el('h3', {}, el('a', { href: n.url, textContent: n.title })), el('p', { textContent: n.date })))
    : [el('p', { textContent: 'The latest stories could not be loaded. Read them on the council’s news page.' })]));
});

const TERM = [
  ['2027-01-04', 'Spring term starts'], ['2027-02-15', 'Half term', '2027-02-19'], ['2027-03-25', 'Spring term ends'],
  ['2027-04-12', 'Summer term starts'], ['2027-05-31', 'Half term', '2027-06-04'], ['2027-07-16', 'Summer term ends'],
  ['2027-09-06', 'Autumn term starts'], ['2027-10-25', 'Half term'], ['2027-12-17', 'Autumn term ends'],
];
const DAY = 86400000;
const local = (o) => new Date().toLocaleString('en-GB', { timeZone: 'Europe/London', ...o });
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/London' });
let holidays = [];
function showDates() {
  const now = today();
  const items = [...TERM.map(([date, title, until]) => ({ date, title, until, note: until })), ...holidays.map((h) => ({ ...h, note: 'bank holiday' }))]
    .filter((d) => d.date >= now).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
  $('#dates').replaceChildren(...items.map(({ date, title, note, until }) => {
    const days = Math.round((Date.parse(date) - Date.parse(now)) / DAY);
    const d = new Date(date);
    const when = days === 0 ? t('Today') : days === 1 ? t('Tomorrow') : d.toLocaleDateString(language || 'en-GB', { weekday: 'long', timeZone: 'UTC' });
    return el('li', {}, el('time', { dateTime: date }, el('b', { textContent: d.getUTCDate() }), d.toLocaleDateString(language || 'en-GB', { month: 'long', timeZone: 'UTC' })),
      el('div', {}, el('strong', { textContent: t(title) }), el('span', { textContent: !note ? when : until ? t('{day} to {end}', { day: when, end: new Date(until).toLocaleDateString(language || 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }) }) : `${when}, ${t(note)}` })));
  }));
}
function showLines() {
  const weekday = local({ weekday: 'short' });
  const [h, m] = local({ hour: '2-digit', minute: '2-digit' }).split(':').map(Number);
  const mins = h * 60 + m;
  const [from, to] = weekday === 'Mon' ? [480, 1080] : ['Sat', 'Sun'].includes(weekday) ? [0, 0] : [510, 960];
  const holiday = holidays.some((x) => x.date === today());
  const text = holiday ? t('Today is a bank holiday, so our phone lines may be closed.')
    : mins >= from && mins < to ? (to === 1080 ? t('Our phone lines are open now, until 6pm.') : t('Our phone lines are open now, until 4pm.'))
      : t('Our phone lines are closed now. They open Monday at 8am, and Tuesday to Friday at 8.30am.');
  for (const p of document.querySelectorAll('.lines')) p.textContent = text;
}
setInterval(showLines, 60000);
fetch('https://www.gov.uk/bank-holidays.json').then((r) => r.json()).then((d) => { holidays = d['england-and-wales'].events; showDates(); showLines(); }).catch(() => {});

// ------------------------------------------------------------ Language

const LANGUAGES = [
  ['', 'English'], ['ar', 'العربية'], ['bn', 'বাংলা'], ['zh', '简体中文'], ['cs', 'Čeština'], ['fa', 'فارسی'],
  ['ckb', 'کوردی'], ['pl', 'Polski'], ['ro', 'Română'], ['uk', 'Українська'], ['ur', 'اردو'],
];
const RTL = new Set(['ar', 'fa', 'ckb', 'ur']);
let language = LANGUAGES.some(([c]) => c === recall('language')) ? recall('language') : '';
const translated = $('#translated');
async function setLanguage(code) {
  stopReading();
  try { await translate(code); } catch { code = ''; await translate(''); }
  language = code;
  remember('language', code);
  root.lang = code || 'en-GB';
  root.dir = RTL.has(code) ? 'rtl' : 'ltr';
  translated.hidden = !code;
  $('#language-now').textContent = LANGUAGES.find(([c]) => c === code)[1];
  $('#language-now').lang = code || 'en-GB';
  $('#stories').lang = 'en-GB';
  $('#stories').dir = 'ltr';
  for (const b of document.querySelectorAll('#languages button')) b.ariaCurrent = b.value === code ? 'true' : null;
  showDates(); showLines();
}
$('#languages').append(...LANGUAGES.map(([code, name]) => {
  const b = el('button', { type: 'button', value: code, lang: code || 'en-GB', textContent: name, dir: 'auto' });
  b.addEventListener('click', () => { closePanel($('#language')); setLanguage(code).then(() => { scrollTo(0, 0); (code ? translated : $('#language-button')).focus(); }); });
  return el('li', {}, b);
}));
translated.tabIndex = -1;
$('#english').addEventListener('click', () => setLanguage('').then(() => $('#language-button').focus()));

// ------------------------------------------------------------ Listen

const speech = window.speechSynthesis;
const player = $('#player');
let parts = [], part = 0, reading = 0, slow = false; // reading goes up each time, so old speech cannot carry on
const voiceFor = (code) => {
  const want = (code || 'en-GB').toLowerCase();
  const voices = speech?.getVoices() || [];
  return voices.find((v) => v.lang.toLowerCase().replace('_', '-') === want) || voices.find((v) => v.lang.toLowerCase().startsWith(want.slice(0, 2)) && want !== 'ckb');
};
speech?.getVoices(); // some browsers only load voices once asked
function utter(text, code, done) {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = code || 'en-GB';
  const voice = voiceFor(code);
  if (voice) u.voice = voice;
  u.rate = slow ? 0.7 : 0.95;
  let began = false;
  u.onstart = () => { began = true; };
  u.onend = () => (began ? done() : done('silent')); // some browsers skip speech without saying so
  u.onerror = (e) => { if (!/interrupted|canceled/.test(e.error)) done(e.error); };
  speech.speak(u);
}
function readPart() {
  const mine = ++reading;
  speech.cancel();
  $('.being-read')?.classList.remove('being-read');
  if (part >= parts.length) return stopReading();
  const node = parts[part];
  node.classList.add('being-read');
  node.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
  const text = node.innerText.replace(/\s+/g, ' ').trim();
  $('#player-now').textContent = text;
  // A list item is read as one thought, with a pause between its lines.
  // Some browsers drop speech that starts in the same moment as the last was stopped.
  setTimeout(() => mine === reading && utter(node.innerText.trim().replace(/\n+/g, '. '), node.closest('#stories') ? '' : language, (problem) => {
    if (mine !== reading) return;
    if (typeof problem === 'string') { stopReading(); return toolSay(t('Your browser could not read this aloud. Try another browser.')); }
    part++;
    readPart();
  }), 60);
}
function setPlaying(on) {
  $('#play').textContent = on ? t('Pause') : t('Carry on');
  if (on) readPart(); else { reading++; speech.cancel(); }
}
function stopReading() {
  if (player.hidden) return;
  reading++;
  speech.cancel();
  $('.being-read')?.classList.remove('being-read');
  player.hidden = true;
  showDock();
  if (player.contains(document.activeElement) || document.activeElement === document.body) $('#tools-button').focus({ preventScroll: true });
}
const toolSay = (text) => { $('#tool-status').textContent = text; };
addEventListener('pointerdown', () => toolSay(''));
$('#listen').addEventListener('click', () => {
  toolSay('');
  closePanel($('#tools'));
  stopReading();
  if (!voiceFor(language)) return toolSay(t('This device does not have a voice for this language, so it cannot read the page aloud.'));
  parts = [...document.querySelectorAll('main :is(h1, h2, h3, p, address, .svc, #dates li, .quick li, .want h2, .want [role=tab][aria-selected=true], .want li, .also li, .tel, .ask-block label)')]
    .filter((n) => !n.closest('dialog') && n.offsetHeight && n.innerText.trim() && !n.parentElement.closest('#dates li'));
  part = 0;
  player.hidden = false;
  showDock();
  setPlaying(true);
  $('#play').focus({ preventScroll: true });
});
$('#play').addEventListener('click', () => { const paused = $('#play').textContent === t('Carry on'); setPlaying(paused); });
$('#skip').addEventListener('click', () => {
  const next = parts.findIndex((n, i) => i > part && n.matches('h2'));
  if (next < 0) return stopReading();
  part = next;
  setPlaying(true);
});
$('#speed').addEventListener('click', () => { slow = !slow; $('#speed').ariaPressed = String(slow); setPlaying(true); });
$('#stop').addEventListener('click', stopReading);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !player.hidden) stopReading(); });
if (!speech) $('#listen').hidden = true;

function listenButton(text, code) {
  const b = el('button', { type: 'button', className: 'listen', textContent: t('Listen to this answer') });
  let on = false;
  const off = () => { on = false; b.textContent = t('Listen to this answer'); };
  b.addEventListener('click', () => {
    stopReading();
    speech.cancel();
    if (on) return off();
    if (!voiceFor(code)) { b.after(el('p', { role: 'status', textContent: t('This device does not have a voice for this language, so it cannot read the page aloud.') })); return b.remove(); }
    on = true;
    b.textContent = t('Stop listening');
    utter(text, code, (problem) => {
      off();
      if (problem) b.after(el('p', { role: 'status', textContent: t('Your browser could not read this aloud. Try another browser.') }));
    });
  });
  return b;
}

// Speaking a question, in browsers that can turn speech into text.
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let hearing = null;
for (const b of document.querySelectorAll('[data-speak]')) {
  if (!Recognition) break;
  b.hidden = false;
  const input = b.form.elements.q;
  const say = (text) => { b.form.parentElement.querySelector('.speak-status').textContent = text; };
  const label = b.querySelector('span');
  b.addEventListener('click', () => {
    if (hearing) return hearing.stop();
    stopReading();
    speech?.cancel();
    const r = hearing = new Recognition();
    let problem = '';
    r.lang = language || 'en-GB';
    r.interimResults = true;
    r.onstart = () => { b.classList.add('on'); label.textContent = t('Stop'); say(t('Listening. Say your question now.')); };
    r.onresult = (e) => { input.value = [...e.results].map((x) => x[0].transcript).join(''); };
    r.onerror = (e) => {
      problem = e.error === 'not-allowed' ? t('Your browser is not letting this page use the microphone. You can type your question instead.')
        : e.error === 'no-speech' ? t('We did not hear anything. Press Speak to try again.')
          : t('Speaking is not working in this browser. You can type your question instead.');
    };
    r.onend = () => {
      hearing = null;
      b.classList.remove('on');
      label.textContent = t('Speak');
      say(problem || (input.value ? t('Check your question, then press Ask.') : t('We did not hear anything. Press Speak to try again.')));
      input.focus();
    };
    try { r.start(); } catch { problem = t('Speaking is not working in this browser. You can type your question instead.'); r.onend(); }
  });
}

// ------------------------------------------------------------ Asking

const chat = $('#chat'), turnsEl = $('#turns'), status = $('#chat-status');
let turns = [];
let running = null;
let log = []; // kept only in this tab, so Back returns to the answer

document.addEventListener('submit', (e) => {
  const form = e.target.closest('[data-ask-form]');
  if (!form) return;
  e.preventDefault();
  const question = form.elements.q.value.trim();
  const say = form.parentElement.querySelector(':scope > .speak-status');
  say.textContent = question ? '' : t('Type your question first, then press Ask.');
  if (!question) return form.elements.q.focus();
  form.elements.q.value = '';
  ask(question);
});
$('#chat-new').addEventListener('click', () => { reset(); $('#q-chat').focus(); });
function reset() {
  running?.abort();
  running = null;
  turns = [];
  log = [];
  keepLog();
  hearing?.abort();
  speech?.cancel();
  for (const p of document.querySelectorAll('.speak-status')) p.textContent = '';
  turnsEl.replaceChildren();
  chat.classList.remove('working');
  status.textContent = '';
}

// Only these sites are ever made clickable: government, and the services the council links out to.
const TRUSTED = ['gov.uk', 'nhs.uk', 'samaritans.org', 'ip.e-paycapita.com', 'newcastle-central.oncreate.app', 'newcastlehomes.org.uk', 'one.network', 'nexus.org.uk',
  'informationnow.org.uk', 'safenewcastle.org.uk', 'newcastlesafeguarding.org.uk', 'breathe-cleanair.com', 'tynebridge.org', 'letstalknewcastle.co.uk'];
function safeUrl(url) {
  try {
    const u = new URL(url, 'https://new.newcastle.gov.uk');
    if (u.protocol === 'tel:') return u.href;
    return /^https?:$/.test(u.protocol) && TRUSTED.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`)) ? u.href : null;
  } catch { return null; }
}
const out = (href, textContent, className = '') => el('a', { href, textContent, className, });
const PHONE = 'M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384';
// Every phone number on the page is this same button.
function callButton(number) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.append(Object.assign(document.createElementNS('http://www.w3.org/2000/svg', 'path')));
  svg.firstChild.setAttribute('d', PHONE);
  return el('a', { className: 'tel', href: `tel:${number.replace(/\D/g, '')}` }, svg, el('span', { textContent: t('Call') }), ' ', el('span', { textContent: number }));
}
// Numbers stay readable in a sentence, and each gets a Call button after the answer.
const numbersIn = (text) => {
  const found = text.replace(/\]\([^)]*\)/g, ']').match(/\b(?:0\d{2,4} ?\d{3,4} ?\d{3,4}|999|116 123)\b/g) || []; // not the address inside a link
  return found.filter((n, i) => found.findIndex((m) => m.replace(/ /g, '') === n.replace(/ /g, '')) === i);
};
function inline(text) {
  const parts = [];
  const re = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)|\b(0\d{2,4} ?\d{3,4} ?\d{3,4})\b/g;
  let at = 0;
  for (const m of text.matchAll(re)) {
    parts.push(text.slice(at, m.index));
    if (m[1]) parts.push(el('strong', {}, ...inline(m[1])));
    else if (m[4]) parts.push(el('strong', { className: 'number', textContent: m[4] }));
    else { const href = safeUrl(m[3]); parts.push(href?.startsWith('tel:') || !href ? m[2] : out(href, m[2])); }
    at = m.index + m[0].length;
  }
  parts.push(text.slice(at));
  return parts;
}
function markdown(text) {
  const nodes = [];
  let list = null, para = [];
  const flush = () => { if (para.length) nodes.push(el('p', {}, ...inline(para.join(' ')))); para = []; };
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    const item = line.match(/^([-*]|\d+[.)])\s+(.*)/);
    if (item) {
      flush();
      const tag = /\d/.test(item[1]) ? 'ol' : 'ul';
      if (list?.localName !== tag) nodes.push(list = el(tag));
      list.append(el('li', {}, ...inline(item[2])));
      continue;
    }
    if (!line) { flush(); continue; }
    list = null;
    const head = line.match(/^#+\s+(.*)/);
    if (head) { flush(); nodes.push(el('h3', {}, ...inline(head[1]))); } else para.push(line);
  }
  flush();
  return nodes;
}
function split(text) {
  const cut = text.search(/^@/m); // hide the closing instructions, even half-arrived
  const next = text.match(/^@@NEXT\s+(.+)$/m);
  return {
    body: (cut < 0 ? text : text.slice(0, cut)).trim(),
    action: text.match(/^@@(?!NEXT)(?:[A-Z]+ +)?<?([^|<>\n]+?)>? *\| *<?([^\s>]+)/m),
    next: next ? next[1].split('|').map((s) => s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[<>*]/g, '').trim()).filter(Boolean).slice(0, 3) : [],
  };
}

const keepLog = () => { try { sessionStorage.setItem('conversation', JSON.stringify(log)); } catch {} };
function addTurn(question, code) {
  const answer = el('div', { className: 'answer', lang: code || 'en-GB', dir: RTL.has(code) ? 'rtl' : 'auto' });
  question = question.charAt(0).toUpperCase() + question.slice(1);
  const sources = el('aside', { className: 'sources', hidden: true });
  const turn = el('article', { className: 'turn' }, el('h2', { textContent: question, dir: 'auto' }), answer, sources);
  turnsEl.append(turn);
  return { turn, answer, sources };
}
function showDanger(turn) {
  turn.children[0].after(el('p', { className: 'danger', role: 'alert' },
    el('strong', { textContent: t('Is someone in danger right now?') }), callButton('999'), el('span', { textContent: t('If you can’t speak, call from a mobile and press 55 when asked.') })));
}
function showSources(box, pages) {
  box.replaceChildren(el('h3', { textContent: t('Where this came from') }), el('ul', {}, ...pages.filter((p, i) => pages.findIndex((x) => x.title === p.title) === i).map((p) => el('li', {}, out(safeUrl(p.url), p.title)))));
  box.hidden = !pages.length;
}
function showAnswer(box, text, code) {
  const { body, action, next } = split(text);
  box.replaceChildren(...markdown(body));
  const spoken = box.textContent;
  const buttons = el('p', { className: 'buttons' });
  const href = action && action[1] !== 'ACTION' && safeUrl(action[2]);
  const numbers = numbersIn(body);
  if (href?.startsWith('tel:')) { // the number they most need goes first
    const digits = href.replace(/\D/g, '');
    const first = numbers.find((n) => n.replace(/ /g, '') === digits) || digits;
    numbers.splice(0, numbers.length, first, ...numbers.filter((n) => n !== first));
  } else if (href) buttons.append(out(href, action[1], 'start'));
  buttons.append(...numbers.slice(0, 3).map(callButton));
  if (speech) buttons.append(listenButton(spoken, code));
  box.append(buttons);
  if (next.length) box.append(el('div', { className: 'next' }, el('h3', { textContent: t('You could also ask') }), ...next.map((q) => {
    const b = el('button', { type: 'button', textContent: q });
    b.addEventListener('click', () => ask(q));
    return b;
  })));
  return body;
}

for (const b of document.querySelectorAll('[data-ask]')) b.addEventListener('click', () => ask(b.textContent));

async function ask(question) {
  stopReading();
  running?.abort();
  speech?.cancel();
  const mine = running = new AbortController();
  const code = language;
  openPanel(chat);
  if (turns.at(-1)?.role === 'user') turns.pop(); // an unanswered question is replaced
  turns.push({ role: 'user', text: question });

  const { turn, answer, sources } = addTurn(question, code);
  const waiting = el('p', { textContent: t('Looking this up for you. It can take a moment. You don’t need to press anything.') });
  answer.append(waiting);
  // Move to the question itself, so a phone keyboard does not cover the answer.
  turn.firstChild.tabIndex = -1;
  turn.firstChild.focus({ preventScroll: true });
  turn.scrollIntoView({ block: 'start', behavior: calm || turns.length === 1 ? 'auto' : 'smooth' });
  status.textContent = waiting.textContent;
  chat.classList.add('working');

  let text = '', pages = [], queued = false, ended = false, danger = false;
  const finish = () => { ended = true; chat.classList.remove('working'); };
  const paint = () => {
    queued = false;
    const { body } = split(text);
    if (!ended && body) answer.replaceChildren(...markdown(body));
  };
  const on = {
    danger() {
      danger = true;
      showDanger(turn);
    },
    sources(list) {
      pages = list;
      waiting.textContent = t('Reading the council’s page “{title}”', { title: list[0].title });
      showSources(sources, list);
    },
    text(t) { text += t; if (!queued) { queued = true; requestAnimationFrame(paint); } },
    done() {
      finish();
      turns.push({ role: 'assistant', text: showAnswer(answer, text, code) });
      log.push({ question, text, pages, code, danger });
      keepLog();
      if (turn.getBoundingClientRect().top > innerHeight * 0.25) turn.scrollIntoView();
      status.textContent = t('Your answer is ready');
    },
    failed(info) { finish(); showFailure(answer, info, pages); if (pages.length) sources.hidden = true; status.textContent = answer.firstChild.textContent; },
  };

  try {
    const res = await fetch(`${API}/api/ask`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ turns: turns.slice(-5).map(({ role, text }) => ({ role, text: text.slice(0, 900) })), language: code }), signal: mine.signal,
    });
    if (!res.ok) throw new Error((await res.json()).message);
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      let end;
      while ((end = buffer.indexOf('\n\n')) >= 0) {
        const [, event, data] = buffer.slice(0, end).match(/^event: (\w+)\ndata: ([\s\S]*)$/) || [];
        buffer = buffer.slice(end + 2);
        if (event) on[event]?.(JSON.parse(data));
      }
    }
    if (!ended) on.failed({ reason: 'error' });
  } catch (err) {
    if (mine.signal.aborted) return;
    on.failed({ reason: 'offline', message: err instanceof TypeError ? '' : err.message });
  }
}

function showFailure(box, info, pages) {
  // What to fix is for whoever runs the page, not the person using it.
  const why = info.message || {
    timeout: t('That took too long. Please ask again.'),
    busy: t('Our assistant is busy. Please ask again in a minute.'),
    'used-up': t('Our assistant has finished for today.'),
    site: t('We can’t reach the council’s pages right now. Please try again in a few minutes.'),
    offline: t('Something isn’t working at our end. Please try again in a few minutes.'),
  }[info.reason] || t('Our assistant isn’t available right now.');
  if (!pages.length) {
    box.replaceChildren(el('p', { textContent: why }), el('p', { textContent: t('You can call us for help:') }), callButton('0191 278 7878'));
    return;
  }
  const [first, ...rest] = pages; // show the council's own words instead
  box.replaceChildren(
    el('p', {}, `${why} ${t('This page from the council should help:')}`),
    el('blockquote', {}, el('h3', { textContent: first.title }), ...(info.lead ? markdown(info.lead) : [el('p', { textContent: first.description })])),
    el('p', { className: 'buttons' }, out(safeUrl(first.url), t('Read this page'), 'start')),
    ...(rest.length ? [el('div', { className: 'next' }, el('h3', { textContent: t('These may help too') }), ...rest.map((p) => out(safeUrl(p.url), p.title)))] : []));
}

// Coming back from a council page: reopen the panel that was open, as it was.
{
  const left = panels.find((d) => d.id === history.state?.panel);
  if (left === chat) {
    try { log = JSON.parse(sessionStorage.getItem('conversation')) || []; } catch {}
    for (const { question, text, pages, code, danger } of log) {
      const { turn, answer, sources } = addTurn(question, code);
      if (danger) showDanger(turn);
      turns.push({ role: 'user', text: question }, { role: 'assistant', text: showAnswer(answer, text, code) });
      showSources(sources, pages);
    }
  } else keepLog();
  if (left) openPanel(left, false);
  if (left === chat) turnsEl.lastElementChild?.scrollIntoView();
}
addEventListener('pagehide', () => speech?.cancel());

collect();
setLanguage(language);
