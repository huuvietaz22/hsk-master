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

export function ContinueLesson({ units, target }: { units: UnitProgress[]; target: number }) {
  const userId = useStudyUserId();
  const recent = useSyncExternalStore(subscribe, () => userId ? getRecent(userId) : null, () => null);
  const unit = continueUnit(units, target, recent);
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
