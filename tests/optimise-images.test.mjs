import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { cropBox, leftoverPad, padFromRgb } from "../scripts/optimise-images.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function make(w, h, { t = 0, b = 0, l = 0, r = 0, fill = 30, pad = 255 } = {}) {
  const buf = Buffer.alloc(w * h * 3, fill);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (y < t || y >= h - b || x < l || x >= w - r) {
        const i = (y * w + x) * 3;
        buf[i] = buf[i + 1] = buf[i + 2] = pad;
      }
    }
  }
  return buf;
}

test("padFromRgb finds thick Instagram bars and 3px leftovers", () => {
  const thick = padFromRgb(make(200, 200, { t: 20, b: 20, l: 16, r: 16 }), 200, 200);
  assert.equal(thick.top, 20);
  assert.equal(thick.bottom, 20);
  assert.equal(thick.left, 16);
  assert.equal(thick.right, 16);
  const thin = padFromRgb(make(200, 200, { t: 3, b: 1, l: 2, r: 4 }), 200, 200);
  assert.equal(thin.top, 3);
  assert.equal(thin.bottom, 1);
  assert.equal(thin.left, 2);
  assert.equal(thin.right, 4);
});

test("padFromRgb does not eat a textured white shirt as a bar", () => {
  const buf = make(120, 80, { l: 18, fill: 40, pad: 255 });
  for (let y = 0; y < 80; y += 1) {
    for (let x = 90; x < 120; x += 1) {
      const i = (y * 120 + x) * 3;
      const v = 210 + ((x * 13 + y * 7) % 40);
      buf[i] = buf[i + 1] = buf[i + 2] = v;
    }
  }
  const pad = padFromRgb(buf, 120, 80);
  assert.ok(pad.left >= 16);
  assert.equal(pad.right, 0);
});

test("cropBox insets every side and rounds into the photo", () => {
  const box = cropBox(1000, 800, { top: 40, bottom: 40, left: 30, right: 31 }, 6);
  assert.equal(box.trim, true);
  assert.ok(box.x >= 36);
  assert.ok(box.y >= 46);
  assert.ok(box.x + box.cw <= 1000 - 36);
  assert.ok(box.y + box.ch <= 800 - 46);
  const clean = cropBox(640, 480, { top: 0, bottom: 0, left: 0, right: 0 });
  assert.equal(clean.trim, false);
  assert.equal(clean.x, 0);
  assert.equal(clean.cw, 640);
});

test("published 1440 photos have no leftover white bar", () => {
  const dir = join(ROOT, "assets/photos");
  const files = readdirSync(dir).filter((f) => f.endsWith("-1440.webp"));
  assert.ok(files.length > 0);
  const leftover = [];
  for (const f of files) {
    const n = leftoverPad(join(dir, f));
    if (n >= 1) leftover.push(`${f}:${n}`);
  }
  assert.deepEqual(leftover, []);
});
