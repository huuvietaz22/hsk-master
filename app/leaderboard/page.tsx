import Link from "next/link";
import { ArrowRight, CalendarDays, Flame, Trophy, Zap } from "lucide-react";
import { optionalUserId } from "@/lib/auth-guard";
import { getGamification, xpRates } from "@/lib/gamification";
import { Badges } from "@/components/gamification/Badges";
import { formatNumber, Podium, RankingsTable } from "@/components/gamification/Ranking";

export const metadata = { title: "Xếp hạng tuần" };

const dateLabel = (key: string) => key.split("-").reverse().join("/");

function ScoreGuide() {
  return (
    <section className="panel space-y-4 p-5 sm:p-6">
      <h2 className="section-title">Cách tính XP</h2>
      <dl className="space-y-3 text-sm">
        {[
          ["Mỗi lượt ôn thẻ", xpRates.review], ["Hoàn thành bài học", xpRates.unit],
          ["Nộp bài thi", xpRates.exam], ["Mỗi thẻ đang thuộc", xpRates.mastered],
        ].map(([label, points]) => (
          <div className="flex justify-between gap-2" key={label}>
            <dt>{label}</dt><dd className="font-mono font-medium text-success">+{points} XP</dd>
          </div>
        ))}
      </dl>
      <div className="space-y-2 border-t pt-4 text-xs leading-relaxed text-muted-foreground">
        <p>Thẻ đã thuộc được thưởng một lần trong tổng XP. Điểm thưởng này chỉ tính vào tuần nếu lần ôn gần nhất nằm trong 7 ngày qua.</p>
        <p>Khi bằng XP, người học nhiều ngày hơn trong tuần xếp trước. Chuỗi hôm qua vẫn được giữ đến hết hôm nay theo giờ Việt Nam.</p>
      </div>
    </section>
  );
}

export default async function LeaderboardPage() {
  const userId = await optionalUserId();
  const { from, today, top20, currentUser, personal } = await getGamification(userId);
  return (
    <div className="space-y-5 sm:space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="page-title">Bảng xếp hạng tuần</h1>
          <p className="mt-1 text-sm text-muted-foreground">Thành tích trong 7 ngày gần nhất theo giờ Việt Nam</p>
        </div>
        <p className="flex items-center gap-2 text-xs font-medium tabular-nums text-muted-foreground sm:text-sm">
          <CalendarDays size={16} aria-hidden /><time dateTime={from}>{dateLabel(from)}</time> – <time dateTime={today}>{dateLabel(today)}</time>
        </p>
      </header>
      {currentUser && personal ? (
        <section aria-label="Thành tích cá nhân" className="panel flex flex-wrap items-center justify-between gap-4 border-brand/20 bg-primary-soft p-5">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-card text-warning"><Trophy size={23} aria-hidden /></span>
            <div>
              <h2 className="font-semibold">{currentUser.rank ? `Bạn đang ở hạng ${formatNumber(currentUser.rank)}` : "Bạn chưa có hạng tuần này"}</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">{formatNumber(currentUser.weeklyXp)} XP trong 7 ngày qua</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
            <span className="inline-flex items-center gap-1.5"><Flame size={18} aria-hidden className="text-warning" />{currentUser.streak} ngày liên tiếp</span>
            <span className="inline-flex items-center gap-1.5"><Zap size={18} aria-hidden className="text-brand" />Tổng {formatNumber(personal.totalXp)} XP</span>
          </div>
          <Link className="study-link" href="/hsk/review">Ôn thẻ <ArrowRight aria-hidden size={16} /></Link>
        </section>
      ) : (
        <section className="panel flex flex-wrap items-center justify-between gap-4 border-brand/20 bg-primary-soft p-5 sm:p-6">
          <div className="space-y-1"><h2 className="section-title">Ghi danh trên bảng xếp hạng</h2>
            <p className="text-sm text-muted-foreground">Đăng nhập để tích XP, lưu chuỗi ngày học và mở khóa huy hiệu.</p>
          </div>
          <Link className="action" href="/login?callbackUrl=%2Fleaderboard">Đăng nhập <ArrowRight aria-hidden size={16} /></Link>
        </section>
      )}
      <Podium entries={top20} />
      <div className="grid items-start gap-5 lg:grid-cols-12">
        <RankingsTable entries={top20} />
        <div className="min-w-0 space-y-5 lg:col-span-5">
          {personal && <Badges badges={personal.badges} />}
          <ScoreGuide />
        </div>
      </div>
    </div>
  );
}
