import { expect, test } from "./helpers/test";
import { gotoStudio } from "./helpers/studio";

test("participants who miss a sticky question can answer it after the host advances", async ({
  page,
  browser,
}) => {
  await gotoStudio(page);
  await page
    .getByRole("button", { name: "Edit question", exact: true })
    .click();
  await page
    .getByRole("button", { name: "More settings", exact: true })
    .click();
  await page.getByRole("checkbox", { name: "Ask late joiners" }).check();
  await page
    .getByRole("button", { name: "Save question", exact: true })
    .click();
  await page.getByRole("button", { name: "Present live", exact: true }).click();
  await page
    .getByRole("button", { name: "Invite audience", exact: true })
    .click();
  const link = await page
    .getByRole("dialog")
    .getByLabel("Participant link", { exact: true })
    .inputValue();
  const code = new URL(link).searchParams.get("code")!;
  await page.getByRole("button", { name: "Close dialog", exact: true }).click();

  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const participant = await context.newPage();
  try {
    await participant.goto(`/join?code=${code}`);
    await participant.getByLabel("Your name", { exact: true }).fill("Player");
    await participant
      .getByRole("button", { name: "Join the room", exact: true })
      .click();
    await expect(
      participant.getByRole("heading", { name: "Welcome, everyone." }),
    ).toBeVisible();

    await page
      .getByRole("button", { name: "Start questions", exact: true })
      .click();
    await expect(participant.getByRole("status")).toHaveText("Current");
    await page
      .getByRole("button", { name: "Next question", exact: true })
      .last()
      .click();
    await expect(
      participant.getByRole("heading", {
        name: "How are you feeling in one word?",
        exact: true,
      }),
    ).toBeVisible();
    await expect(participant.getByRole("status")).toHaveText("Presented");
    await participant
      .getByRole("textbox", { name: /Your word or short phrase/ })
      .fill("Ready");
    await participant
      .getByRole("button", { name: "Send response", exact: true })
      .click();
    await expect(
      participant.getByRole("heading", {
        name: "What should we focus on next?",
        exact: true,
      }),
    ).toBeVisible();
  } finally {
    await context.close();
  }
});

test("late joiners answer sticky questions before rejoining the live slide", async ({
  page,
  browser,
}) => {
  await gotoStudio(page);
  await page
    .getByRole("button", { name: "Edit question", exact: true })
    .click();
  await page
    .getByRole("button", { name: "More settings", exact: true })
    .click();
  await page.getByRole("checkbox", { name: "Ask late joiners" }).check();
  await page
    .getByRole("button", { name: "Save question", exact: true })
    .click();
  await expect(page.locator(".thumbnail-sticky")).toHaveCount(1);
  await expect(page.locator(".thumbnail-sticky")).toHaveAttribute(
    "aria-label",
    "Sticky question",
  );
  const revealBadge = await page
    .locator(".thumbnail-reveal")
    .first()
    .boundingBox();
  const stickyPin = await page
    .locator(".thumbnail-sticky")
    .first()
    .boundingBox();
  expect(revealBadge).not.toBeNull();
  expect(stickyPin).not.toBeNull();
  expect(stickyPin!.x).toBeGreaterThanOrEqual(
    revealBadge!.x + revealBadge!.width,
  );
  expect(
    stickyPin!.x - (revealBadge!.x + revealBadge!.width),
  ).toBeLessThanOrEqual(6);
  const [revealStyle, stickyStyle] = await Promise.all([
    page
      .locator(".thumbnail-reveal")
      .first()
      .evaluate((element) => {
        const { backgroundColor, color } = getComputedStyle(element);
        return { backgroundColor, color };
      }),
    page
      .locator(".thumbnail-sticky")
      .first()
      .evaluate((element) => {
        const { backgroundColor, color } = getComputedStyle(element);
        return { backgroundColor, color };
      }),
  ]);
  expect(stickyStyle).toEqual(revealStyle);

  await page.getByRole("button", { name: "Present live", exact: true }).click();
  await page
    .getByRole("button", { name: "Start questions", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Next question", exact: true })
    .last()
    .click();
  await expect(
    page.getByRole("heading", {
      name: "What should we focus on next?",
      exact: true,
    }),
  ).toBeVisible();

  await page
    .getByRole("button", { name: "Invite audience", exact: true })
    .click();
  const link = await page
    .getByRole("dialog")
    .getByLabel("Participant link", { exact: true })
    .inputValue();
  const code = new URL(link).searchParams.get("code")!;
  await page.getByRole("button", { name: "Close dialog", exact: true }).click();

  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const participant = await context.newPage();
  try {
    await participant.goto(`/join?code=${code}`);
    await participant.getByLabel("Your name", { exact: true }).fill("Late");
    await participant
      .getByRole("button", { name: "Join the room", exact: true })
      .click();
    await expect(
      participant.getByRole("heading", {
        name: "How are you feeling in one word?",
        exact: true,
      }),
    ).toBeVisible();
    await expect(participant.getByRole("status")).toHaveText("Presented");
    await participant
      .getByRole("textbox", { name: /Your word or short phrase/ })
      .fill("Ready");
    await participant
      .getByRole("button", { name: "Send response", exact: true })
      .click();
    await expect(
      participant.getByRole("heading", {
        name: "What should we focus on next?",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: "What should we focus on next?",
        exact: true,
      }),
    ).toBeVisible();
    await participant
      .getByRole("button", { name: "A Fresh ideas", exact: true })
      .click();
    await participant
      .getByRole("button", { name: "Send response", exact: true })
      .click();
    await expect(participant.locator(".poll-results")).toContainText("100%");
  } finally {
    await context.close();
  }
});

test("scored questions cannot be marked sticky", async ({ page }) => {
  await gotoStudio(page);
  await page
    .getByRole("button", { name: "Customize question 3", exact: true })
    .click();
  await page
    .getByRole("button", { name: "More settings", exact: true })
    .click();
  await expect(
    page.getByRole("checkbox", { name: "Ask late joiners", exact: true }),
  ).toHaveCount(0);
});
