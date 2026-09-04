import { loadContent, t, bindLang, fillNav, pageShell } from "./site.js";

const data = await loadContent();
const grid = document.getElementById("grid");
const panel = document.getElementById("panel");

function open(shirt, lang) {
  const photo = shirt.photos[0] || "";
  panel.className = "panel is-open";
  panel.innerHTML = `
    ${photo ? `<img src="${photo}" alt="${t(shirt.name, lang)}" />` : ""}
    <h2 class="display" style="font-size:var(--font-size-2xl)">${t(shirt.name, lang)}</h2>
    <p class="muted">${t(shirt.hook, lang)}</p>
    <ul class="specs">${(shirt.specs || []).map((s) => `<li>${t(s, lang)}</li>`).join("")}</ul>
    <button class="btn" type="button" id="close">${lang === "zh" ? "關閉" : "Close"}</button>`;
  document.getElementById("close").onclick = () => {
    panel.className = "panel";
    panel.innerHTML = "";
  };
}

function render(lang) {
  fillNav(data, lang, "shirts.html");
  pageShell(`${t(data.nav.shirts, lang)} — ${t(data.brand, lang)}`);
  document.getElementById("lede").textContent =
    lang === "zh" ? "從專頁帖文整理的設計。點選看規格。" : "Designs from the shop floor. Open a card for the spec.";
  grid.innerHTML = data.shirts
    .map((s) => {
      const src = s.photos[0] || "";
      return `<article class="card" data-id="${s.id}">
        <div class="card__media">${src ? `<img src="${src}" alt="${t(s.name, lang)}" />` : ""}</div>
        <h3 class="card__title">${t(s.name, lang)}</h3>
        <p class="muted">${t(s.hook, lang)}</p>
      </article>`;
    })
    .join("");
  grid.querySelectorAll(".card").forEach((el) => {
    el.onclick = () => open(data.shirts.find((s) => s.id === el.dataset.id), lang);
  });
}

bindLang(render);
