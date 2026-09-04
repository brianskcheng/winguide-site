import { loadContent, t, bindLang, fillNav, pageShell, esc } from "./site.js";
import { bindTheme } from "./theme.js";
import { mountCover } from "./cover.js";
import { bindNav } from "./nav.js";
import { bindReveal } from "./reveal.js";
import { mountForm } from "./form.js";

const data = await loadContent();
bindTheme();

function ratioVar(photo) {
  return (photo?.bucket || "1/1").replace("/", " / ");
}

function imgTag(photo, lang, opts = {}) {
  if (!photo) return "";
  const alt = esc(t(photo.caption, lang));
  const lazy = opts.lazy !== false;
  const high = Boolean(opts.high);
  const sizes = opts.sizes || "(max-width: 768px) 100vw, 50vw";
  const srcset = photo.srcset ? ` srcset="${esc(photo.srcset)}"` : "";
  const lqip = photo.lqip ? ` style="--ratio:${ratioVar(photo)};background-image:url('${photo.lqip}')"` : ` style="--ratio:${ratioVar(photo)}"`;
  return `<img class="media" src="${esc(photo.src)}"${srcset} sizes="${esc(sizes)}" alt="${alt}" width="${photo.w || 720}" height="${photo.h || 480}" decoding="async"${lazy ? ' loading="lazy"' : ' loading="eager"'}${high ? ' fetchpriority="high"' : ""}${lqip} />`;
}

function figure(photo, lang, opts = {}) {
  if (!photo) return "";
  return `<figure>
    ${imgTag(photo, lang, opts)}
    <figcaption class="caption">${esc(t(photo.caption, lang))}</figcaption>
  </figure>`;
}

function workPhotos(s, lang) {
  const primary = s.photos[0];
  const rest = s.photos.slice(1);
  const thumbs = rest.length
    ? `<div class="thumbs">${rest.map((p) => `<button type="button" data-src="${esc(p.src)}">${imgTag(p, lang, { sizes: "72px" })}</button>`).join("")}</div>`
    : "";
  return `<div data-work-photos="${esc(s.id)}">${figure(primary, lang, { sizes: "(max-width: 768px) 100vw, 50vw" })}${thumbs}</div>`;
}

function ldjson() {
  const v = data.visit;
  const node = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: "Win Guide Limited",
    alternateName: "穎佳",
    image: "assets/brand/logo.png",
    url: "https://brianskcheng.github.io/winguide-site/",
    telephone: v.office,
    email: v.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: "Rm 1204, 12/F, Island Beverley, 1 Great George Street",
      addressLocality: "Causeway Bay",
      addressRegion: "Hong Kong",
      addressCountry: "HK",
    },
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      opens: "10:00",
      closes: "19:45",
    },
  };
  let el = document.getElementById("ldjson");
  if (!el) {
    el = document.createElement("script");
    el.id = "ldjson";
    el.type = "application/ld+json";
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(node);
}

function bindThumbs() {
  for (const root of document.querySelectorAll("[data-work-photos]")) {
    const main = root.querySelector("figure img");
    const cap = root.querySelector("figcaption");
    root.querySelectorAll(".thumbs button").forEach((btn) => {
      btn.onclick = () => {
        const img = btn.querySelector("img");
        if (!img || !main) return;
        const swapSrc = main.src;
        const swapSrcset = main.srcset;
        const swapAlt = main.alt;
        const swapW = main.width;
        const swapH = main.height;
        main.src = img.src;
        main.srcset = img.srcset;
        main.alt = img.alt;
        main.width = img.width;
        main.height = img.height;
        img.src = swapSrc;
        img.srcset = swapSrcset;
        img.alt = swapAlt;
        img.width = swapW;
        img.height = swapH;
        if (cap) cap.textContent = main.alt;
      };
    });
  }
}

