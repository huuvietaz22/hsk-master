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

function useNextLesson({ units, target }: LessonProps) {
  const userId = useStudyUserId();
  const recent = useSyncExternalStore(subscribe, () => userId ? getRecent(userId) : null, () => null);
  return { userId, unit: continueUnit(units, target, recent) };
}

export function NextLessonLink(props: LessonProps) {
  const { userId, unit } = useNextLesson(props);
  if (!unit) return null;
  const label = unit.completed ? "Ôn lại bài" : userId ? "Tiếp tục bài" : "Học thử bài";
  return (
    <Link href={`/hsk/${encodeURIComponent(unit.slug)}`} className="action btn-3d max-sm:w-full">
      {label} {unit.orderIndex}<ArrowRight size={17} aria-hidden />
    </Link>
  );
}

export function ContinueLesson(props: LessonProps) {
  const { userId, unit } = useNextLesson(props);
  return (
    <div className="relative max-w-[88%] sm:max-w-[72%]">
      <h2 className="text-xs font-semibold tracking-widest text-brand uppercase">{userId ? "Tiếp tục học hôm nay" : "Bắt đầu học HSK"}</h2>
      <p className="mt-3 text-2xl leading-snug font-bold tracking-tight sm:text-[27px]">{unit?.title ?? "Khám phá lộ trình HSK"}</p>
      {unit && <p className="mt-2 text-sm text-foreground/80">
        HSK {unit.hskLevel} · Bài {unit.orderIndex} · {userId ? `${unit.mastered}/${unit.total} từ đã thuộc` : `${unit.total} từ vựng`}
      </p>}
      <Link href={unit ? `/hsk/${encodeURIComponent(unit.slug)}` : "/hsk"} className="action mt-5">
        {userId && unit?.completed ? "Ôn lại bài" : unit ? "Vào bài học" : "Xem lộ trình"} <ArrowRight size={17} />
      </Link>
    </div>
  );
}
