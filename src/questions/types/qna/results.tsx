import { ArrowUp, MessageCircleQuestion, Minus, Plus } from "lucide-react";
import { type QuestionResults } from "../../ui/results";

export const results: QuestionResults = {
  Results: ({ question, results, onUpvote }) => {
    const totalVoteMode = question.upvoteMode === "total";
    const voteLimit = totalVoteMode
      ? (question.totalUpvoteLimit ?? 3)
      : (question.upvoteLimit ?? 1);
    const totalVotesUsed = results.reduce(
      (total, item) => total + (item.myVote ?? 0),
      0,
    );
    const votesRemaining = Math.max(0, voteLimit - totalVotesUsed);
    return (
      <div className="qna-results">
        {onUpvote && totalVoteMode ? (
          <div className="qna-vote-budget" role="status">
            <strong>
              {votesRemaining} {votesRemaining === 1 ? "vote" : "votes"}{" "}
              remaining
            </strong>
            <span>
              {totalVotesUsed} of {voteLimit} votes used. You can stack votes on
              one question.
            </span>
          </div>
        ) : null}
        {[...results]
          .sort((first, second) => second.count - first.count)
          .map((item, index) => {
            const myVote = item.myVote ?? 0;
            return (
              <div
                className={`qna-entry${item.isOwn ? " qna-entry-own" : ""}`}
                key={item.id ?? index}
              >
                <MessageCircleQuestion size={18} />
                <div className="qna-entry-content">
                  <p>{item.text}</p>
                  {item.isOwn ? (
                    <span className="qna-own-label">Your question</span>
                  ) : null}
                  {question.showSubmitterNames && item.author ? (
                    <small className="qna-entry-author">{item.author}</small>
                  ) : null}
                </div>
                {onUpvote && item.id ? (
                  <div className="qna-vote-controls">
                    <button
                      type="button"
                      className="qna-vote-adjust"
                      aria-label={`Remove a vote from ${item.text}`}
                      disabled={myVote === 0}
                      onClick={() => onUpvote(item.id!, myVote - 1)}
                    >
                      <Minus size={13} />
                    </button>
                    <span className="qna-upvote-count">
                      <ArrowUp size={14} />
                      {item.count}
                      <small>
                        {totalVoteMode ? myVote : `${myVote}/${voteLimit}`}
                      </small>
                    </span>
                    <button
                      type="button"
                      className={`qna-vote-adjust ${myVote ? "chosen" : ""}`}
                      aria-label={`Add a vote to ${item.text}`}
                      disabled={
                        myVote >= voteLimit ||
                        (totalVoteMode && totalVotesUsed >= voteLimit)
                      }
                      onClick={() => onUpvote(item.id!, myVote + 1)}
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                ) : (
                  <span className="qna-upvote-count">
                    <ArrowUp size={14} />
                    {item.count}
                  </span>
                )}
              </div>
            );
          })}
      </div>
    );
  },
  previewRows: () => [
    { id: "1", text: "What’s next for the roadmap?", count: 6, author: "Alex" },
    { id: "2", text: "Can we see this in action?", count: 3, author: "Sam" },
  ],
  emptyText: "Submitted questions will appear here as they arrive.",
  total: (_question, rows) => rows.length,
};
