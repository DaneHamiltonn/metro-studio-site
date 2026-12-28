// Reads GOV.UK's public search and content APIs. Content is available under the
// Open Government Licence v3.0.

export const GOVUK = 'https://www.gov.uk';

// Cloudflare keeps a copy of pages at its edge, so many visitors cost GOV.UK one
// request. What people type is never kept (ttl 0).
export async function govuk(path, ttl = 600) {
  const res = await fetch(GOVUK + path, { signal: AbortSignal.timeout(8000), ...(ttl ? { cf: { cacheTtl: ttl, cacheEverything: true } } : {}) });
  if (!res.ok) throw new Error(`GOV.UK returned ${res.status}`);
  return res.json();
}
export const document = (path) => govuk('/api/content' + path).catch(() => null);
export const summary = (d) => ({ title: d.title.trim(), url: GOVUK + (d.base_path || d.link), description: d.description || '' });

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', '#39': "'", pound: '£', ndash: '–', rsquo: '’' };
function toText(html) {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_, href, t) =>
      href.startsWith('#') ? t : `[${t.replace(/<[^>]+>/g, '')}](${href.startsWith('/') ? GOVUK + href : href})`)
    .replace(/<h[2-4][^>]*>/gi, '\n## ').replace(/<li[^>]*>/gi, '\n- ')
    .replace(/<\/(p|h\d|ul|ol|tr|div)>/gi, '\n').replace(/<\/t[dh]>/gi, ' | ')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#?\w+);/g, (m, e) => ENTITIES[e] ?? m)
    .replace(/[ \t]+/g, ' ').replace(/\s*\n\s*\n\s*/g, '\n\n').trim();
}

export function pageText(doc) {
  const d = doc.details || {};
  const out = [];
  const add = (v) => { if (typeof v === 'string') out.push(toText(v)); };
  add(d.introductory_paragraph); add(d.introduction); add(d.body); add(d.more_information);
  if (Array.isArray(d.parts)) for (const p of d.parts) { out.push(`# ${p.title}`); add(p.body); }
  if (d.transaction_start_link) out.push(`Start the service: ${d.transaction_start_link}`);
  return out.join('\n\n');
}

const FILLER = new Set("a an and are am be but can could do does did for from get got have has how i i'd i'm im is it its me my need of on or please should so tell that the there this to want was we what what's when where which who why will with would you your help about".split(' '));
export const keywords = (q) => q.toLowerCase().replace(/[^\p{L}\p{N}£' -]/gu, ' ').split(/\s+/).filter((w) => w && !FILLER.has(w));

// Mainstream guidance and services, rather than press releases and case reports.
const KINDS = ['guide', 'answer', 'transaction', 'local_transaction', 'place', 'smart_answer', 'simple_smart_answer', 'calculator', 'detailed_guide', 'travel_advice']
  .map((k) => `&filter_content_store_document_type[]=${k}`).join('');
export const stem = (w) => w.replace(/[’']s$/, '').replace(/(ments?|ings?|ed|es|s)$/, '').replace(/e$/, '').slice(0, 7);

export async function search(terms) {
  const base = `/api/search.json?count=25&fields=title,link,description&q=${encodeURIComponent(terms)}`;
  let { results } = await govuk(base + KINDS, 0);
  if (results.length < 5) results = results.concat((await govuk(base, 0)).results);
  // GOV.UK ranks partly by popularity, so sign-in pages crowd out better matches.
  // Re-rank by how much of the search each result actually covers.
  const want = [...new Set(keywords(terms).map(stem))];
  return results.filter((r) => r.link?.startsWith('/')).map((r, i) => {
    const title = keywords(r.title).map(stem);
    const about = keywords(r.description || '').map(stem);
    const inTitle = want.filter((w) => title.includes(w)).length;
    const inAbout = want.filter((w) => about.includes(w)).length;
    return { ...r, score: (inTitle * 3 + inAbout) / (want.length || 1) + 1.5 * inTitle / (title.length || 1) - i * 0.04 };
  });
}

// Splits a page into passages that make sense alone: a paragraph, or a list
// with the line that introduces it. Tables are left for the page itself.
export function passages(page) {
  const out = [];
  let heading = '';
  for (const raw of page.text.split('\n')) {
    const line = raw.trim();
    if (!line || line.includes('|')) continue;
    if (/^#+ /.test(line)) { heading = line.replace(/^#+ /, ''); continue; }
    const last = out.at(-1);
    if (line.startsWith('- ')) {
      if (last && last.heading === heading && (last.list || last.text.endsWith(':'))) { last.text += `\n${line}`; last.list = true; } else out.push({ heading, text: line, list: true });
    } else if ((line.length > 14 || line.endsWith(':')) && !/available \[?in Welsh|print entire guide|^Start the service:/i.test(line)) out.push({ heading, text: line, list: false });
  }
  return out.filter((p) => p.text.length < 900);
}

export const numbers = (reply, max, count) => [...new Set((reply.match(/\d+/g) || []).map(Number))].filter((n) => n >= 1 && n <= max).slice(0, count);
export const withoutLinks = (t) => t.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');

const SCOTLAND = new Set(['AB', 'DD', 'EH', 'FK', 'G', 'HS', 'IV', 'KA', 'KW', 'KY', 'ML', 'PA', 'PH', 'ZE']);
const WALES = new Set(['CF', 'LD', 'LL', 'NP', 'SA']);
const BORDER = new Set(['TD', 'DG', 'SY', 'CH', 'HR']); // areas that cross a border, so we ask instead of guessing
export function nationOf(postcode) {
  const area = postcode.match(/^[A-Z]+/)[0];
  if (area === 'BT') return 'northern-ireland';
  if (SCOTLAND.has(area)) return 'scotland';
  if (WALES.has(area)) return 'wales';
  return BORDER.has(area) ? null : 'england';
}

