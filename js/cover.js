function reduced() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function phone() {
  return window.matchMedia("(max-width: 768px)").matches;
}

export function mountCover(root, sets, lang, t) {
  if (!root || !sets?.length) return;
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
  prev.textContent = lang === "zh" ? "上一組" : "Prev";
  const next = document.createElement("button");
  next.className = "btn btn--ghost";
  next.type = "button";
  next.textContent = lang === "zh" ? "下一組" : "Next";
  const dots = document.createElement("div");
  dots.className = "cover__dots";
  nav.append(prev, dots, next);
  const caption = document.createElement("p");
  caption.className = "caption";
  caption.setAttribute("aria-live", "polite");
  root.after(nav);
  nav.after(caption);

  const flat = sets.flat();
  let index = 0;
  let timer = 0;

  function count() {
    return phone() ? flat.length : sets.length;
  }

  function show(el, src, alt) {
    const current = el.querySelector("img.is-on");
    if (current && current.getAttribute("src") === src) return;
    const img = document.createElement("img");
    img.src = src;
    img.alt = alt;
    img.width = 800;
    img.height = 1000;
    el.appendChild(img);
    requestAnimationFrame(() => {
      img.className = "is-on";
    });
    if (current) {
      current.classList.remove("is-on");
      setTimeout(() => current.remove(), reduced() ? 0 : 800);
    }
  }

  function paint() {
    const n = count();
    index = ((index % n) + n) % n;
    dots.innerHTML = "";
    for (let i = 0; i < n; i += 1) {
      const d = document.createElement("button");
      d.className = "dot" + (i === index ? " is-on" : "");
      d.type = "button";
      d.setAttribute("aria-label", String(i + 1));
      d.onclick = () => {
        index = i;
        paint();
        arm();
      };
      dots.appendChild(d);
    }
    if (phone()) {
      const photo = flat[index];
      show(frames[0], photo.src, t(photo.caption, lang));
      caption.textContent = t(photo.caption, lang);
    } else {
      const set = sets[index];
      set.forEach((photo, i) => show(frames[i], photo.src, t(photo.caption, lang)));
      caption.textContent = set.map((p) => t(p.caption, lang)).join(" · ");
    }
  }

  function go(d) {
    index += d;
    paint();
    arm();
  }

  function arm() {
    clearInterval(timer);
    if (reduced()) return;
    timer = setInterval(() => go(1), 6000);
  }

  prev.onclick = () => go(-1);
  next.onclick = () => go(1);
  root.addEventListener("mouseenter", () => clearInterval(timer));
  root.addEventListener("mouseleave", arm);
  let startX = 0;
  root.addEventListener("touchstart", (e) => {
    startX = e.changedTouches[0].clientX;
  }, { passive: true });
  root.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
  });

  paint();
  arm();
}
