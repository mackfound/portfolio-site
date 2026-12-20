# M. Doyle, Vol. V: working notes for Claude Code

`projectplan.md` is the spec. This file records how we work, what's been decided since the spec was written, and what's next. If this file disagrees with the spec, say so; don't silently pick one.

## Hard rules

- **Signing key.** Never generate, read, print, copy, move, or otherwise handle the real private signing key. `allowed_signers` (public) is fine.
- **No AI-written prose in shipped content.** Michael writes the copy. The one exception is meta descriptions (spec §7): draft each one from the page's existing copy, get Michael's approval, then commit. Never draft a meta before the copy it summarizes exists. Until then, it stays a `TODO-COPY(meta-…)` slot.
- **Critique before committing copy.** When Michael sends copy, review it for coherence, contradictions with other pages (resume, About, project pages), tone, and length *before* committing. Be direct; don't soften.
- **Stop and ask before** adding a dependency, approaching or exceeding a budget (§8), changing a content schema, renaming content files, or deviating from the agreed design direction.
- **One PR per phase or step.** After a PR is merged, restart the working branch from `origin/main` before new work. Never stack on merged history.
- **Determinism.** The build must stay byte-identical across runs (`scripts/check-determinism.sh`). Dates come from `edition.json` or front matter, never build time.

## How Michael likes to work

- Ask clarifying questions where a choice is his; offer a recommended option.
- Be clear when he's wrong. No flattery.
- Prefer interactive diagrams or artifacts over long text dumps. Design choices are made from rendered samples, not descriptions.

## Commands

| Task | Command |
|---|---|
| Toolchain | `fnm use` (reads `.nvmrc`), then `npm ci` |
| Dev server (slots highlighted) | `npm run serve` |
| All checks | `npm test` (content, copy slots, budgets, unit/site tests, determinism) |
| Deploy dry run | `npm run deploy:dry-run`: signs with a throwaway key, needs a clean tree. Never run `./deploy.sh --dry-run` without `--key`; it defaults to the real key at `~/.ssh/mdoyle_site`. Michael runs real deploys; the key is on his laptop |
| Copy Desk page | `node tools/copy-desk/gen-tracker.mjs` → republish `tools/copy-desk/copy-desk.html` |
| Preview build | `node tools/preview/build.mjs <dir>` then `node tools/preview/relink.mjs <dir> <sha>` |
| R1 sampler | `node design/r1-sampler/assemble.mjs` |
| Fonts | `sh scripts/fonts/build-fonts.sh` (npm, plus Python with fonttools 4.55.3 on PATH); rewrites `src/assets/fonts/` from Fontsource, unmodified |
| Favicons | `node scripts/build-favicons.mjs` after changing `padKeys.json`: rewrites the icon SVGs and, with Chrome installed, `apple-touch-icon.png`. `tests/favicon.test.js` fails until you do |

## Artifacts on claude.ai

These are private to Michael. To update one from a new session, read it by URL, then publish to the same URL.

- Copy Desk (copy slot tracker; checkbox state lives in its database): https://claude.ai/artifact/WHLBgTAuCHPRjbUiCvAUyv
- Site preview (static build, links relinked): https://claude.ai/artifact/6sP9zuxfNuWyGU81JHcAwA. The artifact host wraps the main page in its own skeleton, so the preview's `index.html` carries a one-rule `body` font/color override.
- R1 design sampler (Broadsheet+, **superseded 2026-12-18**): https://claude.ai/artifact/Kuz8evYrFzCLi26KVwRJL7. Publish `out/vol-v-directions.html` with `brahms4-iii.mp4` and `brahms4-iii.ogg` (now in `src/assets/media/`) in `files`.
- Design canvas for the Pad and Skim redesign (the four approved boards: Pad, Skim2, PadPhone, Skim2Phone): https://claude.ai/artifact/PNvDL1ueNPD71U8tw1tEiN. It is the visual reference for `site.css`; the site is the source of truth.

## Decisions since the spec (newest last)

