import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(ROOT, p), "utf8");
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

function walkPhotos(node, acc = []) {
  if (!node || typeof node !== "object") return acc;
  if (Array.isArray(node)) {
    for (const x of node) walkPhotos(x, acc);
    return acc;
  }
  if (typeof node.src === "string" && /assets\/photos\//.test(node.src) && node.caption) acc.push(node);
  for (const v of Object.values(node)) walkPhotos(v, acc);
  return acc;
}

test("tokens define light default and dark theme", () => {
  const tokens = read("css/tokens.css");
  assert.match(tokens, /--accent:\s*#8c6a3d/);
  assert.match(tokens, /\[data-theme="dark"\]/);
  assert.match(tokens, /--accent:\s*#c2a06a/);
  assert.match(tokens, /clamp\(2rem/);
  assert.match(tokens, /--max-width:\s*1140px/);
  assert.match(tokens, /--img-max-h/);
  const hex = read("css/site.css").match(/#[0-9a-fA-F]{3,8}/g) || [];
  assert.equal(hex.length, 0, `hex in site.css: ${hex}`);
});

test("pages load Cormorant and Inter", () => {
  for (const page of ["index.html", "styleguide.html"]) {
    const html = read(page);
    assert.match(html, /Cormorant\+Garamond/);
    assert.match(html, /Inter:wght/);
  }
});

test("single landing page with the agreed section order", () => {
  const html = read("index.html");
  assert.match(html, /id="hero"/);
  assert.match(html, /id="cover"/);
  assert.match(html, /id="why"/);
  assert.match(html, /id="work"/);
  assert.match(html, /id="testimonials"/);
  assert.match(html, /id="how"/);
  assert.match(html, /id="contact"/);
  assert.ok(!existsSync(join(ROOT, "shirts.html")));
  assert.ok(!existsSync(join(ROOT, "fabrics.html")));
  assert.ok(!existsSync(join(ROOT, "visit.html")));
  const order = ["hero", "cover", "why", "work", "testimonials", "how", "contact"]
    .map((id) => html.indexOf(`id="${id}"`));
  for (let i = 1; i < order.length; i += 1) assert.ok(order[i] > order[i - 1], "section order");
});

test("hero says since 1960 and tagline is bilingual", () => {
  const content = JSON.parse(read("content.json"));
  assert.match(content.since.en, /1960/);
  assert.match(content.since.zh, /一九六零/);
  assert.match(content.tagline.en, /winning guy/i);
  assert.match(content.tagline.zh, /度身訂造/);
  assert.notEqual(content.tagline.en, content.tagline.zh);
});

test("every bilingual string differs when it contains English words", () => {
  const content = JSON.parse(read("content.json"));
  const same = [];
  const walk = (n, path) => {
    if (!n || typeof n !== "object") return;
    if (Array.isArray(n)) return n.forEach((x, i) => walk(x, `${path}[${i}]`));
    if (typeof n.en === "string" && typeof n.zh === "string") {
      const allow = /Visa|Mastercard|JCB|Octopus|Thomas Mason|Albini|Alumo|S\.I\.C|WhatsApp/;
      if (n.en === n.zh && /[A-Za-z]{4,}/.test(n.en) && !allow.test(n.en)) same.push(`${path}: ${n.en}`);
    }
    for (const k of Object.keys(n)) walk(n[k], `${path}.${k}`);
  };
  walk(content, "root");
  assert.equal(same.length, 0, same.join("\n"));
});

test("no emoji in content", () => {
  assert.equal(EMOJI.test(read("content.json")), false);
});

test("six case studies with unique photos and no empty specs", () => {
  const content = JSON.parse(read("content.json"));
  assert.equal(content.shirts.length, 6);
  for (const s of content.shirts) {
    assert.ok(s.photos.length >= 1 && s.photos.length <= 3, s.id);
    for (const p of s.photos) {
      assert.ok(existsSync(join(ROOT, p.src)), p.src);
      assert.ok(p.caption.en && p.caption.zh && p.caption.en !== p.caption.zh, p.src);
    }
    for (const sp of s.specs) {
      assert.ok(sp.en && sp.zh, `${s.id} empty spec`);
    }
  }
});

test("hours, both office numbers, WhatsApp, email", () => {
  const v = JSON.parse(read("content.json")).visit;
  const hours = JSON.parse(read("content.json")).hours;
  assert.match(hours.days.en, /10:00/);
  assert.match(hours.closed.en, /Sunday/);
  assert.match(v.office, /2895 6868/);
  assert.match(v.office2, /2576 8492/);
  assert.match(v.whatsapp, /6050 7456/);
  assert.equal(v.email, "shirt@winguide.com.hk");
  assert.match(v.address.en, /Island Beverley/);
  assert.match(v.address.zh, /金百利/);
  const html = read("index.html");
  assert.match(html, /tel:\+85228956868/);
  assert.match(html, /mailto:shirt@winguide\.com\.hk/);
  assert.match(html, /application\/ld\+json|ldjson/);
});

test("three unique clips under 5 MB with posters", () => {
  const videos = JSON.parse(read("content.json")).videos;
  assert.equal(videos.length, 3);
  const hashes = new Set();
  for (const v of videos) {
    const p = join(ROOT, v.src);
    assert.ok(existsSync(p), v.src);
    assert.ok(statSync(p).size < 5 * 1024 * 1024, v.src);
    assert.ok(existsSync(join(ROOT, v.poster)), v.poster);
    hashes.add(createHash("md5").update(readFileSync(p)).digest("hex"));
  }
  assert.equal(hashes.size, 3);
  assert.ok(!existsSync(join(ROOT, "assets/video/clip-1.mp4")));
});

test("cover has four trios, why has four, process has photos", () => {
  const c = JSON.parse(read("content.json"));
  assert.equal(c.cover.sets.length, 4);
  for (const set of c.cover.sets) assert.equal(set.length, 3);
  assert.equal(c.why.length, 4);
  for (const w of c.why) assert.ok(w.photo?.src);
  for (const p of c.process) assert.ok(p.photo?.src);
  assert.equal((c.monograms || []).length, 3);
  assert.equal((c.workshop || []).length, 1);
  assert.equal((c.storefront || []).length, 1);
});

test("no duplicate src or caption among photos", () => {
  const photos = walkPhotos(JSON.parse(read("content.json")));
  const srcs = photos.map((p) => p.src);
  const caps = photos.map((p) => p.caption.en);
  const dupSrc = srcs.filter((s, i) => srcs.indexOf(s) !== i);
  const dupCap = caps.filter((s, i) => caps.indexOf(s) !== i);
  assert.equal(dupSrc.length, 0, dupSrc.join(", "));
  assert.equal(dupCap.length, 0, dupCap.join(" | "));
});

test("every photo has dimensions, lqip and webp derivatives", () => {
  const photos = walkPhotos(JSON.parse(read("content.json")));
    assert.ok(photos.length >= 20 && photos.length <= 50, `count ${photos.length}`);
  for (const p of photos) {
    assert.ok(p.w > 0 && p.h > 0, p.src);
    assert.ok(p.lqip && p.lqip.startsWith("data:image/webp"), p.src);
    assert.ok(p.srcset && p.srcset.includes("720w") && p.srcset.includes("1440w"), p.src);
    assert.match(p.src, /\.webp$/);
    for (const part of p.srcset.split(",")) {
      const file = part.trim().split(/\s+/)[0];
      assert.ok(existsSync(join(ROOT, file)), file);
    }
  }
});

test("photo payload stays under 6 MB", () => {
  const dir = join(ROOT, "assets/photos");
  let bytes = 0;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isFile() && name !== "manifest.json") bytes += statSync(p).size;
  }
  assert.ok(bytes < 6 * 1024 * 1024, `photos ${(bytes / 1024 / 1024).toFixed(1)} MB`);
});

test("image rules have no borders and cover tabs are numbered", () => {
  const css = read("css/site.css");
  assert.equal((css.match(/img[^}]*border:/g) || []).length, 0);
  assert.match(css, /\.media/);
  assert.match(read("js/cover.js"), /textContent = String\(i \+ 1\)/);
  assert.match(read("js/home.js"), /srcset/);
  assert.match(read("js/home.js"), /fetchpriority/);
  assert.ok(!existsSync(join(ROOT, "js/gallery.js")));
});

test("theme toggle and form mount exist", () => {
  assert.match(read("index.html"), /id="theme"/);
  assert.match(read("index.html"), /id="form"/);
  assert.match(read("js/theme.js"), /wg-theme/);
  assert.match(read("js/form.js"), /web3forms/);
  assert.match(read("css/site.css"), /max-width:\s*768px/);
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
  assert.equal(readdirSync(ROOT).filter((n) => n.endsWith(".zip")).length, 0);
});
