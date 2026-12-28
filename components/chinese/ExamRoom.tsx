"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAccountFetch } from "@/lib/use-account-fetch";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, ArrowRight, Check, Clock3, Flag, Send } from "lucide-react";
import { z } from "zod";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useTheme } from "@/components/layout/ThemeProvider";
import { modeNames, skillNames, skills, writingPrompt, type ExamPaper, type ExamResult } from "@/lib/exam-types";
import { writingGrade } from "@/lib/exam-ai";
import { cn } from "@/lib/utils";
import { ExamQuestion } from "./ExamQuestion";
import { ExamResults } from "./ExamResults";
import { AiPending, aiErrorMessage } from "./AiFeedback";

const draftSchema = z.object({
  started: z.number().positive(), submittedAt: z.iso.datetime().optional(),
  index: z.int().nonnegative(), answers: z.record(z.string(), z.string().max(4000)),
  flags: z.record(z.string(), z.boolean()), plays: z.record(z.string(), z.int().nonnegative()),
  aiFeedback: z.record(z.string(), writingGrade), receipts: z.record(z.string(), z.string()),
});
type Draft = z.infer<typeof draftSchema>;

function newDraft(): Draft {
  return { started: Date.now(), index: 0, answers: {}, flags: {}, plays: {}, aiFeedback: {}, receipts: {} };
}

function loadDraft(key: string, paper: ExamPaper): Draft {
  try {
    const parsed = draftSchema.safeParse(JSON.parse(sessionStorage.getItem(key) ?? "null"));
    if (parsed.success && paper.questions[parsed.data.index] &&
      Object.keys(parsed.data.answers).every((id) => paper.questions.some((q) => q.id === id))) return parsed.data;
  } catch { /* Bộ nhớ phiên có thể bị khóa. */ }
  return newDraft();
}

function saveDraft(key: string, data: Draft | null) {
  try {
    if (data) sessionStorage.setItem(key, JSON.stringify(data));
    else sessionStorage.removeItem(key);
    return true;
  } catch { return false; }
}

