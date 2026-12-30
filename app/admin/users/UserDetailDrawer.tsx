"use client";

import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { useAccountFetch } from "@/lib/use-account-fetch";
import type { AdminUser } from "@/lib/admin-users";
import { AdminDrawer } from "../AdminDrawer";

interface UserStats {
  fresh: number;
  learning: number;
  mastered: number;
  attempts: number;
  averageScore: number | null;
  role: AdminUser["role"];
  aiDailyUsed: number;
  aiDailyQuota: number;
}

const number = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 }).format;

export function UserDetailDrawer({ person, onClose, onReset }: {
  person: AdminUser; onClose: () => void; onReset: (person: AdminUser) => void;
}) {
  const accountFetch = useAccountFetch();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await accountFetch(`/api/admin/users/${encodeURIComponent(person.id)}`, {
          signal: controller.signal, cache: "no-store",
        });
        const body = await response.json();
        if (controller.signal.aborted) return;
        if (!response.ok) setError(body.error || "Chưa tải được chi tiết.");
        else setStats(body);
      } catch {
        if (!controller.signal.aborted) setError("Không thể tải thống kê. Hãy kiểm tra kết nối.");
      }
    }
    void load();
    return () => controller.abort();
  }, [accountFetch, person.id, retry]);

  return (
    <AdminDrawer title={person.name || "Chưa đặt tên"} description={person.email} onClose={onClose}>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-5 text-sm">
        {error ? <div role="alert" className="space-y-3">
          <p className="text-danger-text">{error}</p>
          <button type="button" className="action-secondary" onClick={() => { setError(""); setRetry((value) => value + 1); }}>Thử lại</button>
        </div> : !stats ? <div role="status" className="space-y-4">
          <span className="sr-only">Đang tải chi tiết tài khoản…</span>
          {[1, 2, 3].map((key) => <div className="shimmer h-28 rounded-xl" key={key} />)}
        </div> : <>
          <p className="text-muted-foreground">{stats.role === "ADMIN" ? "Quản trị viên" : "Học viên"} · {person.status === "BANNED" ? "Đã khóa" : "Hoạt động"}</p>
          <section className="space-y-3">
            <h3 className="section-title">Thẻ ghi nhớ FSRS</h3>
            <dl className="grid grid-cols-3 gap-2">
              {([["Thẻ mới", stats.fresh], ["Đang học", stats.learning], ["Đã thuộc", stats.mastered]] as const).map(([label, value]) => (
                <div key={label} className="rounded-xl bg-muted px-2 py-4 text-center">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="mt-1 font-mono text-xl font-semibold wrap-anywhere">{number(value)}</dd>
                </div>
              ))}
            </dl>
            <p className="text-xs text-muted-foreground">Đang học bao gồm cả thẻ đang học lại.</p>
          </section>
          <section className="space-y-3 border-t pt-5">
            <h3 className="section-title">Kết quả thi</h3>
            <dl className="space-y-2">
              <div className="flex justify-between"><dt>Lượt thi đã nộp</dt><dd className="font-mono font-semibold">{number(stats.attempts)}</dd></div>
              <div className="flex justify-between gap-2"><dt>Điểm trung bình</dt><dd className="font-semibold">{stats.averageScore === null ? "Chưa có điểm" : number(stats.averageScore)}</dd></div>
            </dl>
            <p className="text-xs leading-relaxed text-muted-foreground">Tính theo tổng điểm mỗi lượt, gồm cả thi từng kỹ năng và thi trọn đề. Các thang điểm có thể khác nhau.</p>
          </section>
          <section className="space-y-3 border-t pt-5">
            <h3 className="section-title">Lượt AI hôm nay</h3>
            <p className="font-medium">{number(stats.aiDailyUsed)} lượt đã dùng · {stats.role === "ADMIN" ? "Không giới hạn" : `Hạn mức ${number(stats.aiDailyQuota)} lượt`}</p>
            <button type="button" className="action-secondary w-full" disabled={stats.aiDailyUsed === 0} aria-haspopup="dialog"
              onClick={() => onReset({ ...person, aiDailyUsed: stats.aiDailyUsed, aiDailyQuota: stats.aiDailyQuota, role: stats.role })}>
              <RotateCcw size={17} aria-hidden /> Đặt lại lượt AI hôm nay
            </button>
          </section>
        </>}
      </div>
    </AdminDrawer>
  );
}
