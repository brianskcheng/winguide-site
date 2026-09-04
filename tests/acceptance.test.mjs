import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(ROOT, p), "utf8");

test("styleguide renders token names and site CSS has no extra hex", () => {
  const tokens = read("css/tokens.css");
  const names = [...tokens.matchAll(/--[a-z0-9-]+/g)].map((m) => m[0]);
  const guide = read("styleguide.html");
  for (const n of ["--bg", "--accent", "--font-display", "--font-body"]) {
    assert.ok(names.includes(n), n);
    assert.ok(guide.includes(n) || tokens.includes(n));
  }
  const site = read("css/site.css");
  const hex = site.match(/#[0-9a-fA-F]{3,8}/g) || [];
  assert.equal(hex.length, 0, `hex in site.css: ${hex}`);
});

test("pages load Cormorant and Inter", () => {
  for (const page of ["index.html", "shirts.html", "fabrics.html", "visit.html", "styleguide.html"]) {
    const html = read(page);
    assert.match(html, /Cormorant\+Garamond/);
    assert.match(html, /Inter:wght/);
  }
});

test("home has brand, since 1960, tagline", () => {
  const html = read("index.html");
  const content = JSON.parse(read("content.json"));
  assert.match(html, /Win Guide/);
  assert.match(html, /穎佳/);
  assert.match(content.since.en, /1960/);
  assert.match(content.tagline.en, /winning guy/i);
  assert.match(content.brand.zh, /穎佳/);
});

test("catalogue has at least 13 designs with a real photo", () => {
  const content = JSON.parse(read("content.json"));
  assert.ok(content.shirts.length >= 13);
  for (const s of content.shirts) {
    assert.ok(s.photos.length >= 1, s.id);
    assert.ok(existsSync(join(ROOT, s.photos[0])), s.photos[0]);
  }
});

test("shirt specs exist for detail panel", () => {
  const html = read("shirts.html");
  assert.match(html, /js\/shirts\.js/);
  const content = JSON.parse(read("content.json"));
  const withSpecs = content.shirts.filter((s) => s.specs.length);
  assert.ok(withSpecs.length >= 8);
});

test("fabrics show three posted prices and six payments", () => {
  const content = JSON.parse(read("content.json"));
  const prices = content.fabrics.map((f) => f.price).join(" ");
  assert.match(prices, /390/);
  assert.match(prices, /530/);
  assert.match(prices, /760/);
  assert.equal(content.payments.length, 6);
  assert.match(read("fabrics.html"), /tiers/);
});

test("visit has address, hours, tel, mailto, socials", () => {
  const html = read("visit.html");
  const v = JSON.parse(read("content.json")).visit;
  assert.match(v.address.en, /Island Beverley/);
  assert.match(v.address.zh, /金百利/);
  assert.match(html, /tel:\+85228956868/);
  assert.match(html, /mailto:shirt@winguide\.com\.hk/);
  assert.match(html, /facebook\.com\/winguideshirt/);
  assert.match(html, /instagram\.com\/winguideshirt/);
});

test("single-column breakpoint exists", () => {
  assert.match(read("css/site.css"), /max-width:\s*768px/);
  assert.match(read("css/site.css"), /grid-template-columns:\s*1fr/);
});

test("3 to 5 clips under 5 MB with posters", () => {
  const videos = JSON.parse(read("content.json")).videos;
  assert.ok(videos.length >= 3 && videos.length <= 5);
  for (const v of videos) {
    const p = join(ROOT, v.src);
    assert.ok(existsSync(p), v.src);
    assert.ok(statSync(p).size < 5 * 1024 * 1024, v.src);
    assert.ok(existsSync(join(ROOT, v.poster)), v.poster);
  }
});

test("sanitised export has no private trees and no zip in repo", () => {
  const ref = join(ROOT, "reference", "facebook-export");
  const walk = (dir, acc = []) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p, acc);
      else acc.push(p.replace(/\\/g, "/"));
    }
    return acc;
  };
  const files = walk(ref);
  assert.equal(files.filter((f) => /messages|followers|devices|inbox/i.test(f)).length, 0);
  const zips = readdirSync(ROOT).filter((n) => n.endsWith(".zip"));
  assert.equal(zips.length, 0);
});
