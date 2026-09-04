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
  const html = read("index.html");
  assert.match(content.since.en, /1960/);
  assert.match(content.since.zh, /一九六零/);
  assert.match(content.origin.en, /Hong Kong/i);
  assert.match(content.origin.zh, /香港製造/);
  assert.match(content.tagline.en, /winning guy/i);
  assert.match(content.tagline.zh, /度身訂造/);
  assert.notEqual(content.tagline.en, content.tagline.zh);
  assert.match(html, /id="since"/);
  assert.match(html, /id="origin"/);
  assert.match(html, /hero__lockup/);
  assert.match(read("css/site.css"), /\.hero__origin/);
  assert.match(read("js/home.js"), /data\.origin/);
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
  const photoDir = join(ROOT, "assets/photos");
  for (const s of content.shirts) {
    assert.ok(s.photos.length >= 3 && s.photos.length <= 8, s.id);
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

test("hours, one office number, WhatsApp, email", () => {
  const v = JSON.parse(read("content.json")).visit;
  const hours = JSON.parse(read("content.json")).hours;
  assert.match(hours.days.en, /10:00/);
  assert.match(hours.closed.en, /Sunday/);
  assert.match(v.office, /2895 6868/);
  assert.equal(v.office2, undefined);
  assert.equal(v.tel2, undefined);
  assert.equal(read("index.html").includes("office2"), false);
  assert.equal(read("js/home.js").includes("office2"), false);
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
    assert.ok(photos.length >= 20 && photos.length <= 70, `count ${photos.length}`);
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

test("image rules have no borders, cover fills even tiles, body photos not cropped", () => {
  const css = read("css/site.css");
  const frame = css.match(/\.cover__frame\s*\{[^}]+\}/)?.[0] || "";
  const frameImg = css.match(/\.cover__frame img\s*\{[^}]+\}/)?.[0] || "";
  const media = css.match(/\.media\s*\{[^}]+\}/)?.[0] || "";
  assert.equal((css.match(/img[^}]*border:/g) || []).length, 0);
  assert.match(css, /\.cover\s*\{[\s\S]*minmax\(0,\s*1fr\)/);
  assert.match(frame, /overflow:\s*hidden/);
  assert.match(frameImg, /object-fit:\s*cover/);
  assert.match(media, /object-fit:\s*contain/);
  assert.equal((css.match(/\.media\s*\{[^}]*object-fit:\s*cover/g) || []).length, 0);
  assert.match(read("js/cover.js"), /textContent = String\(i \+ 1\)/);
  assert.match(read("js/cover.js"), /dataset\.key/);
  assert.match(read("js/cover.js"), /\.decode/);
  assert.match(read("js/home.js"), /srcset/);
  assert.match(read("js/home.js"), /fetchpriority/);
  assert.ok(!existsSync(join(ROOT, "js/gallery.js")));
});

test("photo captions stay in content for alt text but are not rendered", () => {
  const home = read("js/home.js");
  const html = read("index.html");
  assert.equal(home.includes("figcaption"), false);
  assert.equal(html.includes("figcaption"), false);
  assert.equal(read("js/cover.js").includes("cover__caption"), true);
  assert.match(read("js/zoom/index.js"), /captionEl\.textContent = ""/);
  assert.match(html, /contact__visit/);
  assert.match(html, /contact__reach/);
  assert.equal(html.includes("id=\"clips\""), false);
  assert.equal(html.includes("label-film"), false);
  assert.match(home, /step__n/);
  assert.equal(JSON.parse(read("content.json")).ui.film, undefined);
});

test("enquire buttons are short labels with details and the map spans both columns", () => {
  const html = read("index.html");
  const css = read("css/site.css");
  const home = read("js/home.js");
  const cta = JSON.parse(read("content.json")).cta;
  assert.equal(cta.call.en, "Call");
  assert.equal(cta.whatsapp.en, "WhatsApp");
  assert.equal(cta.email.en, "Email");
  assert.match(html, /btn__label/);
  assert.match(html, /btn__meta/);
  assert.match(home, /office-label/);
  assert.match(home, /whatsapp-meta/);
  assert.match(home, /email-label/);
  assert.equal(home.includes("office.textContent"), false);
  const visit = html.indexOf("contact__visit");
  const reach = html.indexOf("contact__reach");
  const map = html.indexOf("id=\"map-embed\"");
  assert.ok(visit > 0 && reach > visit && map > reach, "map sits after visit and reach");
  const visitBlock = html.slice(visit, reach);
  assert.equal(visitBlock.includes("map-embed"), false);
  assert.match(css, /\.map[\s\S]*grid-column:\s*1\s*\/\s*-1/);
  assert.match(css, /\.map[\s\S]*min-height:\s*22rem/);
});

