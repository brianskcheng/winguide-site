const KEY = "wg-theme-v3";

export function currentTheme() {
  try {
    return localStorage.getItem(KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function applyTheme(theme) {
  const next = theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", next);
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* private mode */
  }
  const btn = document.getElementById("theme");
  if (btn) {
    btn.textContent = next === "dark" ? "Light" : "Dark";
    btn.setAttribute("aria-pressed", next === "dark" ? "true" : "false");
  }
}

export function bindTheme() {
  applyTheme(currentTheme());
  const btn = document.getElementById("theme");
  if (!btn) return;
  btn.onclick = () => applyTheme(currentTheme() === "dark" ? "light" : "dark");
}
