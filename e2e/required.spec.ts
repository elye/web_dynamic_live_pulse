import { expect, test } from "./helpers/test";
import { gotoStudio } from "./helpers/studio";

test("scored questions can stay required in every reveal mode", async ({
  page,
}) => {
  await gotoStudio(page);
  await page
    .getByRole("button", { name: "Edit question", exact: true })
    .click();
  await page.getByLabel("Question type").selectOption("multi-choice-quiz");
  await page
    .getByRole("button", { name: "More settings", exact: true })
    .click();
  const requiredCheckbox = page.getByRole("checkbox", {
    name: "Require an answer",
  });
  await expect(requiredCheckbox).toBeVisible();
  await expect(requiredCheckbox).not.toBeChecked();
  await expect(
    page.locator(".reveal-mode-editor .reveal-icon-hide-then-show"),
  ).toHaveCSS("color", "rgb(194, 65, 12)");
  await expect(
    page.locator(".reveal-mode-editor .reveal-icon-dont-show"),
  ).toHaveCSS("color", "rgb(178, 58, 42)");
  const iconAlignment = await page
    .locator(".reveal-mode-editor b svg")
    .evaluateAll((icons) =>
      icons.map((icon) => {
        const iconBounds = icon.getBoundingClientRect();
        const titleBounds = icon.parentElement!.getBoundingClientRect();
        return Math.abs(
          iconBounds.y +
            iconBounds.height / 2 -
            (titleBounds.y + titleBounds.height / 2),
        );
      }),
    );
  expect(iconAlignment.every((difference) => difference < 1)).toBe(true);
  const noShowMode = page.getByRole("radio", { name: /Don't show/ });
  const hideThenShowMode = page.getByRole("radio", { name: /Hide then Show/ });
  const liveMode = page.getByRole("radio", { name: /Show on the fly/ });
  const editorDialog = page.getByRole("dialog", { name: "Edit question" });
  const initialDialogHeight = await editorDialog.evaluate(
    (dialog) => dialog.getBoundingClientRect().height,
  );

  await requiredCheckbox.click();
  const prompt = page.getByRole("alertdialog");
  await expect(prompt).toBeVisible();
  await expect(prompt).toContainText(
    "Do you want to change to Don't show result? This will prevent late joiner from seeing the result before playing",
  );
  await expect(
    prompt.getByRole("button", { name: "No", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(
    prompt.getByRole("button", { name: "Yes", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    prompt.getByRole("button", { name: "No", exact: true }),
  ).toBeFocused();
  const dialogHeightWithPrompt = await editorDialog.evaluate(
    (dialog) => dialog.getBoundingClientRect().height,
  );
  expect(Math.abs(dialogHeightWithPrompt - initialDialogHeight)).toBeLessThan(
    1,
  );
  await prompt.getByRole("button", { name: "No", exact: true }).click();
  await expect(prompt).toHaveCount(0);
  await expect(requiredCheckbox).toBeChecked();
  await expect(hideThenShowMode).toBeChecked();
  await expect(noShowMode).not.toBeChecked();

  for (const mode of [liveMode, noShowMode, hideThenShowMode]) {
    await mode.check();
    await expect(requiredCheckbox).toBeChecked();
  }

  await liveMode.check();
  await requiredCheckbox.click();
  await expect(requiredCheckbox).not.toBeChecked();
  await requiredCheckbox.click();
  await expect(prompt).toBeVisible();
  await prompt.getByRole("button", { name: "Yes", exact: true }).click();
  await expect(noShowMode).toBeChecked();
  await expect(requiredCheckbox).toBeChecked();
  await page
    .getByRole("button", { name: "Save question", exact: true })
    .click();
  await expect(page.locator(".thumbnail-required")).toHaveCount(1);
  await expect(page.getByTestId("stage-show-style")).toHaveText("No results");
  await expect(page.locator(".thumbnail-reveal.after-session")).toHaveAttribute(
    "aria-label",
    "Presenter-only results after session",
  );
  await expect(page.locator(".thumbnail-reveal.after-session")).toHaveCSS(
    "background-color",
    "rgb(248, 217, 212)",
  );
  await expect(page.locator(".thumbnail-reveal.after-session")).toHaveCSS(
    "color",
    "rgb(178, 58, 42)",
  );

  await page
    .getByRole("button", { name: "Edit question", exact: true })
    .click();
  await page
    .getByRole("button", { name: "More settings", exact: true })
    .click();
  await page.getByRole("radio", { name: /Hide then Show/ }).check();
  await expect(
    page.getByRole("checkbox", { name: "Require an answer", exact: true }),
  ).toBeChecked();
  await page
    .getByRole("button", { name: "Save question", exact: true })
    .click();
  await expect(page.getByTestId("stage-show-style")).toHaveText(
    "Wait for results",
  );
});

test("participants who miss a required question can answer it after the host advances", async ({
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
  await page.getByRole("checkbox", { name: "Require an answer" }).check();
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
    await expect(page.getByTestId("stage-show-style")).toHaveText(
      "Live results",
    );
    const showStyleBounds = await page
      .getByTestId("stage-show-style")
      .boundingBox();
    const qrBounds = await page.locator(".join-qr").boundingBox();
    expect(showStyleBounds).not.toBeNull();
    expect(qrBounds).not.toBeNull();
    expect(showStyleBounds!.x + showStyleBounds!.width).toBeLessThanOrEqual(
      qrBounds!.x,
    );
    await expect(participant.getByRole("status")).toContainText("Required");
    await expect(participant.getByRole("status")).toContainText("Current");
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
    await expect(participant.getByRole("status")).toContainText("Required");
    await expect(participant.getByRole("status")).toContainText("Presented");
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

test("late joiners answer required questions before rejoining the live slide", async ({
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
  await page.getByRole("checkbox", { name: "Require an answer" }).check();
  await page
    .getByRole("button", { name: "Save question", exact: true })
    .click();
  await expect(page.locator(".thumbnail-required")).toHaveCount(1);
  await expect(page.locator(".thumbnail-required")).toHaveAttribute(
    "aria-label",
    "Required question",
  );
  const revealBadge = await page
    .locator(".thumbnail-reveal")
    .first()
    .boundingBox();
  const requiredPin = await page
    .locator(".thumbnail-required")
    .first()
    .boundingBox();
  expect(revealBadge).not.toBeNull();
  expect(requiredPin).not.toBeNull();
  expect(requiredPin!.x).toBeGreaterThanOrEqual(
    revealBadge!.x + revealBadge!.width,
  );
  expect(
    requiredPin!.x - (revealBadge!.x + revealBadge!.width),
  ).toBeLessThanOrEqual(6);
  const [revealStyle, requiredStyle] = await Promise.all([
    page
      .locator(".thumbnail-reveal")
      .first()
      .evaluate((element) => {
        const { backgroundColor, color } = getComputedStyle(element);
        return { backgroundColor, color };
      }),
    page
      .locator(".thumbnail-required")
      .first()
      .evaluate((element) => {
        const { backgroundColor, color } = getComputedStyle(element);
        return { backgroundColor, color };
      }),
  ]);
  expect(requiredStyle).toEqual(revealStyle);

  await page.getByRole("button", { name: "Present live", exact: true }).click();
  await page
    .getByRole("button", { name: "Start questions", exact: true })
    .click();
  await expect(page.locator(".stage-required-badge")).toHaveText("Required");
  await expect(page.locator(".stage-required-badge")).toHaveAttribute(
    "title",
    "Participants who have not answered must answer before continuing.",
  );
  const badgeBox = await page.locator(".stage-required-badge").boundingBox();
  const titleBox = await page.locator(".stage-title").boundingBox();
  expect(badgeBox).not.toBeNull();
  expect(titleBox).not.toBeNull();
  expect(
    Math.abs(
      badgeBox!.x + badgeBox!.width / 2 - (titleBox!.x + titleBox!.width / 2),
    ),
  ).toBeLessThan(1);
  expect(
    Number.parseFloat(
      await page
        .locator(".stage-required-badge")
        .evaluate((element) => getComputedStyle(element).fontSize),
    ),
  ).toBeGreaterThanOrEqual(16);
  await page
    .getByRole("button", { name: "Next question", exact: true })
    .last()
    .click();
  await expect(page.locator(".stage-required-badge")).toHaveCount(0);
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
    await expect(participant.getByRole("status")).toContainText("Required");
    await expect(participant.getByRole("status")).toContainText("Presented");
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

test("scored questions show the Required option in other reveal modes", async ({
  page,
}) => {
  await gotoStudio(page);
  await page
    .getByRole("button", { name: "Customize question 3", exact: true })
    .click();
  await page
    .getByRole("button", { name: "More settings", exact: true })
    .click();
  await expect(
    page.getByRole("checkbox", { name: "Require an answer", exact: true }),
  ).toBeVisible();
});
