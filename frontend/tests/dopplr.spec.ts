import { expect, test } from "@playwright/test";

test("guest redirects and responsive landing controls", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard|\/login/);

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "See sound. Read motion." })).toBeVisible();
  await expect(page.getByRole("link", { name: "How it works" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Pause animation" })).toBeVisible();

  const widths = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
  }));
  expect(widths.document).toBeLessThanOrEqual(widths.viewport);
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.reload();
    const overflow = await page.evaluate(() =>
      document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  }
});

test("walkthrough chapters and mobile menu", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "02 Separate motion from background" }).click();
  await expect(page.getByText("Recorded example · Separate motion from background")).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Open navigation" })).toBeFocused();
});

test("registration login profile and logout", async ({ page, request }, testInfo) => {
  test.setTimeout(60_000);
  const email = `phase6-${testInfo.workerIndex}-${Date.now()}@example.com`;
  const password = "Phase6Browser123";
  const registration = await request.post("http://127.0.0.1:8000/register", {
    data: { email, password },
  });
  expect(registration.status()).toBe(201);

  const tokenResponse = await request.post("http://127.0.0.1:8000/token", {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    data: `username=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`,
  });
  expect(tokenResponse.status()).toBe(200);
  const token = await tokenResponse.json();
  await page.goto("/login");
  await page.evaluate((value) => localStorage.setItem("dopplr_token", value), token.access_token);
  await page.goto("/workspace");

  await page.goto("/profile");
  await page.getByLabel("Display name").fill("Phase Six Tester");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Display name updated.")).toBeVisible();

  await page.goto("/dashboard");
  if (page.viewportSize()?.width && page.viewportSize()!.width <= 860) {
    await page.screenshot({ path: "../docs/screenshots-phase6-dashboard-mobile.png", fullPage: true });
  }
  await page.evaluate((value) => localStorage.setItem("dopplr_token", value), token.access_token);
  await page.route("**/metrics", async (route) => {
    if (!["fetch", "xhr"].includes(route.request().resourceType())) {
      await route.continue();
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        model_version: "custom_cnn-1.0",
        timestamp: "2026-12-17T16:56:11.198000",
        accuracy: 0.96428571,
        macro_precision: 0.96753187,
        macro_recall: 0.96428571,
        macro_f1: 0.96428624,
        roc_auc_ovr_macro: 0.99902261,
        support: [52, 52, 52, 52, 52, 52, 52],
        confusion_matrix: [[52,0,0,0,0,0,0],[0,52,0,0,0,0,0],[1,0,51,0,0,0,0],[0,0,7,45,0,0,0],[1,0,0,0,51,0,0],[0,0,0,0,0,52,0],[3,0,0,0,0,1,48]],
        per_class: [],
        roc: Object.fromEntries(Array.from({ length: 7 }, (_, class_id) => [String(class_id), { class_id, fpr: [0, 0.02, 1], tpr: [0, 0.98, 1], auc: 0.999 }])),
      }),
    });
  });
  await page.goto("/metrics");
  await expect(page.getByRole("heading", { name: "Model metrics" })).toBeVisible();
  if (page.viewportSize()?.width && page.viewportSize()!.width <= 860) {
    await page.screenshot({ path: "../docs/screenshots-phase6-metrics-mobile.png", fullPage: false });
  }

  if (page.viewportSize()?.width && page.viewportSize()!.width <= 860) {
    await page.getByRole("button", { name: "Open navigation" }).click();
  }
  await page.evaluate((value) => localStorage.setItem("dopplr_token", value), token.access_token);
  await page.reload();
  if (page.viewportSize()?.width && page.viewportSize()!.width <= 860) {
    await page.getByRole("button", { name: "Open navigation" }).click();
  }
  await page.getByRole("button", { name: "Logout" }).click();
  await expect(page).toHaveURL("http://localhost:3000/");
});
