export const SHOW_AFTER = 280;

export function isPastFold(y, fold = SHOW_AFTER) {
  return Number(y) > Number(fold);
}

export function labelToTop(text) {
  const btn = document.getElementById("to-top");
  if (btn && text) btn.textContent = text;
}

export function bindToTop() {
  const btn = document.getElementById("to-top");
  if (!btn) return;

  const sync = () => {
    const on = isPastFold(window.scrollY);
    btn.classList.toggle("is-on", on);
    btn.setAttribute("aria-hidden", on ? "false" : "true");
    btn.tabIndex = on ? 0 : -1;
  };

  btn.addEventListener("click", () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  });
  window.addEventListener("scroll", sync, { passive: true });
  sync();
}
