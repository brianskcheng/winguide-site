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
  assert.match(html, /id="monograms"/);
  assert.match(html, /id="how"/);
  assert.match(html, /id="shop"/);
  assert.match(html, /id="prices"/);
  assert.match(html, /id="contact"/);
  assert.ok(!existsSync(join(ROOT, "shirts.html")));
  assert.ok(!existsSync(join(ROOT, "fabrics.html")));
  assert.ok(!existsSync(join(ROOT, "visit.html")));
  const order = ["hero", "cover", "why", "work", "testimonials", "monograms", "how", "shop", "prices", "contact"]
    .map((id) => html.indexOf(`id="${id}"`));
  for (let i = 1; i < order.length; i += 1) assert.ok(order[i] > order[i - 1], "section order");
});

test("clients, monograms, how it works and the shop are separate sections", () => {
  const html = read("index.html");
  const c = JSON.parse(read("content.json"));
  const home = read("js/home.js");
  const closeAfter = (id) => {
    const start = html.indexOf(`id="${id}"`);
    assert.ok(start > 0, id);
    const end = html.indexOf("</section>", start);
    assert.ok(end > start, id);
    return { start, end };
  };
  const tes = closeAfter("testimonials");
  const mono = closeAfter("monograms");
  const how = closeAfter("how");
  const shop = closeAfter("shop");
  assert.ok(mono.start > tes.end, "monograms after clients");
  assert.ok(how.start > mono.end, "how after monograms");
  assert.ok(shop.start > how.end, "shop after how");
  assert.match(html, /<section class="section section--alt" id="testimonials">/);
  assert.match(html, /<section class="section wrap" id="monograms">/);
  assert.match(html, /<section class="section section--alt" id="how">/);
  assert.match(html, /<section class="section wrap" id="shop">/);
  assert.equal(c.ui.monoTitle.en, "Thirty embroidery patterns");
  assert.equal(c.ui.monoTitle.zh, "三十款刺繡圖案");
  assert.equal(c.ui.shopTitle.en, "Hong Kong factory and storefront");
  assert.equal(c.ui.shopTitle.zh, "香港工場與舖面");
  assert.match(home, /title-mono/);
  assert.match(home, /title-shop/);
  assert.match(home, /mono-band/);
});

test("hero says since 1960 and tagline is bilingual", () => {
  const content = JSON.parse(read("content.json"));
  const html = read("index.html");
  assert.match(content.since.en, /1960/);
  assert.match(content.since.zh, /一九六零/);
  assert.match(content.origin.en, /Hong Kong/i);
  assert.match(content.origin.zh, /香港製造/);
  assert.match(content.tagline.en, /winning guy/i);
  assert.match(content.tagline.zh, /六十年香港製造/);
  assert.match(content.tagline.zh, /一着，就啱身/);
  assert.match(content.tagline.zh, /\n/);
  assert.doesNotMatch(content.tagline.zh, /。/);
  assert.match(content.story.en, /Visit us and get measured now/);
  assert.match(content.story.zh, /銅鑼灣度身訂造恤衫，\s*上來量身便成/);
  assert.match(content.story.zh, /\n/);
  assert.doesNotMatch(content.story.zh, /。/);
  assert.notEqual(content.tagline.en, content.tagline.zh);
  assert.match(html, /id="since"/);
  assert.match(html, /id="origin"/);
  assert.match(html, /hero__lockup/);
  assert.match(read("css/site.css"), /\.hero__origin/);
  assert.match(read("js/home.js"), /data\.origin/);
});

