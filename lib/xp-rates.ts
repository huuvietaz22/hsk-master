export const xpRates = { review: 5, unit: 20, exam: 50, mastered: 10 } as const;

/** Tổng XP tính theo số thẻ hiện đang thuộc, không cộng lại thưởng khi ôn đúng lần nữa. */
export function reviewXpDelta(wasMastered: boolean, mastered: boolean) {
  return xpRates.review + (Number(mastered) - Number(wasMastered)) * xpRates.mastered;
}
