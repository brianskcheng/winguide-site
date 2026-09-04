async function load() {
  const data = await (await fetch("content.json")).json();
  let lang = "en";
  const $ = (id) => document.getElementById(id);
  const t = (node) => (typeof node === "string" ? node : node?.[lang] || node?.en || "");
  function render() {
    document.documentElement.lang = lang === "zh" ? "zh-Hant" : "en";
    $("brand").textContent = t(data.brand);
    $("brandLine").textContent = `${data.brand.en} · ${data.brand.zh}`;
    $("tagline").textContent = t(data.tagline);
    $("fabricsText").textContent = t(data.fabrics);
    $("processList").innerHTML = (data.process || []).map((p) => `<li>${t(p)}</li>`).join("");
    $("galleryGrid").innerHTML = [1, 2, 3, 4].map((i) => `<div class="ph">Photo ${i}</div>`).join("");
    $("wa").textContent = data.contact?.whatsapp || "placeholder";
    $("phone").textContent = data.contact?.phone || "placeholder";
    $("address").textContent = data.contact?.address || "Hong Kong";
    $("note").textContent = t(data.permissionNote);
    $("lang").textContent = lang === "en" ? "中文" : "EN";
    document.title = `${data.brand.en} / ${data.brand.zh}`;
  }
  $("lang").onclick = () => {
    lang = lang === "en" ? "zh" : "en";
    render();
  };
  render();
}
load();