test("Traditional Chinese uses looser leading than English", () => {
  const tokens = read("css/tokens.css");
  const css = read("css/site.css");
  assert.match(tokens, /html\[lang="zh-Hant"\]/);
  assert.match(tokens, /--leading-tight:\s*1\.6/);
  assert.match(tokens, /--leading-body:\s*1\.85/);
  assert.match(css, /html\[lang="zh-Hant"\] \.hero__lockup/);
  assert.match(css, /\.lede[\s\S]*white-space:\s*pre-line/);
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

test("case studies do not repeat the section label and sit further apart", () => {
  const home = read("js/home.js");
  const css = read("css/site.css");
  const html = read("index.html");
  const start = home.indexOf('const work = document.getElementById("work-list")');
  const workBlock = home.slice(start, home.indexOf("bindThumbs(lang);", start));
  assert.match(html, /id="label-work"/);
  assert.doesNotMatch(workBlock, /class="label"/);
  assert.match(workBlock, /<h3>/);
  const list = css.match(/\.work-list\s*\{[^}]+\}/)?.[0] || "";
  assert.match(list, /gap:\s*var\(--space-2xl\)/);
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

test("hours, one office number, email", () => {
  const v = JSON.parse(read("content.json")).visit;
  const hours = JSON.parse(read("content.json")).hours;
  assert.match(hours.days.en, /10:00/);
  assert.match(hours.closed.en, /Sunday/);
  assert.match(v.office, /2895 6868/);
  assert.equal(v.office2, undefined);
  assert.equal(v.tel2, undefined);
  assert.equal(v.whatsapp, undefined);
  assert.equal(v.whatsappTel, undefined);
  assert.equal(read("index.html").includes("office2"), false);
  assert.equal(read("js/home.js").includes("office2"), false);
  assert.equal(v.email, "shirt@winguide.com.hk");
  assert.match(v.address.en, /Island Beverley/);
  assert.match(v.address.zh, /金百利/);
  const html = read("index.html");
  const home = read("js/home.js");
  assert.match(html, /tel:\+85228956868/);
  assert.match(html, /mailto:shirt@winguide\.com\.hk\?subject=/);
  assert.match(html, /Shirt%20enquiry/);
  assert.match(html, /application\/ld\+json|ldjson/);
  assert.doesNotMatch(html, /WhatsApp|whatsapp|wa\.me|6050 7456/);
  assert.doesNotMatch(home, /WhatsApp|whatsapp|wa\.me|6050/);
  assert.doesNotMatch(read("content.json"), /WhatsApp|whatsapp|6050 7456/);
});

test("three unique clips with posters; client video keeps audio", () => {
  const videos = JSON.parse(read("content.json")).videos;
  assert.equal(videos.length, 3);
  const hashes = new Set();
  for (const v of videos) {
    const p = join(ROOT, v.src);
    assert.ok(existsSync(p), v.src);
    const client = /raymond-wong\.mp4$/.test(v.src);
    const cap = client ? 8 : 5;
    assert.ok(statSync(p).size < cap * 1024 * 1024, v.src);
    assert.ok(existsSync(join(ROOT, v.poster)), v.poster);
    const buf = readFileSync(p);
    hashes.add(createHash("md5").update(buf).digest("hex"));
    if (client) assert.ok(buf.includes(Buffer.from("mp4a")), "client video has an audio track");
  }
  assert.equal(hashes.size, 3);
  assert.ok(!existsSync(join(ROOT, "assets/video/clip-1.mp4")));
  const home = read("js/home.js");
  assert.match(home, /<video controls playsinline/);
  assert.doesNotMatch(home, /<video[^>]*\smuted/);
});

test("client video has English captions", () => {
  const c = JSON.parse(read("content.json"));
  const vttPath = c.testimonial.captionsEn;
  assert.equal(vttPath, "assets/video/raymond-wong.en.vtt");
  assert.ok(existsSync(join(ROOT, vttPath)));
  const vtt = read(vttPath);
  assert.match(vtt, /^WEBVTT/m);
  assert.match(vtt, /00:00:00\.500 --> 00:00:02\.420/);
  assert.match(vtt, /My name is Raymond/);
  assert.match(vtt, /Win Guide/);
  assert.match(vtt, /16 years/);
  assert.equal(EMOJI.test(vtt), false);
  const home = read("js/home.js");
  assert.match(home, /kind="captions"/);
  assert.match(home, /srclang="en"/);
  assert.match(home, /captionsEn/);
  assert.match(home, /textTracks/);
  assert.match(home, /mode = "showing"/);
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

test("first cover trio is preloaded so all three tiles show on first load", () => {
  const html = read("index.html");
  const cover = read("js/cover.js");
  const first = JSON.parse(read("content.json")).cover.sets[0];
  assert.equal(first.length, 3);
  for (const p of first) {
    assert.match(html, new RegExp(`rel="preload"[^>]*href="${p.src.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`));
  }
  assert.match(cover, /export function preloadCover/);
  assert.match(cover, /img\.loading = "eager"/);
  assert.doesNotMatch(cover, /index === 0 && i === 0/);
  assert.match(read("js/home.js"), /preloadCover\(data\.cover\.sets\)/);
});

test("image rules have no borders, and photos fill even frames", () => {
  const css = read("css/site.css");
  const frame = css.match(/\.cover__frame\s*\{[^}]+\}/)?.[0] || "";
  const frameImg = css.match(/\.cover__frame img\s*\{[^}]+\}/)?.[0] || "";
  const media = css.match(/\.media\s*\{[^}]+\}/)?.[0] || "";
  assert.equal((css.match(/img[^}]*border:/g) || []).length, 0);
  assert.match(css, /\.cover\s*\{[\s\S]*minmax\(0,\s*1fr\)/);
  assert.match(frame, /overflow:\s*hidden/);
  assert.match(frameImg, /object-fit:\s*cover/);
  assert.match(media, /object-fit:\s*contain/);
  assert.match(media, /clip-path:\s*inset\(2px\)/);
  assert.doesNotMatch(media, /object-fit:\s*cover/);
  const workFigure = css.match(/\.work__frame figure\s*\{[^}]+\}/)?.[0] || "";
  const workMedia = css.match(/\.work__frame \.media\s*\{[^}]+\}/)?.[0] || "";
  const workFrame = css.match(/\.work__frame\s*\{[^}]+\}/)?.[0] || "";
  assert.match(workFrame, /height:\s*var\(--img-max-h\)/);
  assert.match(workFigure, /height:\s*100%/);
  assert.match(workFigure, /overflow:\s*hidden/);
  assert.match(workMedia, /position:\s*absolute/);
  assert.match(workMedia, /object-fit:\s*contain/);
  assert.match(read("js/home.js"), /chevronSvg\("prev"\)/);
  assert.match(read("js/cover.js"), /paintChevron\(prev/);
  assert.match(read("js/zoom/index.js"), /paintChevron\(prevBtn/);
  assert.match(css, /\.btn\.work__nav[\s\S]*padding:\s*0/);
  assert.match(read("js/chevron/index.js"), /stroke-width="2/);
  const thumbImg = css.match(/\.thumbs img\s*\{[^}]+\}/)?.[0] || "";
  assert.match(thumbImg, /aspect-ratio:\s*1/);
  assert.match(thumbImg, /object-fit:\s*cover/);
  const shopMedia = css.match(/\.band:not\(\.band--mono\) \.media\s*\{[^}]+\}/)?.[0] || "";
  assert.match(shopMedia, /aspect-ratio:\s*3\s*\/\s*2/);
  assert.match(shopMedia, /object-fit:\s*cover/);
  assert.doesNotMatch(css, /\.why__item \.media\s*\{[^}]*object-fit:\s*cover/);
  const stepMedia = css.match(/\.steps \.media, \.step \.media\s*\{[^}]+\}/)?.[0] || "";
  assert.match(stepMedia, /object-fit:\s*cover/);
  assert.match(read("js/cover.js"), /textContent = String\(i \+ 1\)/);
  assert.match(read("js/cover.js"), /dataset\.key/);
  assert.match(read("js/cover.js"), /\.decode/);
  assert.match(read("js/home.js"), /srcset/);
  assert.match(read("js/home.js"), /fetchpriority/);
  assert.ok(!existsSync(join(ROOT, "js/gallery.js")));
});

