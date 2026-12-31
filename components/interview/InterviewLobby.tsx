"use client";

import { useId, useRef, useState } from "react";
import {
  ArrowRight, Building2, Captions, CircleAlert, CodeXml, FileText, Handshake,
  History, Languages, LoaderCircle, PencilLine, ShieldAlert, Sparkles, Trash2, Volume2,
} from "lucide-react";
import { configSchema, levels, personas, roles, type InterviewSetup, type SavedReport } from "./contract";

type InterviewLobbyProps = {
  initial: InterviewSetup;
  history: SavedReport[];
  busy: boolean;
  error: string;
  onStart: (setup: InterviewSetup) => void;
  onView: (item: SavedReport) => void;
  onClear: () => void;
};

const roleDetails = {
  [roles[0]]: { Icon: CodeXml, zh: "软件开发" },
  [roles[1]]: { Icon: Building2, zh: "行政办公" },
  [roles[2]]: { Icon: Languages, zh: "口笔译" },
  [roles[3]]: { Icon: Handshake, zh: "外贸业务" },
};
const roleTile = "min-h-11 min-w-0 cursor-pointer rounded-xl border border-control-border p-3 text-sm font-medium hover:bg-muted has-checked:border-brand has-checked:bg-primary-soft has-checked:text-heading-accent has-checked:inset-ring-1 has-checked:inset-ring-brand has-disabled:cursor-wait motion-safe:transition-colors";
const reportDate = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" });

