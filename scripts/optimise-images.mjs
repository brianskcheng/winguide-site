#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const PHOTO_DIR = "assets/photos";
const SAMPLE = 160;
const WHITE = 242;
const PAD_MIN = 0.02;

function which(name) {
  const home = process.env.LOCALAPPDATA || "";
  const candidates = [
    join(home, "Microsoft/WinGet/Links", `${name}.exe`),
    `${name}.exe`,
    name,
  ];
  for (const bin of candidates) {
    try {
      execFileSync(bin, ["-version"], { stdio: "ignore", windowsHide: true });
      return bin;
    } catch {
      /* next */
    }
  }
  throw new Error(`missing ${name} on PATH`);
}

export const FFMPEG = which("ffmpeg");
export const FFPROBE = which("ffprobe");

function run(bin, args, opts = {}) {
  return execFileSync(bin, args, {
    windowsHide: true,
    maxBuffer: 32 * 1024 * 1024,
    ...opts,
  });
}

export function probeSize(file) {
  const line = run(FFPROBE, [
    "-v", "error",
    "-select_streams", "v:0",
    "-show_entries", "stream=width,height",
    "-of", "csv=p=0",
    file,
  ], { encoding: "utf8" }).trim();
  const [w, h] = line.split(",").map((n) => Number(n));
  return { w, h };
}

export function detectPad(file) {
  const buf = run(FFMPEG, [
    "-v", "error",
    "-i", file,
    "-vf", `scale=${SAMPLE}:${SAMPLE}`,
    "-frames:v", "1",
    "-pix_fmt", "rgb24",
    "-f", "rawvideo",
    "-",
  ]);
  const px = (x, y) => {
    const i = (y * SAMPLE + x) * 3;
    return (buf[i] + buf[i + 1] + buf[i + 2]) / 3;
  };
  const rowWhite = (y) => {
    for (let x = 0; x < SAMPLE; x += 1) if (px(x, y) < WHITE) return false;
    return true;
  };
  const colWhite = (x) => {
    for (let y = 0; y < SAMPLE; y += 1) if (px(x, y) < WHITE) return false;
    return true;
  };
  let t = 0;
  let b = SAMPLE - 1;
  let l = 0;
  let r = SAMPLE - 1;
  while (t < b && rowWhite(t)) t += 1;
  while (b > t && rowWhite(b)) b -= 1;
  while (l < r && colWhite(l)) l += 1;
  while (r > l && colWhite(r)) r -= 1;
  return {
    top: t / SAMPLE,
    bottom: (SAMPLE - 1 - b) / SAMPLE,
    left: l / SAMPLE,
    right: (SAMPLE - 1 - r) / SAMPLE,
  };
}

function even(n) {
  return Math.max(2, Math.floor(n / 2) * 2);
}

export function ratioBucket(w, h) {
  const r = w / h;
  if (r >= 1.2) return "3/2";
  if (r <= 0.85) return "4/5";
  return "1/1";
}

function lqipDataUri(file) {
  const buf = run(FFMPEG, [
    "-v", "error",
    "-i", file,
    "-vf", "scale=24:-2,boxblur=1:1",
    "-frames:v", "1",
    "-f", "webp",
    "-quality", "40",
    "-",
  ]);
  return `data:image/webp;base64,${buf.toString("base64")}`;
}

export function optimisePhoto(srcPath, stem, outDir = PHOTO_DIR) {
  if (!existsSync(srcPath)) return null;
  mkdirSync(outDir, { recursive: true });
  const { w: ow, h: oh } = probeSize(srcPath);
  const pad = detectPad(srcPath);
  const trim =
    pad.top > PAD_MIN || pad.bottom > PAD_MIN || pad.left > PAD_MIN || pad.right > PAD_MIN;
  const inset = trim ? 0.005 : 0;
  let x = even((pad.left + inset) * ow);
  let y = even((pad.top + inset) * oh);
  let cw = even(ow - x - (pad.right + inset) * ow);
  let ch = even(oh - y - (pad.bottom + inset) * oh);
  if (x + cw > ow) cw = even(ow - x);
  if (y + ch > oh) ch = even(oh - y);
  const canCrop = trim && cw >= 8 && ch >= 8;
  const crop = canCrop ? `crop=${cw}:${ch}:${x}:${y},` : "";
  const out1440 = join(outDir, `${stem}-1440.webp`);
  const out720 = join(outDir, `${stem}-720.webp`);
  run(FFMPEG, [
    "-y", "-v", "error",
    "-i", srcPath,
    "-vf", `${crop}scale='min(1440,iw)':-2`,
    "-frames:v", "1",
    "-c:v", "libwebp",
    "-quality", "68",
    out1440,
  ]);
  run(FFMPEG, [
    "-y", "-v", "error",
    "-i", out1440,
    "-vf", "scale='min(720,iw)':-2",
    "-frames:v", "1",
    "-c:v", "libwebp",
    "-quality", "64",
    out720,
  ]);
  const size = probeSize(out1440);
  const src = out720.replace(/\\/g, "/");
  const hi = out1440.replace(/\\/g, "/");
  const entry = {
    src,
    srcset: `${src} 720w, ${hi} 1440w`,
    w: size.w,
    h: size.h,
    ratio: Number((size.w / size.h).toFixed(2)),
    bucket: ratioBucket(size.w, size.h),
    lqip: lqipDataUri(out720),
    stem,
  };
  return entry;
}

export function writeManifest(entries, dir = PHOTO_DIR) {
  mkdirSync(dir, { recursive: true });
  const manifest = {};
  for (const e of entries) {
    if (!e?.stem) continue;
    manifest[e.stem] = e;
  }
  writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifest, null, 2));
  return manifest;
}

export function sweepOrphans(keepNames, dir = PHOTO_DIR) {
  if (!existsSync(dir)) return [];
  const keep = new Set(keepNames);
  keep.add("manifest.json");
  const removed = [];
  for (const name of readdirSync(dir)) {
    if (keep.has(name)) continue;
    unlinkSync(join(dir, name));
    removed.push(name);
  }
  return removed;
}

