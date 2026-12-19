// Checks on the built site (projectplan.md §10): internal links, no third-party
// origins, and basic accessibility.
import { after, before, test } from "node:test";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { isDataScript } from "../scripts/lib/script-tags.js";
import { keyedSlugs } from "../scripts/lib/favicon.js";
import { ROOT, build, listFiles, tempDir } from "./helpers.js";

let out;
let pages; // [{ path, html }]

before(() => {
  out = tempDir();
  build(out);
  pages = listFiles(out).filter((f) => f.endsWith(".html"))
    .map((path) => ({ path, html: readFileSync(join(out, path), "utf8") }));
});
after(() => rmSync(out, { recursive: true, force: true }));

const attrs = (html, name) => [...html.matchAll(new RegExp(`\\s${name}="([^"]*)"`, "g"))].map((m) => m[1]);

test("every internal href and src resolves to a file in _site/", () => {
  const broken = [];
  for (const { path, html } of pages) {
    for (const ref of [...attrs(html, "href"), ...attrs(html, "src")]) {
      if (/^([a-z]+:|\/\/|#)/i.test(ref)) continue; // external, mailto:, or in-page
      const target = ref.split(/[?#]/)[0];
      const file = target.endsWith("/") ? `${target}index.html` : target;
      const resolved = file.startsWith("/") ? join(out, file) : join(out, path, "..", file);
      if (!existsSync(resolved)) broken.push(`${path}: ${ref}`);
    }
  }
  assert.deepEqual(broken, []);
});

test("no scripts, styles, fonts, or images from third-party origins", () => {
  const external = /^(https?:)?\/\//i;
  const offending = [];
  for (const { path, html } of pages) {
    for (const [tag] of html.matchAll(/<(script|img|source|iframe|link)\b[^>]*>/gi)) {
      const isLink = /^<link/i.test(tag);
      if (isLink && !/rel="(stylesheet|preload|modulepreload|icon|manifest)"/i.test(tag)) continue;
      const refs = [...attrs(tag, "src"), ...attrs(tag, "href"), ...attrs(tag, "srcset")];
      if (refs.some((r) => external.test(r.trim()))) offending.push(`${path}: ${tag}`);
    }
  }
  for (const path of listFiles(out).filter((f) => f.endsWith(".css"))) {
    for (const [, url] of readFileSync(join(out, path), "utf8").matchAll(/(?:url\(|@import\s+)["']?([^"')\s]+)/g)) {
      if (external.test(url)) offending.push(`${path}: ${url}`);
    }
  }
  assert.deepEqual(offending, []);
});

test("every page sets lang and has exactly one h1", () => {
  for (const { path, html } of pages) {
    assert.match(html, /<html lang="[a-z]{2}/, `${path}: missing lang`);
    assert.equal(html.match(/<h1[\s>]/g)?.length ?? 0, 1, `${path}: needs exactly one h1`);
  }
});

test("every launch page is built (projectplan.md §13)", () => {
  const entries = (dir) => readdirSync(join(ROOT, "src", dir))
    .filter((f) => f.endsWith(".md")).map((f) => `${dir}/${f.slice(0, -3)}/index.html`);
  const expected = ["index.html", "research/index.html", ...entries("research"),
    "projects/index.html", ...entries("projects"), "writing/index.html",
    "about/index.html", "resume/index.html", "verify/index.html", "404.html", "notes/feed.xml",
    "sitemap.xml", "robots.txt"];
  assert.deepEqual(expected.filter((f) => !existsSync(join(out, f))), []);
});

test("research and projects are separate pages, each listing only its own entries", () => {
  const html = (p) => pages.find((page) => page.path === p).html;
  const links = (p, dir) => new Set([...html(p).matchAll(new RegExp(`href="/${dir}/([a-z0-9-]+)/"`, "g"))].map((m) => m[1]));
  for (const [own, other] of [["research", "projects"], ["projects", "research"]]) {
    const listed = links(`${own}/index.html`, own);
    const expected = readdirSync(join(ROOT, "src", own)).filter((f) => f.endsWith(".md")).map((f) => f.slice(0, -3));
    assert.deepEqual([...listed].sort(), expected.sort(), `/${own}/ lists every ${own} entry`);
    assert.equal(links(`${own}/index.html`, other).size, 0, `/${own}/ lists no ${other} entries`);
  }
  // The Pad has a key for every entry; each entry's meta line links back to its list.
  for (const dir of ["projects", "research"]) {
    for (const f of readdirSync(join(ROOT, "src", dir)).filter((f) => f.endsWith(".md"))) {
      const slug = f.slice(0, -3);
      assert.match(html("index.html"), new RegExp(`<a class="key" href="/${dir}/${slug}/"`), `the Pad has a key for ${dir}/${slug}`);
      assert.match(html(`${dir}/${slug}/index.html`), new RegExp(`<a href="/${dir}/">`), `${dir}/${slug} links back to /${dir}/`);
    }
  }
});

test("the notes feed is dated from content or the edition, never the build time", () => {
  const feed = readFileSync(join(out, "notes/feed.xml"), "utf8");
  const edition = JSON.parse(readFileSync(join(ROOT, "src/_data/edition.json"), "utf8"));
  assert.match(feed, /^<\?xml version="1.0" encoding="utf-8"\?>\n<feed xmlns="http:\/\/www.w3.org\/2005\/Atom">/);
  const updated = feed.match(/<updated>([^<]+)<\/updated>/)[1];
  assert.equal(updated, edition.date ? `${edition.date}T00:00:00Z` : "1970-01-01T00:00:00Z");
});

test("nothing links the notes feed while the notes section is hidden", () => {
  const sections = JSON.parse(readFileSync(join(ROOT, "src/_data/sections.json"), "utf8"));
  if (sections.find((s) => s.id === "notes")?.show) return;
  for (const { path, html } of pages) assert.doesNotMatch(html, /notes\/feed\.xml/, path);
});

test("every page has a meta and Open Graph description", () => {
  for (const { path, html } of pages) {
    for (const attr of ['name="description"', 'property="og:description"']) {
      assert.match(html, new RegExp(`<meta ${attr} content="[^"]+">`), `${path}: empty ${attr}`);
    }
  }
});

test("every img has an alt attribute", () => {
  for (const { path, html } of pages) {
    for (const [tag] of html.matchAll(/<img\b[^>]*>/gi)) {
      assert.match(tag, /\salt="/, `${path}: ${tag}`);
    }
  }
});

// Color tokens from site.css: light on :root, dark in the prefers-color-scheme block.
function tokens(css, block) {
  return Object.fromEntries([...block.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
}
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test("text tokens meet WCAG AA (4.5:1) on the surface they sit on, in both themes", () => {
  const css = readFileSync(join(out, "assets/css/site.css"), "utf8");
  const light = tokens(css, css.match(/:root\s*\{[^}]*\}/)[0]);
  const dark = { ...light, ...tokens(css, css.match(/prefers-color-scheme:\s*dark\)\s*\{\s*:root\s*\{[^}]*\}/)[0]) };
  const pairs = [["ink", "paper"], ["ink-muted", "paper"], // inner pages
    ["ink", "ground"], // the signed line sits on the Pad's ground
    ["pad-ink", "chassis"], ["pad-ink", "key"], // the Pad's keys and utility row
    ["display-ink", "display"]]; // the Pad's display and its shortcut panels
  for (const [theme, t] of [["light", light], ["dark", dark]]) {
    for (const [fg, bg] of pairs) {
      const ratio = contrast(t[fg], t[bg]);
      assert.ok(ratio >= 4.5, `${theme}: --${fg} on --${bg} is ${ratio.toFixed(2)}:1`);
    }
  }
});

test("each Pad key's pressed text color meets WCAG AA on its own color", () => {
  const keys = JSON.parse(readFileSync(join(ROOT, "src/_data/padKeys.json"), "utf8"));
  for (const [slug, k] of Object.entries(keys)) {
    const ratio = contrast(k.fg, k.bg);
    assert.ok(ratio >= 4.5, `${slug}: ${k.fg} on ${k.bg} is ${ratio.toFixed(2)}:1`);
  }
});

// Motion and JS (projectplan.md §2): only the Passagework page (working figure)
// ships a script, and it works without it. The Pad's display swap is CSS alone.
test("only the Passagework page ships scripts", () => {
  const withScripts = pages.filter(({ html }) => [...html.matchAll(/<script\b([^>]*)>/gi)]
    .some(([, attrs]) => !isDataScript(attrs))).map(({ path }) => path).sort();
  assert.deepEqual(withScripts, ["projects/passagework/index.html"]);
});

test("the stylesheet turns all motion off under prefers-reduced-motion", () => {
  const css = readFileSync(join(out, "assets/css/site.css"), "utf8");
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\*, \*::before, \*::after \{ transition: none !important; animation: none !important; \}/);
});

test("the Passagework figure works without JS: static waveform, controls hidden, audio not preloaded", () => {
  const html = pages.find((p) => p.path === "projects/passagework/index.html").html;
  assert.match(html, /<div class="fig__stage"><svg class="fig__wave"[^>]*><path d="M0 /);
  assert.match(html, /<div class="fig__bar" hidden>/);
  assert.doesNotMatch(html, /<audio\b|<source\b/, "audio loads only on Play");
  assert.match(html, /<script type="module" src="\/assets\/js\/passagework-figure\.js\?v=[0-9a-f]{10}"><\/script>/);
});

// Clicking through (projectplan.md §3): every entry page leads to the next, and
// the chain visits every project and research entry before wrapping around.
test("entry pages chain through every entry with a Next link", () => {
  const entries = pages.map((p) => p.path).filter((p) => /^(projects|research)\/[^/]+\/index\.html$/.test(p)).sort();
  const next = (path) => pages.find((p) => p.path === path).html
    .match(/<nav class="next"[^>]*>[\s\S]*?<a href="\/([^"]+)\/"/)?.[1] + "/index.html";
  const seen = new Set();
  let at = "projects/passagework/index.html";
  while (!seen.has(at)) { seen.add(at); at = next(at); assert.ok(entries.includes(at), `Next from a page leads to ${at}`); }
  assert.deepEqual([...seen].sort(), entries);
});

// Cloudflare gives CSS and JS a 4 hour browser cache, so each stylesheet and script URL
// carries a hash of its bytes (assetUrl in eleventy.config.js): a deploy that changes
// the file changes the URL, and nobody gets new HTML with the old stylesheet.
test("every stylesheet and script URL carries the hash of the file it serves", () => {
  const sha = (file) => createHash("sha256").update(readFileSync(join(out, file))).digest("hex").slice(0, 10);
  let checked = 0;
  for (const { path, html } of pages) {
    for (const [tag] of html.matchAll(/<(?:link rel="stylesheet"|script\b)[^>]*>/g)) {
      const url = tag.match(/\s(?:href|src)="(\/[^"]*)"/)?.[1];
      if (!url) continue; // an inline or data script
      const [file, query] = url.slice(1).split("?");
      assert.match(query ?? "", /^v=[0-9a-f]{10}$/, `${path}: ${url} has no content hash`);
      assert.equal(query.slice(2), sha(file), `${path}: ${url} does not match the built file`);
      checked++;
    }
  }
  assert.ok(checked >= pages.length, "every page links the stylesheet");
});

// The tab icon follows the page's Pad key, as the page's colours do (base.njk):
// the key is the page's file slug, which for these index pages is its folder.
test("each page's tab icon is its Pad key's, and pages without a coloured key get the plain one", () => {
  const padKeys = JSON.parse(readFileSync(join(ROOT, "src/_data/padKeys.json"), "utf8"));
  const keyed = keyedSlugs(padKeys);
  const seen = new Set();
  for (const { path, html } of pages) {
    const href = html.match(/<link rel="icon" href="([^"]*)" type="image\/svg\+xml">/)?.[1];
    assert.ok(href, `${path}: no SVG icon`);
    const slug = path === "index.html" ? "" : path.replace(/\/index\.html$|\.html$/, "").split("/").pop();
    const file = keyed.includes(slug) ? `favicon-${slug}.svg` : "favicon.svg";
    assert.match(href, new RegExp(`^/assets/icons/${file.replace(".", "\\.")}\\?v=[0-9a-f]{10}$`), path);
    seen.add(file);
  }
  for (const key of keyed) {
    if (pages.some(({ path }) => path.endsWith(`/${key}/index.html`))) assert.ok(seen.has(`favicon-${key}.svg`), key);
  }
  assert.ok(pages.every(({ html }) => /<link rel="apple-touch-icon" href="\/assets\/icons\/apple-touch-icon\.png\?v=[0-9a-f]{10}">/.test(html)));
});

// Skim headlines (projectplan.md §3): each row's headline is its marked phrase,
// with no closing period, and the same phrase is marked again in the body.
test("entry row headlines are their marked phrases, without a closing period", () => {
  const entries = pages.filter((p) => /^(projects|research)\/[^/]+\/index\.html$/.test(p.path));
  assert.ok(entries.length >= 3);
  for (const { path, html } of entries) {
    const rows = [...html.matchAll(/<details class="arc">([\s\S]*?)<\/details>/g)].map((m) => m[1]);
    assert.ok(rows.length >= 4, `${path} has its rows`);
    for (const row of rows) {
      const head = row.match(/<span class="arc__head"><span class="hl">([\s\S]*?)<\/span><\/span>/)[1];
      assert.doesNotMatch(head, /\.\s*$/, `${path}: headline "${head}" ends with a period`);
      assert.ok(row.includes(`<mark>${head}</mark>`), `${path}: headline "${head}" is a marked phrase in its row`);
    }
  }
});

// Links to other sites, and PDFs, open in a new tab and say so to screen readers;
// other links within the site never open a new tab.
test("external and PDF links open in a new tab, with noopener and a screen-reader note", () => {
  let newTab = 0;
  for (const { path, html } of pages) {
    for (const [link, tag] of html.matchAll(/(<a\b[^>]*>)[\s\S]*?<\/a>/g)) {
      const href = tag.match(/\shref="([^"]*)"/)?.[1] ?? "";
      if (/\.pdf$/i.test(href) || (/^https?:\/\//.test(href) && new URL(href).host !== "mdoyle.dev")) {
        assert.match(tag, /\starget="_blank" rel="noopener"/, `${path}: ${tag}`);
        assert.ok(link.endsWith('<span class="visually-hidden"> (opens in a new tab)</span></a>'), `${path}: ${href} doesn't say it opens a new tab`);
        newTab++;
      } else {
        assert.doesNotMatch(tag, /\starget=/, `${path}: internal link opens a new tab: ${tag}`);
      }
    }
  }
  assert.ok(newTab >= 10, "the site has external and PDF links to check");
});

test("page transitions are CSS only and off under reduced motion", () => {
  const css = readFileSync(join(out, "assets/css/site.css"), "utf8");
  assert.match(css, /@view-transition \{ navigation: auto; \}/);
  const reduce = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
  assert.match(reduce, /::view-transition-group\(\*\), ::view-transition-old\(\*\), ::view-transition-new\(\*\) \{ animation: none !important; \}/);
});

test("the front page is the Pad: a display, a panel beside every key and link, no figure", () => {
  const home = pages.find((p) => p.path === "index.html").html;
  const site = JSON.parse(readFileSync(join(ROOT, "src/_data/site.json"), "utf8"));
  assert.match(home, new RegExp(`<h1 class="display__name">${site.name}</h1>`));
  const slots = home.match(/<div class="slot">/g)?.length ?? 0;
  assert.ok(slots > 0);
  assert.equal(home.match(/<div class="panel"/g)?.length, slots, "each slot has exactly one shortcut panel");
  assert.equal(home.match(/<a class="(?:key|ul)"/g)?.length, slots, "each slot has exactly one key or link");
  for (const href of ["/about/", "/resume/"]) assert.ok(home.includes(`class="ul" href="${href}"`), `utility row links ${href}`);
  assert.doesNotMatch(home, /fig__|lead__fig/, "the figure lives on the Passagework page only");
});

// The contact address is written as character references (src/_data/contactLinks.js):
// no page carries it as plain text, and it decodes back to site.json's address.
test("the contact email is never in the HTML as plain text, and decodes correctly", () => {
  const { email } = JSON.parse(readFileSync(join(ROOT, "src/_data/site.json"), "utf8"));
  const decode = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
  let links = 0;
  for (const { path, html } of pages) {
    assert.ok(!html.includes(email), `${path}: plain-text email`);
    for (const [, href, label] of html.matchAll(/<a\b[^>]*\shref="mailto:([^"]*)"[^>]*>([^<]*)<\/a>/g)) {
      links++;
      assert.equal(decode(href), email, `${path}: mailto decodes`);
      assert.ok(!label.includes("@"), `${path}: label is not plain text`);
      // The Pad's key is labeled "Contact"; the contact line shows the address itself.
      if (decode(label).includes("@")) assert.equal(decode(label), email, `${path}: label decodes`);
    }
  }
  assert.ok(links >= 3, "the Pad's Contact key, About and Resume carry the address");
});

// Search (Person JSON-LD, sitemap, robots): one canonical Person on the front
// page, built from site.json, with an image only once the headshot exists.
test("the front page carries the only Person JSON-LD, built from site.json", () => {
  const site = JSON.parse(readFileSync(join(ROOT, "src/_data/site.json"), "utf8"));
  const blocks = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  for (const { path, html } of pages.filter((p) => p.path !== "index.html")) assert.deepEqual(blocks(html), [], path);
  const home = pages.find((p) => p.path === "index.html").html;
  const found = blocks(home);
  assert.equal(found.length, 1);
  const person = JSON.parse(found[0]);
  assert.equal(person["@type"], "Person");
  assert.equal(person.url, `${site.url}/`);
  assert.equal(person.name, site.person.name);
  assert.deepEqual(person.sameAs, Object.values(site.links));
  for (const url of person.sameAs) assert.match(url, /^https:\/\/[^\s"<>]+$/);
  const headshot = existsSync(join(ROOT, "src/assets/media/headshot.jpg"));
  assert.equal("image" in person, headshot);
  assert.equal(/property="og:image"/.test(home), headshot);
});

test("sitemap.xml lists every built page except 404, and robots.txt points to it", () => {
  const site = JSON.parse(readFileSync(join(ROOT, "src/_data/site.json"), "utf8"));
  const locs = [...readFileSync(join(out, "sitemap.xml"), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const built = pages.map((p) => p.path).filter((p) => p !== "404.html")
    .map((p) => `${site.url}/${p.replace(/index\.html$/, "")}`).sort();
  assert.deepEqual(locs, built);
  assert.doesNotMatch(readFileSync(join(out, "sitemap.xml"), "utf8"), /<lastmod>/, "no build-time dates");
  assert.match(readFileSync(join(out, "robots.txt"), "utf8"), new RegExp(`^Sitemap: ${site.url}/sitemap\\.xml$`, "m"));
});

// /verify/'s commands are pasted, not read, so they must run as shown
// (projectplan.md §5). Stock macOS zsh runs a pasted "# comment" line as a command,
// and without -L curl hashes the redirect from /writing/index.html, not the page.
test("/verify/'s commands write the exact allowed_signers line and paste cleanly", () => {
  const html = readFileSync(join(out, "verify/index.html"), "utf8");
  const decode = (s) => s.replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  const blocks = [...html.matchAll(/<pre><code class="language-sh">([\s\S]*?)<\/code><\/pre>/g)].map((m) => decode(m[1]));
  assert.equal(blocks.length, 2, "two command blocks: verify the manifest, check a page");
  const lines = blocks.join("\n").split("\n");
  assert.ok(!lines.some((l) => /^\s*#/.test(l)), "no comment lines in a command block");
  const curls = lines.filter((l) => l.startsWith("curl "));
  assert.ok(curls.length >= 3 && curls.every((l) => l.startsWith("curl -fsSL")), "every curl fails loudly and follows redirects");
  const echo = blocks[0].match(/^echo [\s\S]*? > allowed_signers$/m)?.[0];
  assert.ok(echo, "the first block writes allowed_signers with echo");
  const line = readFileSync(join(ROOT, "allowed_signers"), "utf8").split("\n")
    .map((l) => l.trim()).find((l) => l && !l.startsWith("#"));
  assert.equal(execFileSync("sh", ["-c", echo.replace(/ > allowed_signers$/, "")], { encoding: "utf8" }), `${line}\n`);
});

test("data script blocks don't count as JavaScript; everything else does", () => {
  assert.ok(isDataScript(' type="application/ld+json"'));
  assert.ok(!isDataScript(' type="module"'));
  assert.ok(!isDataScript(""));
});
