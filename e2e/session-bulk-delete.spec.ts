import { expect, test } from "./helpers/test";
import { noOverflow } from "./helpers/layout";
import { gotoStudio } from "./helpers/studio";

test("delete selected sessions across searches and then delete all", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".session-card")).toHaveCount(1);
  await page.evaluate(() => {
    const [original] = JSON.parse(localStorage.getItem("pulse:sessions")!);
    localStorage.setItem(
      "pulse:sessions",
      JSON.stringify([
        { ...original, id: "alpha", title: "Alpha" },
        { ...original, id: "beta", title: "Beta" },
        { ...original, id: "gamma", title: "Gamma" },
      ]),
    );
  });
  await page.reload();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Select sessions" }).click();
  await page.getByLabel("Select Alpha").check();
  await page.getByLabel("Search sessions").fill("Beta");
  await page.getByLabel("Select all visible").check();
  await expect(
    page.getByRole("button", { name: "Delete selected (2)" }),
  ).toBeEnabled();
  await noOverflow(page);
  await page.getByRole("button", { name: "Delete selected (2)" }).click();
  await expect(page.getByRole("dialog")).toContainText("2 selected sessions");
  await noOverflow(page);
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.locator(".session-card")).toHaveCount(1);
  await page.getByRole("button", { name: "Delete selected (2)" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete sessions" })
    .click();
  await page.getByLabel("Search sessions").fill("");
  await expect(page.locator(".session-card")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Open Gamma" })).toBeVisible();
  await page.reload();
  await expect(page.locator(".session-card")).toHaveCount(1);
  await page.getByRole("button", { name: "Select sessions" }).click();
  await page.getByLabel("Select all visible").check();
  await page.getByRole("button", { name: "Delete selected (1)" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete session", exact: true })
    .click();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "No sessions yet" }),
  ).toBeVisible();
});

test("bulk deletion removes a live room and notifies participants", async ({
  page,
  browser,
}) => {
  await gotoStudio(page);
  await page.getByRole("button", { name: "Present live", exact: true }).click();
  await page
    .getByRole("button", { name: "Invite audience", exact: true })
    .click();
  const code = new URL(
    await page
      .getByRole("dialog")
      .getByLabel("Participant link", { exact: true })
      .inputValue(),
  ).searchParams.get("code")!;
  await page.getByRole("button", { name: "Close dialog" }).click();
  const participantContext = await browser.newContext();
  const participant = await participantContext.newPage();
  try {
    await participant.goto(`/join?code=${code}`);
    await participant.getByLabel("Your name").fill("Alex");
    await participant.getByRole("button", { name: "Join the room" }).click();
    await expect(
      participant.getByRole("heading", { name: "Welcome, everyone." }),
    ).toBeVisible();
    await page.evaluate(() => {
      const sessions = JSON.parse(localStorage.getItem("pulse:sessions")!);
      sessions.push({
        ...sessions[0],
        id: "second",
        title: "Second draft",
        hostedRooms: [
          { code: sessions[0].hostedRooms[0].code, token: "invalid" },
        ],
      });
      localStorage.setItem("pulse:sessions", JSON.stringify(sessions));
    });
    await page.reload();
    await expect(page.getByText("LIVE SESSION", { exact: true })).toBeVisible();
    await page
      .getByRole("button", { name: "My sessions", exact: true })
      .click();
    await page.getByRole("button", { name: "Select sessions" }).click();
    await page.getByLabel("Select all visible").check();
    await page.getByRole("button", { name: "Delete selected (2)" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Delete sessions" })
      .click();
    await expect(page.getByRole("dialog").getByRole("alert")).toBeVisible();
    await expect(page.locator(".session-card")).toHaveCount(2);
    await expect(
      participant.getByRole("heading", { name: "Welcome, everyone." }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await page.evaluate(() => {
      const sessions = JSON.parse(localStorage.getItem("pulse:sessions")!);
      sessions[1].hostedRooms = [];
      localStorage.setItem("pulse:sessions", JSON.stringify(sessions));
    });
    await page.reload();
    await expect(page.getByText("LIVE SESSION", { exact: true })).toBeVisible();
    await page
      .getByRole("button", { name: "My sessions", exact: true })
      .click();
    await page.getByRole("button", { name: "Select sessions" }).click();
    await page.getByLabel("Select all visible").check();
    await page.getByRole("button", { name: "Delete selected (2)" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Delete sessions" })
      .click();
    await expect(participant.getByRole("alert")).toContainText(
      "host deleted this session",
    );
    await expect(
      page.getByRole("heading", { name: "No sessions yet" }),
    ).toBeVisible();
    await page.reload();
    await expect(
      page.getByRole("heading", { name: "No sessions yet" }),
    ).toBeVisible();
    expect(
      await page.evaluate(() =>
        JSON.parse(localStorage.getItem("pulse:host") || "null"),
      ),
    ).toBeNull();
    await participant.getByLabel("Your name").fill("Alex");
    await participant.getByRole("button", { name: "Join the room" }).click();
    await expect(participant.getByRole("alert")).toContainText(
      "Room not found",
    );
  } finally {
    await participantContext.close();
  }
});
