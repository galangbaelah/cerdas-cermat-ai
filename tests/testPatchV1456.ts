/** v1.4.56: warna teks komponen mengikuti token tema, dan label pilihan AI tidak mengklaim "BENAR". */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const read = (file: string) => readFileSync(path.join(process.cwd(), file), "utf8");
const dir = "src/components";
for (const file of readdirSync(path.join(process.cwd(), dir), { recursive: true }).map(String)) {
  if (!/\.tsx?$/.test(file)) continue;
  const raw = read(path.join(dir, file)).match(/\btext-(white|rose-\d+|amber-\d+)\b/g);
  assert.equal(raw, null, `${file}: pakai token --accent-fg / --danger / --status-warn-fg, bukan ${raw}`);
}

// Setiap token yang dipakai komponen harus terdefinisi; token kosong membuat warna hilang diam-diam.
const defined = new Set(read("index.html").match(/--[a-z0-9-]+(?=\s*:)/g));
for (const file of readdirSync(path.join(process.cwd(), "src"), { recursive: true }).map(String)) {
  if (!/\.(tsx?|css)$/.test(file)) continue;
  const text = read(path.join("src", file));
  for (const [, name] of text.matchAll(/var\((--[a-z0-9-]+)/g)) {
    assert.ok(defined.has(name) || name.startsWith("--font-"), `${file}: token ${name} tidak terdefinisi`);
  }
}

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const html = read("index.html");
for (const theme of ["obsidian", "kertas"]) {
  const block = html.split(`[data-theme="${theme}"] {`)[1].split("}")[0];
  const token = (name: string) => block.match(new RegExp(`--${name}: (#[0-9A-Fa-f]{6})`))![1];
  for (const [fg, bg] of [["accent-fg", "accent"], ["accent-fg", "accent-hover"], ["danger", "surface-2"], ["status-warn-fg", "surface-2"], ["bg", "danger"], ["bg", "warn"]]) {
    const ratio = contrast(token(fg), token(bg));
    assert.ok(ratio >= 4.5, `${theme} ${fg}/${bg} = ${ratio.toFixed(2)}`);
  }
}

const thread = read("src/components/ChatThread.tsx");
assert.ok(thread.includes("<span>DIPILIH</span>") && !thread.includes("<span>BENAR</span>"));

console.log("ALL v1.4.56 REGRESSION TESTS PASSED");
