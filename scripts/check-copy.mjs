#!/usr/bin/env node
/**
 * npm run check:copy: BRIEF 3.3 over all rendered site copy. Renders BASE_URL (a `next start` of the
 * production build, default http://127.0.0.1:3111) at 1440 and 390, with and without reduced motion,
 * scrolls the whole page so every section and client-only layer mounts, and reads every text node
 * (screen-reader-only text included; scripts and styles excluded) plus aria-label, alt and title.
 *
 * Fails on: em or en dashes; the banned words and phrases; emoji; "→" anywhere but between figures
 * (before/after stats such as "30 → 12 min"). Exits 1 and lists each hit with its section.
 */
import { chromium } from "playwright";

const base = process.env.BASE_URL ?? "http://127.0.0.1:3111";

const RULES = [
  ["em or en dash", /[—–]/],
  ["banned word: passionate", /\bpassionate\b/i],
  ["banned word: journey", /\bjourneys?\b/i],
  ["banned word: leverage", /\bleverag(e|es|ed|ing)\b/i],
  ["banned word: seamless", /\bseamless(ly)?\b/i],
  ["banned word: robust", /\brobust(ly|ness)?\b/i],
  ["banned word: cutting-edge", /\bcutting[- ]edge\b/i],
  ["banned word: innovative", /\binnovative\b/i],
  ["banned word: unlock", /\bunlock(s|ed|ing)?\b/i],
  ["banned word: elevate", /\belevat(e|es|ed|ing)\b/i],
  ["banned word: empower", /\bempower(s|ed|ing|ment)?\b/i],
  ["banned word: delve", /\bdelv(e|es|ed|ing)\b/i],
  ["banned word: harness", /\bharness(es|ed|ing)?\b/i],
  ["banned word: synergy", /\bsynerg(y|ies|istic)\b/i],
  ["banned word: game-changer", /\bgame[- ]changer\b/i],
  ['banned phrase: "at the intersection of"', /\bat the intersection of\b/i],
  ['banned phrase: "I build things"', /\bI build things\b/i],
  ["banned word: crafting", /\bcrafting\b/i],
  ['banned phrase: "Hi, I\'m Levi"', /\bHi,? I[’']m Levi\b/i],
  ["emoji", /\p{Extended_Pictographic}/u],
  ['"→" outside a before/after figure', /(?<![\d%x.]\s?)→|→(?!\s?[\d~])/],
];

const hits = new Map();
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=metal"] });
let nodes = 0;
try {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    for (const reducedMotion of ["no-preference", "reduce"]) {
      const page = await browser.newPage({ viewport: { width, height }, reducedMotion });
      await page.goto(new URL("/?story=1",base).href, { waitUntil: "networkidle" });
      // Self-test (CHECK_COPY_SELFTEST=1): plant banned copy to prove the check catches it.
      if (process.env.CHECK_COPY_SELFTEST) await page.evaluate(() => { const p = document.createElement("p"); p.textContent = "A seamless journey \u2014 we harness AI \u2728 Kampala \u2192 DeLand"; document.querySelector("main").append(p); });
      const total = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y <= total; y += Math.round(height * 0.6)) {
        await page.evaluate((y) => window.scrollTo(0, y), y);
        await page.waitForTimeout(60);
        const texts = await page.evaluate(() => {
          const out = [];
          const sectionOf = (el) => el?.closest("main > section")?.id || (el?.closest("footer") ? "footer" : "chrome");
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
            acceptNode: (n) => (n.parentElement?.closest("script,style,noscript,template") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
          });
          for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            const t = n.textContent.replace(/\s+/g, " ").trim();
            if (t) out.push([sectionOf(n.parentElement), t]);
          }
          document.querySelectorAll("[aria-label],[alt],[title]").forEach((el) => {
            for (const a of ["aria-label", "alt", "title"]) {
              const v = el.getAttribute(a);
              if (v) out.push([sectionOf(el), `${a}: ${v}`]);
            }
          });
          out.push(["head", `title: ${document.title}`]);
          const desc = document.querySelector('meta[name="description"]')?.getAttribute("content");
          if (desc) out.push(["head", `description: ${desc}`]);
          return out;
        });
        nodes += texts.length;
        for (const [section, text] of texts) {
          for (const [rule, re] of RULES) {
            if (re.test(text)) {
              const key = `${section} | ${rule} | ${text.slice(0, 160)}`;
              hits.set(key, (hits.get(key) ?? new Set()).add(`${width}${reducedMotion === "reduce" ? " reduced motion" : ""}`));
            }
          }
        }
      }
      await page.close();
    }
  }
} finally {
  await browser.close();
}

if (hits.size) {
  console.log(`check:copy FAILED: ${hits.size} hit(s):`);
  for (const [h, where] of hits) console.log(`  ${h}  (${[...where].join(", ")})`);
  process.exitCode = 1;
} else {
  console.log(`check:copy passed: no dashes, banned words, emoji or stray arrows in ${nodes} text samples (1440 and 390, with and without reduced motion).`);
}
