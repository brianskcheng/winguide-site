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

export function fillNav(data, lang, current) {
  const map = [
    ["nav-shirts", "shirts.html", data.nav.shirts],
    ["nav-fabrics", "fabrics.html", data.nav.fabrics],
    ["nav-visit", "visit.html", data.nav.visit],
  ];
  for (const [id, href, label] of map) {
    const a = document.getElementById(id);
    if (!a) continue;
    a.textContent = t(label, lang);
    a.href = href;
    if (current === href) a.setAttribute("aria-current", "page");
  }
  const logo = document.getElementById("logo");
  if (logo) logo.textContent = t(data.wordmark, lang);
}

export function pageShell(title) {
  document.title = title;
}
