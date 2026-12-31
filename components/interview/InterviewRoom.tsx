"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { InterviewLobby } from "./InterviewLobby";
import { LiveInterview } from "./LiveInterview";
import { EvaluationReport } from "./EvaluationReport";
import { roles, turnSchema, type InterviewSetup, type InterviewTurn, type SavedReport } from "./contract";
import { historyKey, readHistory, saveHistory } from "./history";
import { useInterviewRequest } from "./useInterviewRequest";

const defaults: InterviewSetup = {
  role: roles[0], persona: "professional", hskLevel: "3-4", totalQuestions: 5, showPinyin: true, autoRead: false,
};

type Screen = { kind: "lobby" } | { kind: "live"; first: InterviewTurn; started: number }
  | { kind: "report"; item: SavedReport; replay: boolean };

export function InterviewRoom({ accountId }: { accountId: string }) {
  const { data, status } = useSession();
  if (status === "loading") return <p role="status">Đang kiểm tra phiên…</p>;
  if (data?.user.id !== accountId || data.user.status !== "ACTIVE") {
    return <p role="alert">Phiên đăng nhập đã thay đổi. Hãy tải lại trang để tiếp tục.</p>;
  }
  return <SessionRoom key={accountId} accountId={accountId} />;
}

function SessionRoom({ accountId }: { accountId: string }) {
  const [screen, setScreen] = useState<Screen>({ kind: "lobby" });
  const [setup, setSetup] = useState(defaults);
  const [history, setHistory] = useState<SavedReport[]>([]);
  const [storageError, setStorageError] = useState("");
  const { run, pending, error, clearError } = useInterviewRequest(accountId);

  useEffect(() => {
    function load(event?: StorageEvent) {
      if (!event || !event.key || event.key === historyKey(accountId)) setHistory(readHistory(accountId));
    }
    load();
    window.addEventListener("storage", load);
    return () => window.removeEventListener("storage", load);
  }, [accountId]);

  useEffect(() => {
    if (screen.kind !== "live") window.scrollTo({ top: 0, behavior: "instant" });
  }, [screen.kind]);

  function start(next: InterviewSetup) {
    const { role, jobDescription, hskLevel, persona, totalQuestions } = next;
    setSetup(next);
    void run("start", {
      role, jobDescription, hskLevel, persona, totalQuestions, history: [], currentQuestion: 0, action: "start",
    }, turnSchema, (first) => setScreen({ kind: "live", first, started: Date.now() }));
  }

  function lobby(next: InterviewSetup) {
    clearError();
    setSetup(next);
    setScreen({ kind: "lobby" });
  }

  function persist(items: SavedReport[]) {
    const saved = saveHistory(accountId, items);
    if (saved || items.length) setHistory(items);
    setStorageError(saved ? "" : items.length ? "Không ghi được lịch sử vào trình duyệt. Báo cáo chỉ còn trong phiên này." : "Chưa thể xóa lịch sử trên trình duyệt.");
  }

  if (screen.kind === "live") return (
    <LiveInterview accountId={accountId} setup={setup} first={screen.first} started={screen.started} onExit={() => lobby(setup)}
      onComplete={(report, answered, seconds) => {
        // Không ghi JD hoặc toàn bộ cuộc trò chuyện vào bộ nhớ trình duyệt.
        const { role, persona, hskLevel, totalQuestions, showPinyin, autoRead } = setup;
        const item = { date: new Date().toISOString(), setup: { role, persona, hskLevel, totalQuestions, showPinyin, autoRead }, answered, seconds, report };
        // Có thể một tab khác vừa ghi hoặc xóa lịch sử trong lúc AI chấm điểm.
        const previous = storageError ? history : readHistory(accountId);
        persist([item, ...previous].slice(0, 10));
        setScreen({ kind: "report", item, replay: false });
      }} />
  );

  return (
    <div className="mx-auto min-w-0 max-w-5xl space-y-4">
      {storageError && <p role="alert" className="panel p-4 text-sm text-warning-text">{storageError}</p>}
      {screen.kind === "lobby" ? (
        <InterviewLobby initial={setup} history={history} busy={!!pending} error={error} onStart={start}
          onView={(item) => { if (!pending) setScreen({ kind: "report", item, replay: true }); }} onClear={() => persist([])} />
      ) : <>
        {error && <p role="alert" className="panel p-4 text-danger-text">{error}</p>}
        {pending && <p role="status" className="panel p-4 text-sm">Đang chuẩn bị câu hỏi mới…</p>}
        <div inert={!!pending} aria-busy={!!pending}>
          <EvaluationReport item={screen.item} replay={screen.replay} onRetry={() => start(screen.replay ? screen.item.setup : setup)}
            onChange={() => lobby({ ...defaults, role: "" })} onBack={() => lobby(setup)} />
        </div>
      </>}
    </div>
  );
}
