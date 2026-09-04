#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const FF = process.env.FFMPEG || "C:\\Users\\brian\\AppData\\Local\\Microsoft\\WinGet\\Links\\ffmpeg.exe";
const RAW =
  process.env.WG_EXPORT ||
  "C:\\Users\\brian\\AppData\\Local\\Temp\\facebook-winguideshirt-export\\this_profile's_activity_across_facebook\\posts\\media\\videos";

const picks = [
  {
    src: join(RAW, "195560962502268.mp4"),
    dest: "assets/video/intro.mp4",
    poster: "assets/video/intro.jpg",
    caption: { en: "Why a tailor-made shirt.", zh: "為何度身訂造。" },
  },
  {
    src: join(RAW, "861766524430940.mp4"),
    dest: "assets/video/workshop.mp4",
    poster: "assets/video/workshop.jpg",
    caption: { en: "From the workshop.", zh: "工場片段。" },
  },
  {
    src: join(RAW, "277302377555448.mp4"),
    dest: "assets/video/raymond-wong.mp4",
    poster: "assets/video/raymond-wong.jpg",
    caption: { en: "Raymond Wong, client for 16 years.", zh: "黃偉文，十六年客戶。" },
  },
];

mkdirSync("assets/video", { recursive: true });
for (const stale of ["clip-1.mp4", "clip-2.mp4", "clip-3.mp4", "clip-1.jpg", "clip-2.jpg", "clip-3.jpg"]) {
  const p = join("assets/video", stale);
  if (existsSync(p)) unlinkSync(p);
}

const videos = [];
for (const p of picks) {
  if (!existsSync(p.src)) {
    console.warn("missing", p.src);
    continue;
  }
  const client = p.dest.endsWith("raymond-wong.mp4");
  const args = client
    ? ["-y", "-i", p.src, "-c", "copy", "-movflags", "+faststart", p.dest]
    : [
        "-y",
        "-i",
        p.src,
        "-vf",
        "scale=-2:720",
        "-c:v",
        "libx264",
        "-crf",
        "32",
        "-preset",
        "veryfast",
        "-c:a",
        "aac",
        "-b:a",
        "128k",
        "-movflags",
        "+faststart",
        p.dest,
      ];
  const enc = spawnSync(FF, args, { stdio: "inherit" });
  if (enc.status !== 0) throw new Error("ffmpeg failed " + p.src);
  spawnSync(FF, ["-y", "-i", p.dest, "-ss", "00:00:01", "-frames:v", "1", "-update", "1", p.poster], { stdio: "inherit" });
  const mb = statSync(p.dest).size / (1024 * 1024);
  console.log(p.dest, mb.toFixed(2), "MB");
  const cap = client ? 8 : 5;
  if (mb > cap) throw new Error("over " + cap + "MB " + p.dest);
  videos.push({ src: p.dest.replace(/\\/g, "/"), poster: p.poster.replace(/\\/g, "/"), caption: p.caption });
}

const content = JSON.parse(readFileSync("content.json", "utf8"));
content.videos = videos;
writeFileSync("content.json", JSON.stringify(content, null, 2));
console.log("videos", videos.length);
