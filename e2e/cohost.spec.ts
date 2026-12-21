import { expect, test } from "./helpers/test";
import { gotoStudio } from "./helpers/studio";

test("generating and replacing a co-host link copies the new link", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 390, height: 844 });
  await gotoStudio(page);
  await page.getByRole("button", { name: "Present live", exact: true }).click();
  await page
    .getByRole("button", { name: "Invite co-host", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  const link = dialog.getByRole("textbox", {
    name: "Co-host link",
    exact: true,
  });
  const toast = dialog.locator('.toast[role="status"]');

  await dialog
    .getByRole("button", { name: "Generate co-host link", exact: true })
    .click();
  await expect(toast).toHaveText("Co-host link copied");
  await expect(toast).toBeVisible();
  const toastBox = (await toast.boundingBox())!;
  expect(toastBox.x).toBeGreaterThanOrEqual(0);
  expect(toastBox.x + toastBox.width).toBeLessThanOrEqual(390);
  expect(toastBox.y + toastBox.height).toBeLessThanOrEqual(844);
  const firstLink = await link.inputValue();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    firstLink,
  );
  await expect(toast).toHaveCount(0, { timeout: 5000 });
  await dialog
    .getByRole("button", { name: "Copy co-host link", exact: true })
    .click();
  await expect(toast).toHaveText("Co-host link copied");

  await dialog
    .getByRole("button", { name: "Generate a new co-host link", exact: true })
    .click();
  await expect(link).not.toHaveValue(firstLink);
  await expect(toast).toHaveText("Co-host link copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    await link.inputValue(),
  );
});

test("a generated co-host link remains available when clipboard access fails", async ({
  page,
}) => {
  await gotoStudio(page);
  await page.getByRole("button", { name: "Present live", exact: true }).click();
  await page
    .getByRole("button", { name: "Invite co-host", exact: true })
    .click();
  await page.evaluate(() =>
    Object.defineProperty(navigator.clipboard, "writeText", {
      value: () => Promise.reject(new Error("Clipboard blocked")),
      configurable: true,
    }),
  );
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("button", { name: "Generate co-host link", exact: true })
    .click();
  const link = dialog.getByRole("textbox", {
    name: "Co-host link",
    exact: true,
  });
  await expect(link).toHaveValue(/cohost=/);
  await expect(dialog.locator('.toast[role="status"]')).toHaveCount(0);
  await expect(dialog.locator(".cohost-invite").getByRole("status")).toHaveText(
    "Copy the link from the field below.",
  );
  await dialog
    .getByRole("button", { name: "Copy co-host link", exact: true })
    .click();
  await expect(link).toBeFocused();
  expect(
    await link.evaluate((element: HTMLInputElement) =>
      element.value.slice(element.selectionStart!, element.selectionEnd!),
    ),
  ).toBe(await link.inputValue());
});

