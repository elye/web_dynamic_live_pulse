import type {
  QuestionRecord,
  SimulatedUpvote,
  SimulatedUpvoteOpportunity,
} from "../../platform/types.ts";

const simulatedUpvoteChance = 0.35;

export function simulateQnaUpvotes(
  _question: QuestionRecord,
  opportunities: SimulatedUpvoteOpportunity[],
  random: () => number,
): SimulatedUpvote[] {
  const guaranteedEntries = new Set<string>();
  const spentByParticipant = new Map<string, number>();
  const votes: SimulatedUpvote[] = [];

  for (const opportunity of opportunities) {
    const firstForNewEntry =
      opportunity.isNewSubmission &&
      !guaranteedEntries.has(opportunity.submissionId);
    if (opportunity.isNewSubmission)
      guaranteedEntries.add(opportunity.submissionId);
    const remainingVotes =
      opportunity.remainingVotes === undefined
        ? Number.POSITIVE_INFINITY
        : opportunity.remainingVotes -
          (spentByParticipant.get(opportunity.participantToken) ?? 0);
    const maxWeight = Math.min(opportunity.maxWeight, remainingVotes);
    if (maxWeight < 1) continue;
    if (!firstForNewEntry && random() >= simulatedUpvoteChance) continue;
    const weight = Math.floor(random() * maxWeight) + 1;
    spentByParticipant.set(
      opportunity.participantToken,
      (spentByParticipant.get(opportunity.participantToken) ?? 0) + weight,
    );
    votes.push({
      participantToken: opportunity.participantToken,
      submissionId: opportunity.submissionId,
      weight,
    });
  }

  return votes;
}
