"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useIsPresent } from "framer-motion";
import { ArrowRight, CircleCheck, Keyboard, RotateCw } from "lucide-react";
import type { Grade } from "ts-fsrs";
import type { HskWord, ReviewResult, StudyClock } from "@/lib/hsk-types";
import { AnimatedCounter } from "@/components/motion/AnimatedCounter";
import { ConfettiBurst } from "@/components/motion/ConfettiBurst";
import { FlipCard } from "@/components/motion/FlipCard";
import { FloatingXpToast } from "@/components/motion/FloatingXpToast";
import { ProgressFill } from "@/components/motion/ProgressFill";
import { useMotionReduced } from "@/components/motion/MotionProvider";
import { ListenButton } from "./ListenButton";
import { blocksStudyShortcut, dialogIsOpen } from "@/lib/shortcuts";
import { useTheme } from "@/components/layout/ThemeProvider";
import { pinyinSyllables, SentencePinyin } from "./Pinyin";
import { StudyLoginLink, useStudyUserId } from "./StudyAccess";

const grades = [
  { grade: 1, label: "Quên", accent: "text-destructive" },
  { grade: 2, label: "Khó", accent: "text-warning" },
  { grade: 3, label: "Nhớ", accent: "text-brand" },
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
  onNext: (review?: { rating: Grade; xpDelta: number }) => void;
  onLoginRequired: () => void;
}

