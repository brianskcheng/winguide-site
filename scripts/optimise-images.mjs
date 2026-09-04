#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const PHOTO_DIR = "assets/photos";
const WHITE = 228;
const COVER = 0.82;
const STD_MAX = 22;
const INSET_PX = 6;
const KEEP_FRAC = 0.45;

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

function evenCeil(n) {
  return Math.ceil(Math.max(0, n) / 2) * 2;
}

function evenFloor(n) {
  return Math.max(0, Math.floor(n / 2) * 2);
}

function lum(buf, w, x, y) {
  const i = (y * w + x) * 3;
  return (buf[i] + buf[i + 1] + buf[i + 2]) / 3;
}

export function lineIsPad(buf, w, h, side, offset) {
  const n = side === "left" || side === "right" ? h : w;
  if (offset < 0 || (side === "left" || side === "right" ? offset >= w : offset >= h)) return false;
  let white = 0;
  let sum = 0;
  let sum2 = 0;
  for (let i = 0; i < n; i += 1) {
    const x = side === "left" ? offset : side === "right" ? w - 1 - offset : i;
    const y = side === "top" ? offset : side === "bottom" ? h - 1 - offset : i;
    const v = lum(buf, w, x, y);
    sum += v;
    sum2 += v * v;
    if (v >= WHITE) white += 1;
  }
  const mean = sum / n;
  const std = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
  return white / n >= COVER && mean >= WHITE && std <= STD_MAX;
}

export function padFromRgb(buf, w, h) {
  const walk = (side) => {
    const max = side === "left" || side === "right" ? w : h;
    const cap = Math.max(8, Math.floor(max * 0.25));
    let d = 0;
    while (d < cap && lineIsPad(buf, w, h, side, d)) d += 1;
    return d;
  };
  return {
    top: walk("top"),
    bottom: walk("bottom"),
    left: walk("left"),
    right: walk("right"),
  };
}

export function cropBox(ow, oh, pad, inset = INSET_PX) {
  const maxPad = Math.max(pad.top, pad.bottom, pad.left, pad.right);
  const trim = maxPad >= 1;
  const extra = trim ? inset : 0;
  const x = evenCeil(pad.left + extra);
  const y = evenCeil(pad.top + extra);
  const right = evenFloor(ow - pad.right - extra);
  const bottom = evenFloor(oh - pad.bottom - extra);
  const cw = evenFloor(right - x);
  const ch = evenFloor(bottom - y);
  if (!trim || cw < 8 || ch < 8 || cw < ow * KEEP_FRAC || ch < oh * KEEP_FRAC) {
    return { x: 0, y: 0, cw: ow, ch: oh, trim: false };
  }
  return { x, y, cw, ch, trim: true };
}

export function detectPad(file) {
  const { w, h } = probeSize(file);
  const buf = run(FFMPEG, [
    "-v", "error",
    "-i", file,
    "-frames:v", "1",
    "-pix_fmt", "rgb24",
    "-f", "rawvideo",
    "-",
  ]);
  if (buf.length < w * h * 3) {
    return { top: 0, bottom: 0, left: 0, right: 0 };
  }
  return padFromRgb(buf.subarray(0, w * h * 3), w, h);
}

export function leftoverPad(file) {
  const pad = detectPad(file);
  return Math.max(pad.top, pad.bottom, pad.left, pad.right);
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

function encodeWebp(src, dest, vf, quality) {
  run(FFMPEG, [
    "-y", "-v", "error",
    "-i", src,
    "-vf", vf,
    "-frames:v", "1",
    "-c:v", "libwebp",
    "-quality", String(quality),
    dest,
  ]);
}

function recropInPlace(file) {
  const { w, h } = probeSize(file);
  const box = cropBox(w, h, detectPad(file), 4);
  if (!box.trim) return false;
  const tmp = `${file}.tmp.webp`;
  encodeWebp(file, tmp, `crop=${box.cw}:${box.ch}:${box.x}:${box.y}`, 68);
  renameSync(tmp, file);
  return true;
}

export function ratioBucket(w, h) {
  const r = w / h;
  if (r >= 1.2) return "3/2";
  if (r <= 0.85) return "4/5";
  return "1/1";
}

export function optimisePhoto(srcPath, stem, outDir = PHOTO_DIR) {
  if (!existsSync(srcPath)) return null;
  mkdirSync(outDir, { recursive: true });
  const { w: ow, h: oh } = probeSize(srcPath);
  const box = cropBox(ow, oh, detectPad(srcPath));
  const crop = box.trim ? `crop=${box.cw}:${box.ch}:${box.x}:${box.y},` : "";
  const out1440 = join(outDir, `${stem}-1440.webp`);
  const out720 = join(outDir, `${stem}-720.webp`);
  encodeWebp(srcPath, out1440, `${crop}scale='min(1440,iw)':-2`, 68);
  recropInPlace(out1440);
  recropInPlace(out1440);
  encodeWebp(out1440, out720, "scale='min(720,iw)':-2", 64);
  const size = probeSize(out1440);
  const src = out720.replace(/\\/g, "/");
  const hi = out1440.replace(/\\/g, "/");
  return {
    src,
    srcset: `${src} 720w, ${hi} 1440w`,
    w: size.w,
    h: size.h,
    ratio: Number((size.w / size.h).toFixed(2)),
    bucket: ratioBucket(size.w, size.h),
    lqip: lqipDataUri(out720),
    stem,
  };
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
