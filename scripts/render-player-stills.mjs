import { chromium } from "playwright";
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=metal"],
});
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 900 },
    });
    await page.goto(process.env.BASE_URL || "http://localhost:3000/?story=1", {
      waitUntil: "networkidle",
    });
    await page.addStyleTag({
      content:
        "main,footer,nav,nextjs-portal,.match-settings,a.fixed{visibility:hidden!important}",
    });
    for (const colorScheme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme });
      const dir =
        "public/stills/" + (colorScheme === "dark" ? "night/" : "") + "player";
      await mkdir(dir, { recursive: true });
      for (const id of ["team-news", "home-end", "full-time"]) {
        await page.evaluate(
          (id) =>
            scrollTo(
              0,
              document.getElementById(id).getBoundingClientRect().top +
                scrollY +
                innerHeight * 0.15,
            ),
          id,
        );
        await page.waitForFunction(
          (id) => window.__liveShot?.shotId === id,
          id,
        );
        await page.waitForTimeout(850);
        await sharp(await page.screenshot())
          .webp({ quality: 89 })
          .toFile(dir + "/" + id + "-" + width + ".webp");
      }
    }
    await page.close();
  }
} finally {
  await browser.close();
}
