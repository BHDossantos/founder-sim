// The app bundle must not reach the network: no remote scripts, styles, fonts or images,
// and a CSP on every page that forbids connections. Run after `npm run build:web`.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const www = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "www");
const files = fs.readdirSync(www).filter((f) => /\.(html|js|css)$/.test(f));

test("www exists and has an index.html", () => {
  assert.ok(fs.existsSync(path.join(www, "index.html")), "run npm run build:web first");
});

for (const f of files) {
  test(`${f} loads nothing from the network`, () => {
    const s = fs.readFileSync(path.join(www, f), "utf8");
    assert.doesNotMatch(s, /<(script|link|img|iframe)[^>]+(src|href)=["']https?:\/\//i);
    assert.doesNotMatch(s, /@import\s+url\(["']?https?:/i);
    assert.doesNotMatch(s, /url\(["']?https?:\/\//i);
    assert.doesNotMatch(s, /\bfetch\(|XMLHttpRequest|sendBeacon|new WebSocket/);
    if (f.endsWith(".html")) assert.match(s, /connect-src 'none'/);
  });
}
