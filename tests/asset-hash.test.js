// The content hash on stylesheet and script URLs (assetUrl in eleventy.config.js):
// the same bytes give the same URL, so builds stay deterministic, and an edited
// file gives a new URL, so a deploy is never masked by a browser's cached copy.
import { test } from "node:test";
import assert from "node:assert/strict";
import { appendFileSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { build, scratchRepo, tempDir } from "./helpers.js";

const cssUrl = (out) => readFileSync(join(out, "index.html"), "utf8")
  .match(/href="(\/assets\/css\/site\.css\?v=[0-9a-f]{10})"/)[1];

test("editing the stylesheet changes its URL, and rebuilding without an edit does not", () => {
  const repo = scratchRepo();
  const [first, second, edited] = [tempDir(), tempDir(), tempDir()];
  try {
    build(first, { cwd: repo });
    build(second, { cwd: repo });
    assert.equal(cssUrl(first), cssUrl(second), "same bytes, same URL");
    appendFileSync(join(repo, "src/assets/css/site.css"), "\n/* edited */\n");
    build(edited, { cwd: repo });
    assert.notEqual(cssUrl(edited), cssUrl(first), "new bytes, new URL");
  } finally {
    for (const dir of [repo, first, second, edited]) rmSync(dir, { recursive: true, force: true });
  }
});
