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
| Deploy dry run | `./deploy.sh --dry-run` (Michael runs real deploys; the key is on his laptop) |
| Copy Desk page | `node tools/copy-desk/gen-tracker.mjs` → republish `tools/copy-desk/copy-desk.html` |
| Preview build | `node tools/preview/build.mjs <dir>` then `node tools/preview/relink.mjs <dir> <sha>` |
| R1 sampler | `node design/r1-sampler/assemble.mjs` |
| Favicon | `python3 scripts/fonts/build-favicon.py` (fonttools 4.55.3 + brotli 1.1.0), then rasterize `scripts/fonts/apple-touch-icon.svg` to `src/assets/icons/apple-touch-icon.png` at 180 px |

## Artifacts on claude.ai

These are private to Michael. To update one from a new session, read it by URL, then publish to the same URL.

- Copy Desk (copy slot tracker; checkbox state lives in its database): https://claude.ai/artifact/WHLBgTAuCHPRjbUiCvAUyv
- Site preview (static build, links relinked): https://claude.ai/artifact/6sP9zuxfNuWyGU81JHcAwA. The artifact host wraps the main page in its own skeleton, so the preview's `index.html` carries a one-rule `body` font/color override.
- Pivot sampler (round 6: ten kept + 5 new; stars are per-browser): https://claude.ai/artifact/8iJcgCFvMnPnuoDAnLTBPF. Source: `design/pivot-sampler/sampler.html`. Edit it directly: entry text and peaks are embedded, and three.js 0.170.0 loads from cdn.jsdelivr.net through an import map. Publish it with `brahms4-iii.mp4` and `brahms4-iii.ogg` from `src/assets/media/` in `files`. Round 1 is commit `0cd392c` (artifact version 1), round 2 is `36e63da` (version 2), round 3 is `d4692e9` (version 3), round 4 is `3347fa5` (version 4), and round 5 is `b9a03fc` (version 5). Round 6's scratch sources (assembler, per-sketch JS/CSS, Playwright checks) were not committed; the assembled `sampler.html` is the source now.
- R1 design sampler (the approved direction): https://claude.ai/artifact/Kuz8evYrFzCLi26KVwRJL7. Publish `out/vol-v-directions.html` with `brahms4-iii.mp4` and `brahms4-iii.ogg` (now in `src/assets/media/`) in `files`.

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
  - Michael must also update the fingerprint on his GitHub profile (spec §9, step 3). Keep the new passphrase in a password manager and Keychain (`ssh-add --apple-use-keychain`), and keep an offline backup of the key.
  - `design/r1-sampler/` still shows the old fingerprint. It's a frozen design reference and isn't served.
- **2026-12-06: Node 24.22.3.** `.nvmrc`, `engines.node`, and the lockfile's engines mirror are pinned to 24.22.3, the 2026-11-10 security release that superseded the planned 24.22.1. 24.23.0 (2026-11-30) waits until it's two weeks old. Bump by the same rule: the newest 24.x at least two weeks old, security releases first, with a diff that touches the pin only.

- **2026-12-10: Pivot, round 2.** From round 1, Michael likes **Field Guide, Transit Map, and Almost nothing**. They're kept unchanged. What they share is a quiet organizing system (a taxonomy, a network, restraint), not a costume.
  - He asked for wilder, more interactive ideas for everything else. Round 2 adds: Loop, Tamper, Depth dial, Index, Stack, Tuner, Thesis, Sonified, Program, Audio guide, and Receipt.
  - Thesis quotes his own line from `/verify/`, "proving rather than asserting". Whether it's his throughline is his call.
  - Sketches may break the motion and JS-off rules; each one's notes say which rule it breaks. Nothing reaches `site.css` or the templates until he picks.
- **2026-12-10: Pivot, round 3 (the last).** From round 2, Michael kept **Stack and Program**, so five sketches are kept unchanged: Field Guide, Transit Map, Almost nothing, Stack, Program.
  - The pattern: each keeper borrows an information-design genre from an institution (museum plate, transit map, exploded technical drawing, concert program), plus restraint. He has passed over every sketch about the proof itself (Proof; Tamper, Thesis, Receipt), so round 3 treats verification only sideways.
  - He asked to be "surprised, intrigued, maybe annoyed, and inspired." Round 3 adds nine, each tagged with which of those it's for: Spectrogram, Certificate, Avalanche, Planisphere, Gamebook, Phone tree, Redacted, Floor plan, and Composite.
  - Composite isn't a new look. It assigns the five keepers to pages of one site (`/` Almost nothing, `/work/` Transit Map, entry pages Field Guide, `/about/` Stack, `/program/` Program) and tours them. `/writing/`, `/verify/` and `/resume/` are unassigned, and one type system to hold the five together is still open.
  - Planisphere leaves out the signing-key replacement: no rotation notice anywhere unless he writes one.
