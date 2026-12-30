"use client";

import { useState, useTransition, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { CalendarCheck, PencilLine, Target } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useTheme } from "@/components/layout/ThemeProvider";
import { ProgressFill } from "@/components/motion/ProgressFill";
import { useAccountFetch } from "@/lib/use-account-fetch";
import { forecast, type LevelGoal } from "./progress";

interface GoalProps {
  levels: LevelGoal[];
  target: number;
  dailyWords: number;
  today: string;
}

function Estimate({ level, dailyWords, today }: { level: LevelGoal; dailyWords: number; today: string }) {
  const result = forecast(level, dailyWords, today);
  if (!level.total) return <p className="text-sm text-muted-foreground">HSK {level.level} chưa có học liệu để dự báo.</p>;
  if (!result) return <p className="text-sm text-muted-foreground">Nhập số từ mỗi ngày để xem dự báo.</p>;
  return (
    <div className="flex items-start gap-3 rounded-xl bg-muted p-4 text-sm">
      <CalendarCheck className="mt-0.5 shrink-0 text-success-text" size={20} aria-hidden />
      <div>
        {result.remaining > 0 ? <>
          <p>Dự kiến hoàn thành <strong><time dateTime={result.date}>{result.date.split("-").reverse().join("/")}</time></strong></p>
          <p className="mt-1 text-muted-foreground">Còn {result.remaining.toLocaleString("vi-VN")} từ · khoảng {result.days.toLocaleString("vi-VN")} ngày</p>
        </> : <p className="font-medium">Bạn đã học hết từ vựng HSK {level.level}.</p>}
      </div>
    </div>
  );
}

export function GoalManager({ levels, target, dailyWords, today }: GoalProps) {
  const router = useRouter();
  const accountFetch = useAccountFetch();
  const { settings, flushSettings, replaceSettings } = useTheme();
  const [open, setOpen] = useState(false);
  const [level, setLevel] = useState(target);
  const [words, setWords] = useState(String(dailyWords));
  const [saving, setSaving] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const selected = levels[target - 1];
  const percent = selected.total ? 100 * selected.learned / selected.total : 0;

  function show() {
    setLevel(target);
    setWords(String(dailyWords));
    setError("");
    setOpen(true);
  }

  async function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || pending) return;
    const count = Number(words);
    if (!Number.isInteger(count) || count < 1 || count > 200) {
      setError("Nhập số nguyên từ 1 đến 200.");
      event.currentTarget.querySelector("input")?.focus();
      return;
    }
    setSaving(true);
    setError("");
    try {
      await flushSettings();
      const response = await accountFetch("/api/dashboard/goal", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetHskLevel: level, dailyWords: count }),
      });
      const body = await response.json();
      if (!response.ok) return setError(body.error || "Chưa thể cập nhật mục tiêu.");
      replaceSettings({ ...settings, targetHskLevel: body.targetHskLevel });
      setOpen(false);
      startTransition(() => router.refresh());
    } catch { setError("Không thể kết nối. Hãy kiểm tra mạng rồi thử lại."); }
    finally { setSaving(false); }
  }

  return (
    <section className="panel flex flex-col gap-5 p-5 sm:p-6 lg:col-span-5" aria-busy={pending}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="section-title flex items-center gap-2"><Target className="text-brand" size={21} aria-hidden /> Mục tiêu ngày</h2>
        <button type="button" className="study-link min-h-11" disabled={pending} onClick={show} aria-haspopup="dialog" aria-label="Chỉnh mục tiêu ngày">
          <PencilLine size={16} aria-hidden /> {pending ? "Đang cập nhật…" : "Chỉnh sửa"}
        </button>
      </div>
      <div className="space-y-3" role="status">
        <p className="text-lg font-semibold">HSK {target} · {dailyWords} từ mới/ngày</p>
        {selected.total > 0 && <>
          <div className="flex flex-wrap items-center justify-between gap-1 text-sm tabular-nums">
            <span>Đã học {selected.learned.toLocaleString("vi-VN")}/{selected.total.toLocaleString("vi-VN")} từ</span>
            <strong>{Math.round(percent)}%</strong>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-track" aria-hidden><ProgressFill percent={percent} drawOnView /></div>
        </>}
        <Estimate level={selected} dailyWords={dailyWords} today={today} />
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">Dự báo tính theo số từ đã ôn ít nhất một lần, không tính thẻ chỉ mới lưu.</p>
      <Dialog open={open} onOpenChange={(next) => { if (!saving) setOpen(next); }}>
        <DialogContent className="sm:max-w-md" showCloseButton={!saving}>
          <DialogTitle>Chỉnh mục tiêu ngày</DialogTitle>
          <DialogDescription className="leading-relaxed">Cấp HSK được lưu vào tài khoản. Số từ mới mỗi ngày chỉ lưu cho tài khoản này trên trình duyệt hiện tại.</DialogDescription>
          <form onSubmit={save} noValidate className="space-y-4 text-sm" onInput={() => setError("")}>
            <label className="block font-medium">Cấp HSK mục tiêu
              <select name="targetHskLevel" className="field mt-1.5" value={level} onChange={(e) => setLevel(Number(e.target.value))} disabled={saving}>
                {levels.map((item) => <option key={item.level} value={item.level}>HSK {item.level}</option>)}
              </select>
            </label>
            <label className="block font-medium">Từ mới mỗi ngày (1–200)
              <input name="dailyWords" type="number" inputMode="numeric" min={1} max={200} step={1} required className="field mt-1.5" value={words}
                onChange={(e) => setWords(e.target.value)} readOnly={saving} />
            </label>
            {error && <p role="alert" className="text-danger-text">{error}</p>}
            <Estimate level={levels[level - 1]} dailyWords={Number(words)} today={today} />
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" className="action-secondary" onClick={() => setOpen(false)} disabled={saving}>Hủy</button>
              <button className="action min-w-36" type="submit" disabled={saving}>{saving ? "Đang lưu…" : "Lưu mục tiêu"}</button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
