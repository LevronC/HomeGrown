import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=metal"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(process.env.BASE_URL || "http://localhost:3000/?story=1", {
    waitUntil: "networkidle",
  });
  const go = async (id) => {
    await p
      .locator("#" + id)
      .evaluate((e) => scrollTo(0, e.offsetTop + innerHeight * 0.25));
    await p.waitForFunction((id) => window.__liveShot?.shotId === id, id);
    await p.waitForTimeout(650);
  };
  await go("team-news");
  for (const lane of ["left", "right"]) {
    await p.getByRole("button", { name: "Dribble " + lane }).click();
    await p.waitForTimeout(1150);
    await p.screenshot({ path: ".cache/review/" + lane + ".jpg" });
  }
  await go("half-time");
  await p
    .getByRole("button", { name: "Stetson University", exact: true })
    .click();
  await p.getByRole("button", { name: "DeLand, Florida", exact: true }).click();
  await p.screenshot({ path: ".cache/review/book.jpg" });
  assert.equal(await p.locator("video").count(),0);
  await go("home-end");
  await p.locator(".chant").click();
  await p.waitForFunction(()=>document.querySelector("#stand-chant").currentTime>.3);
  await p.getByRole("button",{name:"Stop the chant"}).click();
  await p.waitForFunction(()=>document.querySelector("#stand-chant").paused);
  assert.deepEqual(errors, []);
  console.log("Player, story and chant loading passed");
} finally {
  await browser.close();
}
