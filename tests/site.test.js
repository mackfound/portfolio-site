// Checks the built site in dist/. Run with `npm test`, which builds it first.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { startPagesServer } from "../scripts/lib/pages-server.js";

const read = (f) => readFileSync(new URL(`../dist/${f}`, import.meta.url), "utf8");
const pages = { home: read("index.html"), verify: read("verify/index.html"), missing: read("404.html") };
const links = (html) => [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map(([, tag, text]) => ({ href: tag.match(/href="([^"]*)"/)?.[1], tag, text }));
const unescape = (s) => s.replace(/&#(\d+);|&#x([0-9a-f]+);/gi, (_, d, h) => String.fromCodePoint(d ? Number(d) : parseInt(h, 16))).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

let server;
before(async () => { server = await startPagesServer("dist"); });
after(() => server.close());

test("links to other sites and PDFs open in a new tab and say so", () => {
  for (const html of Object.values(pages)) for (const { href, tag, text } of links(html)) {
    const away = /^https?:/.test(href) || href.endsWith(".pdf");
    assert.equal(/target="_blank"/.test(tag), away, href);
    assert.equal(/opens in a new tab/.test(text), away, href);
  }
});

test("every link within the site goes somewhere", async () => {
  for (const html of Object.values(pages)) for (const { href } of links(html)) {
    if (href.startsWith("#")) assert.ok(html.includes(`id="${href.slice(1)}"`), href);
    else if (href.startsWith("/")) assert.equal((await fetch(server.url + href)).status, 200, href);
  }
});

test("addresses from the previous site still work", async () => {
  for (const old of ["/about/", "/resume/", "/writing/", "/projects/", "/projects/passagework/", "/research/radiohound/", "/research/remote-attestation/", "/assets/media/michael-doyle-resume.pdf", "/assets/media/pythonic-hdl-workflows-paper.pdf"])
    assert.equal((await fetch(server.url + old)).status, 200, old);
  assert.equal((await fetch(`${server.url}/nothing-here`)).status, 404);
});

test("the contact address is there for people but not in the source as plain text", () => {
  assert.ok(!pages.home.includes("contact@"));
  assert.ok(links(pages.home).some((l) => unescape(l.href) === "mailto:contact@mdoyle.dev" && unescape(l.text) === "contact@mdoyle.dev"));
});

test("nothing is loaded from another site, and no code is inline", () => {
  for (const html of Object.values(pages)) {
    for (const [, url] of html.matchAll(/<(?:script|img|source)\b[^>]*\ssrc="([^"]+)"/g)) assert.match(url, /^\//);
    for (const [, url] of html.matchAll(/<link\b[^>]*rel="(?:stylesheet|preload|icon|apple-touch-icon)"[^>]*href="([^"]+)"/g)) assert.match(url, /^\//);
    assert.doesNotMatch(html, /<style|\sstyle="/);
    for (const [tag] of html.matchAll(/<script\b[^>]*>/g)) assert.match(tag, /src=|application\/ld\+json/);
  }
});

test("the commands on /verify/ recreate allowed_signers exactly", () => {
  const code = unescape(pages.verify.match(/id="check-manifest">([\s\S]*?)<\/code>/)[1]);
  const echo = code.slice(code.indexOf("echo"), code.indexOf(" > allowed_signers"));
  const line = readFileSync("allowed_signers", "utf8").split("\n").find((l) => l && !l.startsWith("#"));
  assert.equal(execFileSync("sh", ["-c", echo], { encoding: "utf8" }).trim(), line.trim());
});

test("the fingerprint shown is the fingerprint of the key in allowed_signers", () => {
  const key = readFileSync("allowed_signers", "utf8").split("\n").find((l) => l && !l.startsWith("#")).match(/ssh-ed25519 .*/)[0];
  const print = execFileSync("ssh-keygen", ["-lf", "-"], { input: key, encoding: "utf8" }).split(" ")[1];
  assert.ok(pages.verify.includes(print));
  assert.ok(readFileSync("README.md", "utf8").includes(print));
});

test("the sentence on /verify/ is exactly the one served as a signed file", () => {
  assert.equal(unescape(pages.verify.match(/class="sentence">([^<]*)</)[1]), read("verify/sentence.txt"));
});

test("a build made outside deploy.sh says it's unsigned", () => {
  assert.match(pages.home, /Unsigned preview/);
  assert.ok(!existsSync("dist/manifest.txt.sig"));
});

test("every block of commands on /verify/ has a copy button", () => {
  assert.equal(pages.verify.match(/<pre/g).length, 2);
  assert.equal(pages.verify.match(/aria-label="Copy these commands"/g).length, 2);
});
