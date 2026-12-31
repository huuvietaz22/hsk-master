"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Clock3, Languages, Lightbulb, LoaderCircle, LogOut, Mic, Send, Square, Volume2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { AudioWaveBars } from "@/components/motion/AudioWaveBars";
import { ProgressFill } from "@/components/motion/ProgressFill";
import {
  answerLimit, configSchema, hintSchema, levels, personas, reportSchema, turnSchema,
  type InterviewHint, type InterviewMessage, type InterviewReport, type InterviewSetup, type InterviewTurn,
} from "./contract";
import { useInterviewAudio } from "./Listen";
import { useCandidateSpeech } from "./useCandidateSpeech";
import { useInterviewRequest } from "./useInterviewRequest";

interface LiveProps {
  accountId: string;
  setup: InterviewSetup;
  first: InterviewTurn;
  started: number;
  onExit: () => void;
  onComplete: (report: InterviewReport, answered: number, seconds: number) => void;
}

type Submission = { history: InterviewMessage[]; seconds: number; closing?: InterviewTurn };

function elapsed(started: number) {
  return Math.max(0, Math.floor((Date.now() - started) / 1000));
}

function Timer({ started }: { started: number }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setSeconds(elapsed(started)), 1000);
    return () => window.clearInterval(timer);
  }, [started]);
  return <span role="timer" className="inline-flex items-center gap-1.5 font-mono tabular-nums text-muted-foreground">
    <Clock3 size={15} aria-hidden />{String(Math.floor(seconds / 60)).padStart(2, "0")}:{String(seconds % 60).padStart(2, "0")}
  </span>;
}

function Recruiter({ persona, status, speaking, thinking, listening }: {
  persona: InterviewSetup["persona"]; status: string; speaking: boolean; thinking: boolean; listening: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className={`grid size-12 shrink-0 place-items-center rounded-full border sm:size-14 ${listening ? "border-progress/40 bg-[var(--mint-soft)] text-success-text" : "border-brand/25 bg-primary-soft text-brand"}`}>
        <svg aria-hidden viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={`size-10 motion-safe:transition-transform ${listening ? "-rotate-6" : ""}`}>
          <rect x="7" y="12" width="34" height="27" rx="11" className="fill-card" />
          <path d="M24 12V7M4 22v7m40-7v7" />
          <circle cx="24" cy="6" r="2" fill="currentColor" />
          {thinking ? <path d="M14 22h4m11 0h4M21 31h6" /> : <>
            <path d="M17 22v2m14-2v2" strokeWidth="3" />
            {speaking ? <ellipse cx="24" cy="31" rx="4" ry="2.5" fill="currentColor" /> : <path d="M20 30q4 4 8 0" />}
          </>}
        </svg>
      </div>
      <div>
        <p className="font-semibold">HR · {personas[persona]}</p>
        <p role="status" className="mt-0.5 flex items-center gap-2 text-sm text-muted-foreground">
          {speaking ? <AudioWaveBars isPlaying className="text-success-text" /> : <span aria-hidden className="size-2 rounded-full bg-progress" />}
          {status}
        </p>
      </div>
    </div>
  );
}

