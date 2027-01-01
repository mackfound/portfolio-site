# mdoyle.dev: working notes for Claude Code

One page and `/verify/`, built with Astro. This replaced the Eleventy site ("M. Doyle, Vol. V") in January 2027; its spec and decisions are in the git history before that change.

## Hard rules

- **Signing key.** Never generate, read, print, copy, move or otherwise handle the real private key. It is only on Michael's laptop. `allowed_signers` (public) is fine.
- **Deploys.** Only Michael deploys, by running `./deploy.sh` on that laptop. To rehearse, use `npm run deploy:dry-run`, which makes a throwaway key. Never run `./deploy.sh --dry-run` without `--key`; it defaults to the real key.
- **Words.** Michael writes the copy. Show any wording you draft and get it approved before it ships. Be direct about problems.
- **Ask before** adding a dependency or changing the design.
- **Builds are byte-identical.** No build times or anything else that varies between runs. `npm test` checks this.
- **The contact address** never appears in the HTML as plain text.

## Design

- It is short on purpose. The ball is on the front page only, and the single band is on `/verify/` only, so neither means two things.
- Everything moves in answer to the visitor. Nothing moves on its own, and nothing below the first screen of the front page moves.
- Every page reads properly without JavaScript, and reduced motion is respected.

## How `/verify/` works

The browser fetches `manifest.txt` and its signature, checks them against the public key built into the page, and compares the sentence with the signed copy at `/verify/sentence.txt`. The page can't vouch for itself, which is why the terminal steps are there. The fingerprint is also in `README.md`; a test fails if they differ.

## Hosting

- Cloudflare Pages project `mdoyle-v5`. Never upload `dist/` by hand.
- Keep Cloudflare's Email Address Obfuscation, managed robots.txt and Web Analytics automatic setup off. They rewrite files and break the signed hashes. Web Analytics only changes what browsers get, so `curl` doesn't show it; `verify-live` asks both ways.
- A separate Pages project, `mdoyle`, redirects `mdoyle.pages.dev` here. Never delete it, or someone else could claim the name.
- Search Console is verified by a DNS TXT record. Never delete it.
- Old addresses are redirected in `public/_redirects`.

## Node

Michael's laptop uses `fnm`. The version is pinned in `.nvmrc`, `package.json` and the lockfile: the newest 24.x at least two weeks old, security releases first.
