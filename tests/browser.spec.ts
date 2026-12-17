import { test, expect, type Page } from "@playwright/test";

test.beforeEach(({ page }) => {
  page.on("pageerror", (error) => {
    throw error;
  });
});

async function openTrade(page: Page) {
  await page.goto("/trade");
  await page.getByLabel("Close tour").click();
  await expect(page.locator(".event").first()).toBeVisible();
  await expect(page.locator(".mainChart canvas").first()).toBeVisible();
}

test("Auto entry, restored replay, notes, screenshots and CSV export", async ({ page }) => {
  await openTrade(page);
  await page.getByTitle("Tới tín hiệu tiếp theo").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Vì sao vào lệnh ở đây?");
  await dialog.getByText("Theo lệnh này").click();
  const close = page.getByRole("button", { name: "Đóng lệnh", exact: true });
  await expect(close).toBeVisible();
  await page.getByLabel("Pause", { exact: true }).click();
  const cursor = await page.getByLabel("Replay", { exact: true }).inputValue();
  await page.reload();
  await expect(close).toBeVisible();
  await expect(page.getByLabel("Replay", { exact: true })).toHaveValue(cursor);
  await close.click();
  await expect(close).toBeHidden();
  await page.goto("/journal");
  await page.getByText("Chi tiết", { exact: true }).click();
  await expect(dialog.locator("img")).toHaveCount(2);
  for (const alt of ["Entry", "Exit"])
    await expect(dialog.getByAltText(alt)).toHaveAttribute("src", /^data:image/);
  await page.getByLabel("Ghi chú & bài học").fill("Đợi nến xác nhận");
  await page.getByText("Lưu ghi chú").click();
  await expect(dialog).toBeHidden();
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "CSV" }).click();
  expect((await file).suggestedFilename()).toMatch(/\.csv$/);
  await page.goto("/trade");
  await expect(page.locator(".event").first()).toBeVisible();
  await page.getByTitle("Lùi một nến").click();
  await expect(page.getByLabel("Replay", { exact: true })).toHaveValue(String(Number(cursor) - 1));
  await page.goto("/journal");
  await page.getByText("Chi tiết", { exact: true }).last().click();
  await expect(page.getByLabel("Ghi chú & bài học")).toHaveValue("Đợi nến xác nhận");
});

test("Manual entry persists after reload and the mentor answers locally", async ({ page }) => {
  await openTrade(page);
  await page.getByText("Thủ công", { exact: true }).click();
  await page.getByRole("button", { name: "BUY", exact: true }).click();
  await expect(page.locator(".dockBody")).toContainText("/100");
  await page.reload();
  await expect(page.locator(".dockBody")).toContainText("Đóng lệnh");
  await page.getByLabel("Mentor", { exact: true }).click();
  await page.getByText("Tại sao chưa SELL?").click();
  await expect(page.locator(".chatHistory p")).toHaveCount(2);
  await expect(page.locator(".chatHistory p").last()).not.toBeEmpty();
});

test("Going back before a manual entry archives it and preserves the earlier cursor", async ({
  page,
}) => {
  await openTrade(page);
  await page.getByText("Thủ công", { exact: true }).click();
  await page.getByRole("button", { name: "SELL", exact: true }).click();
  await expect(page.locator(".dockBody")).toContainText("Đóng lệnh");
  const replay = page.getByLabel("Replay", { exact: true });
  const current = Number(await replay.inputValue());
  await page.getByTitle("Lùi một nến").click();
  await expect(page.locator(".dockBody")).toContainText("BUY");
  await page.keyboard.press("ArrowLeft");
  await expect(replay).toHaveValue(String(current - 2));
  await expect(page.locator(".dockBody")).toContainText("BUY");
  await page.reload();
  await expect(replay).toHaveValue(String(current - 2));
  await page.goto("/journal");
  await expect(page.locator("tbody")).toContainText("Đã tua qua");
  await page.getByLabel("Result").selectOption("open");
  await expect(page.locator("tbody tr")).toHaveCount(0);
});

