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

test("page is one bilingual landing page with sections in order", () => {
  const html = read("index.html");
  const at = ["top", "work", "why", "testimonials", "monograms", "how", "shop", "prices", "contact"].map((id) => html.indexOf(`id="${id}"`));
  at.forEach((n, i) => assert.ok(n > 0 && (i === 0 || n > at[i - 1]), `section ${i}`));
  const c = JSON.parse(read("content.json"));
  for (const s of [c.tagline, c.story, ...c.shirts.map((x) => x.name), ...c.why.map((x) => x.title), ...c.process.map((x) => x.title)]) {
    assert.ok(html.includes(s.en), s.en);
    assert.ok(html.includes(s.zh), s.zh);
  }
});

test("every local file the page names exists, and every in-page link lands", () => {
  const html = read("index.html");
  const files = new Set(html.match(/(?:assets|css|js)\/[\w./-]+\.\w+/g));
  assert.ok(files.size > 40);
  for (const f of files) assert.ok(existsSync(join(ROOT, f)), f);
  for (const [, id] of html.matchAll(/href="#([\w-]+)"/g)) assert.ok(html.includes(`id="${id}"`), id);
  const shirts = JSON.parse(html.match(/const SHIRTS=(.*);<\/script>/)[1]);
  for (const x of Object.values(shirts)) for (const [f] of x.p) assert.ok(existsSync(join(ROOT, `assets/photos/${f}-1440.webp`)), f);
});

test("contact details, prices and address are right", () => {
  const html = read("index.html");
  assert.match(html, /tel:\+85228956868/);
  assert.match(html, /mailto:shirt@winguide\.com\.hk\?subject=/);
  assert.match(html, /記利佐治街1號/);
  assert.doesNotMatch(html + read("content.json"), /紀利佐治街/);
  for (const p of ["HK$450+", "HK$600+", "HK$880+"]) assert.ok(html.includes(p), p);
  assert.doesNotMatch(html, /WhatsApp|wa\.me/i);
});

test("client video plays with sound and captions; theme and language are remembered", () => {
  const html = read("index.html");
  const js = read("js/page.js");
  assert.match(html, /<video controls playsinline/);
  assert.doesNotMatch(html, /<video[^>]*\smuted/);
  assert.match(html, /kind="captions" src="assets\/video\/raymond-wong\.en\.vtt"/);
  assert.match(js, /wg-theme-v3/);
  assert.match(js, /wg-lang/);
  assert.match(js, /prefers-reduced-motion/);
});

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

test("every bilingual string differs when it contains English words", () => {
  const content = JSON.parse(read("content.json"));
  const same = [];
  const walk = (n, path) => {
    if (!n || typeof n !== "object") return;
    if (Array.isArray(n)) return n.forEach((x, i) => walk(x, `${path}[${i}]`));
    if (typeof n.en === "string" && typeof n.zh === "string") {
      const allow = /Visa|Mastercard|JCB|Octopus|Thomas Mason|Albini|Alumo|S\.I\.C|WhatsApp|Facebook|Instagram/;
      if (n.en === n.zh && /[A-Za-z]{4,}/.test(n.en) && !allow.test(n.en)) same.push(`${path}: ${n.en}`);
    }
    for (const k of Object.keys(n)) walk(n[k], `${path}.${k}`);
  };
  walk(content, "root");
  assert.equal(same.length, 0, same.join("\n"));
});

test("Chinese copy has no leftover English slogans", () => {
  const content = JSON.parse(read("content.json"));
  const hits = [];
  const walk = (n, path) => {
    if (!n || typeof n !== "object") return;
    if (Array.isArray(n)) return n.forEach((x, i) => walk(x, `${path}[${i}]`));
    if (typeof n.zh === "string" && /winning guys?/i.test(n.zh)) hits.push(`${path}: ${n.zh}`);
    for (const k of Object.keys(n)) walk(n[k], `${path}.${k}`);
  };
  walk(content, "root");
  assert.equal(hits.length, 0, hits.join("\n"));
});

test("no emoji in content", () => {
  assert.equal(EMOJI.test(read("content.json")), false);
});

test("six case studies with unique photos and no empty specs", () => {
  const content = JSON.parse(read("content.json"));
  assert.equal(content.shirts.length, 6);
  const photoDir = join(ROOT, "assets/photos");
  for (const s of content.shirts) {
    assert.ok(s.photos.length >= 3 && s.photos.length <= 12, s.id);
    const srcs = s.photos.map((p) => p.src.replace(/\\/g, "/"));
    assert.equal(new Set(srcs).size, srcs.length, s.id);
    for (const p of s.photos) {
      assert.ok(existsSync(join(ROOT, p.src)), p.src);
      assert.ok(p.caption.en && p.caption.zh && p.caption.en !== p.caption.zh, p.src);
    }
    const disk = readdirSync(photoDir).filter((n) => n.startsWith(`${s.id}-`) && n.endsWith("-720.webp"));
    for (const name of disk) {
      assert.ok(srcs.includes(`assets/photos/${name}`), `${s.id} missing ${name}`);
    }
    for (const sp of s.specs) {
      assert.ok(sp.en && sp.zh, `${s.id} empty spec`);
    }
  }
});

