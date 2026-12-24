"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { CircleCheck, RotateCw, Volume2 } from "lucide-react";
import type { Grade } from "ts-fsrs";
import type { HskWord, ReviewResult, StudyClock } from "@/lib/hsk-types";
import { playChineseAudio } from "@/lib/audio";
import { blocksStudyShortcut, dialogIsOpen } from "@/lib/shortcuts";
import { useTheme } from "@/components/layout/ThemeProvider";
import { pinyinSyllables, SentencePinyin } from "./Pinyin";
import { StudyLoginLink, useStudyUserId } from "./StudyAccess";

const grades = [
  { grade: 1, label: "Quên", accent: "text-destructive" },
  { grade: 2, label: "Khó", accent: "text-warning" },
  { grade: 3, label: "Nhớ", accent: "text-[var(--tone-3)]" },
  { grade: 4, label: "Dễ", accent: "text-success" },
] as const;

function interval(seconds: number) {
  if (seconds >= 86_400) return `${Math.round(seconds / 86_400)} ngày`;
  if (seconds >= 3600) return `${Math.round(seconds / 3600)} giờ`;
  if (seconds < 60) return `${seconds} giây`;
  return `${Math.floor(seconds / 60)} phút${seconds % 60 ? ` ${seconds % 60} giây` : ""}`;
}

interface CardProps {
  word: HskWord;
  active: boolean;
  userId: string | null | undefined;
  onNext: () => void;
  onLoginRequired: () => void;
}

