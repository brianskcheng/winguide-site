import { loadContent, t, bindLang, fillNav, pageShell, esc } from "./site.js";
import { bindTheme } from "./theme.js";
import { mountCover } from "./cover.js";
import { bindNav } from "./nav.js";
import { bindReveal } from "./reveal.js";
import { mountForm } from "./form.js";
import { hiRes, openZoom } from "./zoom/index.js";
import { bindToTop, labelToTop } from "./back-to-top/index.js";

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
  const lqip = ` style="--ratio:${ratioVar(photo)}"`;
  const full = hiRes(photo);
  const dataFull = full ? ` data-full="${esc(full)}"` : "";
  const cls = opts.className || "media";
  const zoomClass = opts.zoom === false ? "" : " media--zoom";
  return `<img class="${cls}${zoomClass}" src="${esc(photo.src)}"${srcset} sizes="${esc(sizes)}" alt="${alt}" width="${photo.w || 720}" height="${photo.h || 480}" decoding="async"${lazy ? ' loading="lazy"' : ' loading="eager"'}${high ? ' fetchpriority="high"' : ""}${lqip}${dataFull} />`;
}

function figure(photo, lang, opts = {}) {
  if (!photo) return "";
  return `<figure>${imgTag(photo, lang, opts)}</figure>`;
}

function workPhotos(s, lang) {
  const primary = s.photos[0];
  const rest = s.photos.slice(1);
  const thumbs = rest.length
    ? `<div class="thumbs">${rest.map((p) => `<button type="button">${imgTag(p, lang, { sizes: "72px", zoom: false, className: "thumb" })}</button>`).join("")}</div>`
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
    root.querySelectorAll(".thumbs button").forEach((btn) => {
      btn.onclick = () => {
        const img = btn.querySelector("img");
        if (!img || !main) return;
        const swapSrc = main.src;
        const swapSrcset = main.srcset;
        const swapAlt = main.alt;
        const swapW = main.width;
        const swapH = main.height;
        const swapFull = main.getAttribute("data-full");
        main.src = img.src;
        main.srcset = img.srcset;
        main.alt = img.alt;
        main.width = img.width;
        main.height = img.height;
        if (img.hasAttribute("data-full")) main.setAttribute("data-full", img.getAttribute("data-full"));
        img.src = swapSrc;
        img.srcset = swapSrcset;
        img.alt = swapAlt;
        img.width = swapW;
        img.height = swapH;
        if (swapFull) img.setAttribute("data-full", swapFull);
      };
    });
  }
}

function zoomLabels(lang) {
  return {
    close: t(data.ui.zoomClose, lang),
    open: t(data.ui.zoomOpen, lang),
    hint: t(data.ui.zoomHint, lang),
    prev: t(data.ui.zoomPrev, lang),
    next: t(data.ui.zoomNext, lang),
    lang,
  };
}

function photoIndex(photos, el) {
  const full = el.getAttribute("data-full");
  const i = photos.findIndex((p) => hiRes(p) === full);
  return i < 0 ? 0 : i;
}

function bindPhotoZoom(lang) {
  const labels = zoomLabels(lang);
  document.querySelectorAll("[data-work-photos]").forEach((root) => {
    const shirt = data.shirts.find((s) => s.id === root.getAttribute("data-work-photos"));
    const photos = shirt?.photos || [];
    const main = root.querySelector("figure img");
    if (main) {
      main.onclick = () => {
        openZoom({
          photos,
          index: photoIndex(photos, main),
          alt: main.alt,
          caption: "",
          ...labels,
        });
      };
    }
  });
  document.querySelectorAll("img.media--zoom[data-full]").forEach((el) => {
    if (el.closest("[data-work-photos]")) return;
    el.onclick = () => {
      openZoom({
        src: el.getAttribute("data-full"),
        alt: el.alt,
        caption: "",
        ...labels,
      });
    };
  });
}

function render(lang) {
  fillNav(data, lang);
  labelToTop(t(data.ui.toTop, lang));
  pageShell(`${t(data.wordmark, lang)} · ${t(data.since, lang)} — ${t(data.brand, lang)}`);
  document.getElementById("since").textContent = t(data.since, lang);
  document.getElementById("origin").textContent = t(data.origin, lang);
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
  document.getElementById("label-contact").textContent = t(data.ui.contact, lang);
  document.getElementById("og-title").setAttribute("content", `${t(data.wordmark, lang)} · ${t(data.since, lang)}`);
  document.getElementById("og-desc").setAttribute("content", `${t(data.origin, lang)}. ${t(data.story, lang)}`);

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
      (step, i) => `<article class="step reveal">
        <p class="step__n">${String(i + 1).padStart(2, "0")}</p>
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

  document.getElementById("hours-days").textContent = t(data.hours.days, lang);
  document.getElementById("hours-closed").textContent = t(data.hours.closed, lang);
  document.getElementById("address").textContent = t(data.visit.address, lang);
  document.getElementById("mtr").textContent = t(data.visit.mtr, lang);
  document.getElementById("pay").textContent = data.payments.map((p) => t(p, lang)).join(" · ");

  const office = document.getElementById("office");
  office.href = `tel:${data.visit.tel}`;
  document.getElementById("office-label").textContent = t(data.cta.call, lang);
  document.getElementById("office-meta").textContent = data.visit.office;
  const wa = document.getElementById("whatsapp");
  wa.href = `https://wa.me/${data.visit.whatsappTel.replace("+", "")}`;
  document.getElementById("whatsapp-label").textContent = t(data.cta.whatsapp, lang);
  document.getElementById("whatsapp-meta").textContent = `${t(data.visit.whatsappName, lang)} · ${data.visit.whatsapp}`;
  const mail = document.getElementById("email");
  mail.href = `mailto:${data.visit.email}`;
  document.getElementById("email-label").textContent = t(data.cta.email, lang);
  document.getElementById("email-meta").textContent = data.visit.email;
  document.getElementById("map-link").href = data.visit.map;
  document.getElementById("map-link").textContent = t(data.ui.map, lang);
  document.getElementById("map-embed").src = data.visit.mapEmbed;
  document.getElementById("fb").href = data.visit.facebook;
  document.getElementById("ig").href = data.visit.instagram;
  document.getElementById("enquire-heading").textContent = t(data.enquiry.heading, lang);
  mountForm(document.getElementById("form"), data, lang);

  mountCover(document.getElementById("cover-root"), data.cover.sets, lang, t, zoomLabels(lang));

  bindPhotoZoom(lang);
  bindReveal();
}

ldjson();
bindLang(render);
bindNav();
bindToTop();