test("case studies lead with a face, then keep embroidery details", () => {
  const content = JSON.parse(read("content.json"));
  for (const s of content.shirts) {
    const people = s.photos.filter((p) => p.kind === "person");
    assert.ok(people.length >= 1, s.id);
    assert.equal(s.photos[0].kind, "person", `${s.id} first photo is ${s.photos[0].kind}`);
    const firstDetail = s.photos.findIndex((p) => p.kind !== "person");
    if (firstDetail >= 0) {
      assert.ok(
        s.photos.slice(0, firstDetail).every((p) => p.kind === "person"),
        s.id
      );
      assert.ok(
        s.photos.slice(firstDetail).every((p) => p.kind !== "person"),
        `${s.id} face after detail`
      );
    }
    const caps = s.photos.map((p) => p.caption.en).join(" | ");
    assert.match(caps, /monogram|embroider/i, `${s.id} missing embroidery: ${caps}`);
  }
});

test("cover has four trios, why has four, process has photos", () => {
  const c = JSON.parse(read("content.json"));
  assert.equal(c.cover.sets.length, 4);
  for (const set of c.cover.sets) assert.equal(set.length, 3);
  assert.equal(c.why.length, 4);
  for (const w of c.why) assert.ok(w.photo?.src);
  for (const p of c.process) assert.ok(p.photo?.src);
  assert.deepEqual(
    c.process.map((p) => p.title.en),
    ["Measure", "Choose", "Fit", "Deliver"]
  );
  assert.equal(c.ui.howTitle.en, "Measure. Choose. Fit. Deliver.");
  assert.equal((c.monograms || []).length, 3);
  assert.equal((c.workshop || []).length, 1);
  assert.equal((c.storefront || []).length, 1);
});

test("why sells four reasons and value is not repeated downstream", () => {
  const c = JSON.parse(read("content.json"));
  assert.deepEqual(
    c.why.map((w) => w.title.en),
    [
      "Dress to impress",
      "Guaranteed fit, made for you",
      "Great value for money",
      "A factory still in Hong Kong",
    ]
  );
  assert.match(c.why[1].photo.caption.en, /embroider|monogram/i);
  const value = c.why[2].body.en;
  assert.match(value, /Three hundred-plus/);
  assert.match(value, /experienced tailors/);
  assert.match(value, /20 to 30 percent/);
  assert.doesNotMatch(value, /Thomas Mason|Albini|Alumo|S\.I\.C|HK\$/);
  const rest = JSON.stringify({
    story: c.story,
    shirts: c.shirts,
    process: c.process,
    mills: c.mills,
    fabrics: c.fabrics,
  });
  assert.doesNotMatch(rest, /20 to 30 percent/);
  assert.doesNotMatch(rest, /Job interview/);
  assert.doesNotMatch(c.story.en, /[Tt]hree hundred/);
  assert.match(c.shirts[0].hook.en, /Purple stripe/);
  assert.doesNotMatch(c.shirts[0].hook.en, /Competitive pricing|Sixty years/);
  assert.doesNotMatch(c.process[1].body.en, /[Tt]hree hundred/);
  assert.doesNotMatch(c.process[2].body.en, /monogram/i);
});

test("no duplicate src or caption among photos", () => {
  const content = JSON.parse(read("content.json"));
  const photos = walkPhotos(content);
  const shirtSrcs = new Set(content.shirts.flatMap((s) => s.photos.map((p) => p.src)));
  const srcs = photos.map((p) => p.src);
  const dupSrc = [...new Set(srcs.filter((s, i) => srcs.indexOf(s) !== i))];
  for (const src of dupSrc) {
    const cover = content.cover.sets.flat().some((p) => p.src === src);
    const shirt = shirtSrcs.has(src);
    const why = content.why.some((w) => w.photo?.src === src);
    assert.ok(shirt && (cover || why) && !(cover && why), `unexpected duplicate ${src}`);
  }
  const capBySrc = new Map();
  for (const p of photos) {
    if (!capBySrc.has(p.src)) capBySrc.set(p.src, p.caption.en);
    else assert.equal(capBySrc.get(p.src), p.caption.en, p.src);
  }
  const uniqueCaps = [...capBySrc.values()];
  const dupCap = uniqueCaps.filter((s, i) => uniqueCaps.indexOf(s) !== i);
  assert.equal(dupCap.length, 0, dupCap.join(" | "));
});

test("every photo has dimensions, lqip and webp derivatives", () => {
  const photos = walkPhotos(JSON.parse(read("content.json")));
    assert.ok(photos.length >= 20 && photos.length <= 90, `count ${photos.length}`);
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

test("photo payload stays under 10 MB", () => {
  const dir = join(ROOT, "assets/photos");
  let bytes = 0;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isFile() && name !== "manifest.json") bytes += statSync(p).size;
  }
  assert.ok(bytes < 10 * 1024 * 1024, `photos ${(bytes / 1024 / 1024).toFixed(1)} MB`);
});

test("how-it-works and monogram photos are unique files", () => {
  const c = JSON.parse(read("content.json"));
  const srcs = [...c.process.map((p) => p.photo.src), ...c.monograms.map((p) => p.src)];
  assert.equal(new Set(srcs).size, srcs.length);
  const hashes = srcs.map((s) => createHash("md5").update(readFileSync(join(ROOT, s))).digest("hex"));
  assert.equal(new Set(hashes).size, hashes.length, srcs.join(", "));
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
