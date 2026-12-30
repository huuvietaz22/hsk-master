"use client";

import { useEffect, useState, type SubmitEvent } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import type { ContentList, ContentRow } from "@/lib/admin-content";
import { officeCategory, type ContentType } from "@/lib/admin-content-schema";
import { useAccountFetch } from "@/lib/use-account-fetch";
import { TableSkeleton } from "../AdminSkeleton";
import { ContentEditor, type EditorAction } from "./ContentEditor";
import { categoryLabels, control, levels, typeLabels } from "./fields";

const initialQuery = { q: "", level: "", category: "", issue: "all", page: 1, pageSize: 20 };
const count = new Intl.NumberFormat("vi-VN").format;

function summary(item: ContentRow) {
  if ("hanzi" in item) {
    const tags = [item.hsk2Level && `2.0 · HSK ${item.hsk2Level}`, item.hsk3Level && `3.0 · HSK ${item.hsk3Level}`].filter(Boolean);
    return { title: item.hanzi, subtitle: item.pinyin, info: item.meaningVi, level: tags.join(" / ") || "Chưa xếp cấp" };
  }
  const info = "category" in item ? categoryLabels[item.category] : "topic" in item ? `Bài ${item.orderIndex} · ${item.topic}` : `${item.durationMinutes} phút`;
  return { title: item.title, subtitle: item.slug, info, level: `HSK ${"level" in item ? item.level : item.hskLevel}` };
}

