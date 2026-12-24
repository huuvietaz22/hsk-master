"use client";

import { memo, useEffect, useRef, useState } from "react";
import { ChevronDown, MessagesSquare, RotateCcw, Send, Sparkles } from "lucide-react";
import { useTheme } from "@/components/layout/ThemeProvider";
import { roleplayOutput, type RoleplayReply } from "@/lib/office";
import type { DialogueTurn } from "@/lib/types";
import { cn } from "@/lib/utils";
import { UnitSentence } from "./UnitSentence";
import { AiPending, aiErrorMessage } from "./AiFeedback";
import { useAccountFetch } from "@/lib/use-account-fetch";
import { VoiceRecorderButton } from "./VoiceRecorderButton";

const messageLimit = 1500;
const toggleStyle = "min-h-8 rounded-lg px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted aria-pressed:bg-primary-soft aria-pressed:text-brand";

type RoleplayProps = { scenarioSlug: string; lines: DialogueTurn[]; active?: boolean };
type Exchange = { message: string; reply: RoleplayReply };

function LearnerBubble({ message, reply }: { message: string; reply?: RoleplayReply }) {
  const { settings } = useTheme();
  return (
    <div className="ml-auto flex max-w-[94%] flex-col items-end sm:max-w-[82%]">
      <div className="max-w-full rounded-2xl rounded-tr-sm bg-primary-soft px-3 py-2.5 sm:px-4 [&_p[lang=zh-CN]]:leading-[1.8]">
        <p className="text-xs font-semibold text-brand">Bạn</p>
        <UnitSentence sentence={{ zh: message, py: "", vi: "" }} showPinyin={false} showTranslation={false} />
      </div>
      {reply && (
        <details className="group mt-1 max-w-full rounded-xl open:border open:bg-card">
          <summary className="flex min-h-9 cursor-pointer list-none items-center gap-1.5 rounded-xl px-2 py-1 text-xs font-medium text-muted-foreground hover:text-brand group-open:text-brand">
            <ChevronDown aria-hidden size={15} className="shrink-0 transition-transform group-open:rotate-180" />
            Góp ý cách nói tự nhiên hơn
          </summary>
          <div className="border-t px-3 py-3 sm:px-4">
            <p className="text-sm leading-relaxed whitespace-pre-wrap">{reply.userFeedbackVi}</p>
            <UnitSentence sentence={{ zh: reply.betterPhraseZh, py: reply.betterPhrasePinyin, vi: "" }}
              showToneColors={settings.showToneColors} showTranslation={false} />
          </div>
        </details>
      )}
    </div>
  );
}

function ReplyBubble({ reply }: { reply: RoleplayReply }) {
  const { settings } = useTheme();
  const [pinyin, setPinyin] = useState(false);
  const [translation, setTranslation] = useState(false);
  return (
    <div className={cn("panel w-fit max-w-[94%] rounded-tl-sm px-3 pt-2 pb-3 sm:max-w-[82%] sm:px-4",
      !pinyin && "[&_p[lang=zh-CN]]:leading-[1.8]")}>
      <div className="flex flex-wrap items-center gap-1">
        <span className="mr-auto flex items-center gap-1.5 pr-2 text-xs font-semibold"><Sparkles aria-hidden size={15} className="text-brand" /> AI</span>
        <button type="button" className={toggleStyle} aria-pressed={pinyin} onClick={() => setPinyin(!pinyin)}>Pinyin</button>
        <button type="button" className={toggleStyle} aria-pressed={translation} onClick={() => setTranslation(!translation)}>Dịch Việt</button>
      </div>
      <UnitSentence sentence={{ zh: reply.replyZh, py: reply.replyPinyin, vi: reply.replyVi }}
        showPinyin={pinyin} showTranslation={translation} showToneColors={settings.showToneColors} />
    </div>
  );
}