function render(lang) {
  fillNav(data, lang);
  pageShell(`${t(data.since, lang)} — ${t(data.brand, lang)}`);
  document.getElementById("since").textContent = t(data.since, lang);
  document.getElementById("tagline").textContent = t(data.tagline, lang);
  document.getElementById("story").textContent = t(data.story, lang);
  document.getElementById("cta-hero").textContent = t(data.cta.enquire, lang);
  document.getElementById("label-why").textContent = t(data.nav.why, lang);
  document.getElementById("title-why").textContent = t(data.ui.whyTitle, lang);
  document.getElementById("label-work").textContent = t(data.nav.work, lang);
  document.getElementById("title-work").textContent = t(data.ui.workTitle, lang);
  document.getElementById("label-tes").textContent = t(data.nav.testimonials, lang);
  document.getElementById("title-tes").textContent = t(data.ui.tesTitle, lang);
  document.getElementById("label-mono").textContent = t(data.ui.monograms, lang);
  document.getElementById("label-how").textContent = t(data.nav.how, lang);
  document.getElementById("title-how").textContent = t(data.ui.howTitle, lang);
  document.getElementById("label-shop").textContent = t(data.ui.shop, lang);
  document.getElementById("label-mills").textContent = t(data.ui.mills, lang);
  document.getElementById("label-cloth").textContent = t(data.ui.cloth, lang);
  document.getElementById("label-film").textContent = t(data.ui.film, lang);
  document.getElementById("label-contact").textContent = t(data.ui.contact, lang);
  document.getElementById("og-title").setAttribute("content", t(data.since, lang));
  document.getElementById("og-desc").setAttribute("content", t(data.story, lang));

  const why = document.getElementById("why-grid");
  why.innerHTML = data.why
    .map(
      (item) => `<article class="why__item reveal">
        ${figure(item.photo, lang, { sizes: "(max-width: 768px) 100vw, 40vw" })}
        <div>
          <h3>${esc(t(item.title, lang))}</h3>
          <p class="muted">${esc(t(item.body, lang))}</p>
        </div>
      </article>`
    )
    .join("");

  const work = document.getElementById("work-list");
  work.innerHTML = data.shirts
    .map(
      (s) => `<article class="work-item reveal" id="${esc(s.id)}">
        ${workPhotos(s, lang)}
        <div>
          <p class="label">${esc(t(data.nav.work, lang))}</p>
          <h3>${esc(t(s.name, lang))}</h3>
          <p>${esc(t(s.hook, lang))}</p>
          <ul class="specs">${(s.specs || []).slice(0, 4).map((sp) => `<li>${esc(t(sp, lang))}</li>`).join("")}</ul>
        </div>
      </article>`
    )
    .join("");
  bindThumbs();

  const tes = data.testimonial;
  document.getElementById("tes-quote").textContent = t(tes.quote, lang);
  document.getElementById("tes-name").textContent = t(tes.name, lang);
  document.getElementById("tes-role").textContent = t(tes.role, lang);
  document.getElementById("tes-video").innerHTML = `<video controls preload="metadata" poster="${esc(tes.poster)}" src="${esc(tes.video)}"></video>`;
  document.getElementById("monograms").innerHTML = (data.monograms || []).map((p) => figure(p, lang, { sizes: "(max-width: 768px) 100vw, 30vw" })).join("");

  const how = document.getElementById("process");
  how.innerHTML = data.process
    .map(
      (step) => `<article class="reveal">
        ${figure(step.photo, lang, { sizes: "(max-width: 768px) 100vw, 25vw" })}
        <h3>${esc(t(step.title, lang))}</h3>
        <p class="muted">${esc(t(step.body, lang))}</p>
      </article>`
    )
    .join("");
  const shop = [...(data.workshop || []), ...(data.storefront || [])];
  document.getElementById("shop-band").innerHTML = shop.map((p) => figure(p, lang, { sizes: "(max-width: 768px) 100vw, 50vw" })).join("");
  document.getElementById("mills").innerHTML = data.mills
    .map((m) => `<li><strong>${esc(m.name)}</strong><p class="muted">${esc(t(m.origin, lang))}</p><p>${esc(t(m.note, lang))}</p></li>`)
    .join("");
  document.getElementById("tiers").innerHTML = data.fabrics
    .map((f) => `<article class="tier"><p class="muted">${esc(t(f.name, lang))}</p><strong>${esc(f.price)}</strong><p>${esc(t(f.note, lang))}</p></article>`)
    .join("");
  document.getElementById("clips").innerHTML = (data.videos || [])
    .map(
      (v) => `<figure><video controls preload="metadata" poster="${esc(v.poster)}" src="${esc(v.src)}"></video><figcaption class="caption">${esc(t(v.caption, lang))}</figcaption></figure>`
    )
    .join("");

  document.getElementById("hours-days").textContent = t(data.hours.days, lang);
  document.getElementById("hours-closed").textContent = t(data.hours.closed, lang);
  document.getElementById("address").textContent = t(data.visit.address, lang);
  document.getElementById("mtr").textContent = t(data.visit.mtr, lang);
  document.getElementById("pay").textContent = data.payments.map((p) => t(p, lang)).join(" · ");

  const office = document.getElementById("office");
  office.href = `tel:${data.visit.tel}`;
  office.textContent = `${t(data.cta.call, lang)} · ${data.visit.office}`;
  const office2 = document.getElementById("office2");
  office2.href = `tel:${data.visit.tel2}`;
  office2.textContent = data.visit.office2;
  const wa = document.getElementById("whatsapp");
  wa.href = `https://wa.me/${data.visit.whatsappTel.replace("+", "")}`;
  wa.textContent = `${t(data.cta.whatsapp, lang)} · ${t(data.visit.whatsappName, lang)} ${data.visit.whatsapp}`;
  const mail = document.getElementById("email");
  mail.href = `mailto:${data.visit.email}`;
  mail.textContent = data.visit.email;
  document.getElementById("map-link").href = data.visit.map;
  document.getElementById("map-link").textContent = t(data.ui.map, lang);
  document.getElementById("map-embed").src = data.visit.mapEmbed;
  document.getElementById("fb").href = data.visit.facebook;
  document.getElementById("ig").href = data.visit.instagram;
  document.getElementById("enquire-heading").textContent = t(data.enquiry.heading, lang);
  mountForm(document.getElementById("form"), data, lang);

  mountCover(document.getElementById("cover-root"), data.cover.sets, lang, t);

  bindReveal();
}

ldjson();
bindLang(render);
bindNav();
