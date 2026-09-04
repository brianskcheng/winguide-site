function navHeightPx(nav) {
  return nav ? Math.ceil(nav.getBoundingClientRect().height) : 60;
}

function syncNavOffset(nav) {
  const h = navHeightPx(nav);
  if (h > 0) document.documentElement.style.setProperty("--nav-height", `${h}px`);
  return h;
}

export function bindNav() {
  const nav = document.querySelector(".nav");
  const links = [...document.querySelectorAll(".nav__links a")];
  const ids = links.map((a) => a.getAttribute("href")).filter((h) => h && h.startsWith("#"));
  const sections = ids.map((h) => document.querySelector(h)).filter(Boolean);

  const sync = () => syncNavOffset(nav);
  sync();
  if (nav && typeof ResizeObserver !== "undefined") new ResizeObserver(sync).observe(nav);
  window.addEventListener("load", sync);
  if (document.fonts?.ready) document.fonts.ready.then(sync);

  for (const a of links) {
    a.addEventListener("click", (e) => {
      const href = a.getAttribute("href");
      if (!href?.startsWith("#")) return;
      const el = document.querySelector(href);
      if (!el) return;
      e.preventDefault();
      el.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      history.replaceState(null, "", href);
    });
  }

  const spy = () => {
    const y = window.scrollY + navHeightPx(nav) + 8;
    let on = null;
    for (const s of sections) {
      if (s.offsetTop <= y) on = s;
    }
    for (const a of links) {
      a.classList.toggle("is-on", on && a.getAttribute("href") === `#${on.id}`);
    }
  };
  window.addEventListener("scroll", spy, { passive: true });
  spy();
}
