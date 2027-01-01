// A local server that answers the way Cloudflare Pages does, so a dry run and the
// tests see the same redirects, headers and 404 page as the live site.
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";

const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".xml": "application/xml; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".sig": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".pdf": "application/pdf",
};

const lines = (file) => (existsSync(file) ? readFileSync(file, "utf8").split("\n").filter((l) => l.trim()) : []);
const matches = (rule, path) => (rule.endsWith("*") ? path.startsWith(rule.slice(0, -1)) : rule === path);

export function startPagesServer(dir) {
  const redirects = lines(join(dir, "_redirects")).map((l) => l.split(/\s+/));
  const headers = [];
  for (const l of lines(join(dir, "_headers"))) {
    if (!/^\s/.test(l)) headers.push([l.trim(), []]);
    else headers.at(-1)[1].push(l.trim().split(/:\s*(.*)/s).slice(0, 2));
  }
  const isFile = (rel) => existsSync(join(dir, rel)) && statSync(join(dir, rel)).isFile();

  const server = createServer((req, res) => {
    const raw = decodeURIComponent(new URL(req.url, "http://x").pathname);
    const path = normalize(raw);
    const send = (rel, status = 200) => {
      const extra = headers.filter(([rule]) => matches(rule, path)).flatMap(([, h]) => h);
      res.writeHead(status, { "content-type": TYPES[extname(rel)] ?? "application/octet-stream", ...Object.fromEntries(extra) });
      res.end(readFileSync(join(dir, rel)));
    };
    const redirect = (to, status = 308) => { res.writeHead(status, { location: to }); res.end(); };

    if (raw.includes("..")) return send("404.html", 404);
    const rule = redirects.find(([from]) => matches(from, path));
    if (rule) return redirect(rule[1], Number(rule[2]));
    if (path.endsWith("/index.html")) return redirect(path.slice(0, -"index.html".length));
    if (path.endsWith(".html")) return redirect(path.slice(0, -".html".length));
    if (path.endsWith("/")) return isFile(`${path}index.html`) ? send(`${path}index.html`) : send("404.html", 404);
    if (isFile(path)) return send(path);
    if (isFile(`${path}.html`)) return send(`${path}.html`);
    if (isFile(`${path}/index.html`)) return redirect(`${path}/`);
    return send("404.html", 404);
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve({
      url: `http://127.0.0.1:${server.address().port}`,
      close: () => new Promise((done) => server.close(done)),
    }));
  });
}
