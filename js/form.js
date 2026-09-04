import { t } from "./site.js";

export function mountForm(root, data, lang) {
  if (!root) return;
  const key = data.enquiry?.accessKey;
  if (!key) {
    root.innerHTML = `<p class="muted">${t(data.enquiry.fallback, lang)}</p>`;
    return;
  }
  root.innerHTML = `
    <form class="form" id="enquire" novalidate>
      <input type="hidden" name="access_key" value="${key}" />
      <input type="hidden" name="subject" value="Win Guide enquiry" />
      <input class="hp" type="checkbox" name="botcheck" tabindex="-1" autocomplete="off" />
      <label>${t(data.enquiry.name, lang)}<input name="name" required autocomplete="name" /></label>
      <label>${t(data.enquiry.email, lang)}<input name="email" type="email" required autocomplete="email" /></label>
      <label>${t(data.enquiry.phone, lang)}<input name="phone" type="tel" autocomplete="tel" /></label>
      <label>${t(data.enquiry.message, lang)}<textarea name="message" required></textarea></label>
      <button class="btn" type="submit">${t(data.enquiry.send, lang)}</button>
      <p class="muted" id="form-status" role="status"></p>
    </form>`;
  const form = root.querySelector("form");
  const status = root.querySelector("#form-status");
  form.onsubmit = async (e) => {
    e.preventDefault();
    status.textContent = "";
    try {
      const res = await fetch("https://api.web3forms.com/submit", { method: "POST", body: new FormData(form) });
      const json = await res.json();
      if (!res.ok || json.success === false) throw new Error("fail");
      form.reset();
      status.textContent = t(data.enquiry.ok, lang);
    } catch {
      status.textContent = t(data.enquiry.err, lang);
    }
  };
}
