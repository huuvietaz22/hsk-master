export interface ShadowingResult {
  target: string;
  transcript: string;
  score: number;
  characters: {
    expected: string;
    actual: string;
    status: "match" | "wrong" | "missing" | "extra";
  }[];
}

function letters(text: string) {
  return Array.from(text.normalize("NFC").replace(/[\s\p{P}]/gu, ""));
}

export function matchShadowing(target: string, transcript: string): ShadowingResult {
  const expected = letters(target);
  const actual = letters(transcript);

  // Căn theo khoảng cách chỉnh sửa để một chữ thiếu không làm lệch cả câu.
  const cost = Array.from({ length: expected.length + 1 }, () => new Uint32Array(actual.length + 1));
  for (let i = 0; i <= expected.length; i++) {
    for (let j = 0; j <= actual.length; j++) {
      if (!i || !j) cost[i][j] = i + j;
      else if (expected[i - 1] === actual[j - 1]) cost[i][j] = cost[i - 1][j - 1];
      else cost[i][j] = 1 + Math.min(cost[i - 1][j], cost[i][j - 1], cost[i - 1][j - 1]);
    }
  }

  const characters: ShadowingResult["characters"] = [];
  let matches = 0;
  let i = expected.length;
  let j = actual.length;
  while (i || j) {
    if (i && j && expected[i - 1] === actual[j - 1]) {
      characters.push({ expected: expected[--i], actual: actual[--j], status: "match" });
      matches++;
    } else if (i && cost[i][j] === cost[i - 1][j] + 1) {
      characters.push({ expected: expected[--i], actual: "", status: "missing" });
    } else if (j && cost[i][j] === cost[i][j - 1] + 1) {
      characters.push({ expected: "", actual: actual[--j], status: "extra" });
    } else {
      characters.push({ expected: expected[--i], actual: actual[--j], status: "wrong" });
    }
  }

  return {
    target,
    transcript,
    score: characters.length ? Math.round((100 * matches) / characters.length) : 0,
    characters: characters.reverse(),
  };
}
