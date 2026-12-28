// The pictures people see when a page is shared on WhatsApp, iMessage, LinkedIn and so on.
// Made during every build from the screenshots and colours in the CMS, so they never need drawing by hand.
//   { project }                 one project: desktop and phone screenshots on its card colour
//   { projects: [a, b, c] }     several projects side by side
//   { brand: true, projects }   the M beside the first project (home page)
//   { phones: [...], bg }       app screenshots
//   { icons: [...], bg }        app icons
//   anything else               the white M on black
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const W = 1200, H = 630;
const MAX = 290_000; // WhatsApp ignores pictures that are too heavy
const FAST = { compressionLevel: 0 }; // in-between steps are never saved, so don't spend time shrinking them
const colour = (c, fallback) => (/^#([\da-f]{3}|[\da-f]{6})$/i.test(c || "") ? c : fallback);
const local = (url) => path.join("src", decodeURI(url)); // "/assets/…" as the CMS writes it
const svg = (w, h, inner) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${inner}</svg>`);

const canvas = (bg) => sharp({ create: { width: W, height: H, channels: 3, background: bg } });

async function rounded(url, w, h, r, position = "top") {
  const mask = svg(w, h, `<rect width="${w}" height="${h}" rx="${r}"/>`);
  return sharp(local(url)).rotate().resize(w, h, { fit: "cover", position }).ensureAlpha()
    .composite([{ input: mask, blend: "dest-in" }]).png(FAST).toBuffer();
}

// Sharp refuses pieces that hang off the canvas, so trim them first.
async function place(input, left, top) {
  const { width, height } = await sharp(input).metadata();
  const x = Math.max(0, -left), y = Math.max(0, -top);
  const width2 = Math.min(width - x, W - Math.max(0, left)), height2 = Math.min(height - y, H - Math.max(0, top));
  return {
    input: await sharp(input).extract({ left: x, top: y, width: width2, height: height2 }).png(FAST).toBuffer(),
    left: Math.max(0, left), top: Math.max(0, top),
  };
}

const PAD = 60; // room for the shadow
async function framed(w, h, r, fill, inner) {
  const shadow = await sharp(svg(w + PAD * 2, h + PAD * 2, `<rect x="${PAD}" y="${PAD + 14}" width="${w}" height="${h}" rx="${r}" fill="#000" fill-opacity=".38"/>`)).blur(20).png(FAST).toBuffer();
  const body = svg(w + PAD * 2, h + PAD * 2, `<rect x="${PAD}" y="${PAD}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`);
  return sharp(shadow).composite([{ input: body }, ...inner.map((i) => ({ ...i, left: i.left + PAD, top: i.top + PAD }))]).png(FAST).toBuffer();
}

async function browser({ cover: url, cover_type }, w, left, top) {
  const bar = cover_type === "Brand artwork" ? 0 : Math.round(w * 0.036), h = Math.round((w * 10) / 16), r = Math.round(w * 0.016);
  const shot = await sharp(local(url)).rotate().resize(w, h, { fit: "cover", position: "top" }).png(FAST).toBuffer();
  const mask = svg(w, h + bar, `<rect width="${w}" height="${h + bar}" rx="${r}"/>`);
  const dots = [0, 1, 2].map((i) => `<circle cx="${bar * (0.65 + i * 0.5)}" cy="${bar / 2}" r="${bar * 0.16}" fill="#d0d0d5"/>`).join("");
  const win = await sharp(svg(w, h + bar, `<rect width="${w}" height="${h + bar}" fill="#f1f1f3"/>${dots}`))
    .composite([{ input: shot, left: 0, top: bar }, { input: mask, blend: "dest-in" }]).png(FAST).toBuffer();
  return place(await framed(w, h + bar, r, "#f1f1f3", [{ input: win, left: 0, top: 0 }]), left - PAD, top - PAD);
}

async function phone(url, w, left, top) {
  const edge = Math.round(w * 0.035), iw = w - edge * 2, ih = Math.round((iw * 19.5) / 9), r = Math.round(w * 0.15);
  const shot = await rounded(url, iw, ih, r - edge);
  return place(await framed(w, ih + edge * 2, r, "#0b0b0c", [{ input: shot, left: edge, top: edge }]), left - PAD, top - PAD);
}

const mark = (w) => sharp("brand/metro-mark-white.svg", { density: 400 }).resize({ width: w }).png(FAST).toBuffer();
const markCard = async () => canvas("#000000").composite([{ input: await mark(560) }]);

