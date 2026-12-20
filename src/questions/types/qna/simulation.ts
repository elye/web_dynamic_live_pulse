import type {
  QuestionRecord,
  SimulatedUpvote,
  SimulatedUpvoteOpportunity,
} from "../../platform/types.ts";

const simulatedUpvoteChance = 0.35;

export function simulateQnaUpvotes(
  question: QuestionRecord,
  opportunities: SimulatedUpvoteOpportunity[],
  random: () => number,
): SimulatedUpvote[] {
  const guaranteedEntries = new Set<string>();
  const votes: SimulatedUpvote[] = [];
  const limit = question.upvoteLimit ?? 1;

  for (const opportunity of opportunities) {
    const firstForNewEntry =
      opportunity.isNewSubmission &&
      !guaranteedEntries.has(opportunity.submissionId);
    if (opportunity.isNewSubmission)
      guaranteedEntries.add(opportunity.submissionId);
    if (!firstForNewEntry && random() >= simulatedUpvoteChance) continue;
    votes.push({
      participantToken: opportunity.participantToken,
      submissionId: opportunity.submissionId,
      weight: Math.floor(random() * limit) + 1,
    });
  }

  return votes;
}
