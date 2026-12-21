import { expect, test } from "./helpers/test";
import { checkCloudGeometry } from "./helpers/cloud";
import { noOverflow } from "./helpers/layout";
import { gotoStudio } from "./helpers/studio";

for (const width of [390, 1440]) {
  test(`choice pilot wraps long answers and preserves keyboard selection at ${width}px`, async ({
    page,
    browser,
  }) => {
    await gotoStudio(page);
    await page
      .getByRole("button", { name: "Edit question", exact: true })
      .click();
    await page.getByLabel("Question type").selectOption("poll");
    const longOption =
      "A detailed answer that remains readable without truncating the participant's choice. "
        .repeat(2)
        .slice(0, 100);
    await page
      .getByRole("textbox", { name: "Option 1", exact: true })
      .fill(longOption);
    await page
      .getByRole("button", { name: "More settings", exact: true })
      .click();
    await page
      .getByRole("checkbox", { name: /Allow multiple answers/ })
      .check();
    await page
      .getByRole("button", { name: "Save question", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Present live", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Invite audience", exact: true })
      .click();
    const link = await page
      .getByRole("dialog")
      .getByLabel("Participant link", { exact: true })
      .inputValue();
    await page
      .getByRole("button", { name: "Close dialog", exact: true })
      .click();
    const context = await browser.newContext({
      viewport: { width, height: 844 },
    });
    const participant = await context.newPage();
    try {
      await participant.goto(
        `/join?code=${new URL(link).searchParams.get("code")}`,
      );
      await participant
        .getByLabel("Your name", { exact: true })
        .fill("Pilot participant");
      await participant
        .getByRole("button", { name: "Join the room", exact: true })
        .click();
      await expect(
        participant.getByRole("heading", {
          name: "Welcome, everyone.",
          exact: true,
        }),
      ).toBeVisible();
      await page
        .getByRole("button", { name: "Start questions", exact: true })
        .click();
      const choices = participant.locator(".answer-option");
      const first = choices.first();
      const submit = participant.getByRole("button", {
        name: "Send response",
        exact: true,
      });
      await expect(first).toContainText(longOption);
      await expect(submit).toBeDisabled();
      expect(
        await first.evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
      ).toBeGreaterThanOrEqual(16);
      await first.focus();
      await participant.keyboard.press("Space");
      await expect(first).toHaveAttribute("aria-pressed", "true");
      await participant.keyboard.press("Tab");
      await expect(choices.nth(1)).toBeFocused();
      await participant.keyboard.press("Enter");
      await expect(choices.nth(1)).toHaveAttribute("aria-pressed", "true");
      await first.focus();
      await participant.keyboard.press("Space");
      await expect(first).toHaveAttribute("aria-pressed", "false");
      await expect(submit).toBeEnabled();
      await noOverflow(participant);
      expect(
        await choices.evaluateAll((els) =>
          els.every(
            (el) =>
              el.scrollWidth <= el.clientWidth &&
              el.getBoundingClientRect().height >= 44,
          ),
        ),
      ).toBe(true);
      await participant.screenshot({
        path: `test-results/choice-pilot-${width}.png`,
        fullPage: true,
        animations: "disabled",
      });
      await participant.setViewportSize({
        width: width === 390 ? 1440 : 390,
        height: 844,
      });
      await expect(choices.nth(1)).toHaveAttribute("aria-pressed", "true");
      await page
        .getByRole("button", { name: "Reset question", exact: true })
        .click();
      await page
        .getByRole("dialog")
        .getByRole("button", { name: "Reset question", exact: true })
        .click();
      await expect(choices.nth(1)).toHaveAttribute("aria-pressed", "false");
      await expect(submit).toBeDisabled();
      await choices.nth(1).click();
      await submit.click();
      await expect(submit).toHaveCount(0);
    } finally {
      await context.close();
    }
  });
}

for (const width of [390, 768, 1440]) {
  test(`studio and participant join layout at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await gotoStudio(page);
    await expect(
      page.getByRole("button", { name: "Present live", exact: true }),
    ).toBeEnabled();
    await page.evaluate(() => document.fonts.ready);
    await noOverflow(page);
    await expect(page.locator(".question-stage")).toBeVisible();
    await checkCloudGeometry(page, 11);
    if (width === 1440)
      expect(
        await page
          .locator(".workspace-photo img")
          .evaluate(
            (image: HTMLImageElement) =>
              image.complete && image.naturalWidth > 0,
          ),
      ).toBe(true);
    await page.screenshot({
      path: `test-results/studio-${width}.png`,
      fullPage: true,
    });
    await page.goto("/join");
    await noOverflow(page);
    await expect(
      page.getByRole("button", { name: "Join the room", exact: true }),
    ).toBeDisabled();
    await page.screenshot({
      path: `test-results/join-${width}.png`,
      fullPage: true,
    });
    await page.getByLabel("Room code", { exact: true }).fill("000000");
    await page.getByLabel("Your name", { exact: true }).fill("Taylor");
    await page
      .getByRole("button", { name: "Join the room", exact: true })
      .click();
    await expect(page.getByRole("alert")).toContainText("Room not found");
  });
}
