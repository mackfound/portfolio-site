// Eleventy config for M. Doyle, Vol. V. See projectplan.md.

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import rssPlugin from "@11ty/eleventy-plugin-rss";
import { randomart } from "./scripts/lib/randomart.js";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December"];

// Projects sort by `order`; everything else newest first. Slug breaks ties so
// output never depends on file system order.
function compareEntries(a, b) {
  const ao = a.data.order, bo = b.data.order;
  if (typeof ao === "number" && typeof bo === "number" && ao !== bo) return ao - bo;
  const ad = a.data.date instanceof Date ? a.data.date.getTime() : 0;
  const bd = b.data.date instanceof Date ? b.data.date.getTime() : 0;
  if (ad !== bd) return bd - ad;
  return a.page.fileSlug < b.page.fileSlug ? -1 : a.page.fileSlug > b.page.fileSlug ? 1 : 0;
}

export default function (eleventyConfig) {
  const sections = JSON.parse(readFileSync("src/_data/sections.json", "utf8"));
  const serving = () => process.env.ELEVENTY_RUN_MODE === "serve";

  eleventyConfig.addPassthroughCopy("src/assets");
  eleventyConfig.addPlugin(rssPlugin);

  // Every collection named in sections.json is the Markdown in src/<collection>/.
  // Adding a section needs no line here (projectplan.md §6).
  for (const name of new Set(sections.filter((s) => s.collection).map((s) => s.collection))) {
    eleventyConfig.addCollection(name, (api) =>
      api.getFilteredByGlob(`src/${name}/*.md`).sort(compareEntries));
  }

  // `draft: true` is previewed by `npm run serve` and dropped from every other build.
  eleventyConfig.addPreprocessor("drafts", "*", (data) => {
    if (data.draft && !serving()) return false;
  });

  // Entries for one sections.json entry: filter, then limit (all when no limit).
  eleventyConfig.addFilter("sectionEntries", (collections, section) => {
    let entries = collections[section.collection] ?? [];
    for (const [key, value] of Object.entries(section.filter ?? {})) {
      entries = entries.filter((entry) => entry.data[key] === value);
    }
    return entries.slice(0, section.limit);
  });

  // Static waveform for a working figure's no-JS view: peaks (0–1) reduced to
  // `bars` bars, each the max of its slice, drawn as one SVG path.
  eleventyConfig.addFilter("waveformSvg", (peaks, bars = 300) => {
    const per = peaks.length / bars;
    let d = "";
    for (let i = 0; i < bars; i++) {
      const v = Math.max(...peaks.slice(Math.floor(i * per), Math.floor((i + 1) * per)));
      const h = Math.max(1, v * 88);
      d += `M${i} ${((100 - h) / 2).toFixed(1)}h.7v${h.toFixed(1)}h-.7z`;
    }
    return `<svg class="fig__wave" viewBox="0 0 ${bars} 100" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="currentColor"/></svg>`;
  });

  // Entry pages (projects, research): splits the rendered Markdown at its <h2>s
  // into expand-in-place rows. Anything before the first <h2> (the working
  // figure) stays above them. A row's headline is the first <mark> in its text,
  // so the headline is always the author's own words; with no <mark>, it's the
  // first sentence. The headline drops its closing period, and CSS capitalizes its
  // first letter, so a mark can start mid-sentence. Pure string work on our own
  // Markdown output, so it's deterministic.
  eleventyConfig.addFilter("arcSections", (html) => {
    const chunks = html.split(/(?=<h2[\s>])/);
    const pre = chunks[0].startsWith("<h2") ? "" : chunks.shift();
    const rows = chunks.map((chunk) => {
      const [, heading, body] = chunk.match(/^<h2[^>]*>([\s\S]*?)<\/h2>\s*([\s\S]*)$/);
      const label = heading.replace(/<[^>]+>/g, "");
      const marked = body.match(/<mark>([\s\S]*?)<\/mark>/)?.[1];
      const first = (body.match(/<p>([\s\S]*?)<\/p>/)?.[1] ?? "").replace(/<[^>]+>/g, "");
      // Headlines carry no closing period; a ? or ! stays.
      const headline = (marked ?? first.match(/^[\s\S]*?[.!?](?=\s|$)/)?.[0] ?? first).trim().replace(/\.$/, "");
      return `<details class="arc"><summary><h2 class="arc__label">${label}</h2><span class="arc__head"><span class="hl">${headline}</span></span></summary><div class="arc__body">\n${body}</div></details>`;
    });
    return `${pre}<div class="arcs">\n${rows.join("\n")}\n</div>`;
  });

  // The signing key's fingerprint as OpenSSH randomart, for /verify/ (computed at build time).
  eleventyConfig.addFilter("randomart", (fingerprint) => randomart(fingerprint));

  // A served asset's URL with a hash of its bytes: /assets/css/site.css?v=0123456789.
  // Cloudflare gives CSS, JS and fonts a 4 hour browser cache, so after a deploy a
  // returning visitor could pair new HTML with the old stylesheet. A new hash is a
  // new URL, so the browser fetches the new file at once. Same bytes, same URL, so
  // the build stays deterministic.
  const assetUrl = (url) => {
    let bytes;
    try { bytes = readFileSync(`src${url}`); } catch { throw new Error(`assetUrl: no file at src${url}`); }
    return `${url}?v=${createHash("sha256").update(bytes).digest("hex").slice(0, 10)}`;
  };
  eleventyConfig.addFilter("assetUrl", assetUrl);

  // A page's tab icon: its Pad key's icon when it has one (favicon-<slug>.svg, written
  // by scripts/build-favicons.mjs), else the plain icon. Hashed like any asset, since
  // browsers hold on to icons even longer than to stylesheets.
  eleventyConfig.addFilter("faviconUrl", (slug) => {
    const keyed = `/assets/icons/favicon-${slug}.svg`;
    return assetUrl(slug && existsSync(`src${keyed}`) ? keyed : "/assets/icons/favicon.svg");
  });

  eleventyConfig.addFilter("pageByUrl", (pages, url) => pages.find((p) => p.url === url));

  // Where a collection section's full list lives: /<collection>/ when that index
  // page exists, at the section's own group when the index holds several sections.
  eleventyConfig.addFilter("sectionIndexUrl", (section, pages) => {
    const url = `/${section.collection}/`;
    if (!section.collection || !pages.some((p) => p.url === url)) return null;
    return section.id === section.collection ? url : `${url}#${section.id}`;
  });

  // Dates are formatted by hand in UTC so output never depends on the build machine.
  // Accepts a Date (front matter) or a "YYYY-MM-DD" string (edition.json).
  const utc = (date) => (date instanceof Date ? date : new Date(`${date}T00:00:00Z`));
  // JSON for a <script type="application/ld+json"> block. Escaping "<" keeps a
  // "</script>" in the data from closing the element.
  eleventyConfig.addFilter("jsonLd", (obj) => JSON.stringify(obj).replace(/</g, "\\u003c"));
  eleventyConfig.addFilter("withImage", (obj, image) => ({ ...obj, image }));

  // Pages for sitemap.xml: every HTML page except 404 and opt-outs, in URL order.
  eleventyConfig.addFilter("sitemapUrls", (pages) => pages
    .filter((p) => p.url && p.url.endsWith("/") && p.data.sitemap !== false)
    .map((p) => p.url).sort());

  eleventyConfig.addFilter("isoDate",(date) => utc(date).toISOString().slice(0, 10));
  eleventyConfig.addFilter("displayDate", (date) => {
    const d = utc(date);
    return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
  });

  // Feed <updated>: the newest entry, else the edition date, else the epoch.
  // Never the build time, which the RSS plugin's own helper falls back to.
  eleventyConfig.addFilter("feedUpdated", (entries, editionDate) => {
    const newest = Math.max(...entries.map((e) => e.data.date.getTime()));
    const date = entries.length ? new Date(newest) : editionDate ? utc(editionDate) : new Date(0);
    return date.toISOString().replace(".000Z", "Z");
  });

  // Links to other sites, and PDFs, open in a new tab (Michael, 2026-12-19). A
  // link with a target of its own is left alone. rel="noopener" keeps the new page
  // from reaching back into this one, and hidden text tells screen-reader users
  // the link opens a new tab.
  const ownHost = new URL(JSON.parse(readFileSync("src/_data/site.json", "utf8")).url).host;
  const opensNewTab = (href) => /\.pdf(?:[?#]|$)/i.test(href)
    || (/^https?:\/\//.test(href) && new URL(href).host !== ownHost);
  eleventyConfig.addTransform("new-tab-links", function (content) {
    if (!(this.page.outputPath || "").endsWith(".html")) return content;
    return content.replace(/(<a\b[^>]*)>([\s\S]*?)<\/a>/g, (link, open, inner) => {
      const href = open.match(/\shref="([^"]*)"/)?.[1];
      if (!href || !opensNewTab(href) || /\starget=/.test(open)) return link;
      return `${open} target="_blank" rel="noopener">${inner}<span class="visually-hidden"> (opens in a new tab)</span></a>`;
    });
  });

  // Local preview highlights remaining copy slots in the body (projectplan.md §7).
  // Run mode is only known once the build starts, so check it per page.
  eleventyConfig.addTransform("highlight-todo-copy", function (content) {
    if (!serving() || !(this.page.outputPath || "").endsWith(".html")) return content;
    const body = content.indexOf("<body");
    if (body === -1) return content;
    const marked = content.slice(body).split(/(<[^>]*>)/).map((part) =>
      part.startsWith("<") ? part
        : part.replace(/TODO-COPY\([^)]*\)/g, (slot) => `<mark class="todo-copy">${slot}</mark>`));
    return content.slice(0, body) + marked.join("");
  });
}

export const config = {
  dir: {
    input: "src",
    output: "_site",
    includes: "_includes",
    data: "_data",
  },
  templateFormats: ["njk", "md"],
  markdownTemplateEngine: "njk",
  htmlTemplateEngine: "njk",
};