/** Drop worker replies while `holdAnalysis` is set, so a reload always beats the analysis. */
async function holdableAnalysis(page: Page) {
  await page.addInitScript(() => {
    const flags = window as unknown as { holdAnalysis?: boolean };
    const native = Object.getOwnPropertyDescriptor(Worker.prototype, "onmessage")!;
    Object.defineProperty(Worker.prototype, "onmessage", {
      configurable: true,
      get: native.get,
      set(this: Worker, listener: ((this: Worker, e: MessageEvent) => unknown) | null) {
        native.set!.call(
          this,
          listener &&
            ((e: MessageEvent) => {
              if (!flags.holdAnalysis) listener.call(this, e);
            }),
        );
      },
    });
  });
  return (hold: boolean) =>
    page.evaluate((v) => ((window as unknown as { holdAnalysis?: boolean }).holdAnalysis = v), hold);
}

test("Reloading before the analysis of an earlier candle finishes keeps that candle", async ({ page }) => {
  const hold = await holdableAnalysis(page);
  await openTrade(page);
  await page.getByText("Thủ công", { exact: true }).click();
  await page.getByRole("button", { name: "SELL", exact: true }).click();
  await expect(page.locator(".dockBody")).toContainText("Đóng lệnh");
  const replay = page.getByLabel("Replay", { exact: true });
  const current = Number(await replay.inputValue());
  await hold(true);
  await page.getByTitle("Lùi một nến").click();
  await expect(replay).toHaveValue(String(current - 1));
  await page.reload();
  await expect(page.locator(".event").first()).toBeVisible();
  await expect(replay).toHaveValue(String(current - 1));
  await expect(page.locator(".dockBody")).not.toContainText("Đóng lệnh");
  await page.goto("/journal");
  await expect(page.locator("tbody")).toContainText("Đã tua qua");
  await page.getByLabel("Result").selectOption("open");
  await expect(page.locator("tbody tr")).toHaveCount(0);
});

test("Stepping back and forward again before analysis keeps the open trade", async ({ page }) => {
  const hold = await holdableAnalysis(page);
  await openTrade(page);
  await page.getByText("Thủ công", { exact: true }).click();
  await page.getByRole("button", { name: "SELL", exact: true }).click();
  await expect(page.locator(".dockBody")).toContainText("Đóng lệnh");
  const replay = page.getByLabel("Replay", { exact: true });
  const current = await replay.inputValue();
  await hold(true);
  await page.getByTitle("Lùi một nến").click();
  await expect(replay).toHaveValue(String(Number(current) - 1));
  await page.getByTitle("Tiến một nến").click();
  await expect(replay).toHaveValue(current);
  await page.reload();
  await expect(page.locator(".event").first()).toBeVisible();
  await expect(replay).toHaveValue(current);
  await expect(page.locator(".dockBody")).toContainText("Đóng lệnh");
});

