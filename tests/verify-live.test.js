// verify-live against a small server that misbehaves the ways the real one has.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";

const page = "<h1>Hello</h1>";
const files = { "/": page, "/manifest.txt": `${createHash("sha256").update(page).digest("hex")}  /index.html\n`, "/manifest.txt.sig": "signature" };

async function run(answer, wait = "0") {
  const dir = mkdtempSync(join(tmpdir(), "verify-live-"));
  for (const name of ["manifest.txt", "manifest.txt.sig"]) writeFileSync(join(dir, name), files[`/${name}`]);
  const server = createServer((req, res) => {
    const { status = 200, body = files[req.url] } = answer(req) ?? {};
    res.writeHead(status).end(body);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    return await new Promise((resolve) => {
      const args = ["scripts/verify-live.js", "--base", `http://127.0.0.1:${server.address().port}`, "--dir", dir, "--wait", wait];
      execFile(process.execPath, args, (error, stdout, stderr) => resolve({ code: error?.code ?? 0, out: stdout + stderr }));
    });
  } finally {
    server.close();
    rmSync(dir, { recursive: true });
  }
}

test("verify-live passes when everything matches", async () => {
  assert.equal((await run(() => {})).code, 0);
});

test("verify-live catches a script added only for browsers", async () => {
  const { code, out } = await run((req) => req.headers.accept === "text/html" && { body: `${page}<script src="https://static.cloudflareinsights.com/beacon.min.js"></script>` });
  assert.equal(code, 1);
  assert.match(out, /1 problem.*\n.*index\.html \(as a browser gets it\): Cloudflare is adding/);
});

test("verify-live waits for a new deploy to arrive", async () => {
  let asked = 0;
  const { code, out } = await run((req) => req.url === "/manifest.txt.sig" && ++asked < 3 && { status: 404, body: "" }, "4");
  assert.equal(code, 0, out);
  assert.equal(asked, 3);
});

test("verify-live still fails when a file never arrives", async () => {
  const { code, out } = await run((req) => req.url === "/manifest.txt.sig" && { status: 404, body: "" }, "1");
  assert.equal(code, 1);
  assert.match(out, /manifest\.txt\.sig: HTTP 404/);
});
