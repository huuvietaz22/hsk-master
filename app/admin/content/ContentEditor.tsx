"use client";

import { useEffect, useMemo, useRef, useState, type SubmitEvent } from "react";
import { Braces, CheckCheck, LoaderCircle } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useAccountFetch } from "@/lib/use-account-fetch";
import { AdminDrawer } from "../AdminDrawer";
import { contentError, contentSchemas, fieldLabels, officeCategory, type ContentType, type JsonColumn } from "@/lib/admin-content-schema";
import { categoryLabels, control, fields, levels, samples, typeLabels } from "./fields";

export type EditorAction = { kind: "create" } | { kind: "edit" | "delete"; id: number; label: string };
type Values = Record<string, string | number | null>;
type Feedback = { error: string; field?: string };

function pretty(value: string) {
  try { return JSON.stringify(JSON.parse(value), null, 2); }
  catch { return value; }
}

function QuickFields({ column, text, change }: { column: JsonColumn; text: string; change: (text: string) => void }) {
  const data = useMemo(() => {
    try { return JSON.parse(text); } catch { return null; }
  }, [text]);
  const examples = column === "examplesJson";
  const reading = column === "readingJson";
  const key = reading ? "paragraphs" : "listening";
  const rows = examples ? data : data?.[key];
  if (!Array.isArray(rows) || !rows.every((row) => row && typeof row === "object" && !Array.isArray(row))) return null;
  const saveRows = (items: unknown[]) => change(JSON.stringify(examples ? items : { ...data, [key]: items }, null, 2));
  const inputs = examples ? [["zh", "Chữ Hán"], ["py", "Pinyin"], ["vi", "Nghĩa Việt"]] : [["audioUrl", "Đường dẫn audio"]];
  return (
    <div className="space-y-3">
      {reading && <label className="block font-medium">Audio toàn bài
        <input className={`${control} mt-1 w-full`} value={data.audioUrl ?? ""} onChange={(event) => change(JSON.stringify({ ...data, audioUrl: event.target.value || undefined }, null, 2))} />
      </label>}
      {rows.map((row, index) => (
        <fieldset key={index} className="min-w-0 space-y-2 rounded-xl border bg-muted p-3">
          <legend className="px-1 font-semibold">{examples ? "Ví dụ" : reading ? "Câu" : "Câu nghe"} {index + 1}</legend>
          {inputs.map(([name, label]) => (
            <label key={name} className="block">{label}
              <input className={`${control} mt-1 w-full bg-card`} value={row[name] ?? ""} onChange={(event) => {
                const items = rows.slice();
                items[index] = { ...row, [name]: event.target.value || (name === "audioUrl" ? undefined : "") };
                saveRows(items);
              }} />
            </label>
          ))}
          {examples && <button className="min-h-11 text-danger-text" type="button" onClick={() => saveRows(rows.filter((_, i) => i !== index))}>Bỏ ví dụ {index + 1}</button>}
        </fieldset>
      ))}
      {examples && <button className="study-link min-h-11" type="button" onClick={() => saveRows([...rows, { zh: "", py: "", vi: "" }])}>Thêm ví dụ</button>}
    </div>
  );
}

function JsonEditor({ column, initial, invalid }: { column: JsonColumn; initial: string; invalid: boolean }) {
  const [text, setText] = useState(() => pretty(initial));
  const [formatted, setFormatted] = useState<boolean | null>(null);
  function format() {
    try {
      setText(JSON.stringify(JSON.parse(text), null, 2));
      setFormatted(true);
    } catch { setFormatted(false); }
  }
  return (
    <div className="space-y-2 border-t pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={`cms-${column}`} className="font-medium">{fieldLabels[column]} <span className="font-mono text-xs text-muted-foreground">{column}</span></label>
        <button type="button" onClick={format} className="study-link min-h-11"><Braces size={16} /> Định dạng JSON</button>
      </div>
      {(["examplesJson", "readingJson", "sectionsJson"].includes(column)) && (
        <QuickFields column={column} text={text} change={(next) => { setText(next); setFormatted(null); }} />
      )}
      <textarea id={`cms-${column}`} name={column} required spellCheck={false} autoCapitalize="none" autoCorrect="off"
        aria-invalid={invalid || formatted === false} value={text} onChange={(event) => { setText(event.target.value); setFormatted(null); }}
        rows={column === "vocabHanziJson" ? 4 : 9}
        className="block w-full resize-y rounded-xl border border-input bg-background p-3 font-mono text-[13px] leading-relaxed aria-invalid:border-destructive" />
      {formatted === false && <p role="alert" className="text-destructive">Cú pháp JSON không hợp lệ. Kiểm tra dấu ngoặc, dấu phẩy và dấu nháy kép.</p>}
      {formatted && <p role="status" className="flex items-center gap-1.5 text-success"><CheckCheck size={16} /> Đúng cú pháp JSON.</p>}
      <details className="text-xs text-muted-foreground">
        <summary className="w-fit cursor-pointer py-1 font-medium">Xem mẫu JSON</summary>
        <pre className="my-2 max-h-48 overflow-auto rounded-xl bg-muted p-3 font-mono leading-relaxed text-foreground">{JSON.stringify(samples[column], null, 2)}</pre>
        {!text.trim() && <button className="study-link" type="button" onClick={() => {
          setText(JSON.stringify(samples[column], null, 2)); setFormatted(null);
        }}>Chèn mẫu vào ô trống</button>}
      </details>
    </div>
  );
}

