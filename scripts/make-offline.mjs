// Turns dist/ into dist-offline/: plain HTML files you can open straight from disk (file://),
// no web server needed. Inlines the CSS and rewrites site links to relative .../index.html paths.
// Usage: npm run build && node scripts/make-offline.mjs
import { cpSync, readdirSync, readFileSync, writeFileSync, rmSync, statSync } from "node:fs";
import { join, relative, dirname, posix } from "node:path";

const src = "dist", out = "dist-offline";
rmSync(out, { recursive: true, force: true });
cpSync(src, out, { recursive: true });

const inlined = new Set();
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
for (const file of walk(out).filter((f) => f.endsWith(".html"))) {
  const rel = relative(out, dirname(file)).split("\\").join("/");
  const up = rel ? rel.split("/").map(() => "..").join("/") + "/" : "./";
  let html = readFileSync(file, "utf8");
  html = html.replace(/<link rel="stylesheet" href="\/([^"]+)">/g, (_, p) => (inlined.add(p), `<style>${readFileSync(join(out, p), "utf8")}</style>`));
  html = html.replace(/(href|src)="\/([^"#?]*)([#?][^"]*)?"/g, (_, attr, p, rest = "") => {
    let target = p;
    if (!posix.extname(p)) target = (p ? p.replace(/\/?$/, "/") : "") + "index.html";
    return `${attr}="${up}${target}${rest}"`;
  });
  writeFileSync(file, html);
}
for (const p of inlined) rmSync(join(out, p), { force: true });
console.log(`Offline copy written to ${out}/ (open ${out}/index.html)`);
