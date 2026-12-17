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

test("the story releases the walkthrough and playback follows visibility", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", entry => { if (entry.type() === "error") errors.push(entry.text()); });
  await page.goto("/#how-it-works");
  const player = page.locator("#how-it-works video");
  const canvas = page.locator("main canvas");
  await expect(player).toBeInViewport({ratio: .98});
  await expect(canvas).not.toBeInViewport();
  await expect(page.getByRole("main").getByRole("link", { name: "Walkthrough", exact: true })).not.toBeInViewport();
  await expect(player).toHaveJSProperty("paused", false);
  await expect.poll(() => player.evaluate(video => (video as HTMLVideoElement).currentTime)).toBeGreaterThan(.1);
  await expect(page.locator("#chapter-detail")).toContainText("112");
  if (process.env.UPDATE_WALKTHROUGH_PREVIEW) {
    const device = test.info().project.name;
    await page.locator("#how-it-works").screenshot({path: `../docs/walkthrough-${device}.png`});
  }
  await page.locator("#faq").scrollIntoViewIfNeeded();
  await expect(player).toHaveJSProperty("paused", true);
  await player.scrollIntoViewIfNeeded();
  await expect(player).toHaveJSProperty("paused", false);
  await page.getByRole("button", { name: "Pause walkthrough" }).click();
  await page.locator("#faq").scrollIntoViewIfNeeded();
  await player.scrollIntoViewIfNeeded();
  await expect(player).toHaveJSProperty("paused", true);
  expect(errors).toEqual([]);
});

test("reduced motion keeps the walkthrough manual and the FAQ free of artwork", async ({page}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#how-it-works");
  await expect(page.locator("main canvas")).toHaveCSS("opacity", "0");
  await expect(page.locator("#hero-title")).toHaveCSS("animation-name", "none");
  const player = page.locator("#how-it-works video");
  await expect(player).toBeInViewport();
  await expect(player).toHaveJSProperty("paused", true);
  await page.getByRole("button", {name: "04 Compare seven gesture classes"}).click();
  await expect(page.locator("#chapter-detail")).toContainText("80.8%");
  await expect(player).toHaveJSProperty("paused", true);
  await page.getByRole("button", {name: "Play walkthrough"}).click();
  await expect(player).toHaveJSProperty("paused", false);
  await page.getByRole("button", {name: "Pause walkthrough"}).click();
  await expect(page.locator("#faq img, #faq video, #faq canvas")).toHaveCount(0);
  await page.getByText("What should I upload?").click();
  await page.getByText("Do I need a microphone or camera?").click();
  await expect(page.locator("#faq details[open]")).toHaveCount(1);
  await expect(page.locator("#faq details[open] p")).toContainText("live sound");
  await expect(page.getByRole("link", { name: "Try the workspace" })).toHaveAttribute("href", "/workspace");
});

test("the walkthrough still explains all chapters when video is unavailable", async ({page}) => {
  await page.route("**/motion/flow.mp4", route => route.abort());
  await page.goto("/#how-it-works");
  await page.getByRole("button", { name: "05 Save the prediction" }).click();
  await expect(page.locator("#how-it-works [role=img]")).toHaveAccessibleName("Save the prediction");
  await expect(page.locator("#chapter-detail")).toContainText("MongoDB Atlas");
});

test("walkthrough, measured results, FAQ and footer navigation", async ({page}) => {
  await page.goto("/");
  await page.getByRole("link", {name:"How it works"}).click();
  await expect(page).toHaveURL(/#how-it-works$/);
  const steps = page.getByRole("group", { name: "Walkthrough chapters" }).getByRole("button");
  await expect(steps).toHaveCount(5);
  for (const step of await steps.all()) {
    await step.click();
    await expect(step).toHaveAttribute("aria-current", "step");
  }
  await expect(page.locator("#chapter-detail")).toContainText("MongoDB Atlas");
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
