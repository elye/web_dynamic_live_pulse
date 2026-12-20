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
    await cohost
      .getByRole("button", { name: "Start questions", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Pause responses", exact: true }),
    ).toBeVisible();
    await expect(page.getByText("Co-host connected")).toBeVisible();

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
