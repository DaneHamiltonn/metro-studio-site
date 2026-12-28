// Finds answers. The browser talks to GOV.UK directly, so the page works on
// plain web hosting. A small helper on Cloudflare adds AI, half-typed words and
// council lookup. If it is missing, busy or over its limit, nothing breaks.

import { API } from './config.js?v=090e1abf';
import { sensitive } from './sensitive.js?v=090e1abf';
import { bestBet, care } from './bestbets.js?v=090e1abf';
import { GOVUK, govuk, document as page, summary, search, passages, pageText, keywords, nationOf } from './govuk.js?v=090e1abf';

async function helper(path, body, signal, limit = 15000) {
  if (!API) return null;
  try {
    const res = await fetch(API + path, {
      method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.any([AbortSignal.timeout(limit), ...(signal ? [signal] : [])]),
    });
    return { status: res.status, data: await res.json() };
  } catch (err) {
    if (signal?.aborted) throw err;
    return null;
  }
}

// `gentle` means this conversation has touched on grief, abuse or crisis. Nothing
// in it leaves for the helper or any AI: only GOV.UK sees it. The words are
// checked again here, so forgetting to pass `gentle` cannot leak them.
export async function ask({ question, previous, nation, gentle, signal }) {
  gentle ||= sensitive(question, previous);
  if (!gentle) {
    const reply = await helper('/api/ask', { question, previous, nation }, signal);
    if (reply?.status === 200) return reply.data;
  }
  const reply = await fromGovuk(question, previous);
  return gentle || !API ? reply : { ...reply, limit: 'fault' };
}

async function fromGovuk(question, previous) {
  const chosen = care(question);
  let pages = [], first = null;
  if (chosen) {
    const docs = (await Promise.all(chosen.slice(0, 3).map(page))).filter((d) => d?.title);
    pages = docs.map(summary); first = docs[0];
  } else {
    const topic = previous ? `${previous} ${question}` : question;
    const [doc, found] = await Promise.all([bestBet(question) && !previous ? page(bestBet(question)) : null, search(keywords(topic).slice(0, 10).join(' ') || question)]);
    const near = found.filter((r) => r.score > 1).sort((a, b) => b.score - a.score).slice(0, 4).map((r) => summary(r));
    pages = doc?.title ? [summary(doc), ...near.filter((p) => p.url !== GOVUK + doc.base_path)] : near;
    first = doc?.title ? doc : pages[0] && await page(new URL(pages[0].url).pathname);
  }
  if (!pages.length) return { how: 'none', ai: false, pages: [], text: '', action: null };
  const text = first ? pageText(first) : '';
  const start = text.match(/^Start the service: (https:\/\/[\w.-]+\.gov\.uk\S*)$/m)?.[1];
  return {
    how: 'page', ai: false, pages: pages.slice(0, 4), text: passages({ text }).slice(0, 3).map((p) => p.text).join('\n\n'),
    action: start ? { label: 'Start now', url: start } : { label: pages[0].title, url: pages[0].url },
  };
}

export async function suggest(q, signal) {
  const chosen = care(q);
  if (chosen) return { meant: '', pages: (await Promise.all(chosen.map(page))).filter((d) => d?.title).map(summary) };
  if (!sensitive(q)) {
    const reply = await helper('/api/suggest', { q }, signal, 4000);
    if (reply?.status === 200) return reply.data;
  }
  const bet = bestBet(q);
  const [found, doc] = await Promise.all([search(keywords(q).join(' ') || q), bet ? page(bet) : null]);
  const top = Math.max(...found.map((r) => r.score), 0);
  const first = doc?.title ? [summary(doc)] : [];
  const more = found.filter((r) => r.score > Math.max(0.8, top * 0.6)).sort((a, b) => b.score - a.score).map((r) => summary(r));
  return { meant: '', pages: [...first, ...more.filter((r) => r.url !== first[0]?.url)].slice(0, 5) };
}

export async function council(typed) {
  const postcode = typed.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!/^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(postcode)) throw new Error('Enter a full UK postcode, like SW1A 2AA.');
  const reply = await helper('/api/council', { postcode });
  if (reply?.status === 200) return reply.data;
  if (reply?.status === 404 || reply?.status === 429) throw new Error(reply.data.message);
  return { nation: nationOf(postcode), councils: null, elsewhere: true };
}

export async function holidays() {
  const d = await govuk('/bank-holidays.json');
  return Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v.events]));
}

export async function news() {
  const d = await govuk('/api/search.json?filter_content_purpose_supergroup=news_and_communications&order=-public_timestamp&count=4&fields=title,link,public_timestamp,organisations');
  return d.results.map((r) => ({ title: r.title, url: GOVUK + r.link, date: r.public_timestamp, from: r.organisations?.[0]?.title || '' }));
}
