# projectplan.md — M. Doyle, Vol. V

Personal site rebuild. Replaces the fourth iteration at `mdoyle.pages.dev`.
This document is the spec. Claude Code reads it in full before starting any phase and treats every **MUST** as a hard rule.

---

## 0. How to use this document

- Work phase by phase (section 11). Do not start a phase until the previous phase's review gate is cleared by Michael.
- Section 12 lists the conditions under which Claude Code **MUST stop and ask** instead of deciding. When in doubt, stop and ask.
- Michael writes all substantive text (section 7). Claude Code builds structure, not voice.
- Placeholders used the literal string `DOMAIN` until the domain was purchased; it is now `mdoyle.dev`.

---

## 1. Goals and audience

**Audience weighting:** 70% recruiters and industry, 20% research and grad school, 10% everyone else.

**The ten-second test.** A recruiter landing on the front page on a phone must be able to answer, without clicking or scrolling past the first screen:
1. Who is this (name, school, year)?
2. What does he build (positioning line)?
3. Proof that he has shipped (at least one current project, linked)?
4. Where is the resume?

**Other goals**
- **Modularity:** adding a section is one folder plus one config line. Adding an entry is one Markdown file.
- **Zero-click overview:** the front page shows the latest items from every visible section. One click goes to depth.
- **Editable by hand:** templates are plain HTML with template slots. Michael must be able to open any template and change it without learning a framework.
- **Memorable without being flashy:** the "catch" is the Edition structure plus the Attested signing pipeline (section 3).

---

## 2. Non-goals

Do not build any of these. If one seems necessary, stop and ask.

- No archive of previous site versions.
- No contact form. Contact is an email address and profile links.
- No dark-mode toggle. The site follows the visitor's system setting through CSS.
- No motion that doesn't answer the visitor. Motion responds to hover, focus, press, opening a row, or navigation. Nothing is ambient, and nothing is scroll-triggered: no scroll-driven animation, parallax, or fade-in-on-scroll. All motion is off under `prefers-reduced-motion`, and every page fully works with JavaScript disabled. (Amended at R1, 2026-10-24, to allow one ambient element, the dateline tick. Amended again at R4, 2026-12-18: the tick left with the newspaper design, so there is no ambient element.)
- No client-side framework (React, Vue, Svelte, etc.).
- No CSS framework (Tailwind, Bootstrap, etc.).
- No analytics script. Traffic data comes from Cloudflare zone-level stats only.
- No newsletter or email delivery. That is a future, separate, non-professional project.
- No AI-generated prose anywhere in shipped content (section 7), except approved meta descriptions (section 7).

### The "AI website" look — explicitly avoid

