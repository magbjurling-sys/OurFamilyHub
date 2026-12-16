import { test } from "vitest";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

// Official design export, 2026-12-16, plus the original icon and locally served fonts.
const hashes =
{
  "design/styles.css": "8d493f8acb11cb70752a2ab41d36177b1db5e2dfeda2702869a098f3563a1b59",
  "icon.png": "c6f6643658ac89233861c074d37d5a53ef72cd6213dbdc6751778ebe5071a2a5",
  "design/tokens/font-files/Fredoka.ttf": "2ba02e68b152868aef9ba28e24b3648c7d457fe6f25c761f2c2c53fb61a73fc8",
  "design/tokens/font-files/PlusJakartaSans.ttf": "89b3fb38aa0d275d7a731d0d817a4f1622b316b4d7fbdedcf02ee9099ff68bc8",
  "design/tokens/colors.css": "22d4d90c7be9a482caab4b5c93da250b04b7181c68718092bbfcddacd31e1232",
  "design/tokens/typography.css": "dfa147b5e71366351285fe189953167338b0fc7de174002746faf39b378a6edb",
  "design/tokens/spacing.css": "12cd0e24d636fbc1bb7d56b00e72ba3c7b0699fbeff8d271456ef7d70e62a7a4",
  "design/tokens/effects.css": "1a97eaff3ebb0bcdbcc3067f6dd57083fc72e397f96327052e71e4fbecc9405a"
};
const read = path => readFileSync(path,"utf8");

test("OurFamilyHub • design source", () => {
  for (const [path, digest] of Object.entries(hashes))
    assert.equal(createHash("sha256").update(readFileSync(path)).digest("hex"), digest, path);
  const css = read("design/styles.css").replace(/@import url\("([^"]+)"\);/g, (_,p) => read("design/"+p));
  const plan = read("design/plan.css");
  for (const [,token] of plan.matchAll(/var\((--[\w-]+)\)/g))
    assert.ok(css.includes(token+":"), token);
  for (const token of ["glow","glass-fill","glass-border","grad-warm","grad-star","grad-progress","font-display","font-body","shadow-glow"])
    assert.ok(plan.includes("var(--ofh-"+token+")"), token);
  assert.ok(plan.includes("prefers-reduced-motion"));
  assert.ok(!css.includes("@import url("));
  assert.ok(!/url\(.*https?:/.test(css));
});

test("OurFamilyHub • bilingual pages use the same design system", () => {
  for (const page of ["index","index.no","guide","guide.no","min-plan","my-plan"]) {
    const html = read(page+".html");
    assert.ok(html.includes('href="design/styles.css"'),page);
    assert.ok(html.includes('src="icon.png"'),page);
    if (page.endsWith("-plan")) {
      assert.ok(html.includes('href="design/plan.css"'),page);
      assert.ok(html.includes("connect-src 'none'"),page);
      assert.ok(!/<svg|mascot|OurFamily<b>|fonts\.googleapis\.com/i.test(html),page);
      assert.ok(html.includes('class="sky"'),page);
    } else {
      assert.ok(html.includes("var(--ofh-grad-warm)"),page);
      assert.ok(html.includes("var(--ofh-font-display)"),page);
      assert.ok(html.includes("var(--ofh-glow)"),page);
    }
  }
});
