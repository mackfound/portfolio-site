// The site icons (scripts/lib/favicon.js): the committed files must be exactly what
// scripts/build-favicons.mjs writes from the current Pad keys.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { faviconSvg, keyedSlugs } from "../scripts/lib/favicon.js";
import { ROOT } from "./helpers.js";

const DIR = join(ROOT, "src/assets/icons");
const padKeys = JSON.parse(readFileSync(join(ROOT, "src/_data/padKeys.json"), "utf8"));
const RERUN = "run `node scripts/build-favicons.mjs` after changing src/_data/padKeys.json";

test("the committed icons match padKeys.json: one per coloured key, plus the plain icon", () => {
  const expected = new Map([["favicon.svg", faviconSvg(null, padKeys)]]);
  for (const key of keyedSlugs(padKeys)) expected.set(`favicon-${key}.svg`, faviconSvg(key, padKeys));
  const committed = readdirSync(DIR).filter((f) => /^favicon(-.*)?\.svg$/.test(f)).sort();
  assert.deepEqual(committed, [...expected.keys()].sort(), RERUN);
  for (const [file, svg] of expected) assert.equal(readFileSync(join(DIR, file), "utf8"), svg, `${file} is stale: ${RERUN}`);
});

test("each coloured icon draws the m in its key's own label colour, on the key's colour", () => {
  for (const key of keyedSlugs(padKeys)) {
    const svg = readFileSync(join(DIR, `favicon-${key}.svg`), "utf8");
    const fills = [...svg.matchAll(/<path[^>]* fill="(#[0-9a-f]{6})"/g)].map((m) => m[1]);
    assert.deepEqual(fills, [padKeys[key].bg, padKeys[key].fg], key);
  }
});

test("the home-screen icon is a 180 x 180 PNG", () => {
  const png = readFileSync(join(DIR, "apple-touch-icon.png"));
  assert.equal(png.subarray(1, 4).toString(), "PNG");
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [180, 180]);
});