test("Dukascopy CSV, settings persistence and mobile Replay", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/settings");
  const data = ["Gmt time,Open,High,Low,Close,Volume"];
  for (let i = 0; i < 240; i++) {
    const time = new Date(Date.UTC(2025, 2, 4, 10, i)).toISOString().slice(11, 23);
    data.push("04.03.2025 " + time + ",2350,2352,2349,2351,10");
  }
  await page
    .locator("input[type=file]")
    .setInputFiles({ name: "gold.csv", mimeType: "text/csv", buffer: Buffer.from(data.join("\n")) });
  await page.getByText("Lưu và chọn nguồn CSV").click();
  await expect(page.getByText("Đã chọn dữ liệu CSV")).toBeVisible();
  await page.getByLabel("Đổi giao diện").click();
  await page.getByTitle("English").click();
  await page.goto("/trade");
  await page.getByLabel("Close tour").click();
  await expect(page.locator(".app")).toHaveClass(/light/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator(".chartTop")).toContainText("CSV");
  await expect(page.getByLabel("Replay", { exact: true })).toHaveAttribute("max", "239");
  await expect(page.getByText("Live", { exact: true })).toBeDisabled();
  await page.getByTitle("Explanations", { exact: true }).click();
  await expect(page.locator(".rightSlot.drawer")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("Edit, export, import and compare a strategy", async ({ page }) => {
  await page.goto("/builder");
  await page.getByLabel("#1 Dữ kiện").selectOption("price");
  await page.getByLabel("#1 Giá trị").fill("2330");
  await page.getByText("Lưu chiến lược", { exact: true }).click();
  await expect(page.getByText("Đã lưu và chọn chiến lược")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("#1 Giá trị")).toHaveValue("2330");
  const file = page.waitForEvent("download");
  await page.getByText("Xuất JSON", { exact: true }).click();
  const path = await (await file).path();
  await page.locator("input[type=file]").setInputFiles(path);
  await expect(page.getByText("Đã nhập thành bản nháp mới.")).toBeVisible();
  await page.getByRole("button", { name: "Backtest", exact: true }).click();
  await page.getByLabel("So sánh chiến lược").selectOption({ index: 1 });
  await page.getByText("Chạy backtest", { exact: true }).click();
  await expect(page.locator(".recharts-line-curve")).toHaveCount(2, { timeout: 30000 });
});

test("Open a lesson and complete chart exercises", async ({ page }) => {
  await page.goto("/learn");
  await page.locator('a[href="/learn/candles"]').first().click();
  await page.getByText("Xem trên chart", { exact: true }).click();
  await page.getByLabel("Close tour").click();
  await expect(page.locator(".mainChart canvas").first()).toBeVisible();
  await page.goto("/trade?quiz=trend&method=marketStructure");
  const quiz = page.locator(".exercise");
  await expect(page.getByText("Live", { exact: true })).toBeDisabled();
  await quiz.getByText("Tăng", { exact: true }).click();
  await expect(quiz).toContainText("XP");
  await quiz.getByText("Chạy tiếp").click();
  await expect(page.getByLabel("Replay", { exact: true })).toBeVisible();
  for (const type of ["entry", "stop"]) {
    await page.goto("/trade?quiz=" + type + "&method=supportResistance");
    await expect(quiz).toBeVisible();
    await expect(page.locator(".mainChart canvas").first()).toBeVisible();
    const box = await page.locator(".mainChart").boundingBox();
    if (!box) throw new Error("Missing chart");
    await page.mouse.click(box.x + box.width * 0.65, box.y + box.height * 0.45);
    await quiz.getByText(/Chấm điểm/).click();
    await expect(quiz).toContainText("XP");
  }
  await page.getByTitle("English").click();
  await page.goto("/trade?quiz=trend&method=marketStructure");
  await expect(quiz).toContainText("What is the trend?");
  await expect(page.locator(".xpLink")).not.toHaveText(/\b0 XP$/);
});

test("Grade a saved drawing and recalculate a demo lot size", async ({ page }) => {
  await openTrade(page);
  await page.getByRole("button", { name: "Ẩn phân tích", exact: true }).click();
  await page.getByTitle("Đường ngang", { exact: true }).click();
  await page.locator(".mainChart").click({ position: { x: 430, y: 215 } });
  await expect(page.getByLabel("Hoàn tác")).toBeEnabled();
  await page.reload();
  await expect(page.locator(".event").first()).toBeVisible();
  await page.getByLabel("Chấm điểm bản vẽ").click();
  const dialog = page.getByRole("dialog", { name: "Đối chiếu vùng giá" });
  await expect(dialog).toContainText("IoU");
  await dialog.getByLabel("Đóng").click();
  await page.getByText("Tính lot", { exact: true }).click();
  await expect(page.locator(".dockBody")).toContainText("0.20 lot");
  await page.getByLabel("Rủi ro %").fill("3");
  await expect(page.locator(".dockBody")).toContainText("0.60 lot");
  await expect(page.locator(".dockBody")).toContainText("Cảnh báo rủi ro trên 2%");
});

test("Landing demo, glossary lookup, lesson links and badges", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("main canvas").first()).toBeVisible();
  await page.getByLabel("Pause", { exact: true }).click();
  await expect(page.getByLabel("Play", { exact: true })).toBeVisible();
  await expect(page.getByText("Bắt đầu học")).toHaveAttribute("href", "/trade");
  await page.locator('main a[href="/glossary"]').first().click();
  await page.getByLabel("Tìm thuật ngữ").fill("FVG");
  const first = page.locator("main article").first();
  await expect(first.locator("h2")).toHaveText("FVG");
  await first.getByRole("link").click();
  await expect(page).toHaveURL(/\/learn\//);
  await page.locator(".xpLink").click();
  await expect(page.locator("main [data-earned]")).toHaveCount(20);
});
