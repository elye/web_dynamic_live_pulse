import { expect, test } from "./helpers/test";
import { gotoStudio } from "./helpers/studio";

test("Q&A supports multiple questions and weighted votes without requiring a submission", async ({
  page,
  browser,
}) => {
  await gotoStudio(page);
  await page
    .getByRole("button", { name: "Edit question", exact: true })
    .first()
    .click();
  await page
    .getByRole("combobox", { name: "Question type", exact: true })
    .selectOption("qna");
  await page
    .getByRole("textbox", { name: "Your question", exact: true })
    .fill("Ask us anything");
  await page
    .getByRole("button", { name: "More settings", exact: true })
    .click();
  await page.getByLabel("Questions per participant", { exact: true }).fill("2");
  await page.getByLabel("Vote weight per question", { exact: true }).fill("3");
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

  const firstContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const secondContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const first = await firstContext.newPage();
  const second = await secondContext.newPage();
  try {
    for (const [participant, name] of [
      [first, "Alex"],
      [second, "Sam"],
    ] as const) {
      await participant.goto(`/join?code=${code}`);
      await participant.getByLabel("Your name", { exact: true }).fill(name);
      await participant
        .getByRole("button", { name: "Join the room", exact: true })
        .click();
      await expect(
        participant.getByRole("heading", { name: "Welcome, everyone." }),
      ).toBeVisible();
    }
    await page
      .getByRole("button", { name: "Start questions", exact: true })
      .click();
    await expect(
      first.getByRole("heading", { name: "Ask us anything", exact: true }),
    ).toBeVisible();
    await expect(first.locator(".qna-submission-count")).toContainText(
      "2 questions remaining",
    );
    await expect(first.locator(".qna-submission-count")).toContainText(
      "0 of 2",
    );

    const ask = first.getByRole("textbox", {
      name: "Ask a question (optional)",
    });
    await ask.fill("First question?");
    await first
      .getByRole("button", { name: "Submit question", exact: true })
      .click();
    await expect(ask).toBeVisible();
    await expect(first.locator(".qna-submission-count")).toContainText(
      "1 question remaining",
    );
    await expect(first.locator(".qna-submission-count")).toContainText(
      "1 of 2",
    );
    await ask.fill("Second question?");
    await first
      .getByRole("button", { name: "Submit question", exact: true })
      .click();
    await expect(
      first.getByText("You’ve reached your question limit."),
    ).toBeVisible();
    await expect(first.locator(".qna-submission-count")).toContainText(
      "No questions remaining",
    );

    const secondEntry = second
      .locator(".qna-entry")
      .filter({ hasText: "Second question?" });
    await expect(secondEntry).toBeVisible();
    await expect(
      second.getByRole("textbox", { name: "Ask a question (optional)" }),
    ).toBeVisible();
    const addVote = secondEntry.getByRole("button", {
      name: "Add a vote to Second question?",
    });
    await addVote.click();
    await expect(secondEntry.locator(".qna-upvote-count")).toContainText("1/3");
    await addVote.click();
    await expect(secondEntry.locator(".qna-upvote-count")).toContainText("2/3");
    await addVote.click();
    await expect(secondEntry.locator(".qna-upvote-count")).toContainText("3/3");
    await expect(addVote).toBeDisabled();
    await expect(page.locator(".qna-entry")).toHaveCount(2);
    await expect(
      page
        .locator(".qna-entry")
        .filter({ hasText: "Second question?" })
        .locator(".qna-upvote-count"),
    ).toContainText("3");
  } finally {
    await firstContext.close();
    await secondContext.close();
  }
});
