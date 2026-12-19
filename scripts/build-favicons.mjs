// Writes the site icons from scripts/lib/favicon.js and src/_data/padKeys.json:
//   src/assets/icons/favicon.svg          the plain icon (pages without a key)
//   src/assets/icons/favicon-<key>.svg    one per coloured key
//   src/assets/icons/apple-touch-icon.png 180 x 180, rasterized by headless Chrome
// Run it after changing a key's colours; tests/favicon.test.js fails until you do.
//   node scripts/build-favicons.mjs
// Chrome is found at its usual macOS path, or at $CHROME. Without it, the SVGs are
// still written and the PNG is left as it was.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { faviconSvg, keyedSlugs, touchIconSvg } from "./lib/favicon.js";

const ROOT = join(import.meta.dirname, "..");
const DIR = join(ROOT, "src/assets/icons");
const padKeys = JSON.parse(readFileSync(join(ROOT, "src/_data/padKeys.json"), "utf8"));

const wanted = new Map([["favicon.svg", faviconSvg(null, padKeys)]]);
for (const key of keyedSlugs(padKeys)) wanted.set(`favicon-${key}.svg`, faviconSvg(key, padKeys));
for (const file of readdirSync(DIR)) {
  if (/^favicon-.*\.svg$/.test(file) && !wanted.has(file)) { unlinkSync(join(DIR, file)); console.log("removed", file); }
}
for (const [file, svg] of wanted) { writeFileSync(join(DIR, file), svg); console.log("wrote", file); }

const chrome = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
if (!existsSync(chrome)) {
  console.log(`No Chrome at ${chrome}; apple-touch-icon.png is unchanged. Set CHROME to rasterize it.`);
} else {
  const tmp = mkdtempSync(join(tmpdir(), "touch-icon-"));
  try {
    // A bare SVG document renders at Chrome's default size, so it goes in a page as a
    // fixed 180 x 180 image.
    writeFileSync(join(tmp, "icon.svg"), touchIconSvg());
    writeFileSync(join(tmp, "icon.html"), '<!doctype html><body style="margin:0"><img src="icon.svg" width="180" height="180" style="display:block">');
    execFileSync(chrome, [
      "--headless", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
      `--user-data-dir=${join(tmp, "profile")}`, "--window-size=180,180",
      `--screenshot=${join(DIR, "apple-touch-icon.png")}`, `file://${join(tmp, "icon.html")}`,
    ], { stdio: "ignore" });
    console.log("wrote apple-touch-icon.png");
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
