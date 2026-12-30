import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=metal"],
});
const base = process.env.BASE_URL || "http://localhost:3000";
await mkdir(".cache/review", { recursive: true });
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 900 },
    });
    const errors = [];
    const models = new Set();
    page.on("response", (response) => {
      const path = new URL(response.url()).pathname;
      if (response.ok() && path.startsWith("/scans/") && path.endsWith(".glb"))
        models.add(path);
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (
        /Shader Error|synchronously unmount a root|removeChild|Street detail unavailable/.test(
          m.text(),
        )
      )
        errors.push(m.text());
    });
    await page.goto(base, { waitUntil: "networkidle" });
    await page.locator("canvas").first().waitFor();
    await page.waitForTimeout(3300);
    await page.screenshot({ path: ".cache/review/kickoff" + width + ".jpg" });
    const click = (label) =>
      page.getByRole("button", { name: label, exact: true }).first().click();
    await click("Guided tour");
    for (const zone of [
      "about",
      "projects",
      "experience",
      "leadership",
      "skills",
      "contact",
    ]) {
      await page.waitForURL("**/#" + zone);
      await page.locator(".panel h2").waitFor();
      if (zone === "about") {
        for (const [label, slug] of [
          ["Close-up", "/close"],
          ["Side", "/side"],
          ["Back", "/back"],
          ["Full player", "/field"],
          ["Front", ""],
        ]) {
          await click(label);
          await page.waitForURL("**/#about" + slug);
          await page
            .getByRole("button", { name: label, exact: true, pressed: true })
            .waitFor();
          assert.equal(
            await page.locator(".playerViews [aria-pressed=true]").innerText(),
            label,
          );
        }
        await page.locator(".profile27").getByText("Levi Cheptoyek").waitFor();
        const body = page.locator(".panelBody");
        const bio = await body.innerText();
        assert.match(bio, /Uganda/i);
        await body.getByRole("button", { name: /Summer 2027/i }).click();
        await body.locator("#internship-areas[open] summary:focus").waitFor();
        assert.equal(await body.locator("#internship-areas li").count(), 7);
        for (const [title, example] of [
          [/education/i, /College of Arts/i],
          [/honors.*leadership/i, /Bonner Scholar/i],
          [/coursework/i, /Discrete Mathematics/i],
          [/technical interests/i, /Distributed Systems/i],
          [/personal interests/i, /Learning Languages/i],
          [/what I.*looking for/i, /Quantitative Development/i],
        ]) {
          const section = body.locator("details").filter({
            has: page.locator("summary", { hasText: title }),
          });
          if (!(await section.evaluate((el) => el.open)))
            await section.locator("summary").click();
          const item = section.getByText(example).first();
          await item.waitFor();
          await item.scrollIntoViewIfNeeded();
        }
        assert.ok(await body.evaluate((el) => el.scrollTop > 0));
        assert.ok(
          await body.evaluate((el) => el.scrollWidth <= el.clientWidth),
        );
        await page
          .locator(".panel footer")
          .getByRole("button", { name: /Next/i })
          .waitFor();
      }
      if (zone === "experience") {
        await page.getByRole("heading", { name: "AdventHealth" }).waitFor();
        await click("Airtel Uganda");
        await page.waitForURL("**/#experience/airtel");
        await page.getByRole("heading", { name: "Airtel Uganda" }).waitFor();
        await page.keyboard.press("ArrowRight");
        await page
          .getByRole("heading", { name: "Stetson University" })
          .waitFor();
        await click("The Salvation Army");
        await page
          .getByRole("heading", { name: "The Salvation Army" })
          .waitFor();
        await page
          .locator(".timeline button[aria-pressed=true]")
          .getAttribute("aria-label")
          .then((label) => assert.equal(label, "The Salvation Army"));
      }
      if (zone === "leadership") {
        await page.locator(".captains button").nth(1).click();
        await page.waitForURL("**/#leadership/1");
        await page
          .getByText("VP, ColorStack", { exact: true })
          .first()
          .waitFor();
      }
      if (zone === "skills") {
        await click("FastAPI");
        await page.waitForURL("**/#skills/FastAPI");
        await page
          .locator(".panel .playrow")
          .filter({ hasText: "Gripper" })
          .waitFor();
      }
      if (zone === "projects") {
        await page.locator(".panel .playrow").nth(1).click();
        await page
          .getByRole("region", { name: "Mukwano match simulation" })
          .waitFor();
        await click("Step");
        await page.getByText("Reads 1").first().waitFor();
      }
      if (zone !== "contact")
        await page.locator(".panel footer .primary").click();
    }
    await click("Left");
    await click("Show field");
    await page
      .getByRole("button", { name: "Show panel ↑", exact: true })
      .press("Enter");
    await page.getByRole("heading", { name: "Take a penalty" }).waitFor();
    await page.keyboard.press("Escape");
    await page.locator(".marker").first().waitFor();
    assert.equal(await page.locator(".marker").count(), 6);
    assert.equal(
      models.size,
      0,
      "The pitch loaded exterior scans ahead of time",
    );
    await click("DeLand view");
    await page.waitForURL("**/#field/deland");
    await page.locator(".marker").first().waitFor({ state: "detached" });
    await page.waitForTimeout(2650);
    await page.screenshot({ path: ".cache/review/deland-" + width + ".jpg" });
    for (const [label, slug] of [
      ["West gate", "west"],
      ["South gate", "south"],
    ]) {
      await click(label);
      await page.waitForURL("**/#field/" + slug);
      await page.getByRole("button", { name: label, pressed: true }).waitFor();
      await page.waitForTimeout(2700);
      await page.screenshot({
        path: ".cache/review/" + slug + "-" + width + ".jpg",
      });
      if (width === 1440) {
        await page.mouse.move(690, 480);
        await page.mouse.wheel(0, -1500);
        await page.waitForTimeout(1000);
        await page.screenshot({ path: ".cache/review/" + slug + "-close.jpg" });
        await click("Reset camera");
      }
    }
    assert.equal(models.size, 10, "Expected six people and four cars outside");
    await page.keyboard.press("ArrowLeft");
    await page.waitForURL("**/#field/west");
    await page.keyboard.press("ArrowLeft");
    await page.waitForURL("**/#field/deland");
    await click("Back to pitch");
    await page.waitForURL("**/#field");
    await page.locator(".marker").first().waitFor({ state: "visible" });
    await page.locator(".marker").first().press("Enter");
    await page.waitForURL("**/#about");
    await page.keyboard.press("Escape");
    await page.locator(".marker").first().waitFor();
    await page.keyboard.press("n");
    await page.waitForFunction(
      () => document.documentElement.dataset.match === "day",
    );
    await page.keyboard.press("c");
    await page.getByLabel("Search portfolio").fill("Prisma");
    await page.locator(".panel .playrow").first().click();
    await page.waitForURL("**/#projects/mukwano");
    await page.keyboard.press("q");
    await click("Python");
    assert.equal(
      await page
        .locator(".programme summary")
        .filter({ hasText: "Mukwano" })
        .count(),
      0,
    );
    await page
      .getByRole("navigation", { name: "Quick view sections" })
      .getByRole("button", { name: "Contact", exact: true })
      .click();
    await page.locator("#quick-contact").waitFor();
    assert.equal(await page.locator("video").count(), 0);
    assert.deepEqual(errors, []);
    console.log(width, "passed");
    await page.close();
  }
} finally {
  await browser.close();
}
