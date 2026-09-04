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
let img;
let stage;
let closeBtn;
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

function ensure() {
  if (dialog) return;
  dialog = document.createElement("dialog");
  dialog.className = "zoom";
  dialog.innerHTML = `<div class="zoom__bar">
      <p class="caption zoom__hint"></p>
      <button class="btn btn--ghost zoom__close" type="button"></button>
    </div>
    <div class="zoom__stage">
      <img alt="" />
    </div>
    <p class="caption zoom__caption"></p>`;
  document.body.appendChild(dialog);
  stage = dialog.querySelector(".zoom__stage");
  img = stage.querySelector("img");
  closeBtn = dialog.querySelector(".zoom__close");
  captionEl = dialog.querySelector(".zoom__caption");
  hintEl = dialog.querySelector(".zoom__hint");
  img.draggable = false;

  closeBtn.onclick = close;
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    close();
  });
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) close();
  });

  stage.addEventListener("pointerdown", (e) => {
    stage.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    didDrag = false;
    if (pointers.size === 1) {
      dragging = scale > 1.01;
      lastX = e.clientX;
      lastY = e.clientY;
    } else if (pointers.size === 2) {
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
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    if (Math.abs(dx) + Math.abs(dy) > 3) didDrag = true;
    tx += dx;
    ty += dy;
    lastX = e.clientX;
    lastY = e.clientY;
    apply();
  });
  const endPointer = (e) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch0 = 0;
    if (pointers.size === 0) dragging = false;
  };
  stage.addEventListener("pointerup", endPointer);
  stage.addEventListener("pointercancel", endPointer);
  stage.addEventListener("pointerleave", endPointer);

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
    if (didDrag) {
      didDrag = false;
      return;
    }
    if (scale > 1.01) {
      resetView();
    } else {
      scale = 2.2;
      apply();
    }
  });
}

export function openZoom(opts) {
  const full = opts.photo ? hiRes(opts.photo) : opts.src;
  if (!full) return;
  ensure();
  resetView();
  onClose = opts.onClose || null;
  closeBtn.textContent = opts.close || "Close";
  hintEl.textContent = opts.hint || "";
  captionEl.textContent = "";
  img.removeAttribute("srcset");
  img.sizes = "100vw";
  img.alt = opts.alt || "";
  img.src = full;
  if (!dialog.open) dialog.showModal();
  closeBtn.focus();
}

export function prefetchHi(photo) {
  const full = hiRes(photo);
  if (!full) return;
  const el = new Image();
  el.src = full;
}
