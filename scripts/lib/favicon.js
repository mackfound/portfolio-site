// The site icon: a lowercase m under a tilted highlighter stroke (chosen 2026-12-19).
// Each page's icon takes its Pad key's colour (src/_data/padKeys.json): the stroke in
// the key's colour and the m in the key's own label colour, as on the Pad. Pages
// without a colour of their own get the plain icon: an ink stroke with a paper m.
//
// The m is Instrument Sans at wght 700 (src/assets/fonts/instrument-sans-latin-wght.woff2),
// drawn as an outline in font units so the icon needs no font. It was extracted with
// fontTools 4.55.3 (varLib.instancer at wght 700, then SVGPathPen).
const M = {
  d: "M60 0V510H207V390H210V0ZM403 0V324Q403 363 382.5 381.5Q362 400 325 400Q293 400 266.5 385.5Q240 371 225.0 344.5Q210 318 210 282L197 397Q222 453 269.5 486.5Q317 520 384 520Q464 520 508.5 475.0Q553 430 553 362V0ZM746 0V324Q746 363 725.5 381.5Q705 400 668 400Q636 400 609.5 385.5Q583 371 568.0 344.5Q553 318 553 282L530 397Q555 453 604.5 486.5Q654 520 724 520Q807 520 851.5 473.5Q896 427 896 352V0Z",
  left: 60, right: 896, top: 520,
};

// Tokens from site.css: --paper and --ink, light and dark.
const PAPER = "#f7f7f5", INK = "#0b0b0c", NIGHT = "#0f1011", NIGHT_INK = "#f2f2f0";

// Keys that get no icon of their own: the default and the resume key have no colour
// to show (grey, and white on a pale tile), and the contact key has no page.
export const KEYLESS = ["default", "resume", "contact"];
export const keyedSlugs = (padKeys) => Object.keys(padKeys).filter((k) => !KEYLESS.includes(k));

const round = (n) => Math.round(n * 100) / 100;

// The drawing on a 32-unit square: the stroke, then the m, 11 units tall, centred.
function marks(stroke, letter, classes = false) {
  const s = Math.round((11 / M.top) * 1e4) / 1e4;
  const x = 16 - ((M.right - M.left) * s) / 2 - M.left * s;
  return `<path${classes ? ' class="s"' : ""} d="M3.6 10.4L28.8 8.6L28.2 22.6L3 24.2Z" fill="${stroke}"/>` +
    `<path${classes ? ' class="m"' : ""} transform="translate(${round(x)} 21.6) scale(${s} ${-s})" d="${M.d}" fill="${letter}"/>`;
}

// The tab icon for a key in padKeys, or the plain icon when key is null. It follows
// the OS theme: the tile goes dark, and the plain icon's ink stroke turns light.
export function faviconSvg(key, padKeys) {
  const k = key && padKeys[key];
  const dark = k ? `.t{fill:${NIGHT}}` : `.t{fill:${NIGHT}}.s{fill:${NIGHT_INK}}.m{fill:${INK}}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">` +
    `<style>@media (prefers-color-scheme: dark){${dark}}</style>` +
    `<rect class="t" width="32" height="32" rx="7" fill="${PAPER}"/>` +
    marks(k ? k.bg : INK, k ? k.fg : PAPER, !k) +
    `</svg>\n`;
}

// The home-screen icon's source: the plain icon in its light colours, full bleed,
// since phones round the corners themselves.
export function touchIconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">` +
    `<rect width="32" height="32" fill="${PAPER}"/>${marks(INK, PAPER)}</svg>\n`;
}
