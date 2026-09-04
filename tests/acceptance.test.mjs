import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

test("live site meets acceptance strings", () => {
  const html = readFileSync(join(ROOT, "index.html"), "utf8");
  const css = readFileSync(join(ROOT, "styles.css"), "utf8");
  const content = JSON.parse(readFileSync(join(ROOT, "content.json"), "utf8"));
  assert.match(html, /Win Guide Limited/);
  assert.match(html, /穎佳/);
  assert.match(html, /#fabrics/);
  assert.match(html, /#process/);
  assert.match(html, /#gallery/);
  assert.match(html, /#contact/);
  assert.match(html, /WhatsApp/i);
  assert.match(css, /max-width:\s*640px/);
  assert.equal(content.brand.en, "Win Guide Limited");
  assert.equal(content.brand.zh, "穎佳");
  assert.match(content.permissionNote.en, /placeholder/i);
});
