// verify-live — fetches every manifest path from the live site and compares the
// decoded body's SHA-256 to the manifest. Also checks
// that the live manifest.txt and manifest.txt.sig match the local ones.
//
// Pages are also fetched the way a browser asks for them, because Cloudflare can add a script
// to those and leave everything else alone. A new deploy takes a moment to reach every server,
// so anything that fails is tried again for a while before it counts.
//
//   node scripts/verify-live.js                 against https://mdoyle.dev
//   node scripts/verify-live.js --base URL      against another origin
//   node scripts/verify-live.js --local dist   against a local Pages-like server (dry run)
//   --dir DIR                                   the built site (default dist)
//   --wait SECONDS                              how long to keep trying (default 120, or 0 with --local)
//
// /x/index.html is fetched as /x/ and /index.html as /; redirects are followed.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startPagesServer } from "./lib/pages-server.js";

const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const localDir = option("--local");
const dir = localDir ?? option("--dir") ?? "dist";
const wait = Number(option("--wait") ?? (localDir ? 0 : 120)) * 1000;

let base = option("--base") ?? "https://mdoyle.dev";
let server;
if (localDir) {
  server = await startPagesServer(localDir);
  base = server.url;
}

const manifest = readFileSync(join(dir, "manifest.txt"), "utf8").split("\n")
  .filter((line) => line && !line.startsWith("#"))
  .map((line) => { const [hash, path] = line.split("  "); return { hash, path }; });

const urlFor = (path) => path.replace(/(^|\/)index\.html$/, "$1");
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

async function fetchBytes(path, accept) {
  const res = await fetch(base + path, { redirect: "follow", headers: { accept } });
  return { status: res.status, bytes: Buffer.from(await res.arrayBuffer()) };
}

/** What's wrong with one file, or nothing. */
async function check({ hash, path, accept = "*/*" }) {
  const name = accept === "*/*" ? path : `${path} (as a browser gets it)`;
  try {
    const { status, bytes } = await fetchBytes(urlFor(path), accept);
    // Pages may answer the 404 page itself with status 404; its bytes still count.
    if (status !== 200 && !(path === "/404.html" && status === 404)) return `${name}: HTTP ${status}`;
    if (sha256(bytes) === hash) return undefined;
    return bytes.includes("cloudflareinsights.com")
      ? `${name}: Cloudflare is adding its Web Analytics script; turn off automatic setup`
      : `${name}: differs from the signed copy`;
  } catch (error) {
    return `${name}: ${error.cause?.code ?? error.message}`;
  }
}

/** Checks a few files at a time, and returns the ones that failed. */
async function checkAll(files) {
  const queue = [...files];
  const failed = [];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let file = queue.shift(); file; file = queue.shift()) {
      const problem = await check(file);
      if (problem) failed.push({ ...file, problem });
    }
  }));
  return failed;
}

const signed = ["/manifest.txt", "/manifest.txt.sig"].map((path) => ({ path, hash: sha256(readFileSync(join(dir, path))) }));
const pages = manifest.filter(({ path }) => path.endsWith(".html")).map((file) => ({ ...file, accept: "text/html" }));

const deadline = Date.now() + wait;
let failed = await checkAll([...manifest, ...pages, ...signed]);
while (failed.length && Date.now() < deadline) {
  console.log(`verify-live: ${failed.length} not matching yet, trying again`);
  await new Promise((resolve) => setTimeout(resolve, Math.min(8000, wait / 4)));
  failed = await checkAll(failed);
}
const problems = failed.map(({ problem }) => problem);

await server?.close();

if (problems.length) {
  console.error(`verify-live: ${problems.length} problem(s) at ${base}`);
  for (const p of problems.sort()) console.error(`  ${p}`);
  process.exit(1);
}
console.log(`verify-live: ${manifest.length} files and the signed manifest match at ${base}`);