// Không tách lại từ của toàn bộ cuộc trò chuyện sau mỗi phím gõ.
const Conversation = memo(function Conversation({ lines, exchanges, pending, error }: {
  lines: DialogueTurn[]; exchanges: Exchange[]; pending: string; error: string;
}) {
  const { settings } = useTheme();
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = log.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [exchanges, pending, error]);

  return (
    <div ref={log} role="log" aria-label="Lịch sử trò chuyện" tabIndex={0}
      className="h-[clamp(15rem,44dvh,30rem)] space-y-4 overflow-y-auto bg-background p-3 wrap-anywhere focus-visible:-outline-offset-2 sm:p-5">
      {!exchanges.length && !pending && !error && (
        <div className="mx-auto flex min-h-full max-w-md flex-col items-center justify-center gap-2 text-center">
          <MessagesSquare aria-hidden className="mb-1 text-brand" size={28} />
          <p className="section-title">Mở lời bằng tiếng Trung</p>
          <p className="text-sm leading-relaxed text-muted-foreground">Gõ hoặc nói câu đầu tiên. Bạn có thể sửa lời vừa nói trước khi gửi.</p>
          {lines.length > 0 && (
            <details className="group max-w-full">
              <summary className="study-link min-h-10 cursor-pointer list-none">
                Xem đoạn hội thoại mẫu <ChevronDown aria-hidden size={16} className="group-open:rotate-180" />
              </summary>
              <div className="panel divide-y px-3 text-left">
                {lines.slice(0, 2).map((line, i) => (
                  <div key={i} className="py-3"><UnitSentence sentence={line} showToneColors={settings.showToneColors} /></div>
                ))}
              </div>
            </details>
          )}
        </div>
      )}
      {exchanges.map(({ message, reply }, i) => (
        <div key={i} className="space-y-3">
          <LearnerBubble message={message} reply={reply} />
          <ReplyBubble reply={reply} />
        </div>
      ))}
      {pending && (
        <>
          <LearnerBubble message={pending} />
          <div className="panel w-64 max-w-full rounded-tl-sm p-3"><AiPending label="AI đang soạn tin…" /></div>
        </>
      )}
      {error && <div role="alert" className="panel max-w-md space-y-1 border-destructive/30 p-4 text-sm leading-relaxed">
        <p className="font-medium text-destructive">{error}</p>
        <p className="text-muted-foreground">Tin nhắn vẫn còn trong ô soạn.</p>
      </div>}
    </div>
  );
});

export function OfficeRoleplay({ scenarioSlug, lines, active = true }: RoleplayProps) {
  const accountFetch = useAccountFetch();
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const [voiceKey, setVoiceKey] = useState(0);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function send() {
    const message = draft.trim();
    if (!message || message.length > messageLimit || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(message);
    setError("");
    const history = exchanges.slice(-10).flatMap(({ message, reply }) => [
      { role: "user", content: message }, { role: "assistant", content: reply.replyZh },
    ]);
    try {
      const response = await accountFetch("/api/ai/roleplay", {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: controller.signal,
        body: JSON.stringify({ scenarioSlug, history, message }),
      });
      if (!response.ok) {
        const message = await aiErrorMessage(response);
        if (!controller.signal.aborted) setError(message);
        return;
      }
      const reply = roleplayOutput.safeParse(await response.json());
      if (controller.signal.aborted) return;
      if (!reply.success) { setError("Câu trả lời của AI chưa đầy đủ. Hãy thử lại."); return; }
      setExchanges((previous) => [...previous, { message, reply: reply.data }]);
      setDraft("");
    } catch {
      if (!controller.signal.aborted) setError("Không nhận được phản hồi. Hãy kiểm tra kết nối rồi thử lại.");
    } finally {
      if (request.current === controller) {
        request.current = null;
        setPending("");
        if (controller.signal.aborted) setError("Đã ngắt kết nối khi rời trang. Hãy thử lại.");
      }
    }
  }

  return (
    <div className="panel mx-auto max-w-3xl overflow-hidden">
      <Conversation lines={lines} exchanges={exchanges} pending={pending} error={error} />
      <form className="space-y-3 border-t p-3 sm:p-4" onSubmit={(event) => { event.preventDefault(); void send(); }}>
        <textarea aria-label="Tin nhắn tiếng Trung" rows={2} maxLength={messageLimit} spellCheck={false}
          className="block max-h-40 min-h-16 w-full resize-y rounded-xl border border-input bg-card px-3 py-2 text-lg leading-relaxed placeholder:text-base placeholder:text-muted-foreground focus:border-brand"
          placeholder={pending ? "Đang chờ phản hồi…" : "Nhập tin nhắn tiếng Trung…"}
          value={pending ? "" : draft} readOnly={!!pending}
          onChange={(event) => { setDraft(event.target.value); setError(""); }}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
            event.preventDefault();
            if (!event.repeat) event.currentTarget.form?.requestSubmit();
          }}
        />
        <div className="grid grid-cols-[minmax(0,1fr)_6.5rem] items-center gap-2 lg:grid-cols-[minmax(0,1fr)_auto_7.5rem]">
          <div className="flex min-h-11 min-w-0 items-center">
            {active && !pending && <VoiceRecorderButton key={voiceKey} onTranscript={(text) => {
              setDraft((value) => (value + text).slice(0, messageLimit));
              setVoiceKey((value) => value + 1);
              setError("");
            }} />}
            {pending && <span className="inline-flex min-h-10 items-center gap-2 text-[13px] text-muted-foreground"><Sparkles aria-hidden size={16} /> Đang gửi…</span>}
          </div>
          <span className="hidden text-xs text-muted-foreground lg:inline">Enter để gửi · Shift + Enter để xuống dòng</span>
          <button type="submit" className="action w-full px-2 disabled:cursor-not-allowed"
            disabled={!!pending || !draft.trim()}>
            {error ? <><RotateCcw aria-hidden size={17} /> Thử lại</> : <><Send aria-hidden size={17} /> Gửi</>}
          </button>
        </div>
      </form>
    </div>
  );
}
