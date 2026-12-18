// Store screenshots of the real app bundle (mobile/www), at every size the stores ask for.
// The phone app shows exactly these files, so a browser at the device's CSS size and pixel
// ratio renders what the phone renders (minus the status bar, which both stores accept).
// Usage: node store/screenshots/capture.mjs <wwwDir> <outDir>
import { chromium } from "playwright";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const [wwwArg, out] = process.argv.slice(2);
const www = path.resolve(wwwArg);
const shots = JSON.parse(fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), "shots.json"), "utf8"));
const sizes = {
  "ios-6.9": { width: 440, height: 956, scale: 3 },
  "ios-6.5": { width: 428, height: 926, scale: 3 },
  "ipad-13": { width: 1032, height: 1376, scale: 2 },
  "play-phone": { width: 360, height: 640, scale: 3 },
};
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".png": "image/png", ".svg": "image/svg+xml" };
const server = http.createServer((req, res) => {
  const p = path.join(www, decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/$/, "/index.html"));
  if (!p.startsWith(path.resolve(www)) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": types[path.extname(p)] || "application/octet-stream" });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch();
const report = [];
for (const [set, s] of Object.entries(sizes)) {
  fs.mkdirSync(path.join(out, set), { recursive: true });
  for (const shot of shots) {
    const ctx = await browser.newContext({ viewport: { width: s.width, height: s.height }, deviceScaleFactor: s.scale, isMobile: set !== "ipad-13", hasTouch: true, locale: shot.locale || "en-US", reducedMotion: "reduce" });
    const page = await ctx.newPage();
    const external = [];
    page.on("request", (r) => { if (!r.url().startsWith(base) && !r.url().startsWith("data:")) external.push(r.url()); });
    if (shot.storage) await page.addInitScript((st) => { for (const [k, v] of Object.entries(st)) localStorage.setItem(k, v); }, shot.storage);
    const resp = await page.goto(base + "/" + (shot.page || "index.html"), { waitUntil: "networkidle" });
    if (!resp || !resp.ok()) throw new Error(`${shot.name}: page did not load (${resp && resp.status()})`);
    for (const a of shot.actions || []) {
      if (a.click) await page.click(a.click);
      if (a.open) await page.$eval(a.open, (el) => { el.open = true; });
      if (a.scroll) await page.$eval(a.scroll, (el) => {
        // Jump (no smooth scroll), then move down past any sticky header so it doesn't cover the section title.
        document.documentElement.style.scrollBehavior = "auto";
        el.scrollIntoView({ block: "start", behavior: "instant" });
        const bar = [...document.querySelectorAll("body *")].find((n) => {
          const cs = getComputedStyle(n); const r = n.getBoundingClientRect();
          return (cs.position === "sticky" || cs.position === "fixed") && r.top <= 1 && r.height > 0 && r.height < 160 && r.width > innerWidth * 0.8;
        });
        if (bar) window.scrollBy({ top: -(bar.getBoundingClientRect().height + 12), behavior: "instant" });
      });
      if (a.scrollBy) await page.evaluate((y) => window.scrollBy({ top: y, behavior: "instant" }), a.scrollBy);
      if (a.wait) await page.waitForTimeout(a.wait);
    }
    await page.waitForTimeout(800);
    const file = path.join(out, set, `${shot.name}.png`);
    await page.screenshot({ path: file });
    report.push({ set, shot: shot.name, external });
    if (external.length) throw new Error(`${shot.name} made network requests: ${external.join(", ")}`);
    await ctx.close();
  }
}
await browser.close();
server.close();
fs.writeFileSync(path.join(out, "report.json"), JSON.stringify(report, null, 1));
console.log(`captured ${report.length} screenshots`);
