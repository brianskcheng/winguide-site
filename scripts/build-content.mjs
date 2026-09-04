#!/usr/bin/env node
import { copyFileSync, existsSync, mkdirSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { INFOCARDS, LOGO_GRAPHICS, captionFor } from "./captions.mjs";
import { optimisePhoto, sweepOrphans, writeManifest } from "./optimise-images.mjs";

const REF = "reference/facebook-export";
const PHOTO_DIR = "assets/photos";
const BRAND_DIR = "assets/brand";

const EMOJI =
  /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{20E3}\u{E0020}-\u{E007F}]/gu;

function stripEmoji(s) {
  return String(s)
    .replace(EMOJI, " ")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.!?;:])/g, "$1")
    .trim();
}

function slug(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function parseShirtName(text) {
  const first = stripEmoji(text.split("\n").find((l) => l.trim()) || "");
  const m = first.match(/^The\s+(.+?)(?:\s*(?:--|—|–|\.{1,3}| - )\s*|$)/);
  return m ? m[1].replace(/\s+$/g, "").replace(/\.$/, "") : "";
}

function parseSpecs(text) {
  const out = [];
  for (const line of text.split("\n")) {
    const t = stripEmoji(line).replace(/^[-–—]+\s*/, "").trim();
    if (!t || /^[-–—]+$/.test(t) || t.length > 120 || t.startsWith("#")) continue;
    if (/^(Smart Casual|Business Shirt|禮服恤衫)/i.test(t)) continue;
    if (!line.trim().startsWith("-")) continue;
    if (/Albini|Thomas Mason|Collar|Cuff|Cotton|Linen|Button|Placket|Pattern|monogram|embroidery|stud|Wing|French|thread|fabric|領|鈕|袖|襟|棉|麻|刺繡/i.test(t)) {
      out.push(t);
    }
  }
  const seen = new Set();
  return out.filter((s) => {
    const k = s.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function refPath(uri) {
  return join(REF, uri.replace("this_profile's_activity_across_facebook/", ""));
}

function copyPhoto(src, destName) {
  mkdirSync(PHOTO_DIR, { recursive: true });
  const dest = join(PHOTO_DIR, destName);
  if (!existsSync(src)) return null;
  copyFileSync(src, dest);
  return dest.replace(/\\/g, "/");
}

function photoObj(srcPath, originalName) {
  const cap = captionFor(originalName);
  return {
    src: srcPath,
    kind: cap.kind,
    caption: { en: cap.en, zh: cap.zh },
  };
}

const SHIRT_COPY = {
  "Vivid Violet": {
    zhName: "鮮明紫",
    hook: {
      en: "Purple stripe on white. Floral inner collar, then your mark on the cuff.",
      zh: "白底紫條。領座內側花卉布，袖口再繡上你的記號。",
    },
    specs: [
      { en: "100% cotton", zh: "百分百純棉" },
      { en: "Fine purple stripe on white", zh: "白底紫色幼條" },
      { en: "Floral inner collar", zh: "領座內側花卉布" },
      { en: "Cuff monogram", zh: "袖口刺繡" },
    ],
  },
  "Diamond Indigo": {
    zhName: "菱紋靛藍",
    hook: {
      en: "A tailor-made dress shirt is all you need to look your best each and every day.",
      zh: "一件度身訂造的禮服恤衫，足以讓你每天都精神奕奕。",
    },
  },
  "White Daphne": {
    zhName: "白瑞香",
    hook: {
      en: "Win Guide is not only for winning guys, but also for winning women.",
      zh: "穎佳不只為 winning guys，也為 winning women。",
    },
  },
  "Persian Pink": {
    zhName: "波斯粉",
    hook: {
      en: "Pink was never only for women. A perfectly fitted pink shirt does the talking.",
      zh: "粉紅從來不只屬於女性。一件合身的粉紅恤衫，自會替你說話。",
    },
  },
  "Timeless Azure": {
    zhName: "永恆蔚藍",
    hook: {
      en: "A wearable art piece. Finest Italian cotton, silky to the touch, butterfly weave on the underside.",
      zh: "一件可以穿上的藝術品。最高質意大利純棉，觸感如絲，衣底縫製蝴蝶織花。",
    },
  },
  "White-Blue Polkadot": {
    zhName: "藍白波點",
    hook: {
      en: "A lifelong gift is a shirt that fits. The way you dress reflects who you are.",
      zh: "一生受用的禮物，是一件合身的恤衫。衣着反映你是誰。",
    },
  },
  "White Diamond": {
    zhName: "白鑽",
    hook: {
      en: "Not an ordinary white shirt. Look closely: a subtle diamond weave underneath.",
      zh: "不是普通白恤衫。仔細看：底下藏着精細菱紋。",
    },
  },
  "Quintessential Tux Shirt": {
    zhName: "禮服翼領",
    hook: {
      en: "The soul of a tux shirt is an upright wing-tip collar. Add a bow tie and go anywhere.",
      zh: "禮服恤衫的靈魂是挺拔的翼領。配領結，任何場合都得體。",
    },
  },
  "Actual Checkered Monochrome": {
    zhName: "單色格（實着）",
    hook: {
      en: "A black-and-white check, worn. Personalise the cuff and the inner band.",
      zh: "黑白格子，實着。袖口與領座內側皆可度身。",
    },
  },
  "Classic White #2": {
    zhName: "經典白 II",
    hook: {
      en: "Your usual business shirt, with a hint of flare: double cuff and a hatched inner band.",
      zh: "日常商務恤衫，加一點變化：雙層袖口與斜紋領座。",
    },
  },
  "Striped Murasaki": {
    zhName: "紫紋",
    hook: {
      en: "Bored of the classics? A simple, alluring stripe for work.",
      zh: "經典看膩了？用這款簡潔而迷人的間條，為工作增添魅力。",
    },
  },
  "Blue Porcelain": {
    zhName: "青花瓷",
    hook: {
      en: "A ballistic blue-and-white dress shirt in Thomas Mason cotton.",
      zh: "藍白對比禮服恤衫，Thomas Mason 純棉。",
    },
  },
  "White Scarlet": {
    zhName: "白紅",
    hook: {
      en: "Sharpen a white shirt with scarlet thread and a floral inner collar.",
      zh: "白恤衫配猩紅車線與花卉領座，更見鋒利。",
    },
  },
  "Checkered Monochrome": {
    zhName: "單色格",
    hook: {
      en: "Black-and-white check. Large round single cuffs. Personalise yours.",
      zh: "黑白格子。大圓形單袖口。到店度身。",
    },
    specs: [
      { en: "Black-and-white gingham", zh: "黑白細格" },
      { en: "Large round single cuffs", zh: "大圓形單袖口" },
    ],
  },
  "Soothing Light-Blue": {
    zhName: "舒柔淺藍",
    hook: {
      en: "Breathable linen for summer. Mandarin collar, round cuff, half placket.",
      zh: "夏季透氣麻質。企領、圓袖口、半門襟。",
    },
  },
  "Classic White": {
    zhName: "經典白",
    hook: {
      en: "A must-have for winning guys. Regular collar, grey thread, extra fabric on the inner band.",
      zh: "winning guy 必備。常規領、灰色車線、領座加布。",
    },
  },
};

const SPEC_ZH = {
  "100% high quality cotton": "百分百優質純棉",
  "100% High Quality Cotton": "百分百優質純棉",
  "100% Quality Cotton": "百分百優質純棉",
  "High Quality 100% Cotton": "百分百優質純棉",
  "100% Cotton": "百分百純棉",
  "100% Cotton (Thomas Mason)": "百分百純棉（Thomas Mason）",
  "100% High Quality Italian Cotton - Albini Fabrics": "百分百優質意大利純棉，Albini",
  "Linen": "麻質",
  "Intricate argyle (diamond) pattern": "精細菱形暗花",
  "Small wavy diamond pattern": "細菱形暗花",
  "Spread collar style": "方領",
  "Spread Collar Style": "方領",
  "Spread Collar": "方領",
  "Mini point collar": "細尖領",
  "Hidden Button Collar Style": "暗扣尖領",
  "Regular Collar": "常規領",
  "Round Stand Collar": "圓形企領",
  "Wing Tip Collar": "翼領",
  "Triple button High Collar": "三粒鈕高領",
  "Double Button Spread Collar": "雙鈕方領",
  "Placket front": "傳統前門襟",
  "Placket Front": "傳統前門襟",
  "French Placket (plain front)": "法式前門襟（無明襟）",
  "French front (No Front Placket)": "法式前門襟（無明襟）",
  "Half placket front with 4 buttons": "四粒鈕半門襟",
  "Translucent white buttons": "半透明白鈕",
  "Translucent Light Pink Buttons": "半透明淺粉紅鈕",
  "Sky-blue buttons": "天藍色鈕",
  "Sky Blue Buttons": "天藍色鈕",
  "White Buttons": "白鈕",
  "White Button": "白鈕",
  "Light Green Buttons": "淺綠色鈕",
  "Dark Purple Buttons": "深紫色鈕",
  "Tuxedo studs": "禮服飾鈕",
  "Indigo button holes and thread": "靛藍鈕孔及線",
  "Scarlet button holes and thread": "猩紅鈕孔及線",
  "Oceanic Blue Button holes and thread": "海藍鈕孔及線",
  "Blue Button holes and thread": "藍色鈕孔及線",
  "Olive Green Button holes and thread": "橄欖綠鈕孔及線",
  "Black Button holes and thread": "黑色鈕孔及線",
  "Dark Purple Button holes and thread": "深紫色鈕孔及線",
  "Red & Blue Button Thread and Button Holes": "紅藍鈕線及鈕孔",
  "Red Button thread": "紅色鈕線",
  "Grey Sewing thread colour": "灰色車線",
  "Angled cuffs": "斜角袖口",
  "Angled cuffs with double buttons": "雙鈕斜角袖口",
  "Angled single cuffs": "斜角單袖口",
  "Large round single cuffs": "大圓形單袖口",
  "Single round cuffs": "圓形單袖口",
  "Round single cuff with 2 buttons (loose/tight fit)": "兩粒鈕圓形單袖口（鬆緊可選）",
  "Double Cuff": "雙層袖口",
  "Embroidered Double cuff": "刺繡雙層袖口",
  "Embroidered Double cuff with Scissor Cufflinks": "刺繡雙層袖口，配剪刀袖扣",
  "Indigo floral pattern on inner collar-band and cuffs": "領座及袖口內側靛藍花卉",
  "Blue-white floral pattern on inner collar-band and cuffs": "領座及袖口內側藍白花卉",
  "Multi-coloured Pattern on inner collar-band and cuffs": "領座及袖口內側彩色圖案",
  "Turquoise floral Pattern on inner collar-band and cuffs": "領座及袖口內側青綠花卉",
  "Dark Blue Polkadot Pattern on inner collar-band": "領座內側深藍波點",
  "Blue & Black Pattern on inner collar-band and cuffs": "領座及袖口內側藍黑圖案",
  "Black & White Hatched pattern on inner collar-band": "領座內側黑白斜紋",
  "Violet Pattern on inner collar-band": "領座內側紫色圖案",
  "Red flower-pattern on inner collar-band": "領座內側紅花圖案",
  "Extra fabric on inner collar-band": "領座加布",
  "Butterfly-shaped intricacies on shirt underside": "衣底蝴蝶織花",
  "Embroidered initials": "名字刺繡",
  "Embroidered Initials": "名字刺繡",
  "Embroidered Initials on chest": "胸前名字刺繡",
  "Red monogram on left cuff": "左袖口紅色刺繡",
  "100% 高質意大利純棉 - Albini Fabrics": "百分百優質意大利純棉，Albini",
  "經典暗扣尖領": "經典暗扣尖領",
  "傳統前門襟": "傳統前門襟",
  "精緻織花 (襯衫底部)": "精緻織花（衣底）",
  "天藍色按鈕": "天藍色鈕",
  "海藍色鈕孔和鈕扣線": "海藍鈕孔及鈕線",
  "直統袖": "直統袖",
  "領帶和袖口內則配上花卉圖案": "領座及袖口內側花卉圖案",
  "名字刺繡": "名字刺繡",
  "100% 高質純棉": "百分百優質純棉",
  "細菱形暗花": "細菱形暗花",
  "經典方領": "經典方領",
  "白色按鈕": "白鈕",
  "藍色鈕孔和鈕扣線": "藍色鈕孔及鈕線",
  "領帶內則配上藍黑圖案": "領座內側藍黑圖案",
  "菱形暗花": "菱形暗花",
  "淺綠色按鈕": "淺綠色鈕",
  "橄欖綠鈕孔和鈕扣線": "橄欖綠鈕孔及鈕線",
  "法式前門襟": "法式前門襟",
};

function specPair(en) {
  if (/[\u4e00-\u9fff]/.test(en)) return null;
  const zh = SPEC_ZH[en];
  if (zh && zh !== en) return { en, zh };
  return { en, zh: en };
}

const named = JSON.parse(
  (await import("node:fs")).readFileSync(join(REF, "named-posts.json"), "utf8")
);

mkdirSync(PHOTO_DIR, { recursive: true });
mkdirSync(BRAND_DIR, { recursive: true });

const copied = new Map();
const seenOriginal = new Set();
function take(src, destName, originalName) {
  if (seenOriginal.has(originalName)) {
    return [...copied.values()].find((p) => p._orig === originalName) || null;
  }
  const key = destName;
  if (copied.has(key)) return copied.get(key);
  const path = copyPhoto(src, destName);
  if (!path) return null;
  const obj = photoObj(path, originalName);
  obj._orig = originalName;
  copied.set(key, obj);
  seenOriginal.add(originalName);
  return obj;
}

const FEATURED_IDS = [
  "vivid-violet",
  "diamond-indigo",
  "white-daphne",
  "timeless-azure",
  "persian-pink",
  "actual-checkered-monochrome",
];

const shirts = [];
let testimonial = {
  name: { en: "Raymond Wong", zh: "黃偉文" },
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

for (const row of named) {
  if (/Raymond|黃偉文/.test(row.text)) continue;
  const name = parseShirtName(row.text);
  if (!name) continue;
  const copy = SHIRT_COPY[name] || { zhName: name, hook: { en: name, zh: name } };
  const id = slug(name);
  const photos = [];
  let i = 0;
  for (const uri of row.media) {
    if (!/\.(jpg|jpeg|png)$/i.test(uri)) continue;
    const original = basename(uri);
    if (INFOCARDS.has(original) || LOGO_GRAPHICS.has(original)) continue;
    const src = refPath(uri);
    const destName = `${id}-${i}${original.slice(original.lastIndexOf("."))}`;
    const obj = take(src, destName, original);
    if (obj) {
      photos.push(obj);
      i += 1;
    }
  }
  const specs = [...(copy.specs || [])];
  const seenZh = new Set(specs.map((s) => s.zh));
  for (const s of parseSpecs(row.text)) {
    const pair = specPair(s);
    if (pair && !specs.some((x) => x.en === pair.en) && !seenZh.has(pair.zh)) {
      specs.push(pair);
      seenZh.add(pair.zh);
    }
  }
  shirts.push({
    id,
    name: { en: `The ${name}`, zh: copy.zhName },
    hook: copy.hook,
    specs,
    photos,
  });
}

const extraRoots = [
  join(REF, "posts/media/InstagramPhotos_104435388594296"),
  join(REF, "posts/media/your_posts"),
  join(REF, "posts/media/Coverphotos_206387815066419"),
  join(REF, "posts/media/Mobileuploads_206387808399753"),
];

for (const dir of extraRoots) {
  if (!existsSync(dir)) continue;
  for (const name of readdirSync(dir)) {
    if (!/\.(jpg|jpeg|png)$/i.test(name)) continue;
    if (INFOCARDS.has(name) || LOGO_GRAPHICS.has(name)) continue;
    if (seenOriginal.has(name)) continue;
    take(join(dir, name), `extra-${name}`, name);
  }
}

const logoSrc = join(REF, "posts/media/Profilepictures_206387805066420/206387811733086.png");
if (existsSync(logoSrc)) copyFileSync(logoSrc, join(BRAND_DIR, "logo.png"));

const claimed = new Set();
function claim(pred, label) {
  const hit = [...copied.values()].find((p) => !claimed.has(p.src) && pred(p));
  if (!hit) {
    console.warn(`unclaimed slot: ${label}`);
    return null;
  }
  claimed.add(hit.src);
  return hit;
}
function claimCaption(re, label) {
  return claim((p) => re.test(p.caption.en), label);
}

const trio = (a, b, c) => [a, b, c].filter(Boolean);
const coverSets = [
  trio(
    claimCaption(/purple-and-white striped shirt on a stone/i, "cover-1a"),
    claimCaption(/looking to camera/i, "cover-1b"),
    claimCaption(/pleated skirt, park bench/i, "cover-1c")
  ),
  trio(
    claimCaption(/waterfront promenade/i, "cover-2a"),
    claimCaption(/Light pink shirt with contrast/i, "cover-2b"),
    claimCaption(/corrugated wall/i, "cover-2c")
  ),
  trio(
    claimCaption(/R\. Chung/i, "cover-3a"),
    claimCaption(/escalator/i, "cover-3b"),
    claimCaption(/golden hour/i, "cover-3c")
  ),
  trio(
    claimCaption(/navy blazer/i, "cover-4a"),
    claimCaption(/Star Ferry/i, "cover-4b"),
    claimCaption(/harbour\./i, "cover-4c")
  ),
].filter((s) => s.length === 3);

const whyPhoto = {
  fabrics: claimCaption(/Wall of cloth/i, "why-cloths"),
  collars: claimCaption(/Mandarin collar and rounded cuff/i, "why-collars"),
  made: claimCaption(/Sewing a striped cloth on an industrial/i, "why-made"),
  people: claimCaption(/White tailored shirt on a stone ledge/i, "why-people"),
};

const processPhoto = {
  measure: claimCaption(/Contrast-collar shirts on the cutting table/i, "process-measure"),
  cloth: claimCaption(/Shelves labelled Thomas Mason/i, "process-cloth"),
  fit: claimCaption(/Pressing a white dress shirt/i, "process-fit"),
  deliver: claimCaption(/Three folded shirts beside a tailor/i, "process-deliver"),
};

const workshop = [claimCaption(/Cutters and sewers at work/i, "workshop")].filter(Boolean);
const storefront = [claimCaption(/Island Beverley workshop-shop/i, "shop")].filter(Boolean);
const monograms = [
  claimCaption(/Stacked cuffs embroidered MIRROR/i, "mono-1"),
  claimCaption(/Joyce monogram/i, "mono-2"),
  claimCaption(/B\.C\. monogram/i, "mono-3"),
].filter(Boolean);

const featured = FEATURED_IDS.map((id) => shirts.find((s) => s.id === id)).filter(Boolean);
for (const s of featured) {
  const remaining = s.photos.filter((p) => !claimed.has(p.src));
  const primary =
    remaining.find((p) => p.kind === "person") ||
    remaining.find((p) => p.kind === "product") ||
    remaining[0];
  const extras = remaining.filter((p) => p !== primary).slice(0, 1);
  const picked = [primary, ...extras].filter(Boolean);
  for (const p of picked) claimed.add(p.src);
  s.photos = picked;
}

const content = {
  brand: { en: "Win Guide Limited", zh: "穎佳有限公司" },
  wordmark: { en: "Win Guide", zh: "穎佳" },
  tagline: {
    en: "Visit Win Guide, exit a winning guy.",
    zh: "度身訂造嚟 Win Guide，一著啱身變終極 winning guy。",
  },
  since: {
    en: "Since 1960",
    zh: "始於一九六零",
  },
  origin: {
    en: "Made in Hong Kong",
    zh: "香港製造",
  },
  story: {
    en: "Tailor-made shirts in Causeway Bay. Come in and get measured.",
    zh: "銅鑼灣度身訂造恤衫。到店量身即可。",
  },
  nav: {
    why: { en: "Why", zh: "為甚麼" },
    work: { en: "The work", zh: "作品" },
    testimonials: { en: "Clients", zh: "客戶" },
    how: { en: "How it works", zh: "流程" },
    contact: { en: "Contact", zh: "聯絡" },
  },
  cover: {
    label: { en: "The work, worn", zh: "實着" },
    sets: coverSets,
  },
  why: [
    {
      title: { en: "Dress to impress", zh: "著得體，第一印象" },
      body: { en: "Job interview, client meeting, a first date. Walk in looking like you meant it.", zh: "見工、見客、第一次約會。走進門，人看起來就是認真的。" },
      photo: whyPhoto.people,
    },
    {
      title: { en: "Guaranteed fit, made for you", zh: "保證合身，專為你造" },
      body: { en: "Measured for you, then cloth, collar, buttons and embroidery — an ordinary shirt becomes yours.", zh: "按你的身形量度，再選布、領型、鈕扣與刺繡。一件普通恤衫，變成真正屬於你的一件。" },
      photo: whyPhoto.collars,
    },
    {
      title: { en: "Great value for money", zh: "超值，真材實料" },
      body: { en: "Three hundred-plus mill cloths, experienced tailors, about 20 to 30 percent below typical Hong Kong quotes for the same cloth.", zh: "三百多款廠布、經驗裁縫，同級布料約低兩至三成。" },
      photo: whyPhoto.fabrics,
    },
    {
      title: { en: "A factory still in Hong Kong", zh: "工場仍在香港" },
      body: { en: "A local factory and craft since 1960. Shirtmaking like this is rare now.", zh: "本地工場，手藝始於一九六零。這樣的恤衫工藝，現時已少見。" },
      photo: whyPhoto.made,
    },
  ],
  shirts: featured,
  workshop,
  storefront,
  monograms,
  mills: [
    { name: "Thomas Mason", origin: { en: "Nelson, Lancashire, since 1796", zh: "蘭開夏 Nelson，一七九六年" }, note: { en: "Silverline shirting. Thirty-plus years with the mill.", zh: "Silverline 恤衫布。與廠方合作三十多年。" } },
    { name: "Albini", origin: { en: "Italy", zh: "意大利" }, note: { en: "Used on The Timeless Azure.", zh: "用於永恆蔚藍。" } },
    { name: "Alumo", origin: { en: "Switzerland", zh: "瑞士" }, note: { en: "Swiss cloth on the shop shelves.", zh: "舖內層架上的瑞士布。" } },
    { name: "S.I.C. Tess", origin: { en: "Italy", zh: "意大利" }, note: { en: "Giza 45 Egyptian cotton, 140s/2, 170/2, 200/2, silk.", zh: "Giza 45 埃及棉，140s/2、170s/2、200s/2，以及真絲。" } },
  ],
  process: [
    { title: { en: "Measure", zh: "量度" }, body: { en: "In the Causeway Bay shop. Bring a shirt that fits if you like.", zh: "銅鑼灣舖內量身。可帶一件合身的舊恤衫。" }, photo: processPhoto.measure },
    { title: { en: "Choose cloth", zh: "選布" }, body: { en: "We help you pick cotton, linen or silk for the climate and the job.", zh: "我們按氣候與場合，幫你選棉、麻或絲。" }, photo: processPhoto.cloth },
    { title: { en: "Fit", zh: "試身" }, body: { en: "A fitting before the final sew. We mark what to change.", zh: "車縫前再試身。不合的地方，我們會標出來改。" }, photo: processPhoto.fit },
    { title: { en: "Deliver", zh: "交付" }, body: { en: "Collect in shop, or we send worldwide.", zh: "到店取件，或全球送貨。" }, photo: processPhoto.deliver },
  ],
  fabrics: [
    { name: { en: "Polyester-cotton", zh: "滌棉" }, price: "HK$390", note: { en: "Everyday cloth. As posted 2021; confirm in store.", zh: "日常布料。二零二一年刊出，到店確認現價。" } },
    { name: { en: "100% cotton", zh: "純棉" }, price: "HK$530+", note: { en: "Core business shirts.", zh: "主力商務恤衫。" } },
    { name: { en: "Thomas Mason Italian / English cotton", zh: "Thomas Mason 意英純棉" }, price: "HK$760+", note: { en: "Italian and English mill cotton. Confirm in store.", zh: "意大利與英國廠棉。到店確認現價。" } },
  ],
  payments: [
    { en: "Octopus", zh: "八達通" },
    { en: "Visa", zh: "Visa" },
    { en: "Mastercard", zh: "Mastercard" },
    { en: "American Express", zh: "美國運通" },
    { en: "UnionPay", zh: "銀聯" },
    { en: "JCB", zh: "JCB" },
  ],
  testimonial,
  videos: [
    { src: "assets/video/intro.mp4", poster: "assets/video/intro.jpg", caption: { en: "Why a tailor-made shirt.", zh: "為甚麼要度身訂造。" } },
    { src: "assets/video/workshop.mp4", poster: "assets/video/workshop.jpg", caption: { en: "From the workshop.", zh: "工場片段。" } },
    { src: "assets/video/raymond-wong.mp4", poster: "assets/video/raymond-wong.jpg", caption: { en: "Raymond Wong, client for 16 years.", zh: "黃偉文，十六年客戶。" } },
  ],
  hours: {
    days: { en: "Monday to Saturday, 10:00 a.m. to 7:45 p.m.", zh: "星期一至六，上午十時至晚上七時四十五分。" },
    closed: { en: "Closed Sunday and public holidays.", zh: "星期日及公眾假期休息。" },
  },
  visit: {
    address: {
      en: "Rm 1204, 12/F, Island Beverley, 1 Great George Street, Causeway Bay, Hong Kong (opposite Sogo)",
      zh: "香港銅鑼灣紀利佐治街1號金百利12樓1204室（崇光對面）",
    },
    mtr: { en: "Causeway Bay MTR Exit E, turn right.", zh: "銅鑼灣港鐵 E 出口轉右。" },
    hours: {
      en: "Monday to Saturday, 10:00 a.m. to 7:45 p.m. Closed Sunday and public holidays.",
      zh: "星期一至六上午十時至晚上七時四十五分。星期日及公眾假期休息。",
    },
    office: "+852 2895 6868",
    fax: "+852 2895 3322",
    tel: "+85228956868",
    whatsapp: "+852 6050 7456",
    whatsappTel: "+85260507456",
    whatsappName: { en: "Eddie Cheng, Director", zh: "鄭先生，董事" },
    email: "shirt@winguide.com.hk",
    map: "https://www.google.com/maps/search/?api=1&query=Island+Beverley+1+Great+George+Street+Causeway+Bay+Hong+Kong",
    mapEmbed: "https://maps.google.com/maps?q=Island+Beverley+1+Great+George+Street+Causeway+Bay+Hong+Kong&output=embed",
    facebook: "https://www.facebook.com/winguideshirt",
    instagram: "https://www.instagram.com/winguideshirt",
  },
  enquiry: {
    accessKey: "",
    to: "shirt@winguide.com.hk",
    heading: { en: "Enquire now", zh: "立即查詢" },
    name: { en: "Name", zh: "姓名" },
    email: { en: "Email", zh: "電郵" },
    phone: { en: "Phone", zh: "電話" },
    message: { en: "Message", zh: "內容" },
    send: { en: "Send", zh: "送出" },
    ok: { en: "Sent. We will reply to the address you gave.", zh: "已送出。我們會回覆你留下的電郵。" },
    err: { en: "Could not send. Call or WhatsApp us instead.", zh: "未能送出。請改為致電或 WhatsApp。" },
    fallback: { en: "Call or WhatsApp us. The form will open once the inbox key is in place.", zh: "請致電或 WhatsApp。表格會在郵箱金鑰備妥後開放。" },
  },
  cta: {
    call: { en: "Call the office", zh: "致電舖面" },
    whatsapp: { en: "WhatsApp Eddie", zh: "WhatsApp 鄭董事" },
    enquire: { en: "Enquire now", zh: "立即查詢" },
  },
  ui: {
    cover: { en: "Cover", zh: "封面" },
    whyTitle: { en: "Why Win Guide", zh: "為甚麼選穎佳" },
    workTitle: { en: "Shirts from the shop floor", zh: "舖面做過的恤衫" },
    tesTitle: { en: "Sixteen years", zh: "十六年" },
    monograms: { en: "Monograms", zh: "刺繡" },
    howTitle: { en: "Measure. Cloth. Fit. Deliver.", zh: "量度。選布。試身。交付。" },
    workshop: { en: "Workshop", zh: "工場" },
    shop: { en: "The shop", zh: "舖面" },
    mills: { en: "Mills", zh: "布廠" },
    cloth: { en: "Cloth, as posted 2021", zh: "布料價錢（二零二一年刊出）" },
    contact: { en: "Contact us now", zh: "立即聯絡" },
    map: { en: "Map", zh: "地圖" },
    zoomOpen: { en: "View larger", zh: "放大相片" },
    zoomClose: { en: "Close", zh: "關閉" },
    zoomHint: { en: "Scroll or pinch to zoom. Drag to move.", zh: "滾動或兩指放大，拖移畫面。" },
    toTop: { en: "Back to top", zh: "返回頁頂" },
  },
};

writeFileSync(
  "content.json",
  JSON.stringify(content, (k, v) => (k === "_orig" ? undefined : v), 2)
);

function collectPhotos(node, acc = []) {
  if (!node || typeof node !== "object") return acc;
  if (Array.isArray(node)) {
    for (const x of node) collectPhotos(x, acc);
    return acc;
  }
  if (typeof node.src === "string" && node.caption && /assets\/photos\//.test(node.src)) acc.push(node);
  for (const v of Object.values(node)) collectPhotos(v, acc);
  return acc;
}

const allPhotos = collectPhotos(content);
const srcSeen = new Map();
const capSeen = new Map();
const dupSrc = [];
const dupCap = [];
for (const p of allPhotos) {
  if (srcSeen.has(p.src)) dupSrc.push(p.src);
  else srcSeen.set(p.src, true);
  const cap = p.caption?.en;
  if (cap) {
    if (capSeen.has(cap)) dupCap.push(cap);
    else capSeen.set(cap, true);
  }
}
if (dupSrc.length) throw new Error(`duplicate src: ${dupSrc.join(", ")}`);
if (dupCap.length) throw new Error(`duplicate caption: ${dupCap.join(" | ")}`);

const entries = [];
for (const p of allPhotos) {
  const stem = basename(p.src).replace(/\.(jpg|jpeg|png)$/i, "");
  const meta = optimisePhoto(p.src, stem);
  if (!meta) throw new Error(`optimise failed: ${p.src}`);
  p.src = meta.src;
  p.srcset = meta.srcset;
  p.w = meta.w;
  p.h = meta.h;
  p.ratio = meta.ratio;
  p.bucket = meta.bucket;
  p.lqip = meta.lqip;
  entries.push(meta);
}
writeManifest(entries);

const keep = new Set(["manifest.json"]);
for (const e of entries) {
  keep.add(basename(e.src));
  for (const part of e.srcset.split(",")) {
    const file = part.trim().split(/\s+/)[0];
    if (file) keep.add(basename(file));
  }
}
const removed = sweepOrphans(keep);

writeFileSync(
  "content.json",
  JSON.stringify(content, (k, v) => (k === "_orig" ? undefined : v), 2)
);

const photoCount = featured.reduce((n, s) => n + s.photos.length, 0);
console.log(
  JSON.stringify(
    {
      shirts: featured.length,
      shirtPhotos: photoCount,
      workshop: workshop.length,
      storefront: storefront.length,
      monograms: monograms.length,
      coverSets: coverSets.length,
      claimed: claimed.size,
      optimised: entries.length,
      removed: removed.length,
    },
    null,
    2
  )
);
