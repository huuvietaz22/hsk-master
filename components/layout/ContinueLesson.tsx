"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ArrowRight } from "lucide-react";
import { lastUnitKey, useStudyUserId } from "@/components/chinese/StudyAccess";
import { continueUnit } from "@/lib/dashboard";
import type { UnitProgress } from "@/lib/hsk-types";

function getRecent(userId: string) {
  try { return localStorage.getItem(lastUnitKey(userId)); } catch { return null; }
}

function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener("pageshow", update);
  return () => { window.removeEventListener("storage", update); window.removeEventListener("pageshow", update); };
}

type LessonProps = { units: UnitProgress[]; target: number };

export function useRecentLesson() {
  const userId = useStudyUserId();
  return useSyncExternalStore(subscribe, () => userId ? getRecent(userId) : null, () => null);
}

export function NextLessonLink({ units, target }: LessonProps) {
  const userId = useStudyUserId();
  const unit = continueUnit(units, target, useRecentLesson());
  if (!unit) return null;
  const label = unit.completed ? "Ôn lại bài" : userId ? "Tiếp tục bài" : "Học thử bài";
  return (
    <Link href={`/hsk/${encodeURIComponent(unit.slug)}`} className="action btn-3d max-sm:w-full">
      {label} {unit.orderIndex}<ArrowRight size={17} aria-hidden />
    </Link>
  );
}
