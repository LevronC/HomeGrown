// BASE_URL defaults to the local dev server. External links are inspected, never followed.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = new URL(process.env.BASE_URL || "http://localhost:3000");
const projects = [
  {
    id: "gripper",
    title: "Gripper",
    repo: "GRIPPER",
    skills: [
      "Python",
      "FastAPI",
      "React",
      "TypeScript",
      "PostgreSQL",
      "pgvector",
      "Redis",
    ],
  },
  {
    id: "mukwano",
    title: "Mukwano",
    repo: "Mukwano-",
    skills: [
      "TypeScript",
      "Fastify",
      "React",
      "PostgreSQL",
      "Prisma",
      "Stripe",
      "Vitest",
      "Playwright",
    ],
  },
  {
    id: "floor",
    title: "Floor-Level Localization",
    repo: "Floor---Level-Localization",
    skills: ["Python", "JavaScript"],
  },
];
const skills = new Set(projects.flatMap((project) => project.skills));
const github = "https://github.com/LevronC";
const contacts = [
  "mailto:kweritlevi@gmail.com",
  "https://www.linkedin.com/in/levi-cheptoyek/",
  github,
  "/resume.pdf",
];

async function checkLinks(scope, expected) {
  const hrefs = await scope
    .locator("a[href]")
    .evaluateAll((links) => links.map((a) => a.getAttribute("href")));
  const actual = hrefs.map((href) =>
    href === "/Levi-Cheptoyek-Resume.pdf" ? "/resume.pdf" : href,
  );
  assert.deepEqual(new Set(actual), new Set(expected));
}

async function checkCoach(scope) {
  const input = scope.getByLabel("Search portfolio");
  await scope.locator("input:focus").waitFor();
  for (const query of ["AWS", "GPA", "skills", "resume", "Bonner"]) {
    await input.fill(query);
    const results = scope
      .locator("button:visible, a:visible")
      .filter({ hasNotText: /^close$/i });
    assert.ok(await results.count(), `Missing coach result for ${query}`);
    if (query === "resume") {
      const pdf = scope.locator('a[href$=".pdf"]:visible');
      assert.ok(await pdf.count(), "Coach should offer the résumé PDF");
    }
  }
}

const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=metal"],
});
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 900 },
      reducedMotion: "reduce",
      isMobile: width === 390,
      hasTouch: width === 390,
    });
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const button = (scope, name) =>
      scope.getByRole("button", { name, exact: true });
    const route = (hash) => page.waitForURL(new URL("/#" + hash, base).href);
    const panel = page.locator(".panelBody");
    const key = (value) => page.keyboard.press(value);

    await page.goto(new URL("/#contact", base).href, {
      waitUntil: "networkidle",
    });
    await panel.waitFor();
    await page
      .getByRole("link", { name: "Skip to main content" })
      .press("Enter");
    assert.equal(new URL(page.url()).hash, "#contact");
    await checkLinks(panel, contacts);

    await key("c");
    await route("coach");
    await checkCoach(panel);
    await key("Escape");
    await route("field");
    await page.locator(".fieldNav").waitFor();
    await key("5");
    await route("skills");
    await button(panel, "Python").waitFor();
    for (const skill of skills) {
      await button(panel, skill).click();
      await route("skills/" + skill);
      await panel
        .getByRole("heading", { name: "Where I used " + skill, exact: true })
        .waitFor();
      const rows = panel.locator(".playrow");
      const expected = projects.filter((p) => p.skills.includes(skill));
      await rows.first().waitFor();
      assert.equal(await rows.count(), expected.length, skill);
      for (const project of expected) {
        assert.equal(
          await rows.filter({ hasText: project.title }).count(),
          1,
          skill,
        );
      }
    }
    for (const project of projects) {
      const skill = project.skills[0];
      await button(panel, skill).click();
      await route("skills/" + skill);
      await panel
        .getByRole("heading", { name: "Where I used " + skill, exact: true })
        .waitFor();
      await panel
        .locator(".playrow")
        .filter({ hasText: project.title })
        .click();
      await route("projects/" + project.id);
      await panel
        .getByRole("heading", { name: project.title, exact: true })
        .waitFor();
      await checkLinks(panel, [github + "/" + project.repo]);
      await button(page, "Show field").click();
      await panel.waitFor({ state: "hidden" });
      await page.goBack();
      await route("skills/" + skill);
      await panel
        .getByRole("heading", { name: "Where I used " + skill, exact: true })
        .waitFor();
      await panel.locator(".playrow").first().waitFor();
    }

    await key("q");
    await route("quick");
    const quick = page.locator(".programme");
    await button(quick, "Ask the coach").click();
    await checkCoach(quick.getByRole("dialog"));
    await key("Escape");
    await quick.getByRole("dialog").waitFor({ state: "hidden" });
    await checkLinks(quick, [
      ...contacts,
      ...projects.map((p) => github + "/" + p.repo),
    ]);
    for (const project of projects) {
      const card = quick.locator("#quick-" + project.id);
      await checkLinks(card, [github + "/" + project.repo]);
    }
    for (const skill of skills) {
      await button(quick, "Skills").click();
      await button(quick, skill).click();
      await quick.locator(".q-filter").filter({ hasText: skill }).waitFor();
      for (const project of projects) {
        assert.equal(
          await quick.locator("#quick-" + project.id).isVisible(),
          project.skills.includes(skill),
          skill + " / " + project.title,
        );
      }
    }
    assert.equal(new URL(page.url()).hash, "#quick");
    assert.deepEqual(errors, []);
    await page.close();
    console.log("Navigation passed at", width);
  }
} finally {
  await browser.close();
}