Inter or Geist as the font, a centered giant-headline hero, gradients and blurred blobs, glassmorphism, bento-grid cards with soft shadows, emoji bullets, "Hi, I'm X 👋" openers, neon accents on a dark-only theme. Prefer rules (lines) and whitespace over cards and shadows. (Exception, approved 2026-12-18: the front page's keys are physical keys with hard offset edges, not soft-shadow cards, and nothing else on the site uses them.)

---

## 3. Design direction

### Concept

**Pad (front page, approved 2026-12-18).** The front page is a physical pad: a light-gray chassis on graph paper, a dark display across the top, and a grid of keys.
- **Display:** shows "M. Doyle" at rest. Hovering or focusing a key swaps it to that key's name and its shortcut links (Live, Paper, Source, Observer, PDF). This is CSS only (`:has()`), so the page ships no JavaScript. On leaving, the display holds for 260 ms so the pointer can reach the links. Hidden shortcut panels are out of the tab order. Panels exist from 760 px up; below that the keys are plain links.
- **Keys:** one per project and per research entry, in collection order, then one per other shown section (Writing). A section with no index page links to its newest entry. Each key has a mono kind tag and a name. Its color (`src/_data/padKeys.json`) appears on hover, focus and press: the key sinks, its edge takes the color, a crisp underline grows under the name, and pressing fills the key. Below 760 px the keys are a 2 by 2 grid and the color is a persistent bar on the key's left edge. Hover rules apply only to devices that hover.
- **Utility row:** About, Resume and Contact sit under a hairline as quiet text links. Contact is the encoded `mailto:` link from `src/_data/contactLinks.js`; the address is never plain text in the HTML.
- **Key growth:** keys come from content, so they wrap when there are more than fit on a row. Whether to cap them is Michael's decision (open).

**Skim (project and research pages, approved 2026-12-18).** An entry is four expand-in-place rows: Problem, What I built, Stack, Result. Each row is an arc: hung from a hairline rule, with a mono label (Problem, What I built, …) in a left margin column, a large headline (up to about 42 px), and a +/- marker, all top-aligned; native `<details>`, so no JavaScript. The headline is the phrase wrapped in `<mark>` in the entry's Markdown, and the same phrase is underlined again in the opened body. With no `<mark>`, the first sentence of the section is the headline. A headline has no closing period, and its first letter is capitalized, so a mark may start mid-sentence. Every row in the shipped entries has a mark. Hover, focus or open colors the headline underline with the entry's key color. The header carries the kind and period and the stack chips; the entry's Live, Paper and Source links sit in the top bar, from `links` in front matter. There is no Links section in the body (removed 2026-12-19).

**Attested (signature).** Every page closes on the signed line (`src/_includes/signed.njk`): a dimension line, arrowed at both ends, with "Signed", the build commit, the full key fingerprint and a "Verify this page" link to `/verify/`. From 760 px up it is one row; below that the line carries only "Signed" and the rest stacks beneath it. Between 760 and 1000 px the word "build" is dropped to make room. The signing pipeline is specified in section 9.

**Working figures:** at most one per entry page, on that page only. Its script and media load on that page alone, and media loads only on interaction. Without JavaScript it shows a static rendering and its caption. Passagework's figure loops the opening 25 s of Brahms, Symphony No. 4, III (Musopen, CC0), tinted with the entry's key color. The figure script reads its colors from the figure element, since the entry's colors are set on `<main>`.

**Page transitions:** cross-document crossfade, CSS only (`@view-transition`). Off under reduced motion; browsers without support just navigate.

**Randomart:** the signing key's fingerprint drawn as OpenSSH randomart, identical to `ssh-keygen -lv`, rendered at build time. It appears **only on `/verify/`**, beside the fingerprint.

**Superseded (R4, 2026-12-18): Broadsheet+.** The newspaper masthead, dateline and Late Edition, the dateline tick, lead story and its front-page figure, kickers, numbered sections, the footer band and the Source Serif type are gone. They are recoverable from git history at 6fd44a8.

### Edition numbering

`Vol. V` is fixed: this is the fifth iteration. `No. N` increments only when content changes, not on every commit. **Nothing displays the edition number or date since R4**; the pipeline still maintains `edition.json`. Where it shows, if anywhere (for example on `/verify/`), is open.

- `src/_data/edition.json` holds `{ "number": N, "date": "YYYY-MM-DD", "contentHash": "<sha256>" }`.
- Before each deploy, `scripts/edition.js` computes a SHA-256 over the sorted list of content files (all Markdown and JSON under the collection folders and `src/_data/sections.json`).
- If that hash differs from `contentHash`, the script increments `number`, sets `date` to today, and writes the file. The deploy script then commits the change.
- Wherever the edition is shown it uses `edition.date`, never build time. Build output **MUST** be deterministic (section 10).

### Front page order

1. The display: "M. Doyle".
2. Keys: projects, then research, then the other shown sections (Writing), in `sections.json` order. Notes is hidden at launch (`show: false`).
3. Utility row: About, Resume, Contact.
4. The signed line.

The standing line (`home-standing`) and positioning line (`home-positioning`) are not rendered in the Pad. The positioning line reads like resume copy and Michael is rewriting the language; if a line returns, it needs a new slot and a place in this list.

### Typography

- **Typefaces (approved 2026-12-18):** Instrument Sans (variable, wght 400 to 700) for names, headlines and body; IBM Plex Mono (400 and 500) for tags, labels, hashes and commands. Both are self-hosted WOFF2, Latin subset, unmodified from Fontsource (`@fontsource-variable/instrument-sans@5.3.1`, `@fontsource/ibm-plex-mono@5.3.2`) under the OFL; `src/assets/fonts/OFL.txt` carries both notices. `scripts/fonts/build-fonts.sh` fetches them reproducibly.
- **Display sizes:** tight negative tracking on names and headlines.
- **Measure:** body text max-width around 65 characters.
- **Numerals:** tabular figures (`font-variant-numeric: tabular-nums`) for all dates, hashes and the fingerprint.
- **Font budget:** about 60 KB of 120 KB. If a change would exceed the font budget (section 8), stop and ask.

### Color and theme

- All colors are CSS custom properties on `:root`, redefined under `@media (prefers-color-scheme: dark)`. Tokens are in `src/assets/css/site.css`; per-entry key colors are in `src/_data/padKeys.json` (a design-side file, not a content schema).
- **Light (approved 2026-12-18):** inner-page paper `#f7f7f5`, ink `#0b0b0c`; the Pad on a `#c6cacd` graph-paper ground with a `#e8eaeb` chassis, `#fafaf8` keys and a `#101316` display. The key colors are approved as they are: Passagework `#ff5b2e`, RadioHound `#3a56ff`, Attestation `#ffd23f`, Writing `#17c3a2`, About `#ff8ad8`, Resume `#fafaf8`, Contact `#2b3036`.
- **Dark (R4, not yet reviewed by Michael):** paper `#0f1011`, ink `#f2f2f0`, ground `#14161a`, chassis `#23272c`, keys `#2e3338`. Key colors are unchanged.
- Both themes must meet WCAG AA contrast. `tests/site.test.js` checks the text tokens on the surfaces they sit on, and each key's pressed text color on its own color.

### Layout

- Mobile first. The Pad is a 2 by 2 key grid on phones and four columns from 760 px up. Inner pages are a single column with a 65-character measure; entry rows add a margin column for their label from 760 px up.
- No horizontal page scroll at any width. Wide content (code, hashes) scrolls inside its own container.

---

## 4. Stack

| Concern | Choice |
|---|---|
| Static site generator | Eleventy (current stable major), exact version pinned in `package.json` and the lockfile |
| Templates | Nunjucks (`.njk`) with plain HTML structure |
| Content | Markdown with YAML front matter |
| Feed | `@11ty/eleventy-plugin-rss` (Notes collection; built at launch, linked only once Notes is shown) |
| Styles | One hand-written CSS file (or a few, concatenated at build), custom properties, no preprocessor |
| JavaScript | None by default (section 8) |
| Node | Current LTS, pinned in `.nvmrc` |
| Hosting | Cloudflare Pages, **Direct Upload** project (not Git-connected) |
| Deploy CLI | Wrangler, pinned as a dev dependency |
| Signing | OpenSSH `ssh-keygen -Y sign/verify`, ed25519 key |

All dependencies use exact versions with no ranges. Pick versions at least two weeks old.

---

## 5. Repository structure

```
/
├─ projectplan.md
├─ README.md                  # public-facing: what this is, how verification works
├─ .nvmrc
├─ package.json / package-lock.json
├─ eleventy.config.js
├─ budget-exceptions.json     # approved budget overrides (section 8)
├─ deploy.sh                  # the only way to publish (section 9)
├─ allowed_signers            # public key line for verification (no private material)
├─ scripts/
│  ├─ edition.js              # edition bump logic
│  ├─ manifest.js             # hash _site/ → manifest.txt
│  ├─ verify-local.sh         # verify signature against allowed_signers
│  ├─ verify-live.js          # fetch live URLs, compare to manifest
│  ├─ check-copy.js           # fail on TODO-COPY
│  ├─ check-budgets.js        # page weight and JS budgets
│  ├─ check-determinism.sh    # build twice, diff
│  └─ check-content.js        # front matter schema validation
├─ tests/                     # test runner config and fixtures (incl. throwaway test key generation)
├─ drafts/                    # gitignored; previewed locally, never deployed
└─ src/
   ├─ _data/
   │  ├─ site.json            # name, domain, key fingerprint, profile links
   │  ├─ sections.json        # section registry (section 6)
   │  └─ edition.json
   ├─ _includes/
   │  ├─ base.njk             # html shell, head, back bar, signed line
   │  ├─ signed.njk           # the signed dimension line (section 9)
   │  ├─ project.njk          # entry layout (Skim rows, Next link)
   │  └─ note.njk
   ├─ assets/
   │  ├─ css/site.css
   │  ├─ fonts/               # Instrument Sans and IBM Plex Mono WOFF2 subsets
   │  └─ media/               # resume PDF, images
   ├─ index.njk               # front page
   ├─ research/               # one .md per research entry
   ├─ projects/               # one .md per project
   ├─ writing/                # one .md per published piece (metadata only)
   ├─ notes/                  # one .md per post (hidden section at launch)
   ├─ about/index.md
   ├─ resume/index.md
   ├─ verify/index.md
   └─ 404.njk
```

---

## 6. Content model

### Section registry: `src/_data/sections.json`

```json
[
  { "id": "research", "label": "Research", "collection": "research", "filter": { "status": "current" }, "limit": 2, "show": true },
  { "id": "projects", "label": "Projects", "collection": "projects", "filter": { "status": "current" }, "limit": 3, "show": true },
  { "id": "writing",  "label": "Writing",  "collection": "writing",  "limit": 5, "show": true },
  { "id": "notes",    "label": "Notes",    "collection": "notes",    "limit": 3, "show": false },
  { "id": "about",    "label": "About",    "page": "/about/",       "show": true }
]
```

- **Adding a section:** create a folder under `src/` (its entries plus a `<folder>.11tydata.json` setting layout and permalink), and add one entry here. `eleventy.config.js` registers every collection named in this file from `src/<collection>/*.md`, so it needs no edit.
- **Generic renderer:** `section-list.njk` renders any registered section.
- **Validation:** `check-content.js` validates this file against a schema.

### Projects and research: `src/projects/*.md`, `src/research/*.md`

```yaml
title: Passagework
status: current          # current | past
order: 1                 # ordering within collection+status
period: Jul–Aug 2026
role: Sole developer
stack: [TypeScript, Vite]
links:                   # optional; any of live, paper, source, shown in that order
  live: https://passagework.us
  source: https://github.com/mackfound/passagework
  # paper: a URL or a file on the site, e.g. /assets/media/paper.pdf (live and source are URLs)
summary: TODO-COPY(project-passagework-summary)
description: …           # optional meta description; falls back to summary
lead: true               # optional; at most one entry site-wide (unused by the Pad; kept in the schema)
detail: high-level       # research only, required: high-level | deep
pi_signoff: false        # research only, required
```

- **Body:** every project body uses the same headings: Problem · What I built · Stack · Result. Links go in `links`, not the body. Each body section starts as `TODO-COPY(<slug>-<section>)`.
- **Index pages:** `/research/` and `/projects/` are separate pages. Each lists its `current` entries first, then a "Past" group for `status: past`. Entry pages live at `/research/<slug>/` and `/projects/<slug>/` (split approved in the R2 review, 2026-10-24).
- **Lead:** `check-content.js` fails if more than one entry, across both collections, sets `lead: true`.
- **Research guardrail:** a research entry with `detail: deep` **MUST** have `pi_signoff: true`, or `check-content.js` fails the build. Launch content is `detail: high-level` only.

**Seed entries.** Create these; Michael writes the copy.

| File | collection | status | Notes |
|---|---|---|---|
| `passagework.md` | projects | current | `links` and stack as above; `lead: true` |
| `remote-attestation.md` | research | current | DSP lab, high-level only |
| `radiohound.md` | research | past | RadioHound: Amaranth HDL (Python → Verilog) in the spring, a spectrum-verification harness in the fall |

### Writing: `src/writing/*.md`

These entries are metadata only, with no body. They render as external links.

```yaml
title: No Easy Path Upward
outlet: The Wall Street Journal
date: 2026-01-13
url: https://www.wsj.com/opinion/what-does-the-u-s-operation-in-venezuela-mean-6a297227
category: World
deck: <carry over verbatim from current site>
```

**Seed entries**, migrated from the current site. Decks are Michael's existing text; copy them verbatim from the live site.

| Title | Outlet | Date | URL |
|---|---|---|---|
| You Should be Excited to Write | The Observer | 2026-01-29 | https://www.ndsmcobserver.com/article/2026/01/you-should-be-excited-to-write |
| No Easy Path Upward | The Wall Street Journal | 2026-01-13 | (above) |
| It's a Terrible Day, Thanks be to God | The Observer | 2025-11-07 | https://www.ndsmcobserver.com/article/2025/11/it-s-a-terrible-day-thanks-be-to-god |
| What Has 13 Years of Catholic Education Taught Me? | The Observer | 2025-10-03 | https://www.ndsmcobserver.com/article/2025/10/what-has-13-years-of-catholic-education-actually-taught-me |
| Our Crisis of Compassion | The Observer | 2025-09-19 | https://www.ndsmcobserver.com/article/2025/09/our-crisis-of-compassion |

### Notes: `src/notes/*.md`

```yaml
title: …
date: YYYY-MM-DD
summary: TODO-COPY(note-<slug>-summary)
draft: false
```

- Posts with `draft: true` are excluded from builds that deploy.
- The RSS feed is generated at `/notes/feed.xml` but not linked anywhere while `notes.show` is false.

### Pages

| Page | Contents |
|---|---|
| `/about/` | Bio `TODO-COPY(about-bio)`, plus the contact line: email and profile links from `site.json` |
| `/resume/` | Full resume as semantic HTML (`TODO-COPY(resume-*)` slots, structured from Michael's source), plus a link to the PDF at `/assets/media/michael-doyle-resume.pdf` |
| `/verify/` | Explanation `TODO-COPY(verify-explainer)`, the command walkthrough (Michael approves wording), a copyable `allowed_signers` line, the key fingerprint, and a link to the site's GitHub repository, whose README also publishes the fingerprint |
| `/404` | Short label-level message (Claude Code may write this) |

---

## 7. Copy rules

**Claude Code MAY write:** structural labels only. That covers navigation names, "All writing →", "Past work", date formats, the 404 line, button labels, `aria-label`s on purely structural elements, and the literal commands on `/verify/`.

**Claude Code MUST NOT write:** anything else. That includes the bio, project text, section intros, the positioning line, the verify explainer, image alt text, and resume content.

**Meta descriptions (exception granted in P6):** Claude Code drafts each page's meta (and Open Graph) description from that page's own copy; Michael approves or edits it before commit. Claude Code never drafts one ahead of the page copy it summarizes.

**Placeholder format:** `TODO-COPY(slot-name)`. Slot names are unique and descriptive.

**Enforcement:**
- `check-copy.js` scans `src/` and `_site/` and lists every remaining slot.
- `deploy.sh` refuses to run if any slot remains.
- Local dev builds render placeholders visibly, highlighted, so they are easy to find.

**Meta tags:** every page has `<title>`, `<meta name="description">`, and Open Graph title, description, and URL. Each page sets `description` in its front matter, starting as `TODO-COPY(meta-<page>)`; project and note pages fall back to their `summary` (approved at the P5 gate).

---

## 8. Budgets and review gates

Michael's constraint is to be wary of how dynamic the site gets, because experience degrades as flashy features accumulate. Budgets are **review triggers, not design constraints**. Claude Code must not shrink or degrade a feature to squeeze under a budget. It stops and presents the decision.

| Budget | Limit | Measured as |
|---|---|---|
| JavaScript per page | ≤ 10 KB | Brotli-compressed bytes of all scripts the page loads, including inline |
| Fonts, site-wide | ≤ 120 KB | Sum of compressed WOFF2 files |
| CSS, site-wide | ≤ 20 KB | Brotli-compressed |
| HTML per page | ≤ 50 KB | Brotli-compressed |
| Images | No fixed cap | Every `<img>` has width/height, `loading="lazy"` below the fold, and modern formats where possible |

**Always flagged, regardless of size:**
- Any script or stylesheet from a third-party origin.
- Any JavaScript that runs on scroll, animates layout, or blocks first render.
- Any feature that does not work with JavaScript disabled.

**Exception process:**
- `check-budgets.js` fails with a clear report of what exceeded which budget.
- Approved overrides go in `budget-exceptions.json` as `{ "path": "…", "budget": "js", "limit": "…", "reason": "…", "approved": "YYYY-MM-DD" }`.
- Only Michael adds entries. Claude Code may draft an entry for him to review, but may never add one itself.

**Known future flag:** an in-browser "verify this page" feature using Web Crypto will likely exceed the JS budget, because of SSH signature parsing. It is post-launch backlog and requires review.

---

## 9. Signing and deploy pipeline

### Trust model

The signing key lives only on Michael's laptop. A valid signature proves that every byte served was approved by the holder of that key. It does **not** prove the site was built from the public source; reproducible builds are backlog. It cannot protect against a compromised laptop.

### Hard rules for Claude Code

- Claude Code **MUST NEVER** generate, read, print, copy, move, or otherwise handle the real private signing key. Key setup is a manual step for Michael (below).
- Tests that exercise signing generate a throwaway ed25519 key in a temp directory and delete it afterward.
- No page may contain its own hash or the manifest's hash. A page cannot include its own hash without changing the bytes being hashed. Footers carry the source commit SHA and the key fingerprint only.

### One-time manual setup (Michael)

1. Generate a dedicated key: `ssh-keygen -t ed25519 -f ~/.ssh/mdoyle_site -C "mdoyle-site signing"`, with a passphrase.
2. Back up the private key offline.
3. Publish the fingerprint (`ssh-keygen -lf ~/.ssh/mdoyle_site.pub`) in the repository's README on GitHub, outside the site.
4. Put `michael namespaces="mdoyle-site" <public key line>` in the repo's `allowed_signers`, and the fingerprint in `site.json`.
5. Optionally, register the same key as a GitHub SSH signing key for commits. The namespace keeps site signatures and commit signatures from being interchangeable.
6. Cloudflare setup:
   - Create the Pages project from the CLI: `npx wrangler login`, then `npx wrangler pages project create <name> --production-branch main`. This makes an empty **Direct Upload** project and uploads nothing. Never upload through the dashboard: the first upload is `./deploy.sh`. As far as known, a Direct Upload project cannot later switch to Git integration; confirm in Cloudflare's docs before creating it.
   - Attach the custom domain.
   - In the zone, disable every feature that rewrites HTML in transit: email address obfuscation, automatic HTTPS rewrites, Rocket Loader, and Web Analytics auto-injection.
   - `verify-live.js` is the backstop for anything missed.

### Manifest format: `_site/manifest.txt`

```
# mdoyle-site manifest v1
# source <full commit sha>
<sha256 hex>  /index.html
<sha256 hex>  /projects/passagework/index.html
…
```

- Lists every served file in `_site/` except `manifest.txt`, `manifest.txt.sig`, and Cloudflare config files that are not served (`_headers`, `_redirects`).
- Paths are sorted bytewise, with LF line endings and UTF-8 encoding, so the same `_site/` always yields an identical manifest.

### `deploy.sh`: the only way to publish

Each step aborts the deploy on failure.

1. **Preflight:** the git tree is clean and on the main branch; `npm test` passes; `check-copy.js` finds zero `TODO-COPY`; `check-budgets.js` passes (with approved exceptions).
2. **Edition:** run `scripts/edition.js`. If `edition.json` changed, commit it (`edition: No. N`).
3. **Build:** `npx @11ty/eleventy` into a clean `_site/`.
4. **Manifest:** run `scripts/manifest.js`.
5. **Sign:** `ssh-keygen -Y sign -f ~/.ssh/mdoyle_site -n mdoyle-site _site/manifest.txt`. This step prompts for the passphrase.
6. **Verify locally:** `ssh-keygen -Y verify -f allowed_signers -I michael -n mdoyle-site -s _site/manifest.txt.sig < _site/manifest.txt`.
7. **Deploy:** `npx wrangler pages deploy _site --project-name <name>`.
8. **Verify live:** `scripts/verify-live.js`.
   - Fetches every manifest path from `https://mdoyle.dev` and maps `/x/index.html` → `/x/` and `/index.html` → `/`, following Pages' canonical-URL redirects.
   - Hashes the decoded body bytes and compares each to the manifest.
   - Exits non-zero with a list of any mismatched URLs.
9. **Push:** push the commits to GitHub.

`check-copy.js --strict` also runs on the built site after step 3, because the meta-description slots exist only in output. A real deploy refuses while `PAGES_PROJECT` (top of `deploy.sh`) is empty.

**Dry run** (`npm run deploy:dry-run`, approved at P4): makes a throwaway key and runs `deploy.sh --dry-run --key <tmp> --signers <tmp>`.
- Not being on `main` and remaining `TODO-COPY` slots are warnings; a dirty tree and a failing `npm test` still abort.
- `edition.json` is bumped for the build and restored afterwards; nothing is committed.
- Steps 7 and 9 are skipped.
- Step 8 runs `verify-live.js --local _site` against a local server that resolves URLs the way Pages does.

### Footer attestation line

The signed line (section 3): `Signed`, `build <short commit sha>`, the full key fingerprint, and `Verify this page`, set on a dimension line. The commit and fingerprint are monospace with tabular figures; the link goes to `/verify/`. (Amended at R4, 2026-12-18; it was `build <sha> · signed <shortened fingerprint> · verify →`.)

---

## 10. Testing and guardrails

`npm test` runs all of the following. All must pass before any phase's review gate.

| Check | What it enforces |
|---|---|
| `check-content.js` | Front matter schemas for every collection and `sections.json`; the research `deep` → `pi_signoff` rule |
| `check-copy.js` | Lists remaining `TODO-COPY` slots (warns in dev, fails in deploy) |
| `check-budgets.js` | Section 8 budgets and the always-flag list |
| `check-determinism.sh` | Builds twice into separate directories; the outputs must be byte-identical |
| Manifest round-trip | Test key → manifest → sign → verify succeeds; mutating one byte makes verification fail |
| Internal links | Every internal `href` resolves to a file in `_site/` |
| No third-party origins | No `src`/`href` in `_site/` points to an external origin for scripts, styles, fonts, or images (external content links are fine) |
| Basic accessibility | `lang` set, one `h1` per page, every `<img>` has an `alt` attribute (alt text itself is copy), and contrast tokens meet AA |

**Determinism rules:**
- No timestamps, random IDs, or environment-dependent values in output.
- Dates come from content front matter or `edition.json`.
- The commit SHA comes from `git rev-parse HEAD`.

---

## 11. Phases and review gates

Each phase ends with a review gate. Claude Code stops, summarizes what was built, and waits for Michael's approval.

| Phase | Scope | Review gate |
|---|---|---|
| **P0 — Scaffold** | Repo, pinned toolchain, Eleventy config, folder structure, `npm test` harness with empty or passing checks | Michael confirms the structure and that templates read as plain HTML |
| **P1 — Content model** | Collections, `sections.json`, the generic section renderer, seed entries with `TODO-COPY` slots, all checks except budgets, unstyled pages | Adding a test section via one folder plus one config line works end to end |
| **P2 — Edition design** | Typography, masthead, dateline, Late Edition, color tokens, front-page layout, phone and desktop layouts | Screenshots of the front page and one project page at 375px and 1280px, light and dark. **Design review: no further styling until approved** |
| **P3 — Pages** | Projects index and detail, writing index, about plus contact, resume (HTML structure), verify, 404, RSS | Every launch page renders, and all checks pass apart from copy |
| **P4 — Signing pipeline** | `manifest.js`, `edition.js`, `verify-live.js`, `deploy.sh`, round-trip tests with a throwaway key | `deploy.sh` dry run (`--dry-run` skips Wrangler and push) succeeds end to end with a test key |
| **P5 — Infrastructure (manual, Michael)** | Key setup, domain purchase, Cloudflare project, zone settings, `site.json` real values | Infrastructure in place, and `./deploy.sh --dry-run` passes with the real key and the repo's `allowed_signers` |
| **P6 — Copy and launch** | Michael fills every `TODO-COPY` slot | First signed deploy to the live domain with `verify-live.js` clean, then the launch checklist (section 13) is complete |

---

## 12. Stop-and-ask triggers

Claude Code **MUST stop and ask** before:

- Adding any dependency not listed in section 4.
- Exceeding or approaching any budget in section 8, or adding anything on the always-flag list.
- Writing any text outside the allowed-label list in section 7.
- Touching anything involving the real signing key, Cloudflare account settings, DNS, or the domain registrar.
- Changing the content schema, `sections.json` structure, manifest format, or determinism rules.
- Deviating from the design direction in section 3, or introducing anything from the "AI website" list in section 2.
- Deleting or renaming existing content files.
- Starting the next phase before the current review gate is cleared.

---

## 13. Launch checklist

- [x] Launch pages exist and render: front page, `/research/` and `/projects/` (plus details), `/writing/`, `/about/` (with contact), `/resume/` (HTML plus PDF), `/verify/`, `/404`.
- [x] Zero `TODO-COPY` slots remain.
- [x] `npm test` passes; `check-determinism.sh` is byte-identical.
- [ ] Front page passes the ten-second test on a real phone.
- [ ] Both themes are checked on a real phone and a laptop. (Phone: checked 2026-12-19.)
- [x] Key fingerprint is in the repository's README on GitHub and matches `site.json` and `allowed_signers`.
- [x] `deploy.sh` completes; `verify-live.js` is clean on every URL.
- [ ] Manual verification from a second machine following `/verify/` exactly as written succeeds.
- [x] HTML-rewriting zone features are confirmed off. (`verify-live.js` is clean, so nothing rewrites the signed bytes.)
- [x] Old site at `mdoyle.pages.dev` updated to point to `https://mdoyle.dev` (redirect or notice).
- [ ] Resume PDF and LinkedIn/GitHub profiles updated to the new domain. (Resume PDF: done. GitHub's website field is empty.)

---

## 14. Post-launch backlog

These are not in launch scope. Each needs its own review.

- **Notes:** the first post, then flip `notes.show` to `true`.
- **In-browser verification:** a Web Crypto "verify this page" button. Expect a budget flag.
- **Footer verification disclosure:** an info icon on the footer attestation line that opens Michael's explanation, `TODO-COPY(footer-attestation-explainer)`: what the line is, what it does, and why it's there. Alongside it, all the verification details: the full commit SHA, the full key fingerprint, links to `manifest.txt` and `manifest.txt.sig`, and the `/verify/` commands. It should work with JavaScript disabled (e.g. a native `<details>`/`<summary>` disclosure, no script), so it adds nothing to the JS budget. Open question for its review: does it replace the `/verify/` link or sit beside it? It also covers explaining how to check pages other than the front page (raised at the P3 gate). The randomart stays on `/verify/` (section 3), not in this disclosure.
- **Reproducible builds:** publish build instructions so anyone can rebuild from source and match the manifest. Determinism is already enforced, so this is mostly documentation plus a CI rebuild check.
- **Commit signing:** sign git commits with the same key under the `git` namespace.
- **Deeper research write-up:** only with `pi_signoff: true`.
- **Newsletter:** a separate, non-professional identity, out of scope for this repo.

---

## 15. Open items (Michael)

- [x] Domain name: `mdoyle.dev`.
- [x] Resume source content for the HTML resume page (software/security resume, transcribed in P6). The PDF is still pending a version with mdoyle.dev and Passagework bullets that match the project page; `TODO-COPY(resume-pdf)` blocks deploy until it is committed.
- [ ] Any projects beyond the three seed entries.
- [ ] Positioning line for the front page.
- [x] Cloudflare Pages project name: `mdoyle-v5`.