test("shop photos are labelled factory and storefront; other photos stay uncaptioned", () => {
  const home = read("js/home.js");
  const html = read("index.html");
  const c = JSON.parse(read("content.json"));
  assert.equal(c.ui.workshop.en, "Hong Kong factory");
  assert.equal(c.ui.storefront.en, "Hong Kong storefront");
  assert.equal(c.ui.workshop.zh, "香港工場");
  assert.equal(c.ui.storefront.zh, "香港舖面");
  assert.match(home, /figcaption class="caption"/);
  assert.match(home, /shopLabel\[p\.kind\]/);
  assert.equal(html.includes("figcaption"), false);
  assert.equal(read("js/cover.js").includes("cover__caption"), true);
  assert.match(read("js/zoom/index.js"), /captionEl\.textContent = ""/);
  assert.match(html, /contact__visit/);
  assert.match(html, /contact__reach/);
  assert.equal(html.includes("id=\"clips\""), false);
  assert.equal(html.includes("label-film"), false);
  assert.match(home, /step__n/);
  assert.equal(c.ui.film, undefined);
});

test("enquire buttons are short labels with details and the map spans both columns", () => {
  const html = read("index.html");
  const css = read("css/site.css");
  const home = read("js/home.js");
  const cta = JSON.parse(read("content.json")).cta;
  const enquiry = JSON.parse(read("content.json")).enquiry;
  assert.equal(cta.call.en, "Call");
  assert.equal(cta.email.en, "Email");
  assert.equal(cta.whatsapp, undefined);
  assert.equal(enquiry.fallback, undefined);
  assert.equal(enquiry.mailSubject.en, "Shirt enquiry");
  assert.equal(enquiry.mailSubject.zh, "恤衫查詢");
  assert.match(enquiry.mailBody.en, /cloth and prices/);
  assert.match(enquiry.mailBody.zh, /布料及價錢/);
  assert.doesNotMatch(read("content.json"), /inbox key|form will open/);
  assert.doesNotMatch(read("js/form.js"), /fallback/);
  assert.match(html, /btn__label/);
  assert.match(html, /btn__meta/);
  assert.match(home, /office-label/);
  assert.match(home, /email-label/);
  assert.match(home, /mailTo\(/);
  assert.match(home, /encodeURIComponent\(subject\)/);
  assert.match(home, /encodeURIComponent\(body\)/);
  assert.doesNotMatch(home, /whatsapp/);
  assert.equal(home.includes("office.textContent"), false);
  const visit = html.indexOf("contact__visit");
  const reach = html.indexOf("contact__reach");
  const map = html.indexOf("id=\"map-embed\"");
  assert.ok(visit > 0 && reach > visit && map > reach, "map sits after visit and reach");
  const visitBlock = html.slice(visit, reach);
  const reachBlock = html.slice(reach, map);
  assert.equal(visitBlock.includes("map-embed"), false);
  assert.equal(visitBlock.includes("id=\"pay\""), false);
  assert.equal(visitBlock.includes("map-link"), false);
  assert.match(reachBlock, /contact__meta/);
  assert.match(reachBlock, /id="pay"/);
  assert.match(reachBlock, /map-link/);
  assert.ok(reachBlock.indexOf("cta-row") < reachBlock.indexOf("id=\"pay\""), "payments sit under Call and Email");
  assert.match(css, /\.map[\s\S]*grid-column:\s*1\s*\/\s*-1/);
  assert.match(css, /\.map[\s\S]*min-height:\s*22rem/);
});

test("how-it-works photos run folded, table, shelves, press and prices are their own section", () => {
  const c = JSON.parse(read("content.json"));
  const html = read("index.html");
  assert.deepEqual(
    c.process.map((p) => p.photo.caption.en),
    [
      "Three folded shirts beside a tailor's ruler and order book.",
      "Contrast-collar shirts on the cutting table with shears.",
      "Shelves labelled Thomas Mason, Alumo, S.I.C. Tess, Giza cotton.",
      "Pressing a white dress shirt at the workbench.",
    ]
  );
  assert.match(html, /id="prices"/);
  assert.match(html, /id="title-prices"/);
  assert.equal(html.includes("Cloth, as posted 2021"), false);
  assert.deepEqual(
    c.fabrics.map((f) => f.price),
    ["HK$450+", "HK$600+", "HK$880+"]
  );
  assert.equal(c.ui.cloth.en, "Prices");
  assert.equal(c.ui.pricesTitle.en, "Cloth prices");
  for (const f of c.fabrics) {
    assert.doesNotMatch(f.note.en, /2021|confirm/i);
    assert.doesNotMatch(f.note.zh, /二零二一|確認現價/);
  }
  assert.doesNotMatch(`${c.ui.cloth.en}${c.ui.cloth.zh}${c.ui.pricesTitle.en}${c.ui.pricesTitle.zh}`, /2021|二零二一/);
  assert.match(read("js/home.js"), /title-prices/);
  const millsHtml = html.indexOf('id="mills"');
  const how = html.indexOf('id="how"');
  const prices = html.indexOf('id="prices"');
  const contact = html.indexOf('id="contact"');
  assert.ok(millsHtml > prices && millsHtml < contact && prices > how, "mills sit in prices after the tiers");
  assert.ok(html.indexOf('id="tiers"') < millsHtml);
  assert.deepEqual(c.mills.map((m) => m.name), ["Thomas Mason", "Alumo", "S.I.C. Tess"]);
  assert.ok(!c.mills[0].lines);
  assert.match(c.mills[0].origin.en, /Albini/);
  assert.match(c.fabrics[2].name.en, /Albini/);
  assert.match(c.fabrics[2].name.en, /Thomas Mason/);
  assert.doesNotMatch(read("js/home.js"), /mills__lines/);
  assert.match(read("css/site.css"), /\.mills\s*\{[^}]*repeat\(3/);
  assert.doesNotMatch(read("css/site.css"), /mills__lines/);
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
  assert.match(read("js/zoom/index.js"), /function toggleZoom/);
  assert.match(read("js/zoom/index.js"), /pointerup/);
  assert.doesNotMatch(read("js/zoom/index.js"), /e\.target !== img/);
  assert.match(read("content.json"), /Click to zoom/);
  assert.match(read("js/cover.js"), /openZoom\(\{[\s\S]*photos: set/);
  assert.match(read("css/site.css"), /\.zoom::backdrop/);
  assert.match(read("css/site.css"), /\.zoom__sheet/);
  assert.match(read("css/site.css"), /object-fit:\s*contain/);
  assert.match(read("css/site.css"), /body:has\(\.zoom\[open\]\)/);
  assert.match(read("css/site.css"), /\.zoom:not\(\[open\]\)\s*\{\s*display:\s*none/);
  assert.match(read("css/site.css"), /\.zoom\[open\]\s*\{[\s\S]*display:\s*grid/);
  const zoomBlock = read("css/site.css").match(/^\.zoom \{[\s\S]*?^\.zoom::backdrop/m)?.[0] || "";
  assert.match(zoomBlock, /position:\s*fixed/);
  assert.match(zoomBlock, /inset:\s*0/);
  assert.match(zoomBlock, /z-index:\s*80/);
  assert.equal((read("css/site.css").match(/box-shadow/g) || []).length, 0);
  assert.match(read("content.json"), /"zoomClose"/);
  assert.match(read("content.json"), /"zoomPrev"/);
  assert.match(read("js/home.js"), /data-full/);
  assert.match(read("js/home.js"), /photos,/);
  assert.match(read("js/home.js"), /work__nav--prev/);
  assert.match(read("js/home.js"), /work__nav--next/);
  assert.match(read("css/site.css"), /\.work__frame/);
  assert.doesNotMatch(read("css/site.css"), /\.cover__nav \.btn \{ display: none/);
});

test("header and footer show the traced SVG mark", () => {
  const html = read("index.html");
  const css = read("css/site.css");
  const site = read("js/site.js");
  const svg = read("assets/brand/logo.svg");
  const guide = read("styleguide.html");
  assert.ok(existsSync(join(ROOT, "assets/brand/logo.svg")));
  assert.match(svg, /fill-rule="evenodd"/);
  assert.equal((html.match(/class="brand-mark"/g) || []).length, 2);
  assert.match(html, /id="logo-word"/);
  assert.match(html, /id="logo"/);
  assert.match(html, /class="foot__brand"/);
  assert.match(css, /\.brand-mark/);
  assert.match(css, /\.foot__brand/);
  assert.match(css, /assets\/brand\/logo\.svg/);
  assert.match(site, /logo-word/);
  assert.doesNotMatch(site, /logo\.textContent/);
  assert.equal((guide.match(/class="brand-mark"/g) || []).length, 2);
  assert.match(guide, /class="foot__brand"/);
});

test("footer has map, Facebook, and Instagram icons", () => {
  const html = read("index.html");
  const css = read("css/site.css");
  const home = read("js/home.js");
  const content = JSON.parse(read("content.json"));
  assert.match(html, /id="foot-map"/);
  assert.match(html, /id="foot-fb"/);
  assert.match(html, /id="foot-ig"/);
  assert.match(html, /class="foot__icon"/);
  assert.match(css, /\.foot__icon/);
  assert.match(home, /foot-map/);
  assert.match(home, /data\.visit\.facebook/);
  assert.match(home, /data\.visit\.instagram/);
  assert.match(content.visit.facebook, /facebook\.com\/winguideshirt/);
  assert.match(content.visit.instagram, /instagram\.com\/winguideshirt/);
  assert.match(content.visit.map, /google\.com\/maps/);
  assert.equal(content.ui.facebook.en, content.ui.facebook.zh);
  assert.equal(content.ui.instagram.en, content.ui.instagram.zh);
  assert.notEqual(content.ui.footLinks.en, content.ui.footLinks.zh);
});

test("theme toggle, form mount, and back to top exist", () => {
  assert.match(read("index.html"), /id="theme"/);
  assert.match(read("index.html"), /data-theme="light"/);
  assert.match(read("index.html"), /id="form"/);
  assert.match(read("index.html"), /id="to-top"/);
  assert.match(read("js/theme.js"), /wg-theme-v3/);
  assert.match(read("js/theme.js"), /=== "dark" \? "dark" : "light"/);
  assert.match(read("js/form.js"), /web3forms/);
  assert.match(read("js/home.js"), /back-to-top/);
  assert.match(read("css/site.css"), /max-width:\s*768px/);
  assert.match(read("css/site.css"), /\.to-top\.is-on/);
  assert.match(read("content.json"), /"toTop"/);
});

test("phone nav offset leaves Since 1960 and section titles clear of the bar", () => {
  const css = read("css/site.css");
  assert.match(css, /scroll-padding-top:\s*var\(--nav-height\)/);
  assert.match(css, /scroll-margin-top:\s*var\(--nav-height\)/);
  assert.match(css, /--nav-height:\s*8\.25rem/);
  assert.match(css, /\.hero\s*>\s\*\s*\{\s*min-width:\s*0/);
  assert.match(read("js/nav.js"), /ResizeObserver/);
  assert.match(read("js/nav.js"), /--nav-height/);
  assert.match(read("index.html"), /id="since"/);
  assert.match(css, /\.hero__since/);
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
