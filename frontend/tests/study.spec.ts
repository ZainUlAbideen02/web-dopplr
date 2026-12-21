import { expect, test } from "@playwright/test";

test("upload shows the predicted class and its assigned action", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("dopplr_token", "display-test"));
  await page.route("**/users/me", route => route.fulfill({ json: { role: "user" } }));
  const actions = ["Push", "Pull", "Move left", "Move right", "Move up", "Move down", "Circle"];
  let predicted = 0;
  await page.route("**/predict", route => route.fulfill({ json: {
    class_id: predicted, confidence: .94, model_version: "test",
    scores: actions.map((_, id) => id === predicted ? .94 : .01),
  } }));
  await page.goto("/workspace");
  const result = page.getByRole("complementary", { name: "Prediction" });
  for (const [id, action] of actions.entries()) {
    predicted = id;
    await page.locator('input[type=file]').setInputFiles(`public/study/class-${id}.png`);
    await expect(result.locator("strong")).toHaveText(`Class ${id} → ${action}`);
  }
  await expect(result).toContainText("94.00% class confidence");
  await expect(result).toContainText("Predicted class → Assigned action");
  await expect(result).not.toContainText(/demo/i);
});

test("model explorer shows every stage and links to the study", async ({ page }) => {
  await page.goto("/model");
  await page.getByRole("link", {name:"Explore layers"}).click();
  const layers = page.locator("#layers");
  const buttons = layers.getByRole("button");
  await expect(buttons).toHaveCount(5);
  const sources = ["motion/flow-0.webp", "motion/flow-1.webp", "study/block-1.png", "study/block-2.png", "study/block-3.png"];
  for (const [index, source] of sources.entries()) {
    const button = buttons.nth(index);
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(layers.locator("img")).toHaveAttribute("src", "/" + source);
    await layers.locator("img").evaluate((image: HTMLImageElement) => image.decode());
  }
  await expect(layers.locator("figcaption")).toContainText("14 × 14 · 80 channels");
  await expect(page.locator("#scores figure")).toContainText("80.8%");
  await page.getByText("How did we train the model?").click();
  await expect(page.getByText(/We gathered 1,820/)).toBeVisible();
  await page.getByRole("link", {name:"See the test results"}).click();
  await expect(page.locator("#findings")).toBeInViewport();
});

test("research class gallery supports keyboard interaction and reduced motion", async ({ page }) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/research");
  await page.getByRole("link", {name:"Explore classes"}).click();
  const gallery = page.locator("#classes");
  await expect(gallery.getByRole("button")).toHaveCount(7);
  const patterns = ["Upper then lower lobes", "Lower-band streak", "Shallow upper arch", "Broad upper band", "Lower then upper lobes", "Diffuse multi-patch pattern", "Upper streak then lower patch"];
  for (let i = 0; i < 7; i++) {
    const button = gallery.getByRole("button", {name:"Class " + i});
    await button.press("Enter");
    await expect(button).toHaveAttribute("aria-pressed","true");
    await expect(gallery.locator("h3")).toHaveText("Class " + i);
    await expect(gallery.locator("figcaption")).toContainText("Spectrogram pattern: " + patterns[i]);
    const image = gallery.locator("figure img");
    await expect(image).toHaveCSS("animation-name", "none");
    await expect(image).toHaveJSProperty("naturalWidth",112);
  }
  await expect(page.locator("#method")).toContainText("1,183");
  await page.getByRole("link", {name:"Explore the network"}).click();
  await expect(page).toHaveURL(/\/model$/);
});
