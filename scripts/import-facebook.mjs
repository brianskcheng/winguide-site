#!/usr/bin/env node
/**
 * Copy a sanitised Facebook export into reference/facebook-export/.
 * Drops DMs, followers, and device files. Fixes latin1-as-UTF-8 mojibake.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync, copyFileSync, statSync, existsSync } from "node:fs";
import { dirname, join, relative, extname } from "node:path";
import { fileURLToPath } from "node:url";

const SITE = dirname(dirname(fileURLToPath(import.meta.url)));
const DEST = join(SITE, "reference", "facebook-export");

const src = process.argv[2];
if (!src || !existsSync(src)) {
  console.error("Usage: node scripts/import-facebook.mjs <unzipped-export-dir>");
  process.exit(1);
}

const DENY = [
  /\/messages\//i,
  /\\messages\\/i,
  /followers/i,
  /devices/i,
  /navigation_bar/i,
  /facebook_gaming/i,
  /fundraisers/i,
  /groups\//i,
  /inbox\//i,
];

const ALLOW = [
  /profile_information\.json$/i,
  /contact_info\.json$/i,
  /profile_posts_1\.json$/i,
  /videos\.json$/i,
  /uncategorized_photos\.json$/i,
  /places_you_have_been_tagged_in\.json$/i,
  /\/album\/\d+\.json$/i,
  /\\album\\\d+\.json$/i,
  /\/media\/InstagramPhotos/i,
  /\/media\/Coverphotos/i,
  /\/media\/Profilepictures/i,
  /\/media\/your_posts/i,
  /\/media\/Mobileuploads/i,
];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

function fixMojibake(buf) {
  const raw = buf.toString("utf8");
  const expanded = raw.replace(/\\u00([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
  return Buffer.from(expanded, "latin1").toString("utf8");
}

function allowed(rel) {
  const norm = rel.replace(/\\/g, "/");
  if (DENY.some((re) => re.test(norm))) return false;
  return ALLOW.some((re) => re.test(norm));
}

mkdirSync(DEST, { recursive: true });
const files = walk(src);
let copied = 0;
for (const abs of files) {
  const rel = relative(src, abs);
  if (!allowed(rel)) continue;
  const dest = join(DEST, rel.replace(/this_profile's_activity_across_facebook[\\/]/, ""));
  mkdirSync(dirname(dest), { recursive: true });
  const ext = extname(abs).toLowerCase();
  if (ext === ".json") {
    const text = fixMojibake(readFileSync(abs));
    writeFileSync(dest, text, "utf8");
  } else {
    copyFileSync(abs, dest);
  }
  copied += 1;
}

writeFileSync(
  join(DEST, "README.md"),
  `# Facebook export (sanitised)

Source: facebook-winguideshirt-2026-09-04. Public posts, albums, profile, and product photos only.

Not included: Messenger inbox, followers, devices, navigation history, gaming, fundraisers.

Encoding: latin1-as-UTF-8 mojibake repaired on JSON files.

Do not commit the original zip.
`
);

console.log(JSON.stringify({ dest: DEST, copied }, null, 2));
