#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const posts = JSON.parse(
  readFileSync(
    join("reference/facebook-export/posts/profile_posts_1.json"),
    "utf8"
  )
);

const rows = posts.map((p) => {
  const text = (p.data || []).map((d) => d.post || "").filter(Boolean).join("\n");
  const media = [];
  for (const a of p.attachments || []) {
    for (const d of a.data || []) {
      if (d.media?.uri) media.push(d.media.uri);
    }
  }
  return { ts: p.timestamp, title: p.title || "", text, media };
});

const named = rows.filter((r) => /^The /m.test(r.text) || /Raymond|見證|尊貴客戶/.test(r.text));
writeFileSync("reference/facebook-export/named-posts.json", JSON.stringify(named, null, 2));
console.log("posts", rows.length, "named_or_testimonial", named.length);
for (const r of named) {
  const first = r.text.split("\n")[0].slice(0, 80);
  console.log(new Date(r.ts * 1000).toISOString().slice(0, 10), first, "media", r.media.length);
}