function Flashcard({ word, active: enabled, userId, onNext, onLoginRequired }: CardProps) {
  const { settings } = useTheme();
  const reduced = useMotionReduced();
  const present = useIsPresent();
  const active = enabled && present;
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
      onNext({ rating, xpDelta: result.xpDelta });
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
      if (target instanceof Element && target.closest(".shell-bar, aside, nav")) return;
      if (event.code === "Space" || event.key === " ") {
        // Space trên nút nghe/chấm hoặc trên chính thẻ phải kích hoạt nút gốc một lần.
        if (target instanceof Element && target.closest('button:not([role="tab"][aria-selected="true"]), a, summary, [role="button"]')) return;
        event.preventDefault();
        button.focus({ preventScroll: true });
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
    <motion.div inert={!present} className="space-y-4"
      initial={reduced ? false : { opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, x: -12 }}
      transition={{ duration: reduced ? 0 : 0.16, ease: present ? "easeOut" : "easeIn" }}>
      <div className="relative">
        <FlipCard buttonRef={cardButton} flipped={back} spring disabled={saving || !present} onFlip={() => setBack(!back)}
          faceClassName="min-h-80 px-4 py-5 sm:px-7" front={
            <span className="relative flex w-full min-w-0 flex-col items-center gap-7 py-8">
              <span aria-hidden className="practice-grid absolute inset-0 opacity-50" />
              <span lang="zh-CN" className={`relative font-zh-serif leading-tight font-semibold wrap-anywhere ${word.hanzi.length > 3 ? "text-5xl sm:text-6xl" : "hanzi-display"}`}>{word.hanzi}</span>
              <span className="relative inline-flex items-center gap-2 font-medium text-brand"><RotateCw size={16} aria-hidden /> Lật thẻ xem nghĩa</span>
            </span>
          } back={
            <span className="flex w-full min-w-0 flex-col gap-4 text-left text-base leading-relaxed wrap-anywhere">
              <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1 pr-10">
                <span lang="zh-CN" className="font-zh-serif text-3xl font-bold">{word.hanzi}</span>
                <span lang="zh-Latn" className="flex min-w-0 flex-wrap gap-x-1.5 text-xl leading-relaxed font-medium">{pinyinSyllables(word.pinyin, word.toneNumbers, settings.showToneColors)}</span>
                <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">{word.hanViet}</span>
              </span>
              <strong className="border-b pb-3 text-lg font-semibold">{word.meaningVi}</strong>
              <span className="grid gap-4 sm:grid-cols-2">
                {word.examples.slice(0, 2).map((example) => (
                  <span key={example.zh} className="min-w-0 space-y-1">
                    <span lang="zh-CN" className="block text-xl leading-relaxed">{example.zh}</span>
                    <span lang="zh-Latn" className="block text-sm font-medium text-muted-foreground"><SentencePinyin text={example.py} colored={settings.showToneColors} /></span>
                    <span className="block text-muted-foreground">{example.vi}</span>
                  </span>
                ))}
              </span>
              <span className="rounded-xl bg-muted p-3 text-sm leading-relaxed"><strong className="font-semibold">{word.radical}</strong> · {word.mnemonic}</span>
            </span>
          } />
        <div className="absolute top-3 right-3"><ListenButton text={word.hanzi} audioUrl={word.audioUrl} compact /></div>
      </div>
      {back && userId && <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3" aria-label="Mức độ ghi nhớ" role="group">
        {grades.map(({ grade, label, accent }) => {
          const preview = word.intervals.find((item) => item.grade === grade);
          return (
            <button key={grade} type="button" disabled={saving || stale} aria-keyshortcuts={String(grade)} onClick={() => review(grade)}
              className="panel flex min-h-20 flex-col items-center justify-center gap-1.5 p-3 hover:border-brand hover:bg-primary-soft disabled:opacity-60 motion-safe:transition-transform motion-safe:active:translate-y-0.5">
              <span className="flex items-center gap-2 font-semibold"><span aria-hidden="true" className={`size-2 rounded-full bg-current ${accent}`} />{label}
                <kbd className="hidden rounded border px-1 font-mono text-xs font-normal text-muted-foreground sm:block">{grade}</kbd>
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">{preview && interval(preview.seconds)}</span>
            </button>
          );
        })}
      </div>}
      {error && <p role="alert" className="text-center text-sm text-destructive">{error} {stale && <button className="study-link" onClick={() => window.location.reload()}>Tải lại</button>}</p>}
      {back && !userId && <button type="button" className="action btn-3d w-full" onClick={() => onNext()}>Thẻ tiếp theo</button>}
      {userId === null && <p className="text-center text-muted-foreground">
        <StudyLoginLink>Đăng nhập</StudyLoginLink> để chấm thẻ và lưu lịch ôn SRS.
      </p>}
      <div role="status" className="text-center text-sm text-muted-foreground">
        {saving ? "Đang lưu lượt ôn…" : <span className="hidden flex-wrap items-center justify-center gap-2 sm:flex">
          <Keyboard size={17} aria-hidden /><kbd className="study-key">Space</kbd> Lật thẻ
          {userId && <><span className="mx-1" aria-hidden>·</span><kbd className="study-key">1–4</kbd> Chấm sau khi lật</>}
        </span>}
      </div>
    </motion.div>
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
  const [summary, setSummary] = useState({ remembered: 0, xp: 0 });
  const [bonus, setBonus] = useState(0);
  const current = queue[index];
  const toast = bonus > 0 && userId && <FloatingXpToast key={index} amount={bonus} onDismiss={() => setBonus(0)} />;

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
      <section className="panel mx-auto flex max-w-reading flex-col items-center gap-4 px-4 py-8 text-center sm:p-8">
        {toast}
        <div className="relative grid h-24 w-full place-items-center">
          {index > 0 && <ConfettiBurst />}
          <span className="grid size-16 place-items-center rounded-full bg-success/10"><CircleCheck className="text-success-text" size={32} aria-hidden /></span>
        </div>
        <h2 role="status" className="section-title">{index ? "Hoàn thành phiên ôn" : "Chưa có thẻ đến hạn"}</h2>
        {index > 0 && <dl className="grid w-full grid-cols-3 divide-x rounded-2xl bg-muted py-4">
          {([["Thẻ đã ôn", index], ["Nhớ hoặc dễ", summary.remembered], ["XP thay đổi", summary.xp]] as const).map(([label, value]) => (
            <div key={label} className="flex min-w-0 flex-col-reverse gap-1 px-1">
              <dt className="text-xs text-muted-foreground sm:text-sm">{label}</dt>
              <dd className="font-mono text-2xl font-semibold"><AnimatedCounter value={value} /></dd>
            </div>
          ))}
        </dl>}
        <p className="text-sm text-muted-foreground">{scope === "unit" ? "Các từ trong bài đã có lịch ôn tiếp theo." : "Bạn có thể quay lại sau hoặc học thêm từ mới."}</p>
        <Link className="action mt-1" href={scope === "due" ? "/hsk" : "/hsk/review"}>{scope === "due" ? "Về lộ trình HSK" : "Xem tất cả thẻ đến hạn"}<ArrowRight size={17} aria-hidden /></Link>
      </section>
    );
  }
  return (
    <section aria-label="Thẻ ôn tập" className="mx-auto max-w-reading space-y-4 text-sm">
      {toast}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground" aria-live="polite">
          <span className="rounded-full bg-primary-soft px-3 py-1 font-medium text-brand">{!userId ? "Xem thẻ" : current.srsCard?.reps ? "Ôn lại" : "Từ mới"} · HSK {current.hsk2Level ?? current.hsk3Level ?? "–"}</span>
          <span className="tabular-nums">Thẻ {index + 1} / {queue.length}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-track" role="progressbar" aria-label="Số thẻ đã hoàn thành" aria-valuenow={index} aria-valuemax={queue.length}>
          <ProgressFill percent={100 * index / queue.length} />
        </div>
      </div>
      <AnimatePresence initial={false} mode="wait">
        <Flashcard key={current.id} word={current} active={active} userId={userId} onLoginRequired={() => setLoginRequired(true)} onNext={(review) => {
          setIndex(index + 1);
          if (!userId || !review) return;
          const xp = review.xpDelta;
          const good = review.rating >= 3;
          setBonus(good ? xp : 0);
          setSummary((previous) => ({ remembered: previous.remembered + Number(good), xp: previous.xp + xp }));
          if (!index) refreshStreak();
          router.refresh();
          if (index + 1 === queue.length) onFinish?.();
        }} />
      </AnimatePresence>
    </section>
  );
}
