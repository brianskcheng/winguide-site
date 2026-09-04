export function mountGallery(root, photos, lang, t) {
  if (!root || !photos?.length) return;
  let i = 0;
  const stage = document.createElement("div");
  stage.className = "gallery__stage";
  const img = document.createElement("img");
  img.width = 800;
  img.height = 1000;
  img.loading = "lazy";
  const prev = document.createElement("button");
  prev.className = "gallery__btn gallery__btn--prev";
  prev.type = "button";
  prev.setAttribute("aria-label", "Previous");
  prev.textContent = "<";
  const next = document.createElement("button");
  next.className = "gallery__btn gallery__btn--next";
  next.type = "button";
  next.setAttribute("aria-label", "Next");
  next.textContent = ">";
  stage.append(img, prev, next);
  const cap = document.createElement("p");
  cap.className = "caption";
  cap.setAttribute("aria-live", "polite");
  const dots = document.createElement("div");
  dots.className = "gallery__dots";
  root.append(stage, cap, dots);

  function paint() {
    i = ((i % photos.length) + photos.length) % photos.length;
    const p = photos[i];
    img.src = p.src;
    img.alt = t(p.caption, lang);
    cap.textContent = `${t(p.caption, lang)} (${i + 1}/${photos.length})`;
    dots.innerHTML = photos
      .map((_, n) => `<button class="dot${n === i ? " is-on" : ""}" type="button" aria-label="${n + 1}"></button>`)
      .join("");
    [...dots.children].forEach((d, n) => {
      d.onclick = () => {
        i = n;
        paint();
      };
    });
    prev.hidden = photos.length < 2;
    next.hidden = photos.length < 2;
    dots.hidden = photos.length < 2;
  }

  prev.onclick = () => {
    i -= 1;
    paint();
  };
  next.onclick = () => {
    i += 1;
    paint();
  };
  stage.tabIndex = 0;
  stage.onkeydown = (e) => {
    if (e.key === "ArrowRight") next.click();
    if (e.key === "ArrowLeft") prev.click();
  };
  let x = 0;
  stage.addEventListener("touchstart", (e) => {
    x = e.changedTouches[0].clientX;
  }, { passive: true });
  stage.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - x;
    if (Math.abs(dx) > 40) (dx < 0 ? next : prev).click();
  });
  paint();
}
