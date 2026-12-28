"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { MistakeSource } from "@prisma/client";
import { CircleCheck, NotebookPen, RotateCcw, Search, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { JsonFields } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAccountFetch } from "@/lib/use-account-fetch";

export interface MistakeView {
  id: number;
  sourceType: MistakeSource;
  refKey: string;
  noteVi: string;
  resolved: boolean;
  date: string;
  content: JsonFields["contentJson"] | null;
}

const sources = { vocab: "Từ vựng", exam: "Phòng thi", office: "Văn phòng" };
function normalize(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d");
}

function Note({ note }: { note: MistakeView }) {
  const router = useRouter();
  const accountFetch = useAccountFetch();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { content } = note;
  const answer = Array.isArray(content?.userAnswer) ? content.userAnswer.join(" ") : content?.userAnswer;
  async function update(remove: boolean) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await accountFetch(`/api/mistakes/${note.id}`, remove ? { method: "DELETE" } : {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ resolved: !note.resolved }),
      });
      if (!response.ok) { setError((await response.json()).error); return; }
      setConfirm(false);
      router.refresh();
    } catch { setError("Không thể kết nối. Hãy thử lại."); }
    finally { setBusy(false); }
  }
  return (
    <article className="panel space-y-4 p-5 text-sm leading-relaxed wrap-anywhere sm:p-6">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span className="rounded-full bg-muted px-2.5 py-1 font-medium text-foreground">{sources[note.sourceType]}</span>
        <time>{note.date}</time>
        {note.resolved && <span className="ml-auto flex items-center gap-1 text-success"><CircleCheck size={16} /> Đã khắc phục</span>}
      </div>
      {content ? <>
        <h3 className="text-base leading-relaxed font-medium whitespace-pre-line">{content.question}</h3>
        <div className="space-y-1.5 rounded-xl bg-muted p-4">
          <p><span className="text-muted-foreground">Bạn trả lời: </span>{answer || "Bỏ trống"}</p>
          <p><span className="text-muted-foreground">Đáp án: </span><strong>{content.correctAnswer}</strong></p>
        </div>
        {content.explanationVi && <p>{content.explanationVi}</p>}
      </> : <p>Không đọc được nội dung câu hỏi này.</p>}
      {note.noteVi && <p className="text-muted-foreground">{note.noteVi}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <button type="button" disabled={busy} className="inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 font-medium hover:bg-muted" onClick={() => update(false)}>
          {note.resolved ? <><RotateCcw size={16} /> Cần ôn lại</> : <><CircleCheck size={16} /> Đã khắc phục</>}
        </button>
        <button className="icon-button text-destructive" aria-label="Xóa ghi chú" onClick={() => setConfirm(true)} disabled={busy}><Trash2 size={17} /></button>
      </div>
      {error && !confirm && <p role="alert" className="text-destructive">{error}</p>}
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent className="p-6">
          <DialogTitle>Xóa ghi chú này?</DialogTitle>
          <DialogDescription className="space-y-2 leading-relaxed">
            <span className="line-clamp-3 wrap-anywhere">{content?.question ?? note.noteVi}</span>
            <span className="block">Bạn không thể hoàn tác thao tác này.</span>
          </DialogDescription>
          {error && <p role="alert" className="text-destructive">{error}</p>}
          <div className="flex justify-end gap-3">
            <button className="rounded-xl border px-4" onClick={() => setConfirm(false)}>Hủy</button>
            <button className="action action-danger" disabled={busy} onClick={() => update(true)}>Xác nhận xóa</button>
          </div>
        </DialogContent>
      </Dialog>
    </article>
  );
}

export function MistakeBook({ notes }: { notes: MistakeView[] }) {
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("");
  const [status, setStatus] = useState("all");
  const term = normalize(query.trim());
  const filtered = notes.filter((note) => {
    if (source && note.sourceType !== source) return false;
    if (status !== "all" && note.resolved !== (status === "resolved")) return false;
    const { question, explanationVi, userAnswer, correctAnswer } = note.content ?? {};
    return normalize([note.noteVi, note.refKey, question, explanationVi, userAnswer, correctAnswer].join(" ")).includes(term);
  });
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="section-title">Sổ lỗi sai</h2>
        <span className="text-sm text-muted-foreground" role="status">{filtered.length} ghi chú</span>
      </div>
      <div className="flex flex-wrap gap-2">
        <label className="flex min-h-11 min-w-0 flex-[1_0_12rem] items-center gap-2 rounded-xl border bg-card px-3 focus-within:border-brand">
          <Search size={17} className="text-muted-foreground" />
          <input type="search" className="w-full min-w-0 bg-transparent text-sm outline-none" aria-label="Tìm lỗi sai" placeholder="Tìm trong ghi chú…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <select aria-label="Nguồn lỗi sai" value={source} onChange={(e) => setSource(e.target.value)} className="min-h-11 flex-1 rounded-xl border bg-card px-2 text-sm sm:flex-none">
          <option value="">Mọi nguồn</option>{Object.entries(sources).map(([key, name]) => <option value={key} key={key}>{name}</option>)}
        </select>
        <select aria-label="Trạng thái lỗi" className="min-h-11 flex-1 rounded-xl border bg-card px-2 text-sm sm:flex-none" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">Mọi trạng thái</option><option value="open">Cần ôn lại</option><option value="resolved">Đã khắc phục</option>
        </select>
      </div>
      <div className={cn("grid items-start gap-4", filtered.length > 1 && "lg:grid-cols-2")}>
        {filtered.map((note) => <Note key={note.id} note={note} />)}
        {!filtered.length && <div className="panel flex flex-col items-center gap-3 p-10 text-center text-sm text-muted-foreground">
          <NotebookPen size={26} />{notes.length ? "Không tìm thấy ghi chú phù hợp." : "Chưa có lỗi sai nào được lưu."}
        </div>}
      </div>
    </section>
  );
}