test("a co-host joins through a private link and can continue after the host leaves", async ({
  page,
  browser,
}) => {
  await gotoStudio(page);
  await page.getByRole("button", { name: "Present live", exact: true }).click();
  await page
    .getByRole("button", { name: "Invite co-host", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("button", { name: "Generate co-host link", exact: true })
    .click();
  const inviteUrl = await dialog
    .getByRole("textbox", { name: "Co-host link", exact: true })
    .inputValue();
  expect(new URL(inviteUrl).searchParams.get("cohost")).toBeTruthy();
  const localInvite = new URL(inviteUrl);
  localInvite.host = new URL(page.url()).host;
  await dialog
    .getByRole("button", { name: "Close dialog", exact: true })
    .click();

  const cohostContext = await browser.newContext();
  const cohost = await cohostContext.newPage();
  const secondContext = await browser.newContext();
  const secondCohost = await secondContext.newPage();
  try {
    await cohost.goto(localInvite.href);
    await expect(cohost.getByText("Co-hosting Team check-in")).toBeVisible();
    await expect(page.getByText("Co-host joined")).toBeVisible();
    await cohost
      .getByRole("button", { name: "Start questions", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Pause responses", exact: true }),
    ).toBeVisible();

    await secondCohost.goto(localInvite.href);
    await expect(secondCohost.getByRole("alert")).toContainText(
      "A co-host is already connected",
    );

    await page.close();
    await cohost
      .getByRole("button", { name: "Pause responses", exact: true })
      .click();
    await expect(
      cohost.getByRole("button", { name: "Reopen responses", exact: true }),
    ).toBeVisible();
  } finally {
    await cohostContext.close();
    await secondContext.close();
  }
});

test("a co-host can enter and exit full-screen presentation mode", async ({
  page,
  browser,
}) => {
  await gotoStudio(page);
  await page.getByRole("button", { name: "Present live", exact: true }).click();
  await page
    .getByRole("button", { name: "Invite co-host", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("button", { name: "Generate co-host link", exact: true })
    .click();
  const invite = new URL(
    await dialog
      .getByRole("textbox", { name: "Co-host link", exact: true })
      .inputValue(),
  );
  invite.host = new URL(page.url()).host;
  await dialog
    .getByRole("button", { name: "Close dialog", exact: true })
    .click();

  const context = await browser.newContext();
  try {
    const cohost = await context.newPage();
    await cohost.goto(invite.href);
    await expect(
      cohost.getByRole("button", { name: "Full screen", exact: true }),
    ).toBeVisible();
    await cohost
      .getByRole("button", { name: "Full screen", exact: true })
      .click();
    await expect(cohost.locator(".slide-only")).toBeVisible();
    await expect(cohost.locator(".fullscreen-cohost-indicator")).toContainText(
      "You’re co-hosting",
    );
    expect(await cohost.evaluate(() => !!document.fullscreenElement)).toBe(
      true,
    );
    await cohost.evaluate(() => document.exitFullscreen());
    await expect(cohost.locator(".slide-only")).toHaveCount(0);
    await expect(
      cohost.getByRole("button", { name: "Full screen", exact: true }),
    ).toBeVisible();
  } finally {
    await context.close();
  }
});

for (const width of [390, 1024, 1440]) {
  test(`the co-host footer remains visible without covering content at ${width}px`, async ({
    page,
    browser,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await gotoStudio(page);
    await page
      .getByRole("button", { name: "Present live", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Invite audience", exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog
      .getByRole("button", { name: "Generate co-host link", exact: true })
      .click();
    const inviteUrl = await dialog
      .getByRole("textbox", { name: "Co-host link", exact: true })
      .inputValue();
    await dialog
      .getByRole("button", { name: "Close dialog", exact: true })
      .click();

    const cohostContext = await browser.newContext();
    try {
      await page
        .getByRole("button", { name: "Full screen", exact: true })
        .click();
      await expect(page.locator(".slide-only")).toBeVisible();
      await expect(async () => {
        const lobby = (await page.locator(".welcome-lobby").boundingBox())!;
        expect(Math.round(lobby.width)).toBe(page.viewportSize()!.width);
        expect(Math.round(lobby.height)).toBe(page.viewportSize()!.height);
      }).toPass();
      const lobbyBefore = (await page.locator(".welcome-lobby").boundingBox())!;
      const cohost = await cohostContext.newPage();
      const localInvite = new URL(inviteUrl);
      localInvite.host = new URL(page.url()).host;
      await cohost.goto(localInvite.href);
      await expect(
        page.locator(".lobby-footer .fullscreen-cohost-indicator"),
      ).toBeVisible();
      expect(await page.locator(".welcome-lobby").boundingBox()).toEqual(
        lobbyBefore,
      );
      await page
        .getByRole("button", { name: "Start questions", exact: true })
        .click();

      const indicator = page.locator(
        ".stage-bottom .fullscreen-cohost-indicator",
      );
      const controls = page.locator(".fullscreen-bar");
      await expect(indicator).toBeVisible();
      await expect(async () => {
        const stageBox = (await page.locator(".question-stage").boundingBox())!;
        expect(Math.round(stageBox.width)).toBe(width);
        expect(Math.round(stageBox.height)).toBe(1000);
        const indicatorBox = (await indicator.boundingBox())!;
        const brandBox = (await page
          .locator(".stage-bottom .stage-brand")
          .boundingBox())!;
        const qrBox = (await page.locator(".join-qr").boundingBox())!;
        const titleBox = (await page.locator(".stage-title").boundingBox())!;
        expect(indicatorBox.x).toBeGreaterThan(brandBox.x + brandBox.width);
        expect(indicatorBox.y).toBeGreaterThan(qrBox.y + qrBox.height);
        expect(indicatorBox.y).toBeGreaterThan(titleBox.y + titleBox.height);
        expect(indicatorBox.y + indicatorBox.height).toBeLessThanOrEqual(1000);
      }).toPass();
      await page.mouse.move(50, 50);
      await expect(controls).toHaveClass(/visible/);
      await expect(controls).not.toHaveClass(/visible/, { timeout: 5000 });
      await expect(indicator).toBeVisible();
      if (width === 1440) {
        await page.keyboard.press("ArrowRight");
        await expect(page.locator(".stage-bottom")).toContainText("02 / 04");
        await page.keyboard.press("ArrowRight");
        await expect(page.locator(".stage-bottom")).toContainText("03 / 04");
        await page.keyboard.press("ArrowRight");
        await expect(
          page.locator(".fullscreen-bar .button.primary"),
        ).toContainText("Show ranking");
        await page.keyboard.press("ArrowRight");
        await expect(page.locator(".score-stage")).toBeVisible();
        await expect(indicator).toBeVisible();
        const statusBox = (await indicator.boundingBox())!;
        const leaderboardBox = (await page
          .locator(".score-stage .leaderboard")
          .boundingBox())!;
        expect(statusBox.y).toBeGreaterThanOrEqual(
          leaderboardBox.y + leaderboardBox.height,
        );
      }
      const stageBefore = await page.locator(".question-stage").boundingBox();
      await cohostContext.close();
      await expect(indicator).toHaveCount(0);
      expect(await page.locator(".question-stage").boundingBox()).toEqual(
        stageBefore,
      );
      await page.evaluate(() => document.exitFullscreen());
    } finally {
      await cohostContext.close();
    }
  });
}

test("the co-host sees the final report and the ended invite reports no active session", async ({
  page,
  browser,
}) => {
  await gotoStudio(page);
  await page.getByRole("button", { name: "Present live", exact: true }).click();
  await page
    .getByRole("button", { name: "Invite audience", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("button", { name: "Generate co-host link", exact: true })
    .click();
  const inviteUrl = await dialog
    .getByRole("textbox", { name: "Co-host link", exact: true })
    .inputValue();
  await dialog
    .getByRole("button", { name: "Close dialog", exact: true })
    .click();

  const localInvite = new URL(inviteUrl);
  localInvite.host = new URL(page.url()).host;
  const cohostContext = await browser.newContext();
  const cohost = await cohostContext.newPage();
  const revisitContext = await browser.newContext();
  const revisit = await revisitContext.newPage();
  try {
    await cohost.goto(localInvite.href);
    await expect(cohost.getByText("Co-hosting Team check-in")).toBeVisible();
    await page
      .getByRole("button", { name: "Start questions", exact: true })
      .click();
    await page
      .getByRole("button", { name: "End session", exact: true })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "End session", exact: true })
      .click();

    await expect(
      page.getByRole("heading", {
        name: "Every response counts.",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      cohost.getByRole("heading", {
        name: "Every response counts.",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      cohost.getByRole("button", { name: "Export CSV", exact: true }),
    ).toBeVisible();
    await expect(
      cohost.getByRole("button", { name: "Restart session", exact: true }),
    ).toHaveCount(0);

    await revisit.goto(localInvite.href);
    await expect(
      revisit.getByRole("heading", { name: "No session active", exact: true }),
    ).toBeVisible();
  } finally {
    await cohostContext.close();
    await revisitContext.close();
  }
});

for (const { ending, fullscreen } of [
  { ending: "host", fullscreen: ["cohost"] },
  { ending: "cohost", fullscreen: ["host"] },
  { ending: "host", fullscreen: ["host", "cohost"] },
] as const) {
  test(`${ending} ends the session while ${fullscreen.join(" and ")} is fullscreen`, async ({
    page,
    browser,
  }) => {
    await gotoStudio(page);
    await page
      .getByRole("button", { name: "Present live", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Invite audience", exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog
      .getByRole("button", { name: "Generate co-host link", exact: true })
      .click();
    const invite = new URL(
      await dialog
        .getByRole("textbox", { name: "Co-host link", exact: true })
        .inputValue(),
    );
    invite.host = new URL(page.url()).host;
    await dialog
      .getByRole("button", { name: "Close dialog", exact: true })
      .click();

    const context = await browser.newContext();
    try {
      const cohost = await context.newPage();
      await cohost.goto(invite.href);
      await expect(cohost.getByText("Co-hosting Team check-in")).toBeVisible();
      await page
        .getByRole("button", { name: "Start questions", exact: true })
        .click();
      const presenters = { host: page, cohost };
      for (const role of fullscreen) {
        await presenters[role]
          .getByRole("button", { name: "Full screen", exact: true })
          .click();
        await expect(presenters[role].locator(".slide-only")).toBeVisible();
        await expect
          .poll(() =>
            presenters[role].evaluate(() => !!document.fullscreenElement),
          )
          .toBe(true);
      }
      const ender = presenters[ending];
      if (fullscreen.length === 2) {
        const controls = ender.locator(".fullscreen-bar");
        await ender.mouse.move(50, 50);
        for (const label of [
          "Next question",
          "Next question",
          "Show results",
          "Show ranking",
          "Next question",
          "Show podium",
        ]) {
          await controls
            .getByRole("button", { name: label, exact: true })
            .last()
            .click();
        }
        await ender
          .getByRole("button", { name: "Reveal the final podium", exact: true })
          .click();
        await controls
          .getByRole("button", { name: "Finish session", exact: true })
          .click();
      } else {
        await ender
          .getByRole("button", { name: "End session", exact: true })
          .click();
      }
      await ender
        .getByRole("dialog")
        .getByRole("button", { name: "End session", exact: true })
        .click();
      for (const presenter of [page, cohost]) {
        await expect(
          presenter.getByRole("heading", {
            name: "Every response counts.",
            exact: true,
          }),
        ).toBeVisible();
        await expect(presenter.locator(".slide-only-shell")).toHaveCount(0);
        await expect
          .poll(() => presenter.evaluate(() => !!document.fullscreenElement))
          .toBe(false);
        await expect(
          presenter.getByRole("button", { name: "Export CSV", exact: true }),
        ).toBeVisible();
      }
    } finally {
      await context.close();
    }
  });
}
