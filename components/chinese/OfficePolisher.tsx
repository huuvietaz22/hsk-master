"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { BriefcaseBusiness, Check, Copy, LoaderCircle, Mail, MessageCircle, RotateCcw, Sparkles, Square, Volume2 } from "lucide-react";
import { useTheme } from "@/components/layout/ThemeProvider";
import { createChineseAudioPlayer } from "@/lib/audio";
import { polishInput, polishOutput, type PolishResult } from "@/lib/office";
import { UnitSentence } from "./UnitSentence";
import { aiErrorMessage } from "./AiFeedback";
import { useAccountFetch } from "@/lib/use-account-fetch";

const styles = [
  { key: "casualColleague", title: "Thân mật với đồng nghiệp", Icon: MessageCircle },
  { key: "politeBoss", title: "Lịch sự với cấp trên", Icon: BriefcaseBusiness },
  { key: "formalEmail", title: "Email trang trọng", Icon: Mail },
] as const;
const example = {
  text: "你把报告发我一下吧，我下午开会要用。",
  context: "Nhờ gửi báo cáo trước cuộc họp lúc 2 giờ chiều.",
};

type RequestState = { status: "idle" | "loading" } | { status: "error"; message: string }
  | { status: "success"; result: PolishResult };

function PolishCard({ style, version }: {
  style: typeof styles[number]; version: PolishResult[keyof PolishResult];
}) {
  const { title, Icon } = style;
  const { zh, pinyin: py, vi, explanationVi } = version;
  const { settings } = useTheme();
  const sentence = useMemo(() => ({ zh, py, vi }), [zh, py, vi]);
  const player = useMemo(() => createChineseAudioPlayer({ text: zh }), [zh]);
  const status = useSyncExternalStore(player.subscribe, () => player.getSnapshot().status, () => "idle");
  useEffect(() => player.stop, [player]);
  const active = status === "playing" || status === "loading";
  const audioLabel = `${active ? "Dừng nghe" : "Nghe"}: ${title}`;
  const [copy, setCopy] = useState<"idle" | "success" | "error">("idle");
  useEffect(() => {
    if (copy !== "success") return;
    const timer = window.setTimeout(() => setCopy("idle"), 2200);
    return () => window.clearTimeout(timer);
  }, [copy]);

  async function copyText() {
    try {
      await navigator.clipboard.writeText(zh);
      setCopy("success");
    } catch {
      setCopy("error");
    }
  }

  return (
    <article className="panel min-h-60 p-4 wrap-anywhere sm:p-5">
      <header className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold sm:text-base">
          <Icon aria-hidden size={18} className="shrink-0 text-brand" />{title}
        </h3>
        <div className="flex shrink-0 gap-1">
          <button type="button" className="icon-button size-10" aria-label={audioLabel} title={audioLabel}
            onClick={() => active ? player.stop() : void player.play()}>
            {status === "loading" ? <LoaderCircle aria-hidden size={18} className="motion-safe:animate-spin" />
              : active ? <Square aria-hidden size={16} /> : <Volume2 aria-hidden size={18} />}
          </button>
          <button type="button" className="icon-button size-10 bg-primary-soft text-brand hover:text-brand"
            aria-label={`Sao chép tiếng Trung: ${title}`} title="Sao chép tiếng Trung" onClick={copyText}>
            {copy === "success" ? <Check aria-hidden size={18} className="text-success" /> : <Copy aria-hidden size={18} />}
          </button>
        </div>
      </header>
      <div role="status" className="min-h-5 text-right text-xs leading-relaxed">
        {copy === "success" && <p className="text-success">Đã sao chép câu tiếng Trung.</p>}
        {copy === "error" && <p className="text-destructive">Không thể sao chép. Hãy kiểm tra quyền truy cập bảng nhớ tạm.</p>}
        {status === "error" && <p className="text-destructive">Chưa phát được âm thanh. Hãy bấm nghe lại.</p>}
      </div>
      <UnitSentence sentence={sentence} showToneColors={settings.showToneColors} />
      <p className="mt-4 rounded-xl bg-muted p-3 text-sm leading-relaxed">
        <strong className="font-semibold">Sắc thái: </strong>{explanationVi}
      </p>
    </article>
  );
}