function Flashcard({ word, active, userId, onNext, onLoginRequired }: CardProps) {
  const { settings } = useTheme();
  const [back, setBack] = useState(false);
  const [saving, setSaving] = useState(false);
  const [stale, setStale] = useState(false);
  const [error, setError] = useState("");
  const busy = useRef(false);
  const cardButton = useRef<HTMLButtonElement>(null);
  const spent = useRef(0);
  const since = useRef<number | null>(null);

  useEffect(() => {
    if (!active || !userId) return;
    function mark() {
      if (since.current !== null) spent.current += performance.now() - since.current;
      since.current = document.hidden ? null : performance.now();
    }
    mark();
    document.addEventListener("visibilitychange", mark);
    return () => {
      document.removeEventListener("visibilitychange", mark);
      if (since.current !== null) spent.current += performance.now() - since.current;
      since.current = null;
    };
  }, [active, userId]);

  async function review(rating: Grade) {
    if (!userId || !active || busy.current || !back || stale) return;
    busy.current = true;
    setSaving(true);
    setError("");
    const total = spent.current + (since.current === null ? 0 : performance.now() - since.current);
    const elapsedMs = Math.max(1, Math.min(600_000, Math.round(total)));
    const clockKey = `srs-clock:${userId}`;
    let clock: StudyClock | undefined;
    try { clock = JSON.parse(sessionStorage.getItem(clockKey) ?? "null") ?? undefined; } catch { /* Không có bộ nhớ phiên. */ }
    try {
      const response = await fetch("/api/srs/review", {
        method: "POST", headers: { "Content-Type": "application/json", "X-Expected-User": userId ?? "" },
        body: JSON.stringify({
          ...(word.srsCard ? { cardId: word.srsCard.id } : { vocabId: word.id }),
          expectedReps: word.srsCard?.reps ?? 0, rating, elapsedMs, clock,
        }),
      });
      if (response.status === 401 || response.status === 403) {
        onLoginRequired();
        return;
      }
      if (!response.ok) {
        const body = await response.json();
        setStale(response.status === 409);
        setError(body.error || "Không thể lưu lượt ôn.");
        return;
      }
      const result: ReviewResult = await response.json();
      try { sessionStorage.setItem(clockKey, JSON.stringify(result.clock)); } catch { /* Vẫn cho phép ôn tập. */ }
      onNext();
    } catch {
      setError("Không kết nối được. Hãy kiểm tra mạng rồi chấm lại thẻ này.");
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  useEffect(() => {
    if (!active || saving || stale) return;
    function shortcut(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || blocksStudyShortcut(event) || dialogIsOpen()) return;
      const target = event.target;
      const button = cardButton.current;
      if (!button || !button.getClientRects().length) return;
      if (target instanceof Element && target.closest("header, aside, nav")) return;
      if (event.code === "Space" || event.key === " ") {
        // Space trên nút nghe/chấm hoặc trên chính thẻ phải kích hoạt nút gốc một lần.
        if (target instanceof Element && target.closest('button:not([role="tab"][aria-selected="true"]), a, summary, [role="button"]')) return;
        event.preventDefault();
        button.click();
      } else if (back && userId) {
        const choice = grades.find((g) => String(g.grade) === event.key);
        if (choice) {
          event.preventDefault();
          void review(choice.grade);
        }
      }
    }
    // Tab đang chọn của Base UI xử lý Space trước khi sự kiện nổi lên window.
    window.addEventListener("keydown", shortcut, true);
    return () => window.removeEventListener("keydown", shortcut, true);
  });

  return (
    <div className="space-y-4">
      <div className="relative [perspective:1100px]">
        <button ref={cardButton} type="button" disabled={saving} aria-label={back ? "Lật về mặt trước" : "Lật thẻ xem đáp án"}
          aria-keyshortcuts="Space" aria-pressed={back} onClick={() => setBack(!back)} className="block w-full rounded-2xl wrap-anywhere">
          <motion.span animate={{ rotateY: back ? 180 : 0 }} transition={{ duration: 0.36, ease: "easeInOut" }}
            className="grid min-h-80 w-full [transform-style:preserve-3d]">
            <span aria-hidden={back} className="panel col-start-1 row-start-1 flex flex-col items-center justify-center gap-7 p-6 [backface-visibility:hidden]">
              <span lang="zh-CN" className="font-zh-serif text-7xl leading-tight font-bold wrap-anywhere">{word.hanzi}</span>
              <span className="flex items-center gap-2 text-sm text-muted-foreground"><RotateCw size={16} /> Chạm để xem đáp án</span>
            </span>
            <span aria-hidden={!back} className="panel col-start-1 row-start-1 flex [transform:rotateY(180deg)] flex-col justify-center gap-4 px-5 py-7 text-left [backface-visibility:hidden] sm:px-8">
              <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1 pr-10">
                <span lang="zh-CN" className="font-zh-serif text-3xl font-bold">{word.hanzi}</span>
                <span lang="zh-Latn" className="flex min-w-0 flex-wrap gap-x-1.5 text-xl leading-relaxed font-medium">{pinyinSyllables(word.pinyin, word.toneNumbers, settings.showToneColors)}</span>
                <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">{word.hanViet}</span>
              </span>
              <span className="space-y-2 border-y py-4 leading-relaxed">
                <strong className="block text-base">{word.meaningVi}</strong>
                <span className="block font-medium">{word.radical}</span>
                <span className="block text-muted-foreground">{word.mnemonic}</span>
              </span>
              <span className="grid gap-3 sm:grid-cols-2">
                {word.examples.slice(0, 2).map((example) => (
                  <span key={example.zh} className="space-y-1">
                    <span lang="zh-CN" className="block font-zh-sans text-lg">{example.zh}</span>
                    <span lang="zh-Latn" className="block text-[13px] leading-relaxed font-medium text-muted-foreground"><SentencePinyin text={example.py} colored={settings.showToneColors} /></span>
                    <span className="block text-[13px] leading-relaxed">{example.vi}</span>
                  </span>
                ))}
              </span>
            </span>
          </motion.span>
        </button>
        <button className="icon-button absolute top-3 right-3 rounded-full bg-muted hover:bg-primary-soft hover:text-brand" aria-label="Nghe phát âm"
          onClick={async () => {
            const ok = await playChineseAudio({ text: word.hanzi, audioUrl: word.audioUrl });
            if (!ok) setError("Không phát được âm thanh. Hãy thử lại.");
          }}><Volume2 size={18} /></button>
      </div>
      {back && userId && <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3" aria-label="Mức độ ghi nhớ" role="group">
        {grades.map(({ grade, label, accent }) => {
          const preview = word.intervals.find((item) => item.grade === grade);
          return (
            <button key={grade} type="button" disabled={saving || stale} aria-keyshortcuts={String(grade)} onClick={() => review(grade)}
              className="panel flex flex-col items-center gap-1.5 p-3 transition-colors hover:border-brand/60 disabled:opacity-60">
              <span className="flex items-center gap-2 font-semibold"><span aria-hidden="true" className={`size-2 rounded-full bg-current ${accent}`} />{label}
                <kbd className="hidden rounded border px-1 font-mono text-xs font-normal text-muted-foreground sm:block">{grade}</kbd>
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">{preview && interval(preview.seconds)}</span>
            </button>
          );
        })}
      </div>}
      {error && <p role="alert" className="text-center text-sm text-destructive">{error} {stale && <button className="study-link" onClick={() => window.location.reload()}>Tải lại</button>}</p>}
      {back && !userId && <button type="button" className="action w-full" onClick={onNext}>Thẻ tiếp theo</button>}
      {userId === null && <p className="text-center text-muted-foreground">
        <StudyLoginLink>Đăng nhập</StudyLoginLink> để chấm thẻ và lưu lịch ôn SRS.
      </p>}
      <p className="hidden text-center text-xs text-muted-foreground sm:block" role="status">
        {saving ? "Đang lưu…" : userId ? "Space để lật thẻ · Phím 1–4 để chấm sau khi xem đáp án" : "Space để lật thẻ"}
      </p>
    </div>
  );
}

interface DeckProps {
  words: HskWord[];
  scope: "unit" | "due";
  active?: boolean;
  onFinish?: () => void;
}

export function FlashcardDeck(props: DeckProps) {
  const accountId = useStudyUserId();
  return <Deck key={accountId ?? "guest"} {...props} accountId={accountId} />;
}

function Deck({ words, scope, active = true, onFinish, accountId }: DeckProps & { accountId: string | null | undefined }) {
  const { refreshStreak } = useTheme();
  const router = useRouter();
  const [loginRequired, setLoginRequired] = useState(false);
  const userId = loginRequired ? null : accountId;
  const [queue] = useState(() => userId ? words.filter((word) => !word.srsCard || word.isDue) : words);
  const [index, setIndex] = useState(0);
  const current = queue[index];

  if (!userId && scope === "due") return (
    <p className="text-center text-sm" role="status">
      {userId === undefined ? "Đang tải thẻ…" : <StudyLoginLink>Đăng nhập để ôn thẻ đến hạn</StudyLoginLink>}
    </p>
  );
  if (!current && !userId) return (
    <div className="panel mx-auto max-w-2xl space-y-3 p-6 text-center">
      <p>{index ? `Bạn đã xem hết ${index} thẻ trong bài.` : "Bài học này chưa có thẻ."}</p>
      {index > 0 && <button type="button" className="action" onClick={() => setIndex(0)}>Xem lại</button>}
      <p><StudyLoginLink>Đăng nhập để lưu lịch ôn SRS</StudyLoginLink></p>
    </div>
  );
  if (!current) {
    return (
      <div className="panel mx-auto flex max-w-2xl flex-col items-center gap-3 px-6 py-12 text-center">
        <CircleCheck className="text-success" size={36} />
        <h2 className="section-title">{index ? `Đã ôn xong ${index} thẻ` : "Chưa có thẻ đến hạn"}</h2>
        <p className="text-sm text-muted-foreground">{scope === "unit" ? "Các từ trong bài đã có lịch ôn tiếp theo." : "Bạn có thể quay lại sau hoặc học thêm từ mới."}</p>
        <Link className="study-link mt-2" href={scope === "due" ? "/hsk" : "/hsk/review"}>{scope === "due" ? "Về lộ trình HSK" : "Xem tất cả thẻ đến hạn"}</Link>
      </div>
    );
  }
  return (
    <section aria-label="Thẻ ôn tập" className="mx-auto max-w-2xl space-y-3 text-sm">
      <div className="flex items-center justify-between gap-2 text-[13px] text-muted-foreground" aria-live="polite">
        <span>{!userId ? "Xem thẻ" : current.srsCard?.reps ? "Ôn lại" : "Từ mới"} · HSK {current.hsk2Level ?? current.hsk3Level ?? "–"}</span>
        <span className="font-mono tabular-nums">{index + 1} / {queue.length}</span>
      </div>
      <Flashcard key={current.id} word={current} active={active} userId={userId} onLoginRequired={() => setLoginRequired(true)} onNext={() => {
        setIndex(index + 1);
        if (!userId) return;
        if (!index) refreshStreak();
        router.refresh();
        if (index + 1 === queue.length) onFinish?.();
      }} />
    </section>
  );
}
