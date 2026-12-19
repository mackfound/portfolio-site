#!/bin/sh
# Rebuilds src/assets/fonts/ from Fontsource's Latin subsets (projectplan.md §3;
# Combo A type, approved 2026-12-18):
#   Instrument Sans: Fontsource's variable wght-only file (400–700), unmodified
#   IBM Plex Mono:   static 400 and 500, unmodified
# Nothing is modified, so no Reserved Font Name renaming applies.
# Dev-only tooling, not a site dependency: needs npm and Python with
# fonttools==4.55.3 (e.g. in a throwaway venv on PATH), which reads each
# font's own copyright line for OFL.txt.
set -eu

root="$(cd "$(dirname "$0")/../.." && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
out="$root/src/assets/fonts"

cd "$work"
npm pack --silent @fontsource-variable/instrument-sans@5.3.1 @fontsource/ibm-plex-mono@5.3.2 >/dev/null
mkdir sans mono
tar xzf fontsource-variable-instrument-sans-5.3.1.tgz -C sans
tar xzf fontsource-ibm-plex-mono-5.3.2.tgz -C mono

rm -f "$out"/*.woff2
cp sans/package/files/instrument-sans-latin-wght-normal.woff2 "$out/instrument-sans-latin-wght.woff2"
cp mono/package/files/ibm-plex-mono-latin-400-normal.woff2 "$out/ibm-plex-mono-latin-400.woff2"
cp mono/package/files/ibm-plex-mono-latin-500-normal.woff2 "$out/ibm-plex-mono-latin-500.woff2"

# One OFL text: each font's own copyright line (Fontsource's LICENSE files name
# every upstream file, so read the line from the font itself), then the licence.
python3 -I - "$out/instrument-sans-latin-wght.woff2" "$out/ibm-plex-mono-latin-400.woff2" \
  "$work/sans/package/LICENSE" "$out/OFL.txt" <<'PY'
import sys
from fontTools.ttLib import TTFont
sans, mono, licence, dest = sys.argv[1:5]
lines = [TTFont(f)["name"].getDebugName(0) for f in (sans, mono)]
body = open(licence).read().split("\n\n", 1)[1]
open(dest, "w").write("\n".join(lines) + "\n\n" + body)
PY
ls -l "$out"
