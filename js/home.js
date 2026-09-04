import { loadContent, t, bindLang, fillNav, pageShell } from "./site.js";

const data = await loadContent();

function render(lang) {
  fillNav(data, lang, "index.html");
  pageShell(`${t(data.brand, lang)} / ${t(data.brand, lang === "en" ? "zh" : "en")}`);
  document.getElementById("tagline").textContent = t(data.tagline, lang);
  document.getElementById("since").textContent = t(data.since, lang);
  document.getElementById("story").textContent = t(data.story, lang);
  document.getElementById("usps").innerHTML = data.usps.map((u) => `<li>${t(u, lang)}</li>`).join("");
  document.getElementById("process").innerHTML = data.process.map((p) => `<li>${t(p, lang)}</li>`).join("");
  const tes = data.testimonial;
  if (tes) {
    document.getElementById("tes-name").textContent = t(tes.name, lang);
    document.getElementById("tes-role").textContent = t(tes.role, lang);
    document.getElementById("tes-quote").textContent = t(tes.quote, lang);
  }
  const clip = document.getElementById("clips");
  clip.innerHTML = (data.videos || [])
    .map(
      (v) =>
        `<figure><video controls preload="metadata" poster="${v.poster}" src="${v.src}"></video><figcaption class="muted">${t(v.caption, lang)}</figcaption></figure>`
    )
    .join("");
}

bindLang(render);
