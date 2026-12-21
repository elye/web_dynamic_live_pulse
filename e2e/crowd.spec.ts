import type { Page } from "@playwright/test";
import { expect, test } from "./helpers/test";

test("shared option rows preserve player limits and correct-answer reindexing", async ({
  page,
  browser,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "New session", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Players write the questions", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", {
      name: /^Multiple choice quiz Choose the correct answer/,
    })
    .click();
  await page
    .getByRole("button", { name: "Invite audience", exact: true })
    .click();
  const link = await page
    .getByRole("dialog")
    .getByLabel("Participant link", { exact: true })
    .inputValue();
  await page.getByRole("button", { name: "Close dialog", exact: true }).click();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const player = await context.newPage();
  try {
    await player.goto(`/join?code=${new URL(link).searchParams.get("code")}`);
    await player.getByLabel("Your name", { exact: true }).fill("Alex");
    await player
      .getByRole("button", { name: "Join the room", exact: true })
      .click();
    await expect(page.locator(".lobby-count strong")).toHaveText("1");
    await page
      .getByRole("button", {
        name: "Ask players to write questions",
        exact: true,
      })
      .click();
    const submit = player.getByRole("button", {
      name: "Submit my question",
      exact: true,
    });
    await expect(submit).toBeDisabled();
    await player
      .getByRole("textbox", { name: /Your question/ })
      .fill("Which choices fit?");
    await player
      .getByRole("checkbox", { name: /Allow multiple answers/ })
      .check();
    await player
      .getByRole("textbox", { name: "Option 1", exact: true })
      .fill("First");
    await player
      .getByRole("textbox", { name: "Option 2", exact: true })
      .fill("Remove this");
    await player
      .getByRole("button", { name: "Add option", exact: true })
      .click();
    await expect(submit).toBeDisabled();
    const third = player.getByRole("textbox", {
      name: "Option 3",
      exact: true,
    });
    await expect(third).toHaveAttribute("maxlength", "100");
    await third.fill("Last");
    await player
      .getByRole("checkbox", { name: "Option 3 is correct", exact: true })
      .check();
    await player
      .getByRole("button", { name: "Remove option 2", exact: true })
      .click();
    await expect(
      player.getByRole("textbox", { name: "Option 2", exact: true }),
    ).toHaveValue("Last");
    await expect(
      player.getByRole("checkbox", {
        name: "Option 2 is correct",
        exact: true,
      }),
    ).toBeChecked();
    await expect(
      player.getByRole("button", { name: "Remove option 1", exact: true }),
    ).toBeDisabled();
    await expect(submit).toBeEnabled();
    await submit.click();
    await expect(player.getByText(/Your question is in/)).toBeVisible();
    await player.reload();
    await expect(
      player.getByRole("textbox", { name: "Option 2", exact: true }),
    ).toHaveValue("Last");
    await expect(
      player.getByRole("checkbox", {
        name: "Option 2 is correct",
        exact: true,
      }),
    ).toBeChecked();
  } finally {
    await context.close();
  }
});

function silentWav() {
  const rate = 8000;
  const data = Buffer.alloc(rate * 2);
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

test("player-made sessions keep shared host media through authoring and play", async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "My sessions" }).click();
  await page.getByRole("button", { name: "New session", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Players write the questions", exact: true })
    .click();
  await page.getByLabel("Shared background image").setInputFiles({
    name: "shared.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect width="1" height="1" fill="blue"/></svg>',
    ),
  });
  await page.getByLabel("Shared session music").setInputFiles({
    name: "theme.wav",
    mimeType: "audio/wav",
    buffer: silentWav(),
  });
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /Multiple choice/ })
    .click();
  await expect(page.locator(".host-lobby")).toBeVisible();
  await expect(page.locator(".stage-bg")).toHaveAttribute("data-stage-bg", "");
  const audio = page.locator('audio[data-testid="session-music"]');
  await expect(audio).toHaveCount(1);
  await expect
    .poll(() => audio.evaluate((element: HTMLAudioElement) => !element.paused))
    .toBe(true);
  await page
    .getByRole("button", { name: "Invite audience", exact: true })
    .click();
  const link = await page
    .getByRole("dialog")
    .getByLabel("Participant link", { exact: true })
    .inputValue();
  const code = new URL(link).searchParams.get("code")!;
  await page.getByRole("button", { name: "Close dialog", exact: true }).click();
  const players: { name: string; page: Page }[] = [];
  for (const name of ["Alex", "Sam"]) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    const player = await context.newPage();
    await player.goto(`/join?code=${code}`);
    await player.getByLabel("Your name", { exact: true }).fill(name);
    await player
      .getByRole("button", { name: "Join the room", exact: true })
      .click();
    await expect(
      player.getByRole("heading", { name: "Welcome, everyone.", exact: true }),
    ).toBeVisible();
    await expect(
      player.locator('audio[data-testid="session-music"]'),
    ).toHaveCount(0);
    players.push({ name, page: player });
  }
  await expect(page.locator(".lobby-count strong")).toHaveText("2");
  await page
    .getByRole("button", {
      name: "Ask players to write questions",
      exact: true,
    })
    .click();
  for (const { name, page: player } of players) {
    await expect(
      player.getByRole("heading", { name: "Write a question for everyone" }),
    ).toBeVisible();
    await player
      .getByRole("textbox", { name: /Your question/ })
      .fill(`${name}'s favourite?`);
    await player
      .getByRole("textbox", { name: "Option 1", exact: true })
      .fill(`${name} one`);
    await player
      .getByRole("textbox", { name: "Option 2", exact: true })
      .fill(`${name} two`);
    await player
      .getByRole("button", { name: "Submit my question", exact: true })
      .click();
    await expect(player.getByText(/Your question is in/)).toBeVisible();
  }
  await expect(page.locator(".crowd-writing .lobby-count strong")).toHaveText(
    "2",
  );
  // A refresh keeps what the player already submitted in the form.
  await players[0].page.reload();
  await expect(players[0].page.getByText(/Your question is in/)).toBeVisible();
  await expect(
    players[0].page.getByRole("textbox", { name: /Your question/ }),
  ).toHaveValue("Alex's favourite?");
  await expect(
    players[0].page.getByRole("textbox", { name: "Option 1", exact: true }),
  ).toHaveValue("Alex one");
  await expect(
    players[0].page.getByRole("textbox", { name: "Option 2", exact: true }),
  ).toHaveValue("Alex two");
  await page.getByRole("button", { name: "Start game", exact: true }).click();
  const seen: string[] = [];
  for (let step = 0; step < 2; step++) {
    if (step > 0)
      await expect(
        page.locator(".question-eyebrow .author-name").first(),
      ).not.toHaveText(seen[0]);
    const author = (
      await page.locator(".question-eyebrow .author-name").first().innerText()
    ).trim();
    seen.push(author);
    const name = author.charAt(0) + author.slice(1).toLowerCase();
    await expect(
      page.getByRole("heading", { name: `${name}'s favourite?` }),
    ).toBeVisible();
    for (const { page: player } of players) {
      await expect(
        player.getByRole("heading", { name: `${name}'s favourite?` }),
      ).toBeVisible();
      await expect(
        player.locator(".participant-author .author-name"),
      ).toHaveText(name);
    }
    if (step === 0)
      await page
        .getByRole("button", { name: "Next question", exact: true })
        .last()
        .click();
  }
  expect(new Set(seen).size).toBe(2);
});
