import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(ROOT, p), "utf8");
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

test("tokens define light default and dark theme", () => {
  const tokens = read("css/tokens.css");
  assert.match(tokens, /--accent:\s*#8c6a3d/);
  assert.match(tokens, /\[data-theme="dark"\]/);
  assert.match(tokens, /--accent:\s*#c2a06a/);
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

test("catalogue has 13+ designs, photos with captions, no empty specs", () => {
  const content = JSON.parse(read("content.json"));
  assert.ok(content.shirts.length >= 13);
  let photos = 0;
  for (const s of content.shirts) {
    assert.ok(s.photos.length >= 1, s.id);
    for (const p of s.photos) {
      assert.ok(existsSync(join(ROOT, p.src)), p.src);
      assert.ok(p.caption.en && p.caption.zh && p.caption.en !== p.caption.zh, p.src);
      photos += 1;
    }
    for (const sp of s.specs) {
      assert.ok(sp.en && sp.zh, `${s.id} empty spec`);
    }
  }
  assert.ok(photos >= 70, `photos ${photos}`);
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

test("cover has four trios and why/process have photos", () => {
  const c = JSON.parse(read("content.json"));
  assert.equal(c.cover.sets.length, 4);
  for (const set of c.cover.sets) assert.equal(set.length, 3);
  assert.equal(c.why.length, 6);
  for (const w of c.why) assert.ok(w.photo?.src);
  for (const p of c.process) assert.ok(p.photo?.src);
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