export function ContentManager({ type, initialIssue }: { type: ContentType; initialIssue: string }) {
  const accountFetch = useAccountFetch();
  const [query, setQuery] = useState({ ...initialQuery, issue: initialIssue });
  const [term, setTerm] = useState("");
  const [result, setResult] = useState<ContentList | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [action, setAction] = useState<EditorAction | null>(null);
  const loading = !result && !error;
  const filtered = !!(query.q || query.level || query.category || query.issue !== "all");

  useEffect(() => {
    const q = term.trim();
    if (q === query.q) return;
    const timer = window.setTimeout(() => request({ ...query, q, page: 1 }), 320);
    return () => window.clearTimeout(timer);
  }, [term, query]);

  function request(next: typeof initialQuery) {
    setNotice("");
    setError("");
    setResult(null);
    setQuery({ ...next });
  }

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(query.page), pageSize: String(query.pageSize), issue: query.issue });
    if (query.q) params.set("q", query.q);
    if (query.level) params.set("level", query.level);
    if (query.category) params.set("category", query.category);
    async function load() {
      try {
        const response = await accountFetch(`/api/admin/content/${type}?${params}`, { cache: "no-store", signal: controller.signal });
        const body = await response.json();
        if (controller.signal.aborted) return;
        if (!response.ok) setError(body.error || "Không tải được danh sách.");
        else setResult(body);
      } catch {
        if (!controller.signal.aborted) setError("Không thể tải nội dung. Hãy kiểm tra kết nối.");
      }
    }
    void load();
    return () => controller.abort();
  }, [accountFetch, type, query]);

  function search(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    request({ ...query, q: term.trim(), page: 1 });
  }
  function reset() {
    setTerm("");
    request({ ...initialQuery, pageSize: query.pageSize });
  }
  function saved(message: string) {
    if (action?.kind === "create") reset();
    else request({ ...query, page: result?.page ?? query.page });
    setAction(null);
    setNotice(message);
  }

  return (
    <section className="min-w-0 space-y-4" aria-label={`Quản lý ${typeLabels[type]}`}>
      <form role="search" onSubmit={search} className="panel grid grid-cols-2 items-end gap-3 p-4 text-sm font-medium sm:flex sm:flex-wrap">
        <label className="relative col-span-2 grid min-w-0 flex-[1_1_15rem] gap-1.5">Từ khóa
          <Search aria-hidden size={17} className="pointer-events-none absolute bottom-3.5 left-3 text-muted-foreground" />
          <input type="search" aria-label="Từ khóa" maxLength={254} value={term} onChange={(event) => setTerm(event.target.value)}
            placeholder={type === "vocab" ? "Chữ Hán, Pinyin, nghĩa…" : type === "units" ? "Tiêu đề, slug, chủ đề…" : "Tiêu đề hoặc slug…"}
            className={`${control} w-full pl-10`} />
        </label>
        <label className={`grid min-w-0 gap-1.5 ${type === "office" ? "" : "col-span-2"}`}>Cấp HSK
          <select className={control} value={query.level}
            onChange={(event) => request({ ...query, level: event.target.value, q: term.trim(), page: 1 })}>
            <option value="">Tất cả</option>
            {levels.map((n) => <option value={n} key={n}>HSK {n}</option>)}
          </select>
        </label>
        {type === "office" && <label className="grid min-w-0 gap-1.5">Chủ đề
          <select className={control} value={query.category}
            onChange={(event) => request({ ...query, category: event.target.value, q: term.trim(), page: 1 })}>
            <option value="">Tất cả</option>
            {officeCategory.options.map((c) => <option value={c} key={c}>{categoryLabels[c]}</option>)}
          </select>
        </label>}
        <label className="col-span-2 grid min-w-0 gap-1.5">Kiểm lỗi dữ liệu
          <select className={control} value={query.issue}
            onChange={(event) => request({ ...query, issue: event.target.value, q: term.trim(), page: 1 })}>
            <option value="all">Tất cả</option>
            <option value="missingAudio">Thiếu audio</option>
            <option value="missingContent">Thiếu ví dụ / nội dung</option>
          </select>
        </label>
        <button type="submit" className="action-secondary" disabled={loading}>Tìm kiếm</button>
        {filtered && <button type="button" className="study-link min-h-11 justify-center" onClick={reset}>Xóa bộ lọc</button>}
        <button type="button" className={`action ml-auto max-sm:w-full ${filtered ? "col-span-2" : ""}`} onClick={() => setAction({ kind: "create" })}>
          <Plus size={17} /> Thêm mới
        </button>
      </form>
      {notice && <div role="status" className="flex items-center gap-2 rounded-xl bg-success/10 px-4 py-2 text-sm text-success">
        <CheckCircle2 size={18} aria-hidden />{notice}
        <button type="button" aria-label="Đóng thông báo" className="icon-button ml-auto" onClick={() => setNotice("")}><X size={15} /></button>
      </div>}
      <div className="panel overflow-hidden" aria-busy={loading}>
        {loading && <TableSkeleton label={`Đang tải ${typeLabels[type]}…`} />}
        {error && <div className="space-y-3 p-8 text-center text-sm" role="alert">
          <p className="text-destructive">{error}</p><button className="study-link" onClick={() => request(query)}>Thử lại</button>
        </div>}
        {result && !result.items.length && <div className="space-y-3 p-10 text-center text-sm text-muted-foreground">
          <p>{filtered ? "Không tìm thấy nội dung phù hợp." : `Chưa có ${typeLabels[type]}.`}</p>
          {filtered && <button className="study-link" onClick={reset}>Xem tất cả</button>}
        </div>}
        {result && result.items.length > 0 && <>
          <table className="admin-table block w-full text-left text-sm md:table md:table-fixed">
            <caption className="sr-only">Danh sách {typeLabels[type]}</caption>
            <thead className="bg-muted text-xs text-muted-foreground max-md:sr-only">
              <tr>
                <th className="w-[32%] px-4 py-3 font-medium" scope="col">{type === "vocab" ? "Chữ Hán / Pinyin" : "Tiêu đề / Slug"}</th>
                <th className="px-3 py-3 font-medium" scope="col">{{ vocab: "Nghĩa tiếng Việt", units: "Bài / Chủ đề", exams: "Thời gian", office: "Chủ đề" }[type]}</th>
                <th className="w-[21%] px-3 py-3 font-medium" scope="col">Cấp độ</th>
                <th className="w-44 px-4 py-3 text-right font-medium" scope="col">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y max-md:block">
              {result.items.map((item) => {
                const { title, subtitle, info, level } = summary(item);
                const edit = () => setAction({ kind: "edit", id: item.id, label: title });
                return (
                  <tr key={item.id} className="cursor-pointer max-md:grid max-md:gap-2 max-md:p-4"
                    onClick={(event) => {
                      if (event.target instanceof Element && !event.target.closest("button")) edit();
                    }}>
                    <th scope="row" className="space-y-1 text-left font-normal wrap-anywhere md:px-4 md:py-3">
                      <p lang={type === "vocab" ? "zh-CN" : undefined} className={type === "vocab" ? "font-zh-sans text-xl font-medium" : "font-semibold"}>{title}</p>
                      <p lang={type === "vocab" ? "zh-Latn" : undefined} className="text-sm text-muted-foreground">{subtitle}</p>
                    </th>
                    <td className="wrap-anywhere md:px-3 md:py-3">{info}</td>
                    <td className="text-xs leading-relaxed text-muted-foreground md:px-3 md:py-3">{level}</td>
                    <td className="md:px-3 md:py-3">
                      <div className="flex flex-wrap gap-1 md:justify-end">
                        <button className="inline-flex items-center justify-center gap-1 px-2 font-medium max-md:flex-1 max-md:border hover:bg-muted" aria-label={`Sửa ${title}`}
                          aria-haspopup="dialog" onClick={edit}><Pencil size={14} /> Sửa</button>
                        <button className="inline-flex items-center justify-center gap-1 px-2 font-medium max-md:flex-1 max-md:border text-destructive hover:bg-primary-soft" aria-label={`Xóa ${title}`}
                          onClick={() => setAction({ kind: "delete", id: item.id, label: `${title} · ${subtitle}` })}><Trash2 size={14} /> Xóa</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <nav aria-label="Phân trang học liệu" className="flex flex-wrap items-center justify-between gap-3 border-t p-4 text-sm">
            <span role="status" className="text-muted-foreground">{count((result.page - 1) * result.limit + 1)}–{count((result.page - 1) * result.limit + result.items.length)} / {count(result.total)} mục</span>
            <label className="flex items-center gap-2">Mục mỗi trang
              <select className={control} value={query.pageSize} onChange={(event) => request({ ...query, page: 1, pageSize: Number(event.target.value) })}>
                {[20, 25, 50, 100].map((size) => <option key={size} value={size}>{size}</option>)}
              </select>
            </label>
            <div className="flex items-center gap-3">
              <button className="icon-button border" aria-label="Trang trước" disabled={result.page <= 1} onClick={() => request({ ...query, page: result.page - 1 })}><ChevronLeft size={17} /></button>
              <span className="tabular-nums">Trang {result.page} / {result.totalPages}</span>
              <button className="icon-button border" aria-label="Trang sau" disabled={result.page >= result.totalPages} onClick={() => request({ ...query, page: result.page + 1 })}><ChevronRight size={17} /></button>
            </div>
          </nav>
        </>}
      </div>
      {action && <ContentEditor type={type} action={action} onClose={() => setAction(null)} onSaved={saved} />}
    </section>
  );
}
