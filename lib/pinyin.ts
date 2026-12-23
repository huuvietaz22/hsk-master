function spelling(value: string) {
  return value.toLowerCase().normalize("NFC").replace(/u:|v/g, "ü");
}

export function gradePinyin(toneNumbers: string, answer: string, withTones: boolean) {
  const numbered = spelling(toneNumbers);
  const correctAnswer = withTones ? numbered : numbered.replace(/[1-5]/g, "");
  // Chỉ bỏ bốn dấu thanh, không bỏ hai chấm của ü (lǜ khác lù).
  const input = withTones ? answer : answer.normalize("NFD").replace(/[\u0300\u0301\u0304\u030c]/gu, "");
  let rest = spelling(input).trim().replace(/\s+(?=[1-5])/gu, "");
  // Có thể viết liền, nhưng chỉ tách ở ranh giới âm tiết: xi’an khác xian.
  for (const [index, syllable] of correctAnswer.split(" ").entries()) {
    if (index) rest = rest.replace(/^\s*['’]?\s*/u, "");
    if (!syllable || !rest.startsWith(syllable)) return { correct: false, correctAnswer };
    rest = rest.slice(syllable.length);
  }
  return { correct: rest === "", correctAnswer };
}
