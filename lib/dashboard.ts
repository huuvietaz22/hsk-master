import type { StudyLog } from "@prisma/client";
import type { UnitProgress } from "./hsk-types";

export type StudyDay = Omit<StudyLog, "id" | "userId">;

export function lastThirtyDays(today: Date) {
  return Array.from({ length: 30 }, (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29 + i, 12));
}

export function continueUnit(units: UnitProgress[], target: number, recent: string | null) {
  const unfinished = units.filter((u) => !u.completed);
  return unfinished.find((u) => u.slug === recent)
    ?? unfinished.find((u) => u.started && u.hskLevel === target)
    ?? unfinished.find((u) => u.started)
    ?? unfinished.find((u) => u.hskLevel === target)
    ?? unfinished[0] ?? units.find((u) => u.slug === recent) ?? units[0];
}