function Metadata({ type, initial, invalid }: { type: ContentType; initial: Values; invalid?: string }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {fields[type].metadata.map(({ key, kind, optional, wide, hint }) => {
        const props = { name: key, required: !optional, defaultValue: initial[key] ?? "", "aria-invalid": invalid === key,
          className: `${control} mt-1.5 w-full aria-invalid:border-destructive` };
        return (
          <label key={key} className={wide ? "block font-medium sm:col-span-2" : "block min-w-0 font-medium"}>
            {fieldLabels[key]}{optional && <span className="text-xs font-normal text-muted-foreground"> (tùy chọn)</span>}
            {kind === "level" ? <select {...props}>
              <option value="">{optional ? "Chưa xếp cấp" : "Chọn cấp HSK"}</option>
              {levels.map((n) => <option key={n} value={n}>HSK {n}</option>)}
            </select> : kind === "category" ? <select {...props}>
              <option value="">Chọn chủ đề</option>
              {officeCategory.options.map((c) => <option value={c} key={c}>{categoryLabels[c]}</option>)}
            </select> : kind === "multiline" ? <textarea {...props} className={`${props.className} min-h-24 resize-y py-2`} />
              : kind === "number" ? <input {...props} type="number" step={1} min={1} placeholder={hint} />
              : <input {...props} type="text" placeholder={hint} />}
          </label>
        );
      })}
    </div>
  );
}

// Chỉ gửi các cột đã thay đổi để không ghi đè phần JSON mà quản trị viên khác vừa cập nhật.
function formPayload(type: ContentType, form: HTMLFormElement, initial: Values, editing: boolean) {
  const values = new FormData(form);
  const data: Values = {};
  for (const { key, kind, optional } of fields[type].metadata) {
    const raw = String(values.get(key) ?? "").trim();
    const value = !raw && optional ? null : kind === "level" || kind === "number" ? Number(raw) : raw;
    if (!editing || value !== initial[key]) data[key] = value;
  }
  for (const key of fields[type].json) {
    const text = String(values.get(key) ?? "");
    if (!editing || text !== pretty(String(initial[key] ?? ""))) data[key] = text;
  }
  return data;
}

