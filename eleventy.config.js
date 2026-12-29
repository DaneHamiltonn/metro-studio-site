// Metro Studio — Eleventy configuration.
// Pages live in src/, projects (edited in the CMS at /admin) live in src/projects/.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { factsTag } from "./tools/search-facts.mjs";
import { shareImage, shareTags } from "./tools/share-images.mjs";

const site = JSON.parse(fs.readFileSync("src/_data/site.json", "utf8"));
const OUTPUT = "_site.nosync";

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/admin": "admin" });
  eleventyConfig.addPassthroughCopy({ "src/favicon.svg": "favicon.svg" });
  eleventyConfig.addPassthroughCopy({ "src/apple-touch-icon.png": "apple-touch-icon.png" });
  eleventyConfig.addPassthroughCopy({ "src/robots.txt": "robots.txt" });

  // Interactive concepts are finished pages with their own code: copy, don't build.
  eleventyConfig.ignores.add("src/concepts/**");
  eleventyConfig.addPassthroughCopy({ "src/concepts": "concepts" });

  // The editor's code, at the exact version locked in package-lock.json.
  eleventyConfig.addPassthroughCopy(
    {
      "node_modules/@sveltia/cms/dist/sveltia-cms.js": "admin/cms/sveltia-cms.js",
      "node_modules/@sveltia/cms/dist/chunks": "admin/cms/chunks",
    },
    { filter: (file) => !file.endsWith(".map") }
  );

  // Projects, in the order set in the CMS (lower first), then newest first.
  eleventyConfig.addCollection("projects", (api) =>
    api.getFilteredByGlob("src/projects/*.md").sort((a, b) =>
      (a.data.order ?? 99) - (b.data.order ?? 99) ||
      (b.data.year_start ?? 0) - (a.data.year_start ?? 0)
    )
  );

  // What WhatsApp, iMessage and social apps show when a page is shared: title, description, picture.
  // Projects use their CMS fields; other pages use src/_data/shareCards.json, or the M.
  const slug = (url) => url.replace(/^\/|\/$|\.html$/g, "").replace(/\//g, "-") || "home";
  const projectTitle = (p) => `${p.title}, a ${p.status === "Concept" ? "concept" : "project"} from ${site.name}`;
  const projectAlt = (p) => p.cover_type === "Brand artwork" ? `Brand design for ${p.title}` : `The ${p.title} ${p.status === "Concept" ? "concept" : "website"} on a computer${p.mobile ? " and a phone" : ""}`;
  eleventyConfig.addAsyncShortcode("share", async ({ url, title, description, project, card, projects }) => {
    if (project) {
      const image = await shareImage(OUTPUT, slug(url), { project });
      return shareTags(site, { title: projectTitle(project), description: project.summary, url, image, alt: projectAlt(project) });
    }
    const used = (projects || []).slice(0, 3).map((p) => p.data);
    const image = await shareImage(OUTPUT, slug(url), { ...card, projects: used });
    const alt = card?.alt || (used.length ? `Work by ${site.name}` : `The ${site.name} M`);
    return shareTags(site, { title, description, url, image, alt });
  });

  // Adds a code to a file's address that changes whenever the file does. Without it, browsers can show
  // a new page with old styles they saved earlier.
  eleventyConfig.addFilter("versioned", (url) =>
    `${url}?v=${createHash("sha256").update(fs.readFileSync(path.join("src", url))).digest("hex").slice(0, 8)}`
  );

  // Facts for Google: who we are, what each page is and where it sits.
  eleventyConfig.addShortcode("facts", (page) => factsTag(site, page));

  // The day a page's file last changed, for the sitemap.
  eleventyConfig.addFilter("lastChanged", (file) => {
    try { return execFileSync("git", ["log", "-1", "--format=%cs", "--", file], { encoding: "utf8" }).trim(); } catch { return ""; }
  });

  // The concepts are copied as they are, so their previews are added to the finished copies.
  let conceptProjects = [];
  eleventyConfig.addCollection("conceptProjects", (api) =>
    (conceptProjects = api.getFilteredByGlob("src/projects/*.md").map((p) => p.data).filter((d) => d.demo?.startsWith("/concepts/")))
  );
  eleventyConfig.on("eleventy.after", async () => {
    for (const p of conceptProjects) {
      const dir = path.join(OUTPUT, p.demo);
      if (!fs.existsSync(dir)) continue; // `npm start` serves them straight from src/
      const image = await shareImage(OUTPUT, slug(p.demo), { project: p });
      for (const file of fs.readdirSync(dir, { recursive: true }).filter((f) => f.endsWith(".html"))) {
        const full = path.join(dir, file), html = fs.readFileSync(full, "utf8");
        if (html.includes('property="og:image"')) continue;
        const plain = (s) => s?.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
        const title = plain(html.match(/<title>([^<]*)<\/title>/)?.[1]) || projectTitle(p);
        const description = plain(html.match(/<meta name="description" content="([^"]*)"/)?.[1]) || p.demo_note || p.summary;
        const url = path.posix.join(p.demo, file.split(path.sep).join("/")).replace(/index\.html$/, "");
        fs.writeFileSync(full, html.replace("</head>", () => `${shareTags(site, { title, description, url, image, alt: projectAlt(p) })}\n</head>`));
      }
    }
  });

  // "2018 – Present", "2020"
  eleventyConfig.addFilter("years", (d) => {
    if (!d?.year_start) return "";
    if (d.status === "Ongoing" || d.year_end === "Present") return `${d.year_start} – Present`;
    if (d.year_end && String(d.year_end) !== String(d.year_start)) return `${d.year_start} – ${d.year_end}`;
    return `${d.year_start}`;
  });
  eleventyConfig.addFilter("head", (arr, n) => (arr || []).slice(0, n));
  // "Show in top menu" in the CMS. Projects saved before the switch existed count as on.
  eleventyConfig.addFilter("inMenu", (projects) => (projects || []).filter((p) => p.data.show_in_menu !== false));
  eleventyConfig.addFilter("withService", (projects, name) =>
    (projects || []).filter((p) => (p.data.services || []).includes(name))
  );
  // Projects built on a platform, such as "Webflow" (matches "Webflow E-commerce" too).
  eleventyConfig.addFilter("onPlatform", (projects, name) =>
    (projects || []).filter((p) => (p.data.platform || "").startsWith(name))
  );
  eleventyConfig.addFilter("withStatus", (projects, s) => (projects || []).filter((p) => p.data.status === s));
  eleventyConfig.addFilter("without", (projects, url) => (projects || []).filter((p) => p.url !== url));
  eleventyConfig.addFilter("hostname", (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } });
  eleventyConfig.addFilter("isoDate", (d) => new Date(d).toISOString().slice(0, 10));
  eleventyConfig.addShortcode("year", () => String(new Date().getFullYear()));

  return {
    dir: { input: "src", includes: "_includes", data: "_data", output: OUTPUT },
    templateFormats: ["njk", "md", "html"],
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
