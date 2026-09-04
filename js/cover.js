import { openZoom, prefetchHi } from "./zoom/index.js";
import { paintChevron } from "./chevron/index.js";

function reduced() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function phone() {
  return window.matchMedia("(max-width: 768px)").matches;
}

function applyImg(img, photo, alt, high) {
  img.src = photo.src;
  if (photo.srcset) img.srcset = photo.srcset;
  img.sizes = phone() ? "100vw" : "33vw";
  img.alt = alt;
  img.width = photo.w || 720;
  img.height = photo.h || 480;
  img.decoding = "async";
  img.loading = "eager";
  if (high) img.fetchPriority = "high";
}

function prefetch(photo) {
  prefetchHi(photo);
}

export function preloadCover(sets) {
  const first = sets?.[0];
  if (!first?.length) return;
  const photos = phone() ? [first[0]] : first.slice(0, 3);
  for (const photo of photos) {
    if (!photo?.src) continue;
    if (document.querySelector(`link[rel="preload"][href="${photo.src}"]`)) continue;
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "image";
    link.href = photo.src;
    if (photo.srcset) link.imageSrcset = photo.srcset;
    link.imageSizes = phone() ? "100vw" : "33vw";
    link.fetchPriority = "high";
    document.head.appendChild(link);
  }
}

export function mountCover(root, sets, lang, t, labels = {}) {
  if (!root || !sets?.length) return;
  const host = root.parentElement || root;
  host.querySelector(".cover__nav")?.remove();
  host.querySelector(".cover__caption")?.remove();
  root.innerHTML = "";

  const frames = [0, 1, 2].map(() => {
    const el = document.createElement("div");
    el.className = "cover__frame";
    root.appendChild(el);
    return el;
  });
  const nav = document.createElement("div");
  nav.className = "cover__nav";
  const prev = document.createElement("button");
  prev.className = "btn btn--ghost";
  prev.type = "button";
  paintChevron(prev, "prev", lang === "zh" ? "上一組" : "Previous");
  const next = document.createElement("button");
  next.className = "btn btn--ghost";
  next.type = "button";
  paintChevron(next, "next", lang === "zh" ? "下一組" : "Next");
  const dots = document.createElement("div");
  dots.className = "cover__dots";
  nav.append(prev, dots, next);
  root.after(nav);

  let index = 0;
  let timer = 0;
  let zoomed = false;
  let swiped = false;

  function show(el, photo, alt, high) {
    if (!photo) return;
    el._photo = photo;
    el.setAttribute("role", "button");
    el.tabIndex = 0;
    el.setAttribute("aria-label", `${labels.open || "View larger"}: ${alt}`);
    const current = el.querySelector("img.is-on");
    if (current && current.dataset.key === photo.src) return;
    const gen = (el._gen = (el._gen || 0) + 1);
    const img = document.createElement("img");
    img.dataset.key = photo.src;
    applyImg(img, photo, alt, high);
    el.appendChild(img);
    let shown = false;
    const reveal = () => {
      if (shown || el._gen !== gen) return;
      shown = true;
      requestAnimationFrame(() => img.classList.add("is-on"));
      for (const old of [...el.querySelectorAll("img")]) {
        if (old === img) continue;
        old.classList.remove("is-on");
        const drop = () => {
          if (old.parentNode === el) old.remove();
        };
        if (reduced()) drop();
        else setTimeout(drop, 800);
      }
    };
    if (img.complete) reveal();
    else if (typeof img.decode === "function") img.decode().then(reveal, reveal);
    else {
      img.addEventListener("load", reveal, { once: true });
      img.addEventListener("error", reveal, { once: true });
    }
  }

  function openFrame(el) {
    const photo = el._photo;
    if (!photo) return;
    zoomed = true;
    clearInterval(timer);
    const set = sets[index] || [];
    openZoom({
      photos: set,
      index: Math.max(0, set.findIndex((p) => p.src === photo.src)),
      photo,
      alt: t(photo.caption, lang),
      caption: "",
      lang,
      close: labels.close || "Close",
      hint: labels.hint || "",
      prev: labels.prev || "Previous",
      next: labels.next || "Next",
      onClose: () => {
        zoomed = false;
        arm();
      },
    });
  }

  function paint() {
    const n = sets.length;
    index = ((index % n) + n) % n;
    dots.innerHTML = "";
    for (let i = 0; i < n; i += 1) {
      const d = document.createElement("button");
      d.className = "dot" + (i === index ? " is-on" : "");
      d.type = "button";
      d.textContent = String(i + 1);
      d.setAttribute("aria-label", String(i + 1));
      d.onclick = () => {
        index = i;
        paint();
        arm();
      };
      dots.appendChild(d);
    }
    const set = sets[index];
    if (phone()) {
      show(frames[0], set[0], t(set[0].caption, lang), index === 0);
    } else {
      set.forEach((photo, i) => show(frames[i], photo, t(photo.caption, lang), index === 0));
    }
    const nxt = sets[(index + 1) % n];
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
    idle(() => nxt.forEach(prefetch));
  }

  function go(d) {
    index += d;
    paint();
    arm();
  }

  function arm() {
    clearInterval(timer);
    if (reduced() || zoomed) return;
    timer = setInterval(() => go(1), 6000);
  }

  frames.forEach((el) => {
    el.onclick = () => {
      if (swiped) {
        swiped = false;
        return;
      }
      openFrame(el);
    };
    el.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openFrame(el);
      }
    };
    el.onmouseenter = () => prefetchHi(el._photo);
  });

  prev.onclick = () => go(-1);
  next.onclick = () => go(1);
  root.addEventListener("mouseenter", () => clearInterval(timer));
  root.addEventListener("mouseleave", () => {
    if (!zoomed) arm();
  });
  let startX = 0;
  root.addEventListener("touchstart", (e) => {
    startX = e.changedTouches[0].clientX;
  }, { passive: true });
  root.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 40) {
      swiped = true;
      go(dx < 0 ? 1 : -1);
    }
  });

  paint();
  arm();
}
