import { expect, test } from "./helpers/test";
import { gotoStudio } from "./helpers/studio";

test("a co-host joins through a private link and can continue after the host leaves", async ({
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
  expect(new URL(inviteUrl).searchParams.get("cohost")).toBeTruthy();
  await dialog
    .getByRole("button", { name: "Close dialog", exact: true })
    .click();

  const cohostContext = await browser.newContext();
  const cohost = await cohostContext.newPage();
  const secondContext = await browser.newContext();
  const secondCohost = await secondContext.newPage();
  try {
    await cohost.goto(inviteUrl);
    await expect(cohost.getByText("Co-hosting Team check-in")).toBeVisible();
    await expect(page.getByText("Co-host joined")).toBeVisible();
    await cohost
      .getByRole("button", { name: "Start questions", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Pause responses", exact: true }),
    ).toBeVisible();

    await secondCohost.goto(inviteUrl);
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

  const cohostContext = await browser.newContext();
  const cohost = await cohostContext.newPage();
  const revisitContext = await browser.newContext();
  const revisit = await revisitContext.newPage();
  try {
    await cohost.goto(inviteUrl);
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

    await revisit.goto(inviteUrl);
    await expect(
      revisit.getByRole("heading", { name: "No session active", exact: true }),
    ).toBeVisible();
  } finally {
    await cohostContext.close();
    await revisitContext.close();
  }
});
