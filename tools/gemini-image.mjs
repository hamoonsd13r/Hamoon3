// Generate an image with Gemini (the cloud proxy adds the key for generativelanguage.googleapis.com).
// Usage: node tools/gemini-image.mjs <out.png> "<prompt>" [--ref a.png --ref b.png] [--ar 9:16] [--size 2K] [--model gemini-3-pro-image]
import fs from "node:fs";
import path from "node:path";
import "./lib/net.mjs";

const a = process.argv.slice(2);
const opt = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
const refs = a.flatMap((x, i) => (x === "--ref" ? [a[i + 1]] : []));
const pos = a.filter((x, i) => !x.startsWith("--") && !(i > 0 && a[i - 1].startsWith("--")));
const [out, prompt] = pos;
if (!out || !prompt) { console.error("usage: gemini-image.mjs <out.png> <prompt> [--ref img]…"); process.exit(1); }
const model = opt("--model", "gemini-3-pro-image");
const mime = (f) => (/\.jpe?g$/i.test(f) ? "image/jpeg" : "image/png");
const parts = [
  ...refs.map((f) => ({ inline_data: { mime_type: mime(f), data: fs.readFileSync(f).toString("base64") } })),
  { text: prompt },
];
const body = {
  contents: [{ role: "user", parts }],
  generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: opt("--ar", "9:16"), imageSize: opt("--size", "2K") } },
};
for (let attempt = 1; attempt <= 3; attempt++) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": "proxy-injected" },
    body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  const img = j?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData || p.inline_data);
  if (r.ok && img) {
    const d = img.inlineData || img.inline_data;
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, Buffer.from(d.data, "base64"));
    console.log("ok", out);
    process.exit(0);
  }
  console.error(`attempt ${attempt}: HTTP ${r.status}`, JSON.stringify(j).slice(0, 400));
  await new Promise((s) => setTimeout(s, 5000 * attempt));
}
process.exit(2);
