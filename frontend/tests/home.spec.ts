import { expect, test } from "@playwright/test";

test("switching the artwork preserves playback preferences", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const hand = page.locator('img[src="/motion/gesture.webp"]');
  await expect(hand).toBeVisible();
  await expect(hand.locator("..")).toHaveCSS("animation-play-state", "paused");
  await page.getByRole("button", {name:"Show sound animation"}).click();
  const video = page.locator("main section").first().locator("video");
  await expect(video).toHaveJSProperty("paused", true);
  await page.getByRole("button", {name:"Play animation"}).click();
  await expect(video).toHaveJSProperty("paused", false);
  await page.getByRole("button", {name:"Pause animation"}).click();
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
