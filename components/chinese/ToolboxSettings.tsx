"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAccountFetch } from "@/lib/use-account-fetch";
import { FileJson, LoaderCircle, ShieldCheck, Upload } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useTheme } from "@/components/layout/ThemeProvider";
import { backupSchema, withoutBackupOwners, type ProgressBackup } from "@/lib/backup-schema";
import { BackupButton } from "./BackupButton";

function Restore() {
  const router = useRouter();
  const accountFetch = useAccountFetch();
  const { refreshStreak, replaceSettings, flushSettings } = useTheme();
  const [selection, setSelection] = useState<{ file: File; data: ProgressBackup }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState("");

  async function choose(file: File) {
    setBusy(true);
    setError("");
    setSummary("");
    try {
      const data = backupSchema.parse(withoutBackupOwners(JSON.parse(await file.text())));
      setSelection({ file, data });
    } catch {
      setError("Tệp không hợp lệ hoặc không đúng phiên bản sao lưu. Chưa thay đổi dữ liệu.");
    } finally { setBusy(false); }
  }

  async function restore() {
    if (!selection || busy) return;
    setBusy(true);
    setError("");
    const form = new FormData();
    form.set("file", selection.file);
    try {
      await flushSettings();
      const response = await accountFetch("/api/backup/import", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) { setError(result.error || "Không thể khôi phục. Hãy thử lại."); return; }
      const settings = selection.data.userSettings;
      if (settings) {
        const { theme, dailyGoalMinutes, targetHskLevel, showPinyin, showToneColors, showTranslation } = settings;
        replaceSettings({ theme, dailyGoalMinutes, targetHskLevel, showPinyin, showToneColors, showTranslation });
      }
      const { cards, keptCards, addedAttempts, addedNotes, days } = result.summary;
      setSummary(`Đã khôi phục ${cards} thẻ SRS và hợp nhất ${days} ngày học. Giữ ${keptCards} thẻ mới hơn. Thêm ${addedAttempts} lượt thi và ${addedNotes} ghi chú.`);
      setSelection(undefined);
      refreshStreak();
      router.refresh();
    } catch { setError("Không nhận được phản hồi. Bạn có thể thử nhập lại cùng tệp."); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-3 border-t pt-5">
      <h3 className="font-semibold">Khôi phục từ tệp JSON</h3>
      <p className="text-muted-foreground">Kiểm tra bản sao lưu trước khi hợp nhất. Các mục không có trong tệp vẫn được giữ lại.</p>
      <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-4 font-medium hover:bg-muted focus-within:ring-2 focus-within:ring-brand">
        <Upload size={17} /> Chọn tệp sao lưu
        <input className="sr-only" type="file" accept="application/json,.json" disabled={busy} onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void choose(file);
        }} />
      </label>
      {error && !selection && <p role="alert" className="text-destructive">{error}</p>}
      {summary && <p role="status" className="rounded-xl bg-success/10 p-3">{summary}</p>}
      <Dialog open={!!selection} onOpenChange={(open) => { if (!open && !busy) { setSelection(undefined); setError(""); } }}>
        {selection && <DialogContent className="max-h-[85dvh] overflow-auto p-6 sm:max-w-md" showCloseButton={!busy}>
          <DialogTitle>Khôi phục tiến độ?</DialogTitle>
          <DialogDescription className="leading-relaxed">Giữ lịch ôn mới hơn và số liệu lớn hơn cho từng ngày, không nhân đôi lịch sử. {selection.data.userSettings && "Cài đặt hiện tại sẽ được thay bằng cài đặt trong tệp."}</DialogDescription>
          <div className="space-y-2 rounded-xl bg-muted p-4 text-[13px]">
            <p className="flex items-center gap-2 font-medium wrap-anywhere"><FileJson size={17} className="shrink-0" />{selection.file.name}</p>
            <p>{new Date(selection.data.timestamp).toLocaleString("vi-VN")}</p>
            <p>{selection.data.srsCards.length} thẻ · {selection.data.examAttempts.length} lượt thi · {selection.data.mistakeNotes.length} lỗi sai · {selection.data.studyLogs.length} ngày</p>
          </div>
          {error && <p role="alert" className="text-destructive">{error}</p>}
          <div className="flex flex-wrap justify-end gap-3">
            <button disabled={busy} className="min-h-11 rounded-xl border px-4" onClick={() => { setSelection(undefined); setError(""); }}>Hủy</button>
            <button className="action" disabled={busy} onClick={restore}>{busy && <LoaderCircle size={17} className="animate-spin" />}Xác nhận khôi phục</button>
          </div>
        </DialogContent>}
      </Dialog>
    </div>
  );
}

export function ToolboxSettings() {
  const { settings, changeSettings } = useTheme();
  return (
    <div className="grid items-start gap-5 text-sm leading-relaxed lg:grid-cols-2">
      <section className="panel space-y-5 p-5 sm:p-6">
        <h2 className="section-title">Cài đặt học tập</h2>
        <label className="flex items-center justify-between gap-4">Phút học mỗi ngày
          <input key={settings.dailyGoalMinutes} type="number" min={1} max={1440} required defaultValue={settings.dailyGoalMinutes}
            onBlur={(event) => {
              const input = event.currentTarget;
              if (input.validity.valid) changeSettings({ dailyGoalMinutes: input.valueAsNumber });
              else input.value = String(settings.dailyGoalMinutes);
            }} onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
            className="h-11 w-24 rounded-xl border border-input bg-background px-3 font-mono" />
        </label>
        <label className="flex items-center justify-between gap-4">Cấp độ mục tiêu
          <select value={settings.targetHskLevel} onChange={(event) => changeSettings({ targetHskLevel: Number(event.target.value) })}
            className="h-11 w-24 rounded-xl border border-input bg-background px-2">
            {[1, 2, 3, 4, 5, 6].map((level) => <option key={level} value={level}>HSK {level}</option>)}
          </select>
        </label>
        {([["showPinyin", "Hiện Pinyin"], ["showToneColors", "Màu thanh điệu"], ["showTranslation", "Dịch tiếng Việt"]] as const).map(([key, label]) => (
          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 pr-1.5" key={key}>{label}
            <Switch aria-label={label} checked={settings[key]} onCheckedChange={(value) => changeSettings({ [key]: value })} />
          </label>
        ))}
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 pr-1.5">Chế độ tối
          <Switch aria-label="Bật chế độ tối" checked={settings.theme === "dark"} onCheckedChange={(dark) => changeSettings({ theme: dark ? "dark" : "light" })} />
        </label>
      </section>
      <ProgressBackupPanel />
    </div>
  );
}

export function ProgressBackupPanel() {
  return (
    <section className="panel space-y-5 p-5 text-sm leading-relaxed sm:p-6">
      <h2 className="section-title flex items-center gap-2"><ShieldCheck size={21} className="text-brand" /> Sao lưu và khôi phục</h2>
      <p className="text-muted-foreground">Bản sao lưu gồm thẻ SRS, lịch sử thi, sổ lỗi sai, nhật ký học và cài đặt. Tệp có chứa bài làm cá nhân, hãy lưu ở nơi riêng tư.</p>
      <BackupButton />
      <Restore />
    </section>
  );
}