- **2026-10-24: R1 redesign review.** On seeing the preview, Michael found the P2 look bland: warm cream, serif, brick accent, and hairline rules, a common "generated site" cluster. Decisions:
  - **Direction: Broadsheet+.** Keep the publication-of-record concept but commit to it:
    - a bigger masthead;
    - a **lead story** with its working figure;
    - press red `#c8102e` (dark `#ff7a70`) replacing the brick accent;
    - newsprint paper `#f3f2ee` (dark `#121211`);
    - 3 px section rules.

    The exact tokens and CSS are in `design/r1-sampler/sampler.src.html`. The Title block and Manifest directions were rejected.
  - **Motion rule** (replaces spec §2's motion ban; write it into the spec in R3): motion only answers the visitor (hover, focus, click, drag, navigation), plus **exactly one ambient element**. Nothing is scroll-triggered. Honor `prefers-reduced-motion`. Every page fully works with JS off.
  - **Ambient element: the dateline tick.** The edition number and content hash resolve into place once on load.
  - **Randomart:** the signing-key fingerprint drawn as OpenSSH randomart (drunken bishop; verified identical to `ssh-keygen -lv`). It is static and lives **only on `/verify/`**, beside the fingerprint. It is not in the masthead or the footer.
  - **Working figures:** at most one per entry page. Passagework's figure loops a real recording: the opening 25 s of Brahms Symphony No. 4, III (Musopen, CC0; see `src/assets/media/CREDITS.txt`).
    - At 100% speed the loop is sample-accurate (`AudioBufferSourceNode` loop). Below 100% it uses `<audio>` with `preservesPitch`, and the caption says that can leave a seam the real tool doesn't.
    - Audio loads only on Play. Serve AAC (`.mp4`) where supported and Opus (`.ogg`) otherwise.
    - Figure JS is ~1.8 KB brotli.
    - RadioHound's figure (an FPGA-vs-software spectrum overlay) and the attestation figure are R3 candidates.
  - **Expand in place:** entry details use native `<details>`.
- **2026-10-24: R2, merged as PR 19.** Research and Projects are separate collections:
  - `src/research/`, served at `/research/`; `src/projects/`, served at `/projects/`.
  - RadioHound is past research.
  - The `kind` field is gone. `detail` and `pi_signoff` are required on research and rejected on projects.
  - Optional `lead: true`, at most one site-wide (checked by `check-content`). Passagework is the lead.
- **Copy facts:**
  - RadioHound role is "Undergraduate research assistant", period Jan–Nov 2026, to match the resume.
  - RadioHound has `pi_signoff: false`. That's valid at high-level detail; don't change it to `true` without Michael confirming a sign-off.
  - Remote attestation stack is Intel TDX, Google Cloud Platform, OpenSSL.

- **2026-10-25: R3 scope.** Michael chose:
  - The dateline tick runs on the **front page only**. Inner pages keep a static dateline and ship no JS.
  - The Passagework figure lives on **`/projects/passagework/` only**. The front-page lead has no player.
  - **Projects (with the lead) come before Research** on the front page, per spec §3.
- **2026-10-25: R3 built.** Structure, for future changes:
  - Tokens and styles are in `site.css`; the sampler is the reference, not a source.
  - `entry.njk` renders kickers and `<details>` facts; `section-list.njk` puts the `lead: true` entry first.
  - The tick is `src/_includes/dateline-tick.njk`, included by `base.njk` on `/` only. Values marked `data-tick` are already final in the HTML.
  - The figure is `src/_includes/passagework-figure.njk` plus `src/assets/js/passagework-figure.js`. Peaks are in `src/_data/passageworkPeaks.json`; the `waveformSvg` filter draws the no-JS waveform.
  - Randomart is `scripts/lib/randomart.js`, rendered by the `randomart` filter on `/verify/`, and tested against `ssh-keygen -lv` with throwaway keys.
  - Pages with JS need a `budget-exceptions.json` entry, and only Michael adds those (spec §8).

- **2026-10-25: UI fixes after launch.** Michael chose, from the UI options sampler (https://claude.ai/artifact/HCKPd7jHno3KCwSXsyBhKd):
  - **Red means clickable.** Only links and controls use the accent. Kickers ("Lead", "Current", resume roles) are ink semibold, and dates are muted.
  - **Resume as a ledger:** 3 px section rules, a hairline between jobs, role and dates as a kicker, and bullets hung off a margin rule. Pages opt in with `pageClass` in front matter.
  - **Text buttons** for actions ("All …", Live/Source, PDF, contact): red small caps, underlined on hover. Links inside sentences stay underlined. The footer's duplicate Resume link is gone.
  - **Hover lights up only the link,** never the whole entry.
  - The front page shows **2 writing entries**.

- **2026-10-25: "Bland to click through" fixes.** Michael chose, from the second options sampler (https://claude.ai/artifact/H2zGpCMDLzJfzHFHAVNLAt):
  - **Page transitions,** CSS only. Pages rise in from below; returning home settles in from above.
  - **Numbered sections and a "Next" strip** on entry pages. No lede; it repeated the summary.
  - **Lead figure:** a static waveform beside the lead story on wide screens.
  - **Footer band** with the edition mark.
  - Rejected: front-page columns and the narrow page.
  - Next candidates: working figures for RadioHound and remote attestation. Each needs real data and its own review.

- **2026-10-25: Launched.** mdoyle.dev is live on the `mdoyle-v5` Pages project with the custom domain attached. Deploys go only through `./deploy.sh` from an up-to-date main, never by uploading `_site/` by hand (the first upload was a hand-uploaded test build with no manifest). The favicon (the masthead M, PR 27) is the last change merged.
- **2026-10-25: Figures dropped; pivot opened.** Michael rejected both mocked R3 figures (RadioHound Amaranth↔Verilog, TDX quote anatomy) as too large. Neither was built in. He finds the newspaper direction unoriginal and the site reads like his resume. Where it stands:
  - **Keep regardless:** the signing pipeline, content model, `deploy.sh`, and tests. Only `site.css` and the templates are in play.
  - **Claude's view:** a new look alone won't fix the resume feel. The site's one original idea is that it's signed ("don't trust this page, verify it"), and that's currently buried in the footer and `/verify/`.
  - **Seeds offered:** Proof (the site verifies itself in front of you), Notebook (first-person, Notes as the main content), Score (work laid out like a piece of music; gimmick risk), Almost nothing (one strong paragraph, minimal interface).
  - **Process:** go wide before going deep. Sketch genuinely different directions, not variations on the current one, and don't pick on first viewing. Michael said he takes the first idea too often.
  - **Waiting on Michael:** 2–3 sites that made him stop scrolling, or the closest seed. Don't start sketching before that.
  - **Also raised:** the positioning line reads like resume-speak (his to rewrite), and Notes is built but hidden.
- **2026-10-25: Contact address.** The site publishes `contact@mdoyle.dev`. That's Cloudflare Email Routing, forwarding to Michael's **personal** address.
  - It receives only, by choice: replies come from his own address, and no sending service is set up.
  - Not nd.edu: Notre Dame's mail system silently drops forwarded mail. The activity log said "Forwarded", but nothing arrived, even in spam. A personal address also outlives graduation.
  - `contactLinks.js` writes the address as HTML character references at build time, to stop naive scrapers.
  - **Cloudflare Email Address Obfuscation must stay off.** It rewrote every page carrying the address, injected `/cdn-cgi` JS, and broke the signed hashes; `verify-live` caught it.
  - The resume PDF still shows the nd.edu address. It's Michael's file to update.
- **2026-10-26: Old address redirect.** A separate classic Pages project, `mdoyle`, owns `mdoyle.pages.dev`, the old site's address that's in 100+ job applications.
  - Its only content is a `_redirects` rule, `/* https://mdoyle.dev/:splat 301`, plus a fallback `index.html`. It isn't part of the repo or the signed site.
  - **Never delete it:** the name would be free for anyone to claim.
  - Recreating it needs `wrangler pages project create mdoyle --production-branch main --force`. Without `--force`, new wrangler creates a Workers project with a `workers.dev` address.
  - Old-site paths that don't exist on the new site land on the 404 page. Add specific redirects if Michael names any.
- **2026-10-25: Repo moved** from `~/Desktop/Projects/` (synced by iCloud, which caused hung tests, a git bus error, and failed pushes) to `~/Projects/portfolio-site`. Keep it out of iCloud.
- **2026-12-06: Search.** One schema.org `Person` JSON-LD block, on `/` only (`src/_includes/person-jsonld.njk`). Its strings were approved by Michael and live in `site.json` (`person`, plus `links` for `sameAs`: GitHub, LinkedIn, the Observer author page, ORCID).
  - No `description`; that would be prose. No `email`: the contact address never appears in HTML as plain text (see Contact address).
  - **Headshot slot:** drop a square JPEG (about 1200 px) at `src/assets/media/headshot.jpg`, and the next build adds `image` to the JSON-LD and `og:image` to every page. It isn't a copy slot and doesn't block deploy. Never use a stand-in image: Google may cache it as Michael's face.
  - `check-budgets` and the site tests treat `application/ld+json` as data, not JS (`scripts/lib/script-tags.js`).
  - `/sitemap.xml` lists every built page except 404, in URL order, with no `<lastmod>`, since build time would break determinism. `/robots.txt` points to it. Both are signed like every other file.
  - **Search Console, done 2026-12-06:** a Domain property, verified by a DNS TXT record (`google-site-verification=…` at `@` in Cloudflare). Never delete the record; deleting it unverifies the property.
  - The sitemap was submitted as the full URL, since Domain properties have no prefix. It shows Success. "Couldn't fetch" right after submitting was only the queued state.
  - Check the JSON-LD with validator.schema.org, not the Rich Results Test: Person isn't a rich-result type.
  - Keep Cloudflare's managed robots.txt (AI Crawl Control) off. It rewrites `/robots.txt` and breaks verify-live.

- **2026-12-06: Signing key replaced.** Michael lost the passphrase for the original key (`SHA256:SIrKxFe96nzghLrALjXmB/3/GKZknXeDV48jwZQXsrE`). The key was not compromised. It wasn't in Keychain, the agent, or shell history, and no other key in `~/.ssh` shares its passphrase.
  - The new key is `SHA256:2QUdMBNRwfItMvco1pqZSUlca3rbyeQebLRGeOLCgHs`, at the same path (`~/.ssh/mdoyle_site`). The old one is kept as `~/.ssh/mdoyle_site.lost` in case the passphrase turns up.
  - `allowed_signers`, `site.json`, and `README.md` carry the new key. Builds signed before this commit verify against `allowed_signers` at their own commits.
  - No rotation notice on `/verify/` unless Michael writes one.
  - The fingerprint's copy outside the site is the repository README, not the GitHub profile (see 2026-12-19, "Fingerprint in the repository"). Keep the new passphrase in a password manager and Keychain (`ssh-add --apple-use-keychain`), and keep an offline backup of the key.
  - `design/r1-sampler/` still shows the old fingerprint. It's a frozen design reference and isn't served.
- **2026-12-06: Node 24.22.3.** `.nvmrc`, `engines.node`, and the lockfile's engines mirror are pinned to 24.22.3, the 2026-11-10 security release that superseded the planned 24.22.1. 24.23.0 (2026-11-30) waits until it's two weeks old. Bump by the same rule: the newest 24.x at least two weeks old, security releases first, with a diff that touches the pin only.

- **2026-12-18: R4, the Pad and Skim redesign.** The pivot is settled. After a canvas design phase (https://claude.ai/artifact/PNvDL1ueNPD71U8tw1tEiN), Michael approved **Combo A**: a "Pad" front page and "Skim" entry pages, with Instrument Sans and IBM Plex Mono, the key colors in `src/_data/padKeys.json`, and the signed dimension line. The spec (§2, §3, §5, §9, §13) is amended to match. Broadsheet+ is superseded and recoverable at 6fd44a8. What changed in the site:
  - **Front page:** the Pad (`src/index.njk`). One key per project and research entry, then one per other shown section; About, Resume and Contact in a utility row. The display swap on hover and focus is pure CSS (`:has()`), so the front page ships **no JavaScript**. Panels exist from 760 px up. A section with no index page links to its newest entry. `sections.json`'s `limit` no longer affects the front page.
  - **Entry pages:** four expand-in-place `<details>` rows (the `arcSections` filter splits the rendered Markdown at each `<h2>`). The row headline is the phrase wrapped in `<mark>` in the Markdown, else the first sentence. Every row's mark is a phrase already in the copy, verbatim, often mid-sentence (Michael likes the headline reappearing underlined further in). Headlines drop their closing period, and CSS capitalizes their first letter.
  - **Signed line, every page** (`src/_includes/signed.njk`): "Signed", the build commit, the full fingerprint, "Verify this page". One row from 760 px up, stacked below. The commit is there because `/verify/` says every footer shows it. If Michael rewrites that copy, the commit can go.
  - **Removed:** the dateline and its tick (and the front page's last JS), the lead story and lead figure, kickers on entry pages, numbered sections, the footer band, the Late Edition dateline, the Source Serif and Doyle Serif fonts, and the front page's standing and positioning lines. The edition number and date are still maintained by the pipeline but displayed nowhere. `lead: true` stays valid in the schema but nothing reads it.
  - **Tests:** `tests/site.test.js` now checks the Pad structure, the single Passagework script, the WCAG pairs for both themes and each key's pressed text, and the contact address (the Contact key's label is "Contact", not the address).
  - **Dark theme is new.** The boards never showed it, so Michael hasn't reviewed it.
  - **Not done:** a favicon in the new look; the Site preview artifact; `design/r1-sampler/` still shows the old fonts and fingerprint (frozen, not served).
  - **Michael is writing the copy himself.** "Signed" and "Verify this page" are final for now.

- **2026-12-19: Entry links move to the top bar.** Michael removed the "Links" section from every project and research page.
  - `links` in front matter now takes `live`, `paper` and `source`, shown as Live, Paper, Source in the top bar and the Pad panel. `paper` may be a file on the site (RadioHound's PDF); `live` and `source` must be URLs.
  - RadioHound links its spring paper and the Amaranth blinky repo. The fall harness is private and not mentioned.
  - Attestation has no links. Its repo may go public later; until Michael says so, don't link or mention it.
- **2026-12-19: New tabs.** Links to other sites, and PDFs, open in a new tab. The `new-tab-links` transform in `eleventy.config.js` adds `target="_blank" rel="noopener"` and a visually hidden " (opens in a new tab)" at build time, so templates and Markdown never set targets themselves. A site test enforces it both ways.

- **2026-12-19: Favicon.** Chosen over three rounds of ten (https://claude.ai/artifact/7kzuwhijLiS2BEH5ztXXad, https://claude.ai/artifact/KymfstRH7RkeyhYmUQTcZu, https://claude.ai/artifact/5hGd9UFYPPjhq4iBcvvJwM): **Highlighter**, a lowercase Instrument Sans m under a tilted highlighter stroke, after the `<mark>` that picks every headline.
  - **Per-page colour:** each page's icon takes its Pad key, like the Pad's keys do: the stroke in the key's colour, the m in the key's label colour (white on RadioHound's blue). Pages without a coloured key (home, resume, verify, 404) get the plain icon: an ink stroke with a paper m, which turns light in dark mode.
  - `scripts/lib/favicon.js` draws them; `scripts/build-favicons.mjs` writes `favicon.svg`, `favicon-<key>.svg` and the 180 px `apple-touch-icon.png` (the plain icon, full bleed). The `faviconUrl` filter picks a page's icon by file slug and hashes its URL like `assetUrl`.
  - Rejected along the way: randomart (fell flat at 16 px), dimension line (lost its structure), keycap, and a repeat sign (it's Passagework's own favicon). Check his projects' icons before proposing a mark.

- **2026-12-19: /verify/ rewritten.** Michael chose "Warmer, two steps" from the options page (https://claude.ai/artifact/T6nnuKASsf4UVRHHidUnPy).
  - **Copy exception:** spec §5 puts the verify explainer on Michael's side. This time Claude drafted it, mostly by trimming his own sentences, and Michael approved it; the attestation line is his. The rule stands for all other copy.
  - **Commands:** two blocks, "Verify the manifest" and "Check a page", each followed by a note saying what passing looks like.
    - Every `curl` is `-fsSL`. `/writing/index.html` redirects (308) to `/writing/`, and without `-L` curl hashes the empty redirect body, which looks like tampering.
    - No `#` comments inside a block: stock macOS zsh runs a pasted comment line as a command.
    - The `echo` splits the `allowed_signers` line into three quoted pieces, taken from `allowed_signers` itself. `tests/site.test.js` runs it and compares the output with the real line.
    - "`ssh-keygen -Y` needs OpenSSH 8.1 or later" is from the 8.1 release notes.
  - **Layout:** code blocks are 48rem wide (the key block's width) instead of 65ch, so the key fits on one line on desktop. The GitHub sentence sits under the fingerprint, beside the randomart.

- **2026-12-19: Fingerprint in the repository.** Michael won't put the fingerprint in his GitHub profile text. Its copy outside the site is the repository README (`site.json` `repo`, https://github.com/mackfound/portfolio-site).
  - `/verify/` says "The same fingerprint is in my GitHub repository", and its "Also on: GitHub →" link goes to the repository, not the profile. `links.github` stays the profile, for the JSON-LD `sameAs`.
  - Spec §5, §9 (step 3) and §13 are amended to match. `tests/signing.test.js` fails if the README's fingerprint drifts from `site.json`.

## Open items

- **R4 review:** Michael to check the dark theme on a laptop (his phone is done, 2026-12-19), decide a key cap, where the edition number shows (if anywhere), and whether to keep the Passagework figure.
- **`budget-exceptions.json`:** the entry for `/` is stale now that the front page has no JS. Only Michael edits that file.
- **§13 launch checklist:** worked through 2026-12-19. Still open, all Michael's: the ten-second test on a phone, both themes on a laptop, following `/verify/` from a second machine, and a mdoyle.dev link in his GitHub (website field) and LinkedIn profiles.
- **workerd:** if `wrangler pages deploy` fails, run `npm install-scripts approve workerd` (npm held back its install script during the `npm ci` reinstall).
- **Post-launch backlog:** spec §14.
