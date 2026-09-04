export async function loadContent() {
  return (await fetch("content.json")).json();
}

export function t(node, lang) {
  if (node == null) return "";
  if (typeof node === "string") return node;
  return node[lang] || node.en || "";
}

export function bindLang(render) {
  let lang = localStorage.getItem("wg-lang") || "en";
  const btn = document.getElementById("lang");
  const apply = () => {
    document.documentElement.lang = lang === "zh" ? "zh-Hant" : "en";
    if (btn) btn.textContent = lang === "en" ? "中文" : "EN";
    render(lang);
  };
  if (btn) {
    btn.onclick = () => {
      lang = lang === "en" ? "zh" : "en";
      localStorage.setItem("wg-lang", lang);
      apply();
    };
  }
  apply();
  return () => lang;
}

export function fillNav(data, lang) {
  const map = [
    ["nav-why", "#why", data.nav.why],
    ["nav-work", "#work", data.nav.work],
    ["nav-testimonials", "#testimonials", data.nav.testimonials],
    ["nav-how", "#how", data.nav.how],
    ["nav-contact", "#contact", data.nav.contact],
  ];
  for (const [id, href, label] of map) {
    const a = document.getElementById(id);
    if (!a) continue;
    a.textContent = t(label, lang);
    a.href = href;
  }
  const name = t(data.wordmark, lang);
  const word = document.getElementById("logo-word");
  if (word) word.textContent = name;
  const logo = document.getElementById("logo");
  if (logo) logo.setAttribute("aria-label", name);
}

export function pageShell(title) {
  document.title = title;
}

export function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
