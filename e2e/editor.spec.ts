import { expect, test } from "./helpers/test";
import { gotoStudio, openStudio } from "./helpers/studio";
import { noOverflow } from "./helpers/layout";

for (const width of [390, 1440]) {
  test(`editor pilot keeps readable controls and draft through resize at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await gotoStudio(page);
    const edit = page.getByRole("button", {
      name: "Edit question",
      exact: true,
    });
    await edit.click();
    const dialog = page.getByRole("dialog", { name: "Edit question" });
    const type = dialog.getByLabel("Question type");
    await type.selectOption("poll");
    const title = dialog.getByRole("textbox", {
      name: "Your question",
      exact: true,
    });
    const longTitle = "A longer question about our team's priorities. "
      .repeat(5)
      .slice(0, 200);
    await title.fill(longTitle);
    const option = dialog.getByRole("textbox", {
      name: "Option 1",
      exact: true,
    });
    await option.fill("");
    const save = dialog.getByRole("button", {
      name: "Save question",
      exact: true,
    });
    await expect(save).toBeDisabled();
    await option.fill(
      "A detailed option for everyone to consider carefully. "
        .repeat(2)
        .slice(0, 100),
    );
    await expect(save).toBeEnabled();
    for (const control of [
      type,
      option,
      save,
      dialog.getByRole("button", { name: "Close dialog" }),
      dialog.getByRole("button", { name: "More settings" }),
    ]) {
      const box = await control.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.width).toBeGreaterThanOrEqual(44);
    }
    expect(
      await title.evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
    ).toBeGreaterThanOrEqual(16);
    await noOverflow(page);
    expect(
      await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/editor-pilot-${width}.png`,
      fullPage: true,
      animations: "disabled",
    });
    await page.setViewportSize({
      width: width === 390 ? 1440 : 390,
      height: 844,
    });
    await expect(title).toHaveValue(longTitle);
    await save.click();
    await edit.click();
    await expect(title).toHaveValue(longTitle);
    await title.fill("Unsaved draft");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(edit).toBeFocused();
    await edit.click();
    await expect(title).toHaveValue(longTitle);
    await page.keyboard.press("Escape");
  });
}

test("editor numeric pilot preserves transient text and native validation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await gotoStudio(page);
  await page
    .getByRole("button", { name: "Edit question", exact: true })
    .click();
  await page.getByLabel("Question type").selectOption("slider");
  const minimum = page.getByRole("spinbutton", {
    name: "Minimum",
    exact: true,
  });
  await minimum.fill("01");
  await expect(minimum).toHaveValue("01");
  await minimum.fill("");
  await expect(minimum).toHaveValue("");
  await page
    .getByRole("button", { name: "Save question", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Edit question" }),
  ).toBeVisible();
  await expect(minimum).toBeFocused();
  await minimum.fill("-2");
  const maximum = page.getByRole("spinbutton", {
    name: "Maximum",
    exact: true,
  });
  await maximum.fill("-3");
  await expect(
    page.getByRole("button", { name: "Save question", exact: true }),
  ).toBeDisabled();
  await expect(page.getByRole("alert")).toContainText(
    "Use a valid slider range",
  );
  expect(
    await minimum.evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
  ).toBeGreaterThanOrEqual(16);
  await maximum.fill("10");
  await page
    .getByRole("button", { name: "Save question", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Edit question", exact: true })
    .click();
  await expect(minimum).toHaveValue("-2");
});

test("edit, duplicate, reorder, delete, and save a question on a LAN-compatible host", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(crypto, "randomUUID", {
      value: undefined,
      configurable: true,
    }),
  );
  await gotoStudio(page);
  await expect(
    page.getByRole("button", { name: "Present live", exact: true }),
  ).toBeEnabled();
  await page
    .getByRole("button", { name: "Edit question", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Your question", exact: true })
    .fill("What brings you energy today?");
  await page
    .getByRole("button", { name: "Save question", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "What brings you energy today?",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Duplicate question", exact: true })
    .click();
  await expect(page.locator(".question-thumbnail")).toHaveCount(5);
  await page
    .getByRole("button", { name: "Move question down", exact: true })
    .click();
  await expect(
    page.locator(".question-thumbnail.selected .thumbnail-number"),
  ).toHaveText("03");
  await page
    .getByRole("button", { name: "Delete question", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete question", exact: true })
    .click();
  await expect(page.locator(".question-thumbnail")).toHaveCount(4);
  await page.getByRole("button", { name: "peach theme", exact: true }).click();
  await page.reload();
  await openStudio(page);
  await expect(page.locator(".question-stage")).toHaveClass(/theme-peach/);
  await expect(
    page.getByRole("heading", {
      name: "What brings you energy today?",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Add question", exact: true })
    .last()
    .click();
  const questionPicker = page.getByRole("dialog", {
    name: "What would you like to add?",
  });
  for (const category of ["Survey", "Quiz", "Presentation"])
    await expect(
      questionPicker.getByRole("heading", { name: category, level: 3 }),
    ).toBeVisible();
  await page
    .getByRole("button", {
      name: /Multiple choice quiz Choose the correct answer/,
    })
    .click();
  await page.getByLabel("Option 1", { exact: true }).fill("Updated answer");
  await page.getByLabel("Option 1 is correct", { exact: true }).check();
  await page
    .getByRole("button", { name: "Save question", exact: true })
    .click();
  await expect(page.locator(".question-thumbnail")).toHaveCount(5);
  await page.getByRole("button", { name: "Templates", exact: true }).click();
  await page.getByRole("button", { name: /The big team quiz/ }).click();
  await expect(page.getByLabel("Session title", { exact: true })).toHaveValue(
    "The big team quiz",
  );
  await expect(page.locator(".question-thumbnail")).toHaveCount(3);
});

test("insert a question directly after a chosen question", async ({ page }) => {
  await gotoStudio(page);
  const titles = () => page.locator(".question-thumbnail .thumbnail-title");
  const before = await titles().allTextContents();
  await page
    .getByRole("button", { name: "Add question after question 1", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: /Multiple choice quiz Choose the correct answer/,
    })
    .click();
  await page
    .getByRole("button", { name: "Save question", exact: true })
    .click();
  await expect(titles()).toHaveCount(before.length + 1);
  await expect(
    page.locator(".question-thumbnail.selected .thumbnail-number"),
  ).toHaveText("02");
  const after = await titles().allTextContents();
  expect(after[0]).toBe(before[0]);
  expect(after.slice(2)).toEqual(before.slice(1));
});
