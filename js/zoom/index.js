import { paintChevron } from "../chevron/index.js";

const MIN = 1;
const MAX = 4;

export function hiRes(photo) {
  if (!photo) return "";
  const parts = String(photo.srcset || "").split(",");
  for (const part of parts) {
    const bits = part.trim().split(/\s+/);
    if (bits[1] === "1440w" && bits[0]) return bits[0];
  }
  const src = photo.src || "";
  if (src.includes("-720.")) return src.replace("-720.", "-1440.");
  return src;
}

let dialog;
let sheet;
let img;
let stage;
let closeBtn;
let prevBtn;
let nextBtn;
let captionEl;
let hintEl;
let scale = 1;
let tx = 0;
let ty = 0;
let dragging = false;
let didDrag = false;
let lastX = 0;
let lastY = 0;
let pointers = new Map();
let pinch0 = 0;
let scale0 = 1;
let onClose = null;
let gallery = [];
let galleryIndex = 0;
let lang = "en";

function apply() {
  if (!img) return;
  img.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
  stage.classList.toggle("is-zoomed", scale > 1.01);
}

function resetView() {
  scale = 1;
  tx = 0;
  ty = 0;
  dragging = false;
  didDrag = false;
  pointers.clear();
  apply();
}

function close() {
  if (!dialog?.open) return;
  resetView();
  dialog.close();
  const cb = onClose;
  onClose = null;
  if (typeof cb === "function") cb();
}

function altOf(photo, fallback) {
  const cap = photo?.caption;
  if (cap && typeof cap === "object") return cap[lang] || cap.en || fallback || "";
  if (typeof cap === "string" && cap) return cap;
  return fallback || "";
}

function showCurrent() {
  const photo = gallery[galleryIndex];
  const full = photo ? hiRes(photo) : "";
  if (!full) return;
  resetView();
  captionEl.textContent = "";
  img.removeAttribute("srcset");
  img.sizes = "100vw";
  img.alt = altOf(photo, img.alt);
  img.src = full;
  const many = gallery.length > 1;
  prevBtn.hidden = !many;
  nextBtn.hidden = !many;
  if (many) {
    prefetchHi(gallery[(galleryIndex + 1) % gallery.length]);
    prefetchHi(gallery[(galleryIndex - 1 + gallery.length) % gallery.length]);
  }
}

function go(delta) {
  if (gallery.length < 2) return;
  galleryIndex = (galleryIndex + delta + gallery.length) % gallery.length;
  showCurrent();
}

function ensure() {
  if (dialog) return;
  dialog = document.createElement("dialog");
  dialog.className = "zoom";
  dialog.innerHTML = `<div class="zoom__sheet">
      <div class="zoom__bar">
        <p class="caption zoom__hint"></p>
        <button class="btn btn--ghost zoom__close" type="button"></button>
      </div>
      <div class="zoom__frame">
        <button class="btn btn--ghost zoom__nav zoom__nav--prev" type="button"></button>
        <div class="zoom__stage">
          <img alt="" />
        </div>
        <button class="btn btn--ghost zoom__nav zoom__nav--next" type="button"></button>
      </div>
      <p class="caption zoom__caption"></p>
    </div>`;
  document.body.appendChild(dialog);
  sheet = dialog.querySelector(".zoom__sheet");
  stage = dialog.querySelector(".zoom__stage");
  img = stage.querySelector("img");
  closeBtn = dialog.querySelector(".zoom__close");
  prevBtn = dialog.querySelector(".zoom__nav--prev");
  nextBtn = dialog.querySelector(".zoom__nav--next");
  captionEl = dialog.querySelector(".zoom__caption");
  hintEl = dialog.querySelector(".zoom__hint");
  img.draggable = false;

  closeBtn.onclick = close;
  prevBtn.onclick = (e) => {
    e.stopPropagation();
    go(-1);
  };
  nextBtn.onclick = (e) => {
    e.stopPropagation();
    go(1);
  };
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    close();
  });
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog || !sheet.contains(e.target)) close();
  });
  dialog.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    }
  });

  function toggleZoom() {
    if (scale > 1.01) resetView();
    else {
      scale = 2.2;
      apply();
    }
  }

  let ignoreClickUntil = 0;
  function skipFollowingClick() {
    ignoreClickUntil = performance.now() + 400;
  }

  stage.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    didDrag = false;
    lastX = e.clientX;
    lastY = e.clientY;
    if (pointers.size === 1) dragging = false;
    else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch0 = Math.hypot(a.x - b.x, a.y - b.y);
      scale0 = scale;
      dragging = false;
    }
  });
  stage.addEventListener("pointermove", (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2 && pinch0) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      scale = Math.min(MAX, Math.max(MIN, scale0 * (dist / pinch0)));
      if (scale <= 1.01) {
        scale = 1;
        tx = 0;
        ty = 0;
      }
      didDrag = true;
      apply();
      return;
    }
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    if (scale <= 1.01 || Math.abs(dx) + Math.abs(dy) <= 3) return;
    if (!dragging) {
      dragging = true;
      try {
        stage.setPointerCapture(e.pointerId);
      } catch {
        /* capture is optional */
      }
    }
    didDrag = true;
    tx += dx;
    ty += dy;
    lastX = e.clientX;
    lastY = e.clientY;
    apply();
  });
  const endPointer = (e) => {
    const tracked = pointers.has(e.pointerId);
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch0 = 0;
    if (pointers.size === 0) dragging = false;
    if (!tracked || e.type !== "pointerup" || pointers.size) return;
    skipFollowingClick();
    if (didDrag) {
      didDrag = false;
      return;
    }
    toggleZoom();
  };
  stage.addEventListener("pointerup", endPointer);
  stage.addEventListener("pointercancel", endPointer);

  stage.addEventListener("wheel", (e) => {
    e.preventDefault();
    const next = scale * (e.deltaY < 0 ? 1.12 : 0.89);
    scale = Math.min(MAX, Math.max(MIN, next));
    if (scale <= 1.01) {
      scale = 1;
      tx = 0;
      ty = 0;
    }
    apply();
  }, { passive: false });

  stage.addEventListener("click", (e) => {
    e.stopPropagation();
    if (performance.now() < ignoreClickUntil) return;
    if (didDrag) {
      didDrag = false;
      return;
    }
    toggleZoom();
  });
}

export function openZoom(opts) {
  ensure();
  lang = opts.lang || "en";
  onClose = opts.onClose || null;
  closeBtn.textContent = opts.close || "Close";
  hintEl.textContent = opts.hint || "";
  paintChevron(prevBtn, "prev", opts.prev || "Previous");
  paintChevron(nextBtn, "next", opts.next || "Next");

  if (opts.photos?.length) {
    gallery = opts.photos;
    galleryIndex = Number.isInteger(opts.index) ? opts.index : 0;
  } else if (opts.photo) {
    gallery = [opts.photo];
    galleryIndex = 0;
  } else if (opts.src) {
    gallery = [{ src: opts.src }];
    galleryIndex = 0;
  } else {
    return;
  }
  galleryIndex = ((galleryIndex % gallery.length) + gallery.length) % gallery.length;
  showCurrent();
  if (!dialog.open) dialog.showModal();
  closeBtn.focus();
}

export function prefetchHi(photo) {
  const full = hiRes(photo);
  if (!full) return;
  const el = new Image();
  el.src = full;
}