export function LiveInterview({ accountId, setup, first, started, onExit, onComplete }: LiveProps) {
  const root = useRef<HTMLDivElement>(null);
  const [turn, setTurn] = useState(first);
  const [history, setHistory] = useState<InterviewMessage[]>([{ role: "interviewer", content: first.interviewerReply }]);
  const [answer, setAnswer] = useState("");
  const [hint, setHint] = useState<InterviewHint | null>(null);
  const [translation, setTranslation] = useState(false);
  const [pinyin, setPinyin] = useState(setup.showPinyin);
  const [autoRead, setAutoRead] = useState(setup.autoRead);
  const [confirm, setConfirm] = useState<"exit" | "finish" | null>(null);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const { run, pending, error } = useInterviewRequest(accountId);
  const audio = useInterviewAudio(turn.interviewerReply, autoRead && !submission);
  const mic = useCandidateSpeech((text) => setAnswer((draft) => draft + text));
  const recording = mic.listening || mic.stopping;
  const busy = pending !== null;
  const { questionIndex, interviewerReply, quickTip } = turn;
  const { totalQuestions, role, jobDescription, persona, hskLevel } = setup;
  const config = configSchema.parse({ role, jobDescription, persona, hskLevel, totalQuestions });
  const trimmed = answer.trim();
  const overLimit = answer.length > answerLimit;
  const canFinish = (questionIndex > 1 || !!trimmed) && !overLimit;

  useEffect(() => {
    const shell = root.current?.closest(".app-shell");
    shell?.setAttribute("data-study-focus", "true");
    return () => shell?.removeAttribute("data-study-focus");
  }, []);

  useEffect(() => {
    root.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [questionIndex, submission]);

  function evaluate(data: Submission) {
    const currentQuestion = data.history.length / 2;
    setSubmission(data);
    void run("evaluate", { ...config, history: data.history, currentQuestion }, reportSchema,
      (report) => onComplete(report, currentQuestion, data.seconds));
  }

  function answeredHistory(): InterviewMessage[] {
    return [...history, { role: "candidate", content: trimmed }];
  }

  function sendAnswer() {
    if (!trimmed || overLimit || busy || recording || submission) return;
    audio.stop();
    const nextHistory = answeredHistory();
    const seconds = elapsed(started);
    void run("answer", { ...config, currentQuestion: questionIndex, history, action: "answer", answer: trimmed }, turnSchema, (reply) => {
      if (reply.isFinished) {
        evaluate({ history: nextHistory, seconds, closing: reply });
        return;
      }
      setHistory([...nextHistory, { role: "interviewer", content: reply.interviewerReply }]);
      setTurn(reply);
      setHint(null);
      setTranslation(false);
      setAnswer("");
    });
  }

  function requestHint() {
    if (busy || recording || submission || hint) return;
    audio.stop();
    void run("hint", { ...config, currentQuestion: questionIndex, history, action: "hint" }, hintSchema, setHint);
  }

  function ask(action: "exit" | "finish") {
    audio.stop();
    mic.cancel();
    setConfirm(action);
  }

  const status = pending === "hint" ? "Đang soạn gợi ý…" : pending === "answer" ? "Đang suy nghĩ…"
    : recording ? "Đang nghe bạn…" : audio.playing ? "Đang nói" : audio.loading ? "Đang tải giọng đọc…" : "Chờ bạn trả lời";

  return (
    <div ref={root} tabIndex={-1} className="mx-auto max-w-3xl space-y-5 pb-4 outline-none">
      {submission ? <section className="panel space-y-5 p-5 sm:p-8">
        <h1 className="page-title">{busy ? "HR đang chấm điểm…" : "Chưa nhận được kết quả"}</h1>
        <p className="text-sm text-muted-foreground">{setup.role} · Đã trả lời {submission.history.length / 2}/{totalQuestions} câu</p>
        {submission.closing && <div className="space-y-2">
          <p lang="zh-CN" className="text-xl leading-relaxed">{submission.closing.interviewerReply}</p>
          {pinyin && <p lang="zh-Latn" className="text-muted-foreground">{submission.closing.pinyin}</p>}
          <p>{submission.closing.vietnameseTranslation}</p>
          <p className="text-sm text-success-text">{submission.closing.quickTip}</p>
        </div>}
        {busy ? <div role="status" className="shimmer h-28 rounded-xl"><span className="sr-only">Đang tổng hợp báo cáo</span></div> : <>
          <p role="alert" className="text-danger-text">{error}</p>
          <p className="text-sm">Hội thoại vẫn ở đây. Thử chấm lại không gửi lại câu trả lời cuối.</p>
          <div className="flex flex-wrap gap-3">
            <button className="action" onClick={() => evaluate(submission)}>Thử chấm lại</button>
            <button className="action-secondary" onClick={() => ask("exit")}>Rời phòng</button>
          </div>
        </>}
      </section> : <>
        <header className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-xs font-semibold tracking-wide text-brand uppercase">Phỏng vấn AI · {levels[setup.hskLevel]}</span>
              <h1 className="section-title mt-1 wrap-anywhere">{setup.role}</h1>
            </div>
            <button type="button" disabled={busy || recording || !canFinish} onClick={() => ask("finish")}
              className="action-secondary max-sm:w-full">Kết thúc &amp; chấm điểm sớm</button>
          </div>
          <div className="flex items-center justify-between text-sm"><strong>Câu {questionIndex} / {totalQuestions}</strong><Timer started={started} /></div>
          <div role="progressbar" aria-label="Câu phỏng vấn" aria-valuemin={0} aria-valuemax={totalQuestions} aria-valuenow={questionIndex} className="h-2 overflow-hidden rounded-full bg-track">
            <ProgressFill percent={100 * questionIndex / totalQuestions} />
          </div>
        </header>
        <section className="panel space-y-4 p-4 sm:p-6" aria-label="Nhà tuyển dụng">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Recruiter persona={setup.persona} status={status} speaking={audio.playing} thinking={busy} listening={recording} />
            <button className="action-secondary px-3" type="button" disabled={busy || recording} onClick={audio.toggle}
              aria-label={audio.playing || audio.loading ? "Dừng đọc" : "Nghe lại"}>
              {audio.playing || audio.loading ? <><Square size={15} aria-hidden /><span className="hidden sm:inline">Dừng</span></>
                : <><Volume2 size={18} aria-hidden /><span className="hidden sm:inline">Nghe lại</span></>}
            </button>
          </div>
          {quickTip && <p className="rounded-xl bg-[var(--mint-soft)] px-4 py-3 text-sm leading-relaxed wrap-anywhere"><strong>Góp ý câu trước:</strong> {quickTip}</p>}
          <div aria-live="polite" className="space-y-2 wrap-anywhere">
            <p lang="zh-CN" className="text-2xl leading-relaxed font-medium sm:text-3xl">{interviewerReply}</p>
            {pinyin && <p lang="zh-Latn" className="text-base leading-relaxed text-muted-foreground sm:text-lg">{turn.pinyin}</p>}
            {translation && <p className="border-l-2 border-brand pl-3 leading-relaxed">{turn.vietnameseTranslation}</p>}
          </div>
          {audio.failed && <p role="status" className="text-sm text-danger-text">Chưa phát được giọng đọc. Bạn vẫn có thể đọc và trả lời.</p>}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-2 text-sm">
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2"><input type="checkbox" checked={pinyin} onChange={(e) => setPinyin(e.target.checked)} />Pinyin</label>
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2"><input type="checkbox" checked={autoRead} disabled={busy || recording} onChange={(e) => setAutoRead(e.target.checked)} />Tự đọc</label>
            <button type="button" aria-pressed={translation} className="study-link min-h-11 sm:ml-auto" onClick={() => setTranslation(!translation)}>
              <Languages size={17} aria-hidden />{translation ? "Ẩn bản dịch" : "Xem bản dịch"}
            </button>
          </div>
        </section>
        <form className="panel space-y-4 p-4 sm:p-6" onSubmit={(event) => { event.preventDefault(); sendAnswer(); }}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label htmlFor="interview-answer" className="font-semibold">Câu trả lời của bạn</label>
            <button className="study-link min-h-11 disabled:text-muted-foreground" type="button" disabled={busy || recording || !!hint} onClick={requestHint}>
              <Lightbulb size={17} aria-hidden />{pending === "hint" ? "Đang gợi ý…" : hint ? "Đã có gợi ý" : "Gợi ý trả lời"}
            </button>
          </div>
          {hint && <div role="status" className="space-y-3 rounded-xl bg-primary-soft p-4 wrap-anywhere">
            <p lang="zh-CN" className="text-lg leading-relaxed">{hint.structure}</p>
            <ul className="grid gap-2 text-sm sm:grid-cols-2">{hint.keywords.map((word, i) => (
              <li key={i}><strong lang="zh-CN" className="text-base">{word.hanzi}</strong> <span lang="zh-Latn">{word.pinyin}</span> · {word.meaningVi}</li>
            ))}</ul>
          </div>}
          <textarea id="interview-answer" rows={3} className="field block resize-y py-3 font-zh-sans leading-relaxed sm:min-h-32"
            value={answer} maxLength={answerLimit} readOnly={busy || recording} aria-invalid={overLimit} aria-describedby="interview-status"
            placeholder="Gõ tiếng Trung hoặc dùng micro rồi chỉnh lại trước khi gửi…" onChange={(event) => setAnswer(event.target.value)} />
          <div className="flex items-start justify-between gap-3 text-xs leading-relaxed text-muted-foreground" id="interview-status">
            <span>{!mic.supported ? "Trình duyệt chưa hỗ trợ micro. Bạn có thể gõ câu trả lời." : recording ? "Dừng micro để chỉnh sửa trước khi gửi." : "Micro chỉ điền chữ, không tự gửi."}</span>
            <span className={`shrink-0 tabular-nums ${overLimit ? "text-danger-text" : ""}`}>{answer.length}/{answerLimit}</span>
          </div>
          {mic.interim && <p className="rounded-xl bg-muted p-3 text-lg wrap-anywhere" lang="zh-CN">{mic.interim}</p>}
          {mic.error && <p role="alert" className="text-sm text-danger-text">{mic.error}</p>}
          {overLimit && <p role="alert" className="text-sm text-danger-text">Hãy rút gọn câu trả lời trước khi gửi.</p>}
          {error && <p role="alert" className="text-sm leading-relaxed text-danger-text">{error}</p>}
          <div className="flex flex-wrap items-center justify-between gap-4">
            {mic.supported && <button type="button" disabled={busy || mic.stopping} aria-pressed={mic.listening} onClick={mic.toggle}
              className="inline-flex min-h-14 items-center gap-3 rounded-full border border-brand/40 bg-primary-soft pr-4 text-sm font-semibold text-brand disabled:opacity-70">
              <span className="relative grid size-14 place-items-center rounded-full bg-primary text-primary-foreground">
                {mic.listening && <span aria-hidden className="absolute inset-0 rounded-full border-2 border-brand motion-safe:animate-ping" />}
                {mic.listening ? <Square size={19} aria-hidden /> : <Mic size={24} aria-hidden />}
              </span>
              {mic.stopping ? "Đang xử lý…" : mic.listening ? "Dừng micro" : "Micro"}
            </button>}
            <button type="submit" className="action btn-3d ml-auto flex-1 sm:flex-none" disabled={busy || recording || overLimit || !trimmed}>
              {pending === "answer" ? <><LoaderCircle size={17} aria-hidden className="motion-safe:animate-spin" /> Đang gửi…</>
                : questionIndex === totalQuestions ? <><Check size={17} aria-hidden /> Gửi &amp; chấm điểm</> : <><Send size={17} aria-hidden /> Gửi trả lời</>}
            </button>
          </div>
        </form>
        <button type="button" className="study-link min-h-11" disabled={busy || recording} onClick={() => ask("exit")}><LogOut size={17} aria-hidden /> Rời phòng</button>
      </>}
      <Dialog open={confirm !== null} onOpenChange={(open) => { if (!open) setConfirm(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogTitle>{confirm === "finish" ? "Chấm điểm sớm?" : "Rời buổi phỏng vấn?"}</DialogTitle>
          <DialogDescription className="leading-relaxed">{confirm === "finish"
            ? `HR sẽ chấm ${questionIndex - (trimmed ? 0 : 1)} câu đã trả lời${trimmed ? ", gồm cả nội dung đang nhập" : ""}. Thao tác này dùng 1 lượt AI.`
            : "Bạn sẽ mất phần hội thoại chưa được chấm điểm."}</DialogDescription>
          <div className="flex flex-wrap justify-end gap-2">
            <button className="action-secondary" onClick={() => setConfirm(null)}>Hủy</button>
            <button className="action" onClick={() => {
              setConfirm(null);
              if (confirm === "exit") onExit();
              else if (confirm === "finish" && canFinish) evaluate({ history: trimmed ? answeredHistory() : history.slice(0, -1), seconds: elapsed(started) });
            }}>{confirm === "finish" ? "Chấm điểm" : "Rời phòng"}</button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
