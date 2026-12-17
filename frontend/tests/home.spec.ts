import { expect, test } from "@playwright/test";

test("account pages keep validation and navigation available", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", {name: "Continue"}).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("valid email");
  await page.getByRole("link", {name: "Create account"}).click();
  await expect(page.getByRole("heading", {name: "Create account"})).toBeVisible();
  await expect(page.getByRole("main").getByLabel("Password")).toHaveAttribute("minlength", "12");
  await page.getByRole("main").getByRole("link", {name: "Sign in"}).click();
  await expect(page.getByRole("heading", {name: "Sign in"})).toBeVisible();
});

test("scroll chapters expose their figures, links and pause control", async ({ page }) => {
  test.setTimeout(60000);
  await page.goto("/");
  const screen = page.locator("main canvas");
  await expect(screen).toBeInViewport();
  await expect(page.getByRole("button", {name: "Pause animation"})).toBeVisible();
  if (process.env.UPDATE_HOME_PREVIEW && !test.info().project.use.isMobile) {
    await expect(screen).toHaveCSS("opacity", "1");
    await expect(page.getByRole("link", {name: "How it works"}).locator("..")).toHaveCSS("opacity", "1");
    await page.screenshot({path: "../docs/homepage.png"});
  }
  for (const id of ["dataset", "network", "prediction"]) {
    await page.getByRole("link", {name: "Scroll to explore"}).click();
    const section = page.locator("#" + id);
    await expect(section).toBeInViewport({ratio: .98});
    for (const block of await section.locator(":scope > div").all()) {
      await expect(block).toHaveCSS("opacity", "1");
      await expect(block).toBeInViewport();
    }
  }
  await page.getByRole("button", {name: "Pause animation"}).click();
  await expect(screen).toHaveCSS("opacity", "0");
  await expect(page.getByRole("button", {name: "Play animation"})).toBeVisible();
  await page.getByRole("link", {name: "View walkthrough"}).click();
  await expect(page.locator("#how-it-works")).toBeInViewport();
});

test("switching the artwork preserves playback preferences", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("main canvas")).toHaveCSS("opacity", "0");
  await expect(page.locator("#hero-title")).toHaveCSS("animation-name", "none");
  const hand = page.locator('img[src="/motion/gesture.webp"]');
  await expect(hand).toBeVisible();
  await expect(hand.locator("..")).toHaveCSS("animation-play-state", "paused");
  await page.getByRole("button", {name:"Show sound animation"}).click();
  const video = page.locator("#faq video");
  await expect(video).toHaveJSProperty("paused", true);
  await page.getByRole("button", {name:"Play illustration"}).click();
  await expect(video).toHaveJSProperty("paused", false);
  await page.getByRole("button", {name:"Pause illustration"}).click();
  await expect(video).toHaveJSProperty("paused", true);
  await page.getByRole("button", {name:"Show gesture animation"}).click();
  await expect(hand.locator("..")).toHaveCSS("animation-play-state", "paused");
});

test("walkthrough, measured results, FAQ and footer navigation", async ({page}) => {
  await page.goto("/");
  await page.getByRole("link", {name:"How it works"}).click();
  await expect(page).toHaveURL(/#how-it-works$/);
  const steps = page.locator("#how-it-works button");
  await expect(steps).toHaveCount(5);
  for (const step of await steps.all()) {
    await step.click();
    await expect(step).toHaveAttribute("aria-current", "step");
  }
  await expect(page.locator("#how-it-works figcaption")).toContainText("MongoDB Atlas");
  await expect(page.locator("#results")).toContainText("96.43%");
  await page.getByText("What should I upload?").click();
  await expect(page.locator("details[open] p")).toContainText("5 MB");
  await page.getByRole("link", {name:"Back to top"}).click();
  await expect(page).toHaveURL(/#top$/);
  await page.getByRole("link", {name:"Model details"}).click();
  await expect(page).toHaveURL(/\/model$/);
  await page.getByRole("link", {name:"FAQs"}).click();
  await expect(page.locator("#faq")).toBeInViewport();
});
