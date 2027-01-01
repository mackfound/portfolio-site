#!/bin/sh
# Builds twice. The same commit has to give the same bytes, or a signature means little.
set -eu
cd "$(dirname "$0")/.."
work=.determinism
rm -rf "$work"
trap 'rm -rf "$work"' EXIT
npx astro build --outDir "$work/a" --silent
npx astro build --outDir "$work/b" --silent
diff -r "$work/a" "$work/b" || { echo "check-determinism: builds differ" >&2; exit 1; }
echo "check-determinism: byte-identical"