export function OfficePolisher() {
  const accountFetch = useAccountFetch();
  const [draft, setDraft] = useState({ text: "", context: "" });
  const [state, setState] = useState<RequestState>({ status: "idle" });
  const input = polishInput.safeParse(draft);
  const invalid = !!draft.text && !input.success;
  const loading = state.status === "loading";
  const field = useRef<HTMLTextAreaElement>(null);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);

  function edit(next: typeof draft) {
    pending.current?.abort();
    pending.current = null;
    setState({ status: "idle" });
    setDraft(next);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!input.success || pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setState({ status: "loading" });
    try {
      const response = await accountFetch("/api/ai/polish", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input.data), signal: controller.signal,
      });
      if (!response.ok) {
        const message = await aiErrorMessage(response);
        if (!controller.signal.aborted) setState({ status: "error", message });
        return;
      }
      const result = polishOutput.safeParse(await response.json());
      if (controller.signal.aborted) return;
      setState(result.success ? { status: "success", result: result.data }
        : { status: "error", message: "Chưa nhận được đủ ba cách viết. Vui lòng thử lại." });
    } catch {
      if (!controller.signal.aborted) setState({ status: "error", message: "Không nhận được phản hồi từ máy chủ. Vui lòng thử lại." });
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        if (controller.signal.aborted) setState({ status: "error", message: "Đã ngắt kết nối khi rời trang. Hãy thử lại." });
      }
    }
  }

  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-6">
      <form onSubmit={submit} aria-label="Chỉnh văn phong công sở" className="panel space-y-5 self-start p-4 sm:p-6">
        <div>
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-1">
            <label htmlFor="polish-text" className="text-sm font-semibold">Câu nói tiếng Trung</label>
            <span className="font-mono text-xs text-muted-foreground">{draft.text.length}/1500</span>
          </div>
          <textarea ref={field} id="polish-text" required rows={4} maxLength={1500} value={draft.text}
            aria-invalid={invalid} aria-describedby={invalid ? "polish-hint" : undefined}
            onChange={(event) => edit({ ...draft, text: event.target.value })} placeholder="Nhập câu bạn thường nói…"
            className="block w-full resize-y rounded-xl border border-input bg-background p-3 text-lg leading-relaxed placeholder:text-sm" />
          {invalid && <p id="polish-hint" className="mt-2 text-sm text-destructive">Câu cần có ít nhất một chữ Hán.</p>}
        </div>
        <div>
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-1">
            <label htmlFor="polish-context" className="text-sm font-semibold">Ngữ cảnh <span className="font-normal text-muted-foreground">(tùy chọn)</span></label>
            <span className="font-mono text-xs text-muted-foreground">{draft.context.length}/1000</span>
          </div>
          <textarea id="polish-context" rows={3} maxLength={1000} value={draft.context}
            onChange={(event) => edit({ ...draft, context: event.target.value })} placeholder="Bạn đang nói với ai, trong tình huống nào?"
            className="block w-full resize-y rounded-xl border border-input bg-background p-3 leading-relaxed placeholder:text-sm" />
        </div>
        <div className="min-h-16 text-sm leading-relaxed wrap-anywhere min-[375px]:min-h-12">
          {state.status === "error" ? <p role="alert" className="text-destructive">{state.message}</p>
            : <p className="text-muted-foreground">Hãy bỏ thông tin nhạy cảm trước khi gửi câu và ngữ cảnh cho AI.</p>}
        </div>
        <button type="submit" disabled={!input.success || loading} aria-busy={loading} className="action w-full disabled:cursor-not-allowed">
          {state.status === "error" ? <><RotateCcw aria-hidden size={17} />Thử lại</> : <>
            {loading ? <LoaderCircle aria-hidden size={17} className="motion-safe:animate-spin" /> : <Sparkles aria-hidden size={17} />}
            Viết lại theo 3 cách
          </>}
        </button>
      </form>

      <section aria-label="Ba văn phong công sở" className="grid min-w-0 gap-4">
        <span role="status" className="sr-only">{loading ? "AI đang viết lại câu…" : state.status === "success" ? "Đã có ba cách viết." : ""}</span>
        {state.status === "success" ? styles.map((style) => (
          <PolishCard key={style.key} style={style} version={state.result[style.key]} />
        )) : loading ? styles.map(({ key, title, Icon }) => (
          <div key={key} aria-hidden className="panel min-h-60 space-y-4 p-4 sm:p-5">
            <div className="flex min-h-10 items-center gap-2 text-sm font-semibold sm:text-base">
              <Icon size={18} className="shrink-0 text-brand" />{title}
            </div>
            <div className="ai-shimmer h-4 w-2/3 rounded-full" />
            <div className="ai-shimmer h-6 w-11/12 rounded-lg" />
            <div className="ai-shimmer h-3 w-3/4 rounded-full" />
            <div className="ai-shimmer h-12 rounded-xl" />
          </div>
        )) : (
          <div className="panel flex flex-col justify-center gap-5 border-dashed p-5 sm:p-8">
            <h3 className="section-title">Cùng một ý, ba cách viết</h3>
            <ul className="space-y-3 text-sm">
              {styles.map(({ key, title, Icon }) => (
                <li key={key} className="flex items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-brand"><Icon aria-hidden size={17} /></span>
                  {title}
                </li>
              ))}
            </ul>
            {!draft.text && !draft.context ? (
              <button type="button" onClick={() => { edit(example); field.current?.focus(); }}
                className="space-y-2 rounded-xl bg-muted p-4 text-left transition-colors hover:bg-primary-soft">
                <span lang="zh-CN" className="block font-zh-sans text-lg leading-relaxed">{example.text}</span>
                <span className="block text-sm leading-relaxed text-muted-foreground">{example.context}</span>
                <span className="study-link">Dùng ví dụ này</span>
              </button>
            ) : (
              <p className="border-t pt-4 text-sm leading-relaxed text-muted-foreground">Mỗi bản có phiên âm, bản dịch và giải thích sắc thái. Bạn có thể bấm từng từ để tra nghĩa.</p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