function timeLabel(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function QuestionGrid({ paper, draft, goTo }: { paper: ExamPaper; draft: Draft; goTo: (i: number) => void }) {
  return (
    <nav aria-label="Chuyển câu hỏi" className="space-y-4">
      {skills.map((skill) => {
        if (!paper.questions.some((q) => q.skill === skill)) return null;
        return (
          <div key={skill}>
            <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{skillNames[skill]}</p>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-2">
              {paper.questions.map((q, i) => {
                if (q.skill !== skill) return null;
                const done = !!draft.answers[q.id]?.trim();
                const flagged = draft.flags[q.id];
                return (
                  <button key={q.id} type="button" onClick={() => goTo(i)} aria-current={draft.index === i ? "step" : undefined}
                    aria-label={`Câu ${i + 1}, ${done ? "đã làm" : "chưa làm"}${flagged ? ", cắm cờ" : ""}`}
                    className={cn("relative flex min-h-10 items-center justify-center rounded-lg border font-mono text-[13px] transition-colors hover:border-brand",
                      done && "border-success/40 bg-success/10", flagged && "border-warning/60 bg-secondary-soft",
                      draft.index === i && "ring-2 ring-brand ring-offset-1 ring-offset-card")}>
                    {i + 1}
                    {done && <Check aria-hidden size={10} className="absolute bottom-0.5 left-0.5 text-success" />}
                    {flagged && <Flag aria-hidden size={11} className="absolute top-0.5 right-0.5 fill-warning text-warning" />}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
      <div className="flex flex-wrap gap-x-3 gap-y-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-1"><span className="size-3 rounded-sm border border-input" />Chưa làm</span>
        <span className="flex items-center gap-1"><Check size={14} className="text-success" />Đã làm</span>
        <span className="flex items-center gap-1"><Flag size={12} className="fill-warning text-warning" />Cắm cờ</span>
      </div>
    </nav>
  );
}

function Session({ paper, draftKey }: { paper: ExamPaper; draftKey: string }) {
  const router = useRouter();
  const accountFetch = useAccountFetch();
  const { refreshStreak } = useTheme();
  const [draft, setDraft] = useState(() => loadDraft(draftKey, paper));
  const [seconds, setSeconds] = useState(() => Math.max(0, Math.floor((Date.now() - draft.started) / 1000)));
  const [confirm, setConfirm] = useState(false);
  const [result, setResult] = useState<ExamResult>();
  const [notice, setNotice] = useState("");
  const [canResume, setCanResume] = useState(!!draft.submittedAt);
  const [error, setError] = useState("");
  const busy = useRef(false);
  const title = useRef<HTMLHeadingElement>(null);
  const mobileMenu = useRef<HTMLDetailsElement>(null);
  const timed = paper.mode === "full";
  const limit = paper.durationMinutes * 60;
  const remaining = Math.max(0, limit - seconds);
  const question = paper.questions[draft.index];
  const done = paper.questions.filter((q) => draft.answers[q.id]?.trim()).length;
  const flagged = Object.values(draft.flags).filter(Boolean).length;
  const locked = !!draft.submittedAt;

  useEffect(() => {
    if (!result && !draft.submittedAt) saveDraft(draftKey, draft);
  }, [draftKey, draft, result]);

  async function submit() {
    if (busy.current || result) return;
    busy.current = true;
    setConfirm(false);
    setError("");
    window.scrollTo(0, 0);
    // Chốt thời gian và đáp án trước khi chấm. Thử lại chỉ gọi AI cho những câu chưa có điểm.
    const deadline = draft.started + limit * 1000;
    const submittedAt = draft.submittedAt ?? new Date(timed ? Math.min(deadline, Date.now()) : Date.now()).toISOString();
    let frozen = { ...draft, submittedAt };
    setDraft(frozen);
    setCanResume(saveDraft(draftKey, frozen));
    const elapsed = Math.max(0, Math.floor((Date.parse(submittedAt) - draft.started) / 1000));
    try {
      const writing = paper.questions.filter((q) => q.skill === "writing" && draft.answers[q.id]?.trim());
      for (const [i, q] of writing.entries()) {
        if (q.skill !== "writing" || frozen.aiFeedback[q.id]) continue;
        setNotice(`AI đang chấm phần Viết · ${i + 1}/${writing.length}`);
        const response = await accountFetch("/api/ai/grade-writing", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ hskLevel: paper.hskLevel, prompt: writingPrompt(q), userAnswer: draft.answers[q.id] }),
        });
        if (!response.ok) { setError(await aiErrorMessage(response)); return; }
        const data: unknown = await response.json();
        const receipt = response.headers.get("X-Writing-Receipt");
        const grade = writingGrade.safeParse(data);
        if (!receipt || !grade.success) { setError("Phản hồi chấm Viết không hợp lệ."); return; }
        frozen = {
          ...frozen, aiFeedback: { ...frozen.aiFeedback, [q.id]: grade.data }, receipts: { ...frozen.receipts, [q.id]: receipt },
        };
        setDraft(frozen);
        setCanResume(saveDraft(draftKey, frozen));
      }
      setNotice("Đang chấm điểm và lưu bài thi…");
      const response = await accountFetch(`/api/exams/${encodeURIComponent(paper.slug)}/submit`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: paper.mode, answers: frozen.answers, aiFeedback: frozen.aiFeedback, receipts: frozen.receipts,
          elapsedSeconds: Math.min(elapsed, timed ? limit : 86_400), submittedAt,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 400) {
          const reset = { ...frozen, aiFeedback: {}, receipts: {} };
          setDraft(reset);
          setCanResume(saveDraft(draftKey, reset));
        }
        setError(data.error || "Chưa thể nộp bài.");
        return;
      }
      saveDraft(draftKey, null);
      setResult(data);
      refreshStreak();
      router.refresh();
    } catch {
      setError("Không kết nối được với máy chủ. Bài làm của bạn vẫn được giữ lại.");
    } finally { busy.current = false; }
  }

  const submitOnTimeout = useEffectEvent(() => { void submit(); });
  useEffect(() => {
    if (locked || result) return;
    function tick() {
      const elapsed = Math.max(0, Math.floor((Date.now() - draft.started) / 1000));
      setSeconds(elapsed);
      if (timed && elapsed >= limit) submitOnTimeout();
    }
    const timer = window.setInterval(tick, 500);
    document.addEventListener("visibilitychange", tick);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", tick); };
  }, [draft.started, limit, timed, locked, result]);

  function goTo(index: number) {
    if (mobileMenu.current) mobileMenu.current.open = false;
    setDraft((current) => ({ ...current, index }));
    const heading = title.current;
    if (!heading) return;
    heading.focus({ preventScroll: true });
    // scroll-padding của trang đã chừa chỗ cho topbar; cộng chiều cao bảng giờ khi xếp dọc.
    const panel = mobileMenu.current?.parentElement;
    heading.style.scrollMarginTop = `${mobileMenu.current?.offsetHeight && panel ? panel.offsetHeight + 12 : 16}px`;
    heading.scrollIntoView({ block: "start" });
  }

  if (result) return <ExamResults paper={paper} result={result} restart={() => {
    setDraft(newDraft()); setSeconds(0); setResult(undefined); setNotice(""); window.scrollTo(0, 0);
  }} />;

  if (locked) return (
    <section className="panel mx-auto min-h-80 max-w-2xl space-y-5 p-5 sm:min-h-72 sm:p-8">
      <h1 className="section-title">{paper.title}</h1>
      {timed && remaining === 0 && <p className="text-sm text-muted-foreground">Đã hết giờ. Hệ thống đã chốt đáp án.</p>}
      {error || !notice ? <>
        <p role="alert" className="text-sm leading-relaxed">{error || "Bài làm đã được chốt. Tiếp tục để hoàn tất việc chấm điểm."}</p>
        <div className="flex flex-wrap items-center gap-4">
          <button className="action" onClick={submit}>{error ? "Thử lại" : "Tiếp tục chấm bài"}</button>
          {canResume && <Link className="study-link" href="/exam">Về phòng thi</Link>}
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">{canResume
          ? "Mở lại đúng đề và chế độ trong thẻ trình duyệt này để tiếp tục chấm."
          : "Trình duyệt không lưu được bản nháp. Đừng đóng hay tải lại trang trước khi chấm xong."}</p>
      </> : <AiPending label={notice} />}
    </section>
  );

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <Link className="study-link" href="/exam"><ArrowLeft size={16} /> Phòng thi</Link>
        <h1 className="page-title text-balance">{paper.title}</h1>
        <p className="text-sm text-muted-foreground">{timed ? `Thi thật · ${paper.durationMinutes} phút` : `Luyện ${modeNames[paper.mode].toLowerCase()} · Không giới hạn thời gian`}</p>
      </header>
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]">
        <section className="panel space-y-6 p-4 sm:p-6 lg:p-7">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b pb-4">
            <h2 ref={title} tabIndex={-1} className="section-title outline-none">
              {skillNames[question.skill]} · Câu {draft.index + 1}
              <span className="text-sm font-normal text-muted-foreground"> / {paper.questions.length}</span>
            </h2>
            <button type="button" aria-pressed={!!draft.flags[question.id]} className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-[13px] font-medium hover:bg-muted aria-pressed:bg-secondary-soft"
              onClick={() => setDraft((prev) => ({ ...prev, flags: { ...prev.flags, [question.id]: !prev.flags[question.id] } }))}>
              <Flag size={16} className={draft.flags[question.id] ? "fill-warning text-warning" : "text-muted-foreground"} />
              {draft.flags[question.id] ? "Bỏ cờ" : "Cắm cờ"}
            </button>
          </header>
          <ExamQuestion key={question.id} question={question} answer={draft.answers[question.id] ?? ""}
            limited={timed} plays={draft.plays[question.id] ?? 0}
            onPlayed={() => setDraft((prev) => ({ ...prev, plays: { ...prev.plays, [question.id]: (prev.plays[question.id] ?? 0) + 1 } }))}
            onAnswer={(answer) => {
              if (timed && Date.now() - draft.started >= limit * 1000) { void submit(); return; }
              setDraft((prev) => ({ ...prev, answers: { ...prev.answers, [question.id]: answer } }));
            }} />
          <div className="flex flex-wrap justify-between gap-2 border-t pt-5">
            <button className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 text-sm font-medium hover:bg-muted disabled:bg-muted disabled:text-muted-foreground" disabled={!draft.index} onClick={() => goTo(draft.index - 1)}><ArrowLeft size={16} /> Câu trước</button>
            {draft.index + 1 < paper.questions.length ? <button className="action px-4" onClick={() => goTo(draft.index + 1)}>Câu sau <ArrowRight size={16} /></button>
              : <button className="action px-4" onClick={() => setConfirm(true)}>Nộp bài <Send size={16} /></button>}
          </div>
        </section>
        <aside className="panel shell-tools order-first space-y-1 p-3 shadow-sm sm:p-4 lg:order-last lg:max-h-[calc(100dvh-var(--shell-clearance)-1rem)] lg:space-y-4 lg:overflow-y-auto lg:shadow-none xl:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 lg:block lg:space-y-3">
            <div>
              <p className="hidden text-[13px] text-muted-foreground lg:block">{timed ? "Thời gian còn lại" : "Thời gian đã luyện"}</p>
              <div role="timer" aria-label={timed ? "Thời gian còn lại" : "Thời gian đã luyện"} className={cn("flex items-center gap-2 font-mono text-xl font-medium tabular-nums lg:mt-1 lg:text-3xl", timed && remaining < 300 && "text-destructive")}>
                <Clock3 size={19} />{timeLabel(timed ? remaining : seconds)}
              </div>
            </div>
            <p className="text-xs text-muted-foreground sm:text-sm">Đã làm {done}/{paper.questions.length}</p>
            <button className="action min-h-10 px-3 text-[13px] lg:w-full lg:text-sm" onClick={() => setConfirm(true)}>Nộp bài</button>
          </div>
          <div className="hidden border-t pt-4 lg:block"><QuestionGrid paper={paper} draft={draft} goTo={goTo} /></div>
          <details ref={mobileMenu} className="max-h-[40dvh] overflow-y-auto lg:hidden">
            <summary className="sticky top-0 z-10 cursor-pointer bg-card py-2 text-[13px] font-medium">Danh sách câu hỏi · {flagged} cờ</summary>
            <div className="p-1"><QuestionGrid paper={paper} draft={draft} goTo={goTo} /></div>
          </details>
        </aside>
      </div>
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent className="p-6">
          <DialogTitle>Nộp bài ngay?</DialogTitle>
          <DialogDescription className="leading-relaxed">
            Bạn đã làm {done}/{paper.questions.length} câu{flagged ? ` và cắm cờ ${flagged} câu` : ""}. Sau khi nộp, bạn không thể thay đổi đáp án.
          </DialogDescription>
          <div className="flex flex-wrap justify-end gap-2">
            <button className="rounded-xl border px-4 py-2 hover:bg-muted" onClick={() => setConfirm(false)}>Xem lại</button>
            <button className="action" onClick={submit}>Xác nhận nộp</button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const subscribe = () => () => {};

export function ExamRoom({ paper, userId }: { paper: ExamPaper; userId: string }) {
  // Chỉ khởi động đồng hồ sau khi trang tương tác được, không tính lúc Next.js tải trước.
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const draftKey = `exam:v2:${userId}:${paper.slug}:${paper.mode}`;
  return ready ? <Session key={draftKey} draftKey={draftKey} paper={paper} />
    : <p role="status" className="panel p-6">Đang mở đề thi…</p>;
}