function Choices<T extends string | number>({ name, title, values, label, selected, onSelect }: {
  name: string;
  title: string;
  values: readonly T[];
  label: (value: T) => string;
  selected: T;
  onSelect: (value: T) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-sm font-semibold">{title}</legend>
      <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-muted p-1">
        {values.map((value) => (
          <label key={value} className="flex min-h-11 min-w-0 cursor-pointer items-center justify-center rounded-lg px-1 py-1.5 text-center text-sm font-medium text-muted-foreground hover:text-foreground has-checked:bg-card has-checked:font-semibold has-checked:text-heading-accent has-checked:shadow-panel has-checked:ring-1 has-checked:ring-brand has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand has-disabled:cursor-wait motion-safe:transition-colors">
            <input className="sr-only" type="radio" name={name} value={value} checked={selected === value} onChange={() => onSelect(value)} />
            {label(value)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function InterviewLobby({ initial, history, busy, error, onStart, onView, onClear }: InterviewLobbyProps) {
  const id = useId();
  const clearDialog = useRef<HTMLDialogElement>(null);
  const [attempted, setAttempted] = useState(false);
  const [draft, setDraft] = useState(() => {
    const { role, jobDescription = "", ...settings } = initial;
    const preset = roles.find((name) => name === role);
    return { ...settings, preset, customRole: preset ? "" : role, jobDescription };
  });
  const { preset, customRole, jobDescription, showPinyin, autoRead, ...settings } = draft;
  const { hskLevel, persona, totalQuestions } = settings;
  function update(changes: Partial<typeof draft>) {
    setDraft((current) => ({ ...current, ...changes }));
  }

  const config = configSchema.safeParse({ ...settings, role: preset ?? customRole, jobDescription: jobDescription.trim() || undefined });
  const roleIssue = config.error?.issues.find((issue) => issue.path[0] === "role");
  const jobIssue = config.error?.issues.find((issue) => issue.path[0] === "jobDescription");
  const roleError = roleIssue?.code === "too_big" ? `Tên vị trí không được vượt quá ${roleIssue.maximum} ký tự.`
    : attempted && roleIssue ? "Hãy nhập tên vị trí bạn muốn ứng tuyển." : "";
  const jobError = jobIssue?.code === "too_big" ? `Hãy rút gọn mô tả còn tối đa ${jobIssue.maximum} ký tự.` : "";
  const formError = attempted && !config.success && !roleError && !jobError
    ? "Hãy kiểm tra lại trình độ, phong cách phỏng vấn và số câu hỏi." : error;
  const recent = [...history].sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).slice(0, 10);

  return (
    <div className="min-w-0 space-y-5 wrap-anywhere text-foreground">
      <header className="flex items-center gap-3 sm:gap-4">
        <span aria-hidden="true" lang="zh-CN" className="shrink-0 rounded-lg border-2 border-brand bg-primary-soft px-2 py-1 font-zh-serif text-2xl leading-tight font-semibold text-brand">面<br />试</span>
        <div className="min-w-0">
          <h1 className="page-title">Luyện phỏng vấn tiếng Trung</h1>
          <p className="mt-1 text-muted-foreground">Trả lời từng câu hỏi của AI và nhận góp ý cách diễn đạt sau buổi tập.</p>
        </div>
      </header>

      <form className="panel" method="post" noValidate aria-busy={busy} onSubmit={(event) => {
        event.preventDefault();
        if (busy) return;
        if (!config.success) {
          setAttempted(true);
          const field = event.currentTarget.elements.namedItem(String(config.error.issues[0]?.path[0]));
          if (field instanceof HTMLElement) field.focus();
          return;
        }
        onStart({ ...config.data, showPinyin, autoRead });
      }}>
        <fieldset disabled={busy} className="min-w-0 p-4 sm:p-6">
          <div className="grid min-w-0 gap-6 lg:grid-cols-2 lg:gap-8">
            <div className="min-w-0 space-y-4">
              <fieldset className="min-w-0">
                <legend className="section-title mb-3">Vị trí ứng tuyển</legend>
                <div className="grid grid-cols-2 gap-2">
                  {roles.map((role) => {
                    const { Icon, zh } = roleDetails[role];
                    return (
                      <label key={role} className={`${roleTile} flex flex-col gap-2`}>
                        <span className="flex items-center gap-2">
                          <Icon className="size-5 shrink-0 text-brand" aria-hidden="true" />
                          <span lang="zh-CN" aria-hidden="true" className="text-muted-foreground">{zh}</span>
                          <input type="radio" name="preset" value={role} className="ml-auto size-4 shrink-0 cursor-pointer" checked={preset === role} onChange={() => update({ preset: role })} />
                        </span>
                        {role}
                      </label>
                    );
                  })}
                  <label className={`${roleTile} col-span-2 flex items-center gap-2`}>
                    <PencilLine className="size-5 shrink-0 text-brand" aria-hidden="true" />
                    Tùy chỉnh
                    <input type="radio" name="preset" value="custom" className="ml-auto size-4 shrink-0 cursor-pointer" checked={!preset} onChange={() => update({ preset: undefined })} />
                  </label>
                </div>
              </fieldset>

              {!preset && (
                <div>
                  <label htmlFor={`${id}-role`} className="mb-1.5 block text-sm font-semibold">Tên vị trí ứng tuyển</label>
                  <input id={`${id}-role`} name="role" className="field min-w-0" required placeholder="Ví dụ: Kỹ sư cơ khí"
                    value={customRole} onChange={(event) => update({ customRole: event.target.value })}
                    aria-invalid={!!roleError} aria-describedby={roleError ? `${id}-role-error` : undefined} />
                  {roleError && <p role="alert" id={`${id}-role-error`} className="mt-1 text-sm text-danger-text">{roleError}</p>}
                </div>
              )}

              <div>
                <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                  <label htmlFor={`${id}-job`} className="text-sm font-semibold">Mô tả công việc <span className="font-normal text-muted-foreground">(không bắt buộc)</span></label>
                  <span className="text-xs text-muted-foreground tabular-nums">{jobDescription.trim().length}/2.000</span>
                </div>
                <textarea id={`${id}-job`} name="jobDescription" rows={4} className="field block min-w-0 resize-y"
                  placeholder="Tóm tắt nhiệm vụ và kỹ năng cần có để AI đặt câu hỏi sát với công việc."
                  value={jobDescription} onChange={(event) => update({ jobDescription: event.target.value })}
                  aria-invalid={!!jobError} aria-describedby={`${id}-privacy${jobError ? ` ${id}-job-error` : ""}`} />
                {jobError && <p role="alert" id={`${id}-job-error`} className="mt-1 text-sm text-danger-text">{jobError}</p>}
                <p id={`${id}-privacy`} className="mt-2 flex items-start gap-2 text-sm text-warning-text">
                  <ShieldAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  Không nhập dữ liệu cá nhân, thông tin nhạy cảm hoặc tài liệu mật của công ty.
                </p>
              </div>
            </div>

            <div className="min-w-0 space-y-4 border-t pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
              <h2 className="section-title">Thiết lập buổi tập</h2>
              <Choices name="hskLevel" title="Trình độ tiếng Trung" values={["3-4", "5", "6"] as const}
                label={(level) => levels[level]} selected={hskLevel} onSelect={(value) => update({ hskLevel: value })} />
              <Choices name="persona" title="Phong cách người phỏng vấn" values={["friendly", "professional", "challenging"] as const}
                label={(key) => personas[key]} selected={persona} onSelect={(value) => update({ persona: value })} />
              <Choices name="totalQuestions" title="Số câu hỏi và lượt AI dự kiến" values={[5, 8] as const}
                label={(count) => `${count} câu · ${count + 2} lượt AI`} selected={totalQuestions} onSelect={(value) => update({ totalQuestions: value })} />
              <div className="divide-y border-t pt-1">
                {([
                  { key: "showPinyin", label: "Hiện Pinyin", Icon: Captions },
                  { key: "autoRead", label: "Tự động đọc câu hỏi", Icon: Volume2 },
                ] as const).map(({ key, label, Icon }) => (
                  <button key={key} type="button" role="switch" aria-checked={draft[key]} onClick={() => update({ [key]: !draft[key] })}
                    className="flex min-h-12 w-full items-center gap-2 rounded-lg px-1 py-2 text-left text-sm font-medium hover:bg-muted motion-safe:transition-colors">
                    <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                    {label}
                    <span aria-hidden="true" className={`ml-auto h-6 w-11 shrink-0 rounded-full p-0.5 motion-safe:transition-colors ${draft[key] ? "bg-cta" : "bg-control-border"}`}>
                      <span className={`block size-5 rounded-full bg-card motion-safe:transition-transform motion-safe:duration-200 ${draft[key] ? "translate-x-5" : "translate-x-0"}`} />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </fieldset>

        <div className="space-y-3 rounded-b-2xl border-t bg-muted p-4 sm:px-6">
          {formError && !busy && (
            <p role="alert" className="flex items-start gap-2 text-sm font-medium text-danger-text">
              <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />{formError}
            </p>
          )}
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex min-w-0 items-start gap-2 text-sm">
              <Sparkles aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand" />
              <div>
                <p aria-live="polite" aria-atomic="true"><strong>Dự kiến {totalQuestions + 2} lượt gọi AI</strong> (1 mở đầu + {totalQuestions} trả lời + 1 đánh giá).</p>
                <p className="mt-1 text-muted-foreground">Mỗi lần xin gợi ý tốn thêm 1 lượt.</p>
              </div>
            </div>
            <button type="submit" disabled={busy} className="action hero-cta relative isolate shrink-0 overflow-hidden" aria-live="polite">
              {busy ? <><LoaderCircle aria-hidden="true" className="size-5 motion-safe:animate-spin" />Đang chuẩn bị câu hỏi…</>
                : <>Bắt đầu phỏng vấn<ArrowRight aria-hidden="true" className="size-5" /></>}
            </button>
          </div>
        </div>
      </form>

      <section className="panel p-4 sm:p-6" aria-labelledby={`${id}-recent`}>
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <h2 id={`${id}-recent`} className="section-title flex items-center gap-2">
            <History aria-hidden="true" className="size-5 shrink-0 text-brand" />Báo cáo gần đây
          </h2>
          {recent.length > 0 && (
            <button type="button" disabled={busy} className="study-link min-h-11 text-danger-text disabled:opacity-60" onClick={() => clearDialog.current?.showModal()}>
              <Trash2 className="size-4" aria-hidden="true" />Xóa tất cả
            </button>
          )}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">Lịch sử chỉ được lưu trong trình duyệt này, tối đa 10 báo cáo gần nhất.</p>
        {recent.length === 0 ? (
          <p className="mt-4 flex items-center gap-3 rounded-xl border border-dashed bg-muted p-4 text-sm text-muted-foreground">
            <FileText aria-hidden="true" className="size-6 shrink-0" />Chưa có báo cáo. Hoàn thành buổi phỏng vấn đầu tiên để xem kết quả tại đây.
          </p>
        ) : (
          <ol className="mt-4 grid min-w-0 gap-2 lg:grid-cols-2">
            {recent.map((item, index) => (
              <li key={`${item.date}-${index}`} className="min-w-0">
                <button type="button" disabled={busy} onClick={() => onView(item)}
                  className="flex min-h-12 w-full min-w-0 items-center gap-3 rounded-xl border p-3 text-left text-sm hover:border-brand hover:bg-primary-soft disabled:opacity-60 motion-safe:transition-colors">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{item.setup.role}</span>
                    <time className="mt-1 block text-xs text-muted-foreground" dateTime={item.date}>{reportDate.format(new Date(item.date))}</time>
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums">{item.report.overallScore.toLocaleString("vi-VN")}<span className="font-normal text-muted-foreground">/100</span></span>
                  <span className="study-link shrink-0">Xem<span className="sr-only"> báo cáo</span><ArrowRight aria-hidden="true" className="size-4" /></span>
                </button>
              </li>
            ))}
          </ol>
        )}
        <dialog ref={clearDialog} aria-labelledby={`${id}-confirm`} aria-describedby={`${id}-notice`}
          className="panel m-auto w-[calc(100%-2rem)] max-w-sm p-5 text-foreground backdrop:bg-scrim">
          <h3 id={`${id}-confirm`} className="section-title">Xóa tất cả báo cáo?</h3>
          <p id={`${id}-notice`} className="mt-2 text-sm text-muted-foreground">Toàn bộ lịch sử phỏng vấn trong trình duyệt này sẽ bị xóa. Bạn không thể hoàn tác.</p>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button type="button" className="action-secondary" onClick={() => clearDialog.current?.close()}>Hủy</button>
            <button type="button" className="action action-danger" disabled={busy} onClick={() => { clearDialog.current?.close(); onClear(); }}>Xóa tất cả</button>
          </div>
        </dialog>
      </section>
    </div>
  );
}