export function ContentEditor({ type, action, onClose, onSaved }: {
  type: ContentType; action: EditorAction; onClose: () => void; onSaved: (message: string) => void;
}) {
  const accountFetch = useAccountFetch();
  const [initial, setInitial] = useState<Values | null>(action.kind === "edit" ? null : {});
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [attempt, setAttempt] = useState(0);
  const form = useRef<HTMLFormElement>(null);
  const editing = action.kind === "edit";
  const removing = action.kind === "delete";
  const endpoint = `/api/admin/content/${type}${action.kind === "create" ? "" : `/${action.id}`}` as const;
  const verb = removing ? "Xóa" : editing ? "Sửa" : "Thêm";
  const title = `${verb} ${typeLabels[type]}`;

  useEffect(() => {
    if (!editing) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await accountFetch(endpoint, { cache: "no-store", signal: controller.signal });
        const body = await response.json();
        if (controller.signal.aborted) return;
        if (!response.ok) setFeedback({ error: body.error || "Không thể tải nội dung." });
        else setInitial(body.item);
      } catch {
        if (!controller.signal.aborted) setFeedback({ error: "Không thể tải nội dung. Vui lòng thử lại." });
      }
    }
    void load();
    return () => controller.abort();
  }, [accountFetch, editing, endpoint, attempt]);

  function fail(problem: Feedback) {
    setFeedback(problem);
    if (problem.field) {
      const field = form.current?.elements.namedItem(problem.field);
      if (field instanceof HTMLElement) field.focus();
    }
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!initial || busy) return;
    let body: string | undefined;
    if (!removing) {
      const input = formPayload(type, event.currentTarget, initial, editing);
      if (editing && !Object.keys(input).length) return fail({ error: "Chưa có thay đổi để lưu." });
      const schema = contentSchemas[type];
      const parsed = (editing ? schema.partial() : schema).safeParse(input);
      if (!parsed.success) return fail(contentError(parsed.error));
      body = JSON.stringify(parsed.data);
    }
    setBusy(true);
    setFeedback(null);
    try {
      const response = await accountFetch(endpoint, {
        method: removing ? "DELETE" : editing ? "PATCH" : "POST",
        headers: body ? { "Content-Type": "application/json" } : undefined, body,
      });
      if (!response.ok) {
        const problem = await response.json().catch(() => null);
        return fail(problem?.error ? problem : { error: "Chưa thể lưu thay đổi. Hãy thử lại." });
      }
      onSaved(`Đã ${removing ? "xóa" : editing ? "cập nhật" : "thêm"} ${typeLabels[type]}.`);
    } catch { fail({ error: "Mất kết nối. Hãy kiểm tra lại danh sách trước khi thử tiếp." }); }
    finally { setBusy(false); }
  }

  const editor = (
        <form ref={form} method="post" onSubmit={submit} noValidate className="flex min-h-0 min-w-0 flex-1 flex-col text-sm" onInput={() => setFeedback(null)}>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">
            {removing ? <p className="leading-relaxed">Nội dung này sẽ bị xóa khỏi kho học liệu dùng chung. Bạn không thể hoàn tác thao tác này.</p>
              : !initial ? feedback ? <button className="study-link" type="button" onClick={() => { setFeedback(null); setAttempt(attempt + 1); }}>Thử tải lại</button>
                : <div role="status" className="grid grid-cols-2 gap-4">
                  <span className="sr-only">Đang tải nội dung…</span>
                  {[1, 2, 3, 4].map((key) => <div className="shimmer h-14 rounded-xl" key={key} />)}
                  <div className="shimmer col-span-2 h-36 rounded-xl" />
                </div>
              : <fieldset disabled={busy} className="min-w-0 space-y-5">
                <Metadata type={type} initial={initial} invalid={feedback?.field} />
                {fields[type].json.map((key) => <JsonEditor column={key} key={key} initial={String(initial[key] ?? "")} invalid={feedback?.field === key} />)}
              </fieldset>}
          </div>
          <div className="shrink-0 space-y-3 border-t bg-card px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            {feedback && <p role="alert" className="max-h-24 overflow-auto text-destructive wrap-anywhere">{feedback.error}</p>}
            <div className="flex items-center justify-end gap-3">
              <button type="button" onClick={onClose} disabled={busy} className="min-h-11 rounded-xl border px-4 hover:bg-muted">Hủy</button>
              <button type="submit" className={removing ? "action action-danger" : "action"} disabled={!initial || busy}>
                {busy && <LoaderCircle size={17} className="animate-spin" />}
                {busy ? "Đang xử lý…" : removing ? "Xác nhận xóa" : editing ? "Lưu thay đổi" : "Thêm mới"}
              </button>
            </div>
          </div>
        </form>
  );
  if (editing) return (
    <AdminDrawer title={`Sửa nhanh ${typeLabels[type]}`} description={action.label} busy={busy} onClose={onClose}>
      {editor}
    </AdminDrawer>
  );
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
      <DialogContent showCloseButton={!busy} className={`flex max-h-[92dvh] flex-col gap-0 overflow-hidden p-0 ${removing ? "sm:max-w-md" : "sm:max-w-3xl"}`}>
        <div className="space-y-1.5 border-b px-5 py-4 pr-12">
          <DialogTitle>{title}{removing ? "?" : ""}</DialogTitle>
          <DialogDescription className="wrap-anywhere">{action.kind === "create" ? "Nhập thông tin và kiểm tra các trường JSON trước khi lưu." : action.label}</DialogDescription>
        </div>
        {editor}
      </DialogContent>
    </Dialog>
  );
}
