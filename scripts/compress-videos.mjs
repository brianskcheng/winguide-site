#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const FF = process.env.FFMPEG || "C:\\Users\\brian\\AppData\\Local\\Microsoft\\WinGet\\Links\\ffmpeg.exe";
const FP = process.env.FFPROBE || join(FF, "..", "ffprobe.exe");

const RAW =
  process.env.WG_EXPORT ||
  "C:\\Users\\brian\\AppData\\Local\\Temp\\facebook-winguideshirt-export\\this_profile's_activity_across_facebook\\posts\\media\\videos";

const picks = [
  {
    src: join(RAW, "277302377555448.mp4"),
    dest: "assets/video/raymond-wong.mp4",
    poster: "assets/video/raymond-wong.jpg",
    caption: { en: "Raymond Wong, client for 16 years.", zh: "黃偉文，十六年客戶。" },
  },
  {
    src: join(RAW, "195560962502268.mp4"),
    dest: "assets/video/intro.mp4",
    poster: "assets/video/intro.jpg",
    caption: { en: "Why a tailor-made shirt.", zh: "為何要度身訂造。" },
  },
];

const extra = [
  join(RAW, "861766524430940.mp4"),
  join(RAW, "861767481097511.mp4"),
  join(RAW, "861767584430834.mp4"),
];
extra.forEach((src, i) => {
  if (existsSync(src)) {
    picks.push({
      src,
      dest: `assets/video/clip-${i + 1}.mp4`,
      poster: `assets/video/clip-${i + 1}.jpg`,
      caption: { en: "From the workshop.", zh: "工場片段。" },
    });
  }
});

mkdirSync("assets/video", { recursive: true });
const videos = [];
for (const p of picks.slice(0, 5)) {
  if (!existsSync(p.src)) {
    console.warn("missing", p.src);
    continue;
  }
  const enc = spawnSync(
    FF,
    ["-y", "-i", p.src, "-vf", "scale=-2:720", "-c:v", "libx264", "-crf", "32", "-preset", "veryfast", "-an", "-movflags", "+faststart", p.dest],
    { stdio: "inherit" }
  );
  if (enc.status !== 0) throw new Error("ffmpeg failed " + p.src);
  spawnSync(FF, ["-y", "-i", p.dest, "-ss", "00:00:01", "-frames:v", "1", "-update", "1", p.poster], { stdio: "inherit" });
  const mb = statSync(p.dest).size / (1024 * 1024);
  console.log(p.dest, mb.toFixed(2), "MB");
  if (mb > 5) throw new Error("over 5MB " + p.dest);
  videos.push({ src: p.dest.replace(/\\/g, "/"), poster: p.poster.replace(/\\/g, "/"), caption: p.caption });
}

const content = JSON.parse(readFileSync("content.json", "utf8"));
content.videos = videos;
writeFileSync("content.json", JSON.stringify(content, null, 2));
console.log("videos", videos.length);
