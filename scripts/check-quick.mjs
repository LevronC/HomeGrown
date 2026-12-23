import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch();
const url = new URL("/#quick", process.env.BASE_URL || "http://localhost:3000");
try {
  for (const width of [1440, 390, 320]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 1440 ? 900 : 844 },
      colorScheme: width === 390 ? "dark" : "light",
      reducedMotion: width === 1440 ? "no-preference" : "reduce",
    });
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    // Exercise copy without changing the developer's clipboard.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (text) => {
            window.copied = text;
          },
        },
      });
    });
    await page.goto(url.toString());
    const main = page.locator(".programme");
    await main.waitFor();
    await page
      .getByRole("link", { name: "Skip to main content" })
      .press("Enter");
    await page.locator("#quick-overview:focus").waitFor();
    assert.equal(page.url(), url.toString());
    await page.evaluate(() => document.fonts.ready);
    const face = main.getByRole("img", { name: "Levi Cheptoyek" });
    await face.evaluate((img) => img.decode());
    assert.ok((await face.boundingBox()).y < 400);
    assert.equal(await page.locator("canvas,video").count(), 0);
    assert.equal(await main.evaluate((el) => el.scrollWidth), width);
    const nav = page.getByRole("navigation", { name: "Quick view sections" });
    assert.ok(await nav.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
    const button = (name) => page.getByRole("button", { name, exact: true });
    for (const label of [
      "About",
      "Experience",
      "Projects",
      "Skills",
      "Leadership",
      "Contact",
    ]) {
      await button(label).click();
      await nav
        .locator('[aria-current="location"]')
        .filter({ hasText: label })
        .waitFor();
      const heading = await page
        .locator("#quick-" + label.toLowerCase())
        .boundingBox();
      const header = await page.locator(".q-header").boundingBox();
      assert.ok(heading.y >= header.height && heading.y < 240);
    }
    const email = await page
      .locator('a[href^="mailto:"]')
      .last()
      .getAttribute("href");
    await button("Copy email").last().click();
    assert.equal(await page.evaluate(() => window.copied), email.slice(7));
    const resume = page.getByRole("link", { name: "Download résumé" });
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      resume.click(),
    ]);
    assert.equal(await download.failure(), null);
    assert.match(download.suggestedFilename(), /Levi.*pdf$/);
    assert.equal(await main.locator(".quickRoster article").count(), 6);
    assert.equal(await main.locator(".quickRoster .q-kit").count(), 6);
    await button("Skills").click();
    await button("Python").click();
    await main.getByText("2 projects using Python").waitFor();
    assert.equal(await page.locator("#quick-mukwano").count(), 0);
    await button("Matchday 27, back to top").click();
    await button("Ask the coach").click();
    assert.equal(
      await page.evaluate(() => document.activeElement.tagName),
      "INPUT",
    );
    await page.getByRole("searchbox").fill("Prisma");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /Mukwano/ })
      .click();
    await page.locator("#quick-mukwano:focus").waitFor();
    const simulation = button("Try the Mukwano simulation");
    await simulation.click();
    const replay = page.getByRole("dialog", { name: "Mukwano simulation" });
    for (const mode of ["together", "ordered"]) {
      await replay.locator("select").selectOption(mode);
      for (let step = 0; step < 3; step++) await button("Step").click();
      const expected = mode === "ordered" ? "Held" : "Approved";
      await replay
        .locator(".bench-board span")
        .last()
        .filter({ hasText: expected })
        .waitFor();
    }
    await button("Close").click();
    await replay.waitFor({ state: "hidden" });
    assert.ok(
      await simulation.evaluate(
        (el) => el.getBoundingClientRect().top < innerHeight,
      ),
    );
    assert.equal(page.url(), url.toString());
    await button("Night mode").click();
    assert.equal(await main.getAttribute("data-night"), String(width !== 390));
    await button("Contact").click();
    if (width === 1440) {
      await page.setViewportSize({ width: 1280, height: 720 });
      await button("Contact").click();
      const kick = await button("Kick for me").boundingBox();
      assert.ok(kick.y + kick.height <= 720);
      await page.setViewportSize({ width, height: 900 });
      await button("Contact").click();
    }
    const game = page.getByRole("region", {
      name: "Football penalty challenge",
    });
    const ball = game.getByRole("button", { name: /Football\. Drag/ });
    const score = game.locator('[aria-live="polite"]');
    const expectScore = async (text) =>
      score.filter({ hasText: text }).waitFor();
    await ball.press("ArrowRight");
    await ball.press("Enter");
    await expectScore("Goals 1 / 1");
    const shoot = async (dx, dy) => {
      const { x, y, width: w, height: h } = await ball.boundingBox();
      const cx = x + w / 2,
        cy = y + h / 2;
      assert.ok(Math.abs(cx - width / 2) < 1);
      await page.mouse.move(cx, cy);
      await page.mouse.down();
      await page.mouse.move(cx + dx, cy + dy, { steps: 4 });
      await page.mouse.up();
    };
    await shoot(-10, 28);
    await expectScore("Goals 2 / 2");
    await shoot(65, 30);
    await game.getByText("Wide", { exact: true }).waitFor();
    await shoot(0, 86);
    await game.getByText("Over the bar").waitFor();
    await shoot(0, 8);
    await game.getByText("Too short").waitFor();
    await button("Kick for me").click();
    await expectScore("Goals 3 / 6");
    await button("Reset score").click();
    await expectScore("Goals 0 / 0");
    assert.equal(page.url(), url.toString());
    assert.deepEqual(errors, []);
    await page.close();
    console.log("Quick View passed at", width);
  }
} finally {
  await browser.close();
}
