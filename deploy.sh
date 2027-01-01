#!/bin/sh
# deploy.sh is the only way to publish. Michael runs it by hand, on the laptop that
# holds the signing key. Each step stops everything if it fails.
#
#   ./deploy.sh                  test, build, sign, upload, verify live, push
#   npm run deploy:dry-run       rehearse with a throwaway key; nothing is uploaded or pushed
#
#   --key PATH                   signing key (default ~/.ssh/mdoyle_site)
#   --dry-run, --signers PATH    used by scripts/dry-run.sh
set -eu

PAGES_PROJECT="mdoyle-v5"

dry=0
key="$HOME/.ssh/mdoyle_site"
signers=allowed_signers
while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) dry=1 ;;
    --key) key="$2"; shift ;;
    --signers) signers="$2"; shift ;;
    *) echo "deploy: unknown option $1" >&2; exit 2 ;;
  esac
  shift
done

cd "$(dirname "$0")"

step() { printf '\n== %s\n' "$1"; }
fail() { echo "deploy: $1" >&2; exit 1; }

[ "$signers" = allowed_signers ] || [ "$dry" = 1 ] || fail "--signers is for dry runs only"

step "1. Preflight"
dirty="$(git status --porcelain)"
[ -z "$dirty" ] || fail "the working tree is not clean. Commit, stash or discard these first:
$dirty"
branch="$(git rev-parse --abbrev-ref HEAD)"
if [ "$branch" != main ]; then
  [ "$dry" = 1 ] || fail "on branch $branch, not main"
  echo "deploy: warning (dry run): on branch $branch, not main" >&2
fi
[ -f "$key" ] || fail "no signing key at $key"
[ "$(node -v)" = "v$(cat .nvmrc)" ] || fail "Node is $(node -v); this site pins v$(cat .nvmrc). Run: fnm use --install-if-missing"
npm ls --depth=0 >/dev/null 2>&1 || fail "dependencies are missing or out of date. Run: npm ci"
npm test

step "2. Build"
rm -rf dist
SITE_SIGNED=1 SITE_SIGNERS="$signers" npx astro build

step "3. Manifest"
node scripts/manifest.js dist

step "4. Sign"
ssh-keygen -Y sign -f "$key" -n mdoyle-site dist/manifest.txt

step "5. Verify locally"
sh scripts/verify-local.sh dist "$signers"

step "6. Upload"
if [ "$dry" = 1 ]; then
  echo "dry run: skipped"
else
  npx wrangler pages deploy dist --project-name "$PAGES_PROJECT"
fi

step "7. Verify live"
if [ "$dry" = 1 ]; then node scripts/verify-live.js --local dist; else node scripts/verify-live.js; fi

step "8. Push"
if [ "$dry" = 1 ]; then echo "dry run: skipped"; else git push origin main; fi

printf '\ndeploy: %s\n' "$([ "$dry" = 1 ] && echo "dry run complete" || echo "live and verified")"