test("how-it-works and monogram photos are unique files", () => {
  const c = JSON.parse(read("content.json"));
  const srcs = [...c.process.map((p) => p.photo.src), ...c.monograms.map((p) => p.src)];
  assert.equal(new Set(srcs).size, srcs.length);
  const hashes = srcs.map((s) => createHash("md5").update(readFileSync(join(ROOT, s))).digest("hex"));
  assert.equal(new Set(hashes).size, hashes.length, srcs.join(", "));
});

test("clicking a photo opens that photo's 1440 file, not the thumbnail or a neighbour", async () => {
  const { hiRes } = await import("../js/zoom/index.js");
  const content = JSON.parse(read("content.json"));
  const cover = content.cover.sets.flat();
  const fulls = cover.map(hiRes);
  assert.equal(new Set(fulls).size, fulls.length, "cover zoom files must be unique");
  for (const p of cover) {
    const full = hiRes(p);
    assert.equal(full, p.src.replace("-720.webp", "-1440.webp"));
    assert.notEqual(full, p.src);
    assert.ok(!full.includes("-720."));
    assert.ok(existsSync(join(ROOT, full)), full);
  }
  const a = content.why[0].photo;
  const b = content.why[1].photo;
  assert.notEqual(hiRes(a), hiRes(b));
  assert.equal(hiRes(a), a.src.replace("-720.webp", "-1440.webp"));
  assert.match(read("js/zoom/index.js"), /removeAttribute\("srcset"\)/);
  assert.match(read("js/zoom/index.js"), /zoom__nav--prev/);
  assert.match(read("js/zoom/index.js"), /ArrowLeft/);
  assert.match(read("js/zoom/index.js"), /e\.target === dialog/);
  assert.match(read("js/cover.js"), /openZoom\(\{[\s\S]*photos: set/);
  assert.match(read("css/site.css"), /\.zoom::backdrop/);
  assert.match(read("css/site.css"), /\.zoom__sheet/);
  assert.match(read("css/site.css"), /object-fit:\s*contain/);
  assert.match(read("css/site.css"), /body:has\(\.zoom\[open\]\)/);
  assert.equal((read("css/site.css").match(/box-shadow/g) || []).length, 0);
  assert.match(read("content.json"), /"zoomClose"/);
  assert.match(read("content.json"), /"zoomPrev"/);
  assert.match(read("js/home.js"), /data-full/);
  assert.match(read("js/home.js"), /photos,/);
});

test("theme toggle, form mount, and back to top exist", () => {
  assert.match(read("index.html"), /id="theme"/);
  assert.match(read("index.html"), /id="form"/);
  assert.match(read("index.html"), /id="to-top"/);
  assert.match(read("js/theme.js"), /wg-theme/);
  assert.match(read("js/form.js"), /web3forms/);
  assert.match(read("js/home.js"), /back-to-top/);
  assert.match(read("css/site.css"), /max-width:\s*768px/);
  assert.match(read("css/site.css"), /\.to-top\.is-on/);
  assert.match(read("content.json"), /"toTop"/);
});

test("back to top stays hidden until the page is scrolled", async () => {
  const { isPastFold, SHOW_AFTER } = await import("../js/back-to-top/index.js");
  assert.equal(isPastFold(0), false);
  assert.equal(isPastFold(SHOW_AFTER), false);
  assert.equal(isPastFold(SHOW_AFTER + 1), true);
  assert.match(read("js/back-to-top/index.js"), /scrollTo/);
  assert.match(read("js/back-to-top/index.js"), /prefers-reduced-motion/);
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