async function compose({ project, projects = [], brand, phones, icons, bg }) {
  const shown = projects.filter((p) => p.cover);
  if (project?.cover) {
    const layers = [await browser(project, project.mobile ? 920 : 980, project.mobile ? 90 : 110, 62)];
    if (project.mobile) layers.push(await phone(project.mobile, 226, 890, 168));
    return canvas(colour(project.accent, "#1c1c1e")).composite(layers);
  }
  if (brand && shown.length) {
    const m = await mark(390);
    const { height } = await sharp(m).metadata();
    return canvas("#000000").composite([{ input: m, left: 84, top: Math.round((H - height) / 2) }, await browser(shown[0], 900, 570, 92)]);
  }
  if (shown.length > 1) {
    const [a, b, c] = shown;
    const layers = [await browser(b, 640, -60, 150)];
    if (c) layers.push(await browser(c, 640, 620, 150));
    layers.push(await browser(a, 760, c ? 220 : 380, 76));
    return canvas("#1c1c1e").composite(layers);
  }
  if (shown.length) return compose({ project: shown[0] });
  if (phones) {
    const w = 270, gap = 50, start = (W - phones.length * w - (phones.length - 1) * gap) / 2;
    const middle = (phones.length - 1) / 2;
    return canvas(colour(bg, "#1c1c1e")).composite(await Promise.all(phones.map((p, i) => phone(p, w, Math.round(start + i * (w + gap)), i === middle ? 60 : 110))));
  }
  if (icons) {
    const s = icons.length > 1 ? 300 : 360, gap = 70, start = (W - icons.length * s - (icons.length - 1) * gap) / 2;
    return canvas(colour(bg, "#1c1c1e")).composite(await Promise.all(icons.map(async (u, i) =>
      place(await framed(s, s, s * 0.225, "#fff", [{ input: await rounded(u, s, s, s * 0.225), left: 0, top: 0 }]), Math.round(start + i * (s + gap)) - PAD, (H - s) / 2 - PAD))));
  }
  return markCard();
}

async function jpeg(card) {
  const flat = await card.png(FAST).toBuffer();
  for (let quality = 86; ; quality -= 8) {
    const out = await sharp(flat).jpeg({ quality, mozjpeg: true }).toBuffer();
    if (out.length <= MAX || quality < 50) return out;
  }
}

// Pages that share a picture, and rebuilds while editing, reuse what has already been drawn.
const drawn = new Map();
function draw(card) {
  const shown = card.project ? [card.project] : (card.projects || []);
  const files = [...shown.flatMap((p) => [p.cover, p.mobile]), ...(card.phones || []), ...(card.icons || [])].filter(Boolean);
  const stamp = (f) => { try { return fs.statSync(local(f)).mtimeMs; } catch { return 0; } };
  const looks = shown.map((p) => [p.cover, p.cover_type, p.mobile, p.accent]);
  const key = JSON.stringify([!!card.project, !!card.brand, looks, card.phones, card.icons, card.bg, files.map(stamp)]);
  if (!drawn.has(key)) drawn.set(key, compose(card).then(jpeg));
  return drawn.get(key);
}

// Writes the picture and returns its address. The address changes whenever the picture does,
// so apps that remember old previews fetch the new one.
export async function shareImage(outputDir, name, card) {
  let data;
  try {
    data = await draw(card);
  } catch (e) {
    // A missing or odd upload shouldn't stop the website publishing.
    console.warn(`[share] ${name}: using the M instead (${e.message})`);
    data = await draw({});
  }
  const url = `/share/${name}-${createHash("sha256").update(data).digest("hex").slice(0, 8)}.jpg`;
  fs.mkdirSync(path.join(outputDir, "share"), { recursive: true });
  fs.writeFileSync(path.join(outputDir, url), data);
  return url;
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function shareTags(site, { title, description, url, image, alt }) {
  const og = {
    "og:type": "website", "og:site_name": site.name, "og:locale": "en_GB",
    "og:title": title, "og:description": description, "og:url": site.url + url,
    "og:image": site.url + image, "og:image:type": "image/jpeg", "og:image:width": W, "og:image:height": H, "og:image:alt": alt,
  };
  const twitter = { "twitter:card": "summary_large_image", "twitter:title": title, "twitter:description": description, "twitter:image": site.url + image, "twitter:image:alt": alt };
  return [
    ...Object.entries(og).map(([k, v]) => `<meta property="${k}" content="${esc(v)}">`),
    ...Object.entries(twitter).map(([k, v]) => `<meta name="${k}" content="${esc(v)}">`),
  ].join("\n");
}
