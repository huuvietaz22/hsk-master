import { scoreBreakdownJsonSchema } from "@/lib/types";

const examSkills = ["listening", "reading", "writing"] as const;

export function skillBreakdown(attempts: { scoreBreakdownJson: string }[], learned: number, mastered: number) {
  const totals = {
    listening: { score: 0, max: 0 }, reading: { score: 0, max: 0 }, writing: { score: 0, max: 0 },
  };
  for (const attempt of attempts) {
    let raw: unknown;
    try { raw = JSON.parse(attempt.scoreBreakdownJson); } catch { continue; }
    const result = scoreBreakdownJsonSchema.safeParse(raw);
    if (!result.success) continue;
    for (const key of examSkills) {
      const part = result.data[key];
      if (!part || part.score > part.maxScore) continue;
      totals[key].score += part.score;
      totals[key].max += part.maxScore;
    }
  }
  const skills = [
    { key: "vocab", label: "Từ vựng", score: mastered, max: learned },
    { key: "listening", label: "Nghe", ...totals.listening },
    { key: "reading", label: "Đọc", ...totals.reading },
    { key: "writing", label: "Viết", ...totals.writing },
  ].map((item) => ({ ...item, percent: item.max ? 100 * item.score / item.max : null }));
  // Chỉ so sánh các kỹ năng thực sự có dữ liệu; điểm 0 vẫn là điểm hợp lệ.
  const recorded = skills.filter((skill): skill is typeof skill & { percent: number } => skill.percent !== null);
  const [first] = recorded.sort((a, b) => a.percent - b.percent);
  const weakest = recorded.length >= 2 && first.percent < 100 ? first : null;
  return { skills, weakest };
}
