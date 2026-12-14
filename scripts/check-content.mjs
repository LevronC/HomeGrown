#!/usr/bin/env node
/**
 * npm run check:content: fails if any [CONFIRM] text would render in the production build.
 *
 * Renders BASE_URL (a `next start` of the production build, default http://127.0.0.1:3111) at 1440
 * and 390, with and without reduced motion, scrolls the whole page so every section and every
 * client-only layer mounts, and collects every rendered [CONFIRM] (visible text, aria-label, alt,
 * title, and <Confirm> placeholders). Prints what blocks the build and exits 1 if anything does.
 * Also lists [CONFIRM] strings shipped in client chunks (informational: shipped, not rendered).
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const base = process.env.BASE_URL ?? "http://127.0.0.1:3111";
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=metal"] });
const found = new Map();
try {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    for (const reducedMotion of ["no-preference", "reduce"]) {
      const page = await browser.newPage({ viewport: { width, height }, reducedMotion });
      await page.goto(new URL("/?story=1",base).href, { waitUntil: "networkidle" });
      const total = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y <= total; y += Math.round(height * 0.6)) {
        await page.evaluate((y) => window.scrollTo(0, y), y);
        await page.waitForTimeout(60);
        const hits = await page.evaluate(() => {
          const out = [];
          const sectionOf = (el) => el.closest("main > section, footer")?.id || (el.closest("footer") ? "footer" : "?");
          // Placeholders (<Confirm>) and any loose [CONFIRM] text, each credited to the section holding it.
          document.querySelectorAll("[data-confirm]").forEach((el) => out.push(`${sectionOf(el)} | ${el.getAttribute("data-confirm")}`));
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            if (n.parentElement?.closest("[data-confirm]") || !/\[CONFIRM/i.test(n.textContent)) continue;
            const visible = n.parentElement && n.parentElement.getClientRects().length > 0;
            if (visible) out.push(`${sectionOf(n.parentElement)} | text: ${n.textContent.trim().slice(0, 160)}`);
          }
          document.querySelectorAll("[aria-label],[alt],[title]").forEach((el) => {
            for (const a of ["aria-label", "alt", "title"]) {
              const v = el.getAttribute(a);
              if (v && /\[CONFIRM/i.test(v)) out.push(`${sectionOf(el)} | ${a}: ${v}`);
            }
          });
          return out;
        });
        const mode = `${width}${reducedMotion === "reduce" ? " reduced motion" : ""}`;
        for (const h of hits) found.set(h, (found.get(h) ?? new Set()).add(mode));
      }
      await page.close();
    }
  }
} finally {
  await browser.close();
}

const chunks = path.join(process.cwd(), ".next/static/chunks");
const shipped = [];
if (fs.existsSync(chunks)) {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
  for (const f of walk(chunks).filter((f) => f.endsWith(".js"))) {
    for (const m of fs.readFileSync(f, "utf8").matchAll(/\[CONFIRM:[^\]"`]{0,120}/g)) shipped.push(`${path.relative(process.cwd(), f)}: ${m[0]}`);
  }
}

if (shipped.length) {
  console.log(`Shipped in client chunks (not necessarily rendered): ${shipped.length}`);
  for (const s of [...new Set(shipped)]) console.log(`  ${s}`);
}
if (found.size) {
  console.log(`check:content FAILED: ${found.size} [CONFIRM] item(s) render in the production build:`);
  for (const [h, where] of found) console.log(`  ${h}  (${[...where].join(", ")})`);
  process.exitCode = 1;
} else {
  console.log("check:content passed: no [CONFIRM] text renders (1440 and 390, with and without reduced motion).");
}