- **2026-12-10: Pivot, round 4.** Round 3 wasn't the last after all. Michael kept **Planisphere, Floor plan and Composite** and rejected the other six outright. He agreed that Composite's mix of five styles is a risk.
  - His brief: no annoying designs. He's "not a quirky UI designer", so **statement, content and flow** matter more than novel interface, while the site still has to be unique.
  - Eight sketches are kept unchanged, in two rail groups: rounds 1–2 (Field Guide, Transit Map, Almost nothing, Stack, Program) and round 3 (Planisphere, Floor plan, Composite).
  - Round 4 adds five **clickable mini-sites**, 3–8 linked pages each, with the sampler's address bar following the page:
    - One voice: Composite rebuilt in one type system (Source Serif 4 and Inter Tight, ink on white, red only on links).
    - Questions: the home page is the questions his work asks; each answer ends on the next question.
    - Margins: his About prose is the home page, with the work in Tufte-style margin notes.
    - Almanac: grows out of Planisphere. Seasons across, threads down; "to confirm" marks months he still has to check.
    - Atlas: grows out of Floor plan. One plan you zoom through: plan, room, entry.
  - The statement slots hold **his own sentences as labelled stand-ins**; real copy stays a `TODO-COPY` slot. At his request, the sketches ignore the JS-off and motion rules for now. Each round 4 sketch's notes add Statement and Flow.
- **2026-12-13: Pivot, round 5 (the last).** Michael likes only **Atlas**. Everything else from rounds 1–4 is retired; it stays in git and in the artifact's version history. He asked for one final round of five, with more interactivity, uniqueness and 3D, and no budget or phone limits.
  - He chose **"go wide"**: out-there 3D ideas that don't share Atlas's structure. The experience comes first and content second.
  - **three.js 0.170.0** is allowed in the sampler only. It loads lazily, when a 3D sketch first opens. If he picks a 3D direction, it's a new site dependency (about 140 KB brotli for the full library) that needs his approval first, plus a budget exception (spec §8).
  - Desktop first: phone width is usable but cramped. The sketches ignore the JS-off and motion rules, but `prefers-reduced-motion` cuts instead of flying.
  - The five:
    - **Swarm:** about 24,000 particles spell "M. DOYLE", then re-form into each page's figure (the Passagework waveform, the key's randomart, the column titles).
    - **Shadow:** a GEB-style voxel sculpture whose shadows read VIOLIN and HARDWARE, two words from his About. Turning it until a word reads opens that section. It proposes a **/music/** section beside /research/; the site has none.
    - **Chladni:** pages are vibration modes of a metal plate. Bowing the edge settles sand into each page's figure, and the Brahms clip can drive the plate.
    - **Terrarium:** a glass globe holding a miniature of each piece of work. Clicking one flies in to it and opens the entry.
    - **Road:** his About paragraphs painted on a road at dusk, with the work they name rising beside it as turn-offs. The NDSO phrase gets no turn-off, since it has no page.
  - Every statement is a `TODO-COPY` slot, with his own sentences as labelled stand-ins where one fits.
- **2026-12-14: Pivot, round 6.** Round 5 wasn't the last either. I had misread his keepers: he still likes all eight earlier ones as well as Atlas.
  - **Kept, unchanged (10):**
    - Field Guide, Transit Map, Almost nothing, Stack, Program (rounds 1–2);
    - Planisphere, Floor plan, Composite (round 3);
    - Atlas (round 4) and Terrarium (round 5).
    
    They're pixel-identical to their source rounds. Everything else is retired, including the rest of round 5. **Road is out for good**; nothing like it.
  - **His diagnosis:** every sketch was a new way to display the same text dump. Move away from identical prose; figures work; invent something tangential to his work.
  - **Rules for round 6:**
    - The **JS-off rule is back**, with 3D as a layer on top. Each round 6 sketch has a "Scripts on/off" switch that shows the plain page the site would serve without JS.
    - Pages lead with a working figure, and the full entry is folded under "Read the entry" (`<details>`).
    - Short text in Claude's words is allowed **in sketches only**, always labelled "Placeholder · Claude's words". It never ships, and the hard rule holds for the site.
  - **The five new sketches:**
    - **Terrarium 2:** the globe, plus numbered tags. Each object opens a live figure (the Passagework loop, a live spectrum of the Brahms clip), and the rings react to the audio.
    - **Signal chain:** one sound runs through modules for each work: Loop → Spectrum (float vs fixed-point FFT) → Seal (SHA-256 of each frame) → Sign → Press. It's labelled an illustration. **Risk:** it implies his projects form one pipeline. They don't.
    - **Fingerboard:** threads as violin strings, months as semitones, works as notes. You can pluck the strings or play the year. **Risk:** the metaphor is obvious.
    - **Subtly wrong:** each work shown as the failure it guards against, in 2D, quoting his own sentences. A wrong RadioHound scaling constant, a replayed or flipped quote, a seamed loop, and a flipped byte of the real `/robots.txt` against its real hash. **Risk:** it sits near the proof sketches he passed over.
    - **Atlas built:** Atlas's plan extruded into a white card model with plinths. **Risk:** it may be weaker than flat Atlas.
  - **Data:**
    - The spectrum is the real Welch power spectrum of the Brahms clip.
    - The robots.txt and hash come from a real build.
    - Numbers the entries don't give (e.g. an averaging count) are labelled as the illustration's own.
  - three.js is still sampler-only.

## Open items

- **Pivot:** waiting on Michael's pick from round 6: ten kept plus five new (see 2026-12-14 above). Next is building the chosen direction. A 3D one needs his approval to add three.js first.
- **§13 launch checklist:** not yet worked through.
- **workerd:** if `wrangler pages deploy` fails, run `npm install-scripts approve workerd` (npm held back its install script during the `npm ci` reinstall).
- **RadioHound:** Michael will revise the entry now that he's left the lab.
- **Post-launch backlog:** spec §14.
