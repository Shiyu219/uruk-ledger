/**
 * Single-record fallback when TokenDance parse is unavailable or output invalid.
 */

export interface ParseContextInput {
  currentUserId: string;
  currentUserName: string;
  otherMemberId: string;
  otherMemberName: string;
  equivalentName: string;
  date: string;
}

export function buildManualReviewFallback(text: string, ctx: ParseContextInput) {
  return {
    records: [
      {
        recordType: "barley",
        providerId: ctx.currentUserId,
        receiverScope: ctx.otherMemberId,
        title: "待整理记录",
        description: text,
        amount: null,
        category: "待整理",
        date: ctx.date,
        valuation: null,
        needsManualReview: true,
      },
    ],
    aiUnavailable: true,
  };
}
