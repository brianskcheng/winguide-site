#!/usr/bin/env node
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const named = JSON.parse(readFileSync("reference/facebook-export/named-posts.json", "utf8"));

function slug(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function parseShirt(text) {
  const first = text.split("\n").find((l) => l.trim()) || "";
  const nameMatch = first.match(/^The\s+(.+?)(?:\s*(?:--|—|–|---| - )|$)/);
  const name = nameMatch ? nameMatch[1].replace(/[#\u{1F300}-\u{1FAFF}]/gu, "").trim() : first.slice(0, 40);
  const hook = first.replace(/^The\s+.+?(?:--|—|–|---)\s*/, "").replace(/[#\u{1F300}-\u{1FAFF}]/gu, "").trim();
  const specs = [];
  for (const line of text.split("\n")) {
    const t = line.trim();
    if (t.startsWith("-") && t.length < 120 && !/#/.test(t)) specs.push(t.replace(/^-+\s*/, ""));
  }
  return { name, hook, specs: specs.slice(0, 8) };
}

const zhNames = {
  "Classic White": "經典白",
  "Classic White #2": "經典白 II",
  "White Scarlet": "白紅",
  "Checkered Monochrome": "單色格",
  "Actual Checkered Monochrome": "單色格（實着）",
  "Soothing Light-Blue": "舒柔淺藍",
  "Blue Porcelain": "青花瓷",
  "Striped Murasaki": "紫紋",
  "Quintessential Tux Shirt": "禮服翼領",
  "White Diamond": "白鑽",
  "White-Blue Polkadot": "藍白波點",
  "Timeless Azure": "永恆蔚藍",
  "Persian Pink": "波斯粉",
  "White Daphne": "白瑞香",
  "Diamond Indigo": "菱紋靛藍",
  "Vivid Violet": "鮮明紫",
};

const shirts = [];
let testimonial = null;
mkdirSync("assets/photos", { recursive: true });
mkdirSync("assets/brand", { recursive: true });

for (const row of named) {
  if (/Raymond|黃偉文/.test(row.text)) {
    testimonial = {
      name: { en: "Raymond Wong 黃偉文", zh: "黃偉文 Raymond Wong" },
      role: {
        en: "Senior District Director, Manulife PIF. Client for 16 years.",
        zh: "宏利金融 PIF 高級分區總監。十六年客戶。",
      },
      quote: {
        en: "A sixteen-year client. Hear his account of Win Guide shirts.",
        zh: "這十六年來，他是穎佳的尊貴客戶。請聽他對穎佳恤衫的見證。",
      },
      video: "assets/video/raymond-wong.mp4",
      poster: "assets/video/raymond-wong.jpg",
    };
    continue;
  }
  const parsed = parseShirt(row.text);
  if (!parsed.name) continue;
  const id = slug(parsed.name);
  const dests = [];
  row.media
    .filter((u) => /\.(jpg|jpeg|png)$/i.test(u))
    .slice(0, 3)
    .forEach((uri, i) => {
      const src = join("reference/facebook-export", uri.replace("this_profile's_activity_across_facebook/", ""));
      if (!existsSync(src)) return;
      const dest = join("assets/photos", `${id}-${i}${uri.slice(uri.lastIndexOf("."))}`);
      copyFileSync(src, dest);
      dests.push(dest.replace(/\\/g, "/"));
    });
  shirts.push({
    id,
    name: { en: `The ${parsed.name}`, zh: zhNames[parsed.name] ? `The ${parsed.name} · ${zhNames[parsed.name]}` : `The ${parsed.name}` },
    hook: { en: parsed.hook || parsed.name, zh: parsed.hook || parsed.name },
    specs: parsed.specs.map((s) => ({ en: s, zh: s })),
    photos: dests,
  });
}

const logoSrc = "reference/facebook-export/posts/media/Profilepictures_206387805066420/206387811733086.png";
if (existsSync(logoSrc)) copyFileSync(logoSrc, "assets/brand/logo.png");
const coverSrc = "reference/facebook-export/posts/media/Coverphotos_206387815066419/206387801733087.jpg";
if (existsSync(coverSrc)) copyFileSync(coverSrc, "assets/brand/cover.jpg");

const content = {
  brand: { en: "Win Guide Limited", zh: "穎佳" },
  wordmark: { en: "Win Guide", zh: "穎佳" },
  tagline: { en: "Visit Win Guide, exit a winning guy.", zh: "度身訂造 Win Guide，一着襯身變終極 winning guy。" },
  since: { en: "Bespoke shirts in Hong Kong since 1960.", zh: "香港度身訂造襯衫，始於一九六零年。" },
  story: {
    en: "Win Guide Limited makes tailor-made shirts in Causeway Bay. More than sixty years, three hundred cloths, Italian, English and Japanese mills — Thomas Mason among them — cut and sewn in Hong Kong.",
    zh: "穎佳在銅鑼灣度身訂造襯衫。六十多年、三百多款布料，意大利、英國、日本廠布，包括 Thomas Mason，一律香港製造。",
  },
  usps: [
    { en: "300+ fabrics", zh: "三百多款布料" },
    { en: "27 collar styles", zh: "二十七種領型" },
    { en: "25 button colours", zh: "二十五種鈕色" },
    { en: "30 embroidery patterns", zh: "三十種刺繡" },
    { en: "Made in Hong Kong", zh: "香港製造" },
    { en: "Men and women", zh: "男裝女裝" },
  ],
  process: [
    { en: "Measure", zh: "量度" },
    { en: "Choose cloth", zh: "選布" },
    { en: "Fit", zh: "試身" },
    { en: "Deliver", zh: "交付" },
  ],
  nav: {
    shirts: { en: "Shirts", zh: "襯衫" },
    fabrics: { en: "Fabrics", zh: "布料" },
    visit: { en: "Visit", zh: "到店" },
  },
  shirts,
  fabrics: [
    {
      name: { en: "Polyester-cotton", zh: "滌棉" },
      price: "HK$390",
      note: { en: "Everyday cloth. As posted 2021.", zh: "日常布料。二零二一年刊出。" },
    },
    {
      name: { en: "100% cotton", zh: "純棉" },
      price: "HK$530+",
      note: { en: "Core business shirts.", zh: "主力商務襯衫。" },
    },
    {
      name: { en: "Thomas Mason Italian / English cotton", zh: "Thomas Mason 意英純棉" },
      price: "HK$760+",
      note: { en: "Thirty-plus years with the mill. About 20–30% below typical Hong Kong quotes for the same cloth.", zh: "與廠方合作三十多年。同級布料約低兩至三成。" },
    },
  ],
  payments: ["Octopus", "Visa", "Mastercard", "American Express", "UnionPay", "JCB"],
  testimonial,
  visit: {
    address: {
      en: "Rm 4, 12/F, Island Beverley, Causeway Bay, Hong Kong (opposite Sogo)",
      zh: "香港銅鑼灣金百利12樓4室（崇光對面）",
    },
    hours: {
      en: "Mon–Sat 10:00–19:45. Closed Sunday and public holidays.",
      zh: "星期一至六上午十時至晚上七時四十五分。星期日及公眾假期休息。",
    },
    phone: "+852 2895 6868",
    tel: "+85228956868",
    email: "shirt@winguide.com.hk",
    map: "https://www.google.com/maps/search/?api=1&query=Island+Beverley+Causeway+Bay+Hong+Kong",
    facebook: "https://www.facebook.com/winguideshirt",
    instagram: "https://www.instagram.com/winguideshirt",
  },
  videos: [],
};

writeFileSync("content.json", JSON.stringify(content, null, 2));
console.log("shirts", shirts.length, "photos", shirts.reduce((n, s) => n + s.photos.length, 0));
