// Builds the offline app bundle (mobile/www) from the web source.
// The phone app ships these files inside the binary: it never loads the website,
// sends nothing anywhere and works with no connection.
//   - copies the web files listed in mobile/app.web.json
//   - swaps Google Fonts for bundled copies (@fontsource, SIL OFL), latin + latin-ext only
//   - adds a strict Content-Security-Policy: no network at all
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const here = path.dirname(new URL(import.meta.url).pathname);
const mobile = path.resolve(here, "..");
const cfg = JSON.parse(fs.readFileSync(path.join(mobile, "app.web.json"), "utf8"));
const src = path.resolve(mobile, cfg.source);
const out = path.join(mobile, "www");
const require = createRequire(path.join(mobile, "package.json"));

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, "fonts"), { recursive: true });
for (const f of cfg.files) fs.copyFileSync(path.join(src, f), path.join(out, f));

// Fonts: keep only the faces the app asks for, latin and latin-ext subsets.
let fontCss = "";
for (const { pkg, weights } of cfg.fonts) {
  for (const w of weights) {
    const cssPath = require.resolve(`${pkg}/${w}.css`);
    const css = fs.readFileSync(cssPath, "utf8");
    for (const block of css.split("@font-face").slice(1)) {
      const url = block.match(/url\(\.\/files\/([^)]+\.woff2)\)/);
      if (!url || !/-latin(-ext)?-\d/.test(url[1])) continue;
      fs.copyFileSync(path.join(path.dirname(cssPath), "files", url[1]), path.join(out, "fonts", url[1]));
      fontCss += "@font-face" + block.replace(/url\(\.\/files\//g, "url(fonts/").replace(/,\s*url\([^)]*\.woff\)\s*format\('woff'\)/g, "");
    }
  }
}
fs.writeFileSync(path.join(out, "fonts.css"), fontCss.trim() + "\n");

const csp = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'";
for (const f of cfg.files.filter((f) => f.endsWith(".html"))) {
  let html = fs.readFileSync(path.join(out, f), "utf8");
  html = html.replace(/\s*<link[^>]+fonts\.(googleapis|gstatic)\.com[^>]*>/g, "");
  html = html.replace(/<meta charset="utf-8">/i, `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${csp}">\n<link rel="stylesheet" href="fonts.css">`);
  // Site-root paths ("/styles.css?v=1", "/privacy") become file paths that work inside the app.
  html = html.replace(/\b(href|src)="\/([^"#?]*)(\?v=[\w-]+)?([^"]*)"/g, (m, attr, p, _v, rest) => {
    if (p === "") return `${attr}="index.html${rest}"`;
    if (!path.extname(p) && cfg.files.includes(p + ".html")) p += ".html";
    return `${attr}="${p}${rest}"`;
  });
  if (/\b(href|src)="\/[^/]/.test(html)) throw new Error("Site-root path left in " + f);
  if (/googleapis|gstatic/.test(html)) throw new Error("Google Fonts link left in " + f);
  if (!html.includes("Content-Security-Policy")) throw new Error("No CSP added to " + f);
  const name = f === cfg.entry ? "index.html" : f;
  fs.writeFileSync(path.join(out, name), html);
  if (name !== f) fs.rmSync(path.join(out, f));
}
for (const f of fs.readdirSync(out)) if (f === "vercel.json" || f === "robots.txt") fs.rmSync(path.join(out, f));
console.log(`www built: ${fs.readdirSync(out).length} entries, ${fs.readdirSync(path.join(out, "fonts")).length} font files`);
