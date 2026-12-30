import type { UnitProgress } from "@/lib/hsk-types";

export type LevelGoal = { level: number; learned: number; total: number };

export function forecast({ total, learned }: LevelGoal, dailyWords: number, today: string) {
  if (total <= 0 || !Number.isInteger(dailyWords) || dailyWords < 1 || dailyWords > 200) return null;
  const remaining = Math.max(0, total - learned);
  const days = Math.ceil(remaining / dailyWords);
  // today là ngày lịch Việt Nam. Tính trên ngày UTC để không lệch theo múi giờ trình duyệt.
  const end = new Date(`${today}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + days);
  return { days, remaining, date: end.toISOString().slice(0, 10) };
}

export function lessonPlan(units: UnitProgress[], recent: string | null, lastReviewed: string | null) {
  const available = units.filter((unit) => unit.total > 0);
  const unfinished = available.filter((unit) => !unit.completed);
  const resume = unfinished.find((unit) => unit.slug === recent)
    ?? unfinished.find((unit) => unit.slug === lastReviewed)
    ?? unfinished.find((unit) => unit.started) ?? unfinished[0];
  const fresh = unfinished.filter((unit) => !unit.started && unit.slug !== recent);
  return { resume, next: fresh[0], newCount: fresh.length, completed: available.length > 0 && !unfinished.length };
}
