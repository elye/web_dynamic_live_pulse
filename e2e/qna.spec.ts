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
  const showNames = page.getByRole("checkbox", {
    name: /Show participant names/,
  });
  await expect(showNames).not.toBeChecked();
  await showNames.check();
  await page.getByLabel("Vote weight per question", { exact: true }).fill("3");
  await page
    .getByRole("button", { name: "Save question", exact: true })
    .click();

  await page
    .getByRole("button", { name: "Edit question", exact: true })
    .first()
    .click();
  await page
    .getByRole("button", { name: "More settings", exact: true })
    .click();
  await expect(
    page.getByRole("checkbox", { name: /Show participant names/ }),
  ).toBeChecked();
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

    await expect(
      first.getByText(
        "Your name will be visible to everyone on your questions.",
      ),
    ).toBeVisible();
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
    await expect(secondEntry.locator(".qna-entry-author")).toHaveText("Alex");
    await expect(first.locator(".qna-entry-own")).toHaveCount(2);
    await expect(
      first.locator(".qna-entry-own").getByText("Your question"),
    ).toHaveCount(2);
    await expect(second.locator(".qna-entry-own")).toHaveCount(0);
    await expect(page.locator(".qna-entry-own")).toHaveCount(0);
    await expect(
      page
        .locator(".qna-entry")
        .filter({ hasText: "First question?" })
        .locator(".qna-entry-author"),
    ).toHaveText("Alex");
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
    await expect(first.locator(".qna-entry").first()).toContainText(
      "Second question?",
    );
    await expect(first.locator(".qna-entry").first()).toHaveClass(
      /qna-entry-own/,
    );
    await first.reload();
    await expect(first.locator(".qna-entry-own")).toHaveCount(2);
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

test("Q&A total vote mode caps and shows votes shared across entries", async ({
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
  const totalVoteMode = page.getByRole("radio", {
    name: /Limit votes across all questions/,
  });
  await totalVoteMode.check();
  await expect(totalVoteMode).toBeChecked();
  await page
    .getByLabel("Total votes per participant", { exact: true })
    .fill("3");
  await page
    .getByRole("button", { name: "Save question", exact: true })
    .click();
  const savedVoteMode = await page.evaluate(() => {
    const sessions = JSON.parse(localStorage.getItem("pulse:sessions") || "[]");
    const session = sessions.find((item: { questions: { title: string }[] }) =>
      item.questions.some(({ title }) => title === "Ask us anything"),
    );
    return session?.questions.find(
      (question: { title: string }) => question.title === "Ask us anything",
    )?.upvoteMode;
  });
  expect(savedVoteMode).toBe("total");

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

  const participantContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const participant = await participantContext.newPage();
  try {
    await participant.goto(`/join?code=${code}`);
    await participant.getByLabel("Your name", { exact: true }).fill("Alex");
    await participant
      .getByRole("button", { name: "Join the room", exact: true })
      .click();
    await expect(
      participant.getByRole("heading", { name: "Welcome, everyone." }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Start questions", exact: true })
      .click();
    await expect(
      participant.getByRole("heading", {
        name: "Ask us anything",
        exact: true,
      }),
    ).toBeVisible();

    const ask = participant.getByRole("textbox", {
      name: "Ask a question (optional)",
    });
    await ask.fill("First question?");
    await participant
      .getByRole("button", { name: "Submit question", exact: true })
      .click();
    await expect(participant.locator(".qna-submission-count")).toContainText(
      "1 of 2",
    );
    await ask.fill("Second question?");
    await participant
      .getByRole("button", { name: "Submit question", exact: true })
      .click();
    const firstEntry = participant
      .locator(".qna-entry")
      .filter({ hasText: "First question?" });
    const secondEntry = participant
      .locator(".qna-entry")
      .filter({ hasText: "Second question?" });
    await expect(firstEntry.locator(".qna-entry-author")).toHaveCount(0);
    await expect(firstEntry).toHaveClass(/qna-entry-own/);
    await expect(
      firstEntry.getByText("Your question", { exact: true }),
    ).toBeVisible();
    await expect(
      participant.getByText(
        "Your name will be visible to everyone on your questions.",
      ),
    ).toHaveCount(0);
    const firstAdd = firstEntry.getByRole("button", {
      name: "Add a vote to First question?",
    });
    await expect(participant.locator(".qna-vote-budget")).toContainText(
      "3 votes remaining",
    );
    await firstAdd.click();
    await firstAdd.click();
    await firstAdd.click();
    await expect(participant.locator(".qna-vote-budget")).toContainText(
      "0 votes remaining",
    );
    await expect(
      secondEntry.getByRole("button", {
        name: "Add a vote to Second question?",
      }),
    ).toBeDisabled();

    await firstEntry
      .getByRole("button", { name: "Remove a vote from First question?" })
      .click();
    await expect(participant.locator(".qna-vote-budget")).toContainText(
      "1 vote remaining",
    );
    await secondEntry
      .getByRole("button", { name: "Add a vote to Second question?" })
      .click();
    await expect(secondEntry.locator(".qna-upvote-count")).toContainText("1");
  } finally {
    await participantContext.close();
  }
});
