import { createHash } from "node:crypto";
import { State } from "ts-fsrs";
import { vietnamDateKey } from "./ai-quota";
import { prisma } from "./prisma";

export const xpRates = { review: 5, unit: 20, exam: 50, mastered: 10 } as const;
const dayMs = 86_400_000;

/** Các ngày lịch ở Việt Nam, tăng dần và bao gồm ngày hiện tại. */
export function studyDates(count: number, now = new Date()) {
  const today = vietnamDateKey(now.getTime());
  const midnight = Date.parse(`${today}T00:00:00+07:00`);
  return Array.from({ length: count }, (_, i) => vietnamDateKey(midnight - (count - i - 1) * dayMs));
}

export function badgesFor(cards: number, streak: number, exams: number, bestStreak = streak) {
  // Giữ huy hiệu đã đạt, nhưng tính tiến độ chưa mở khóa từ chuỗi hiện tại.
  const streakProgress = bestStreak >= 7 ? bestStreak : streak;
  return ([
    { key: "start", title: "Khởi hành", unit: "thẻ SRS", value: cards, target: 10 },
    { key: "streak", title: "Bền bỉ 7 ngày", unit: "ngày liên tiếp", value: streakProgress, target: 7 },
    { key: "exam", title: "Chinh phục đề thi", unit: "bài thi đã nộp", value: exams, target: 1 },
    { key: "scholar", title: "Học giả 100 từ", unit: "thẻ SRS", value: cards, target: 100 },
  ] as const).map((badge) => ({
    ...badge, unlocked: badge.value >= badge.target, remaining: Math.max(0, badge.target - badge.value),
  }));
}

export type BadgeProgress = ReturnType<typeof badgesFor>[number];
export type LeaderboardEntry = {
  rank: number | null;
  displayName: string;
  initials: string;
  weeklyXp: number;
  streak: number;
  isCurrentUser: boolean;
};

type ScoreRow = {
  id: string; name: string | null; rank: number; weeklyXp: bigint; totalXp: bigint;
  streak: number; bestStreak: number; cards: number; exams: number;
};

function publicEntry(row: ScoreRow, viewerId: string | null): LeaderboardEntry {
  // Không dùng email làm tên thay thế, kể cả khi người dùng đã điền địa chỉ vào ô tên.
  const name = row.name?.normalize("NFKC").replace(/\s+/g, " ").trim();
  const safe = name && !/@|https?:\/\/|(?:\d[ .()-]*){8,}/i.test(name);
  const alias = () => (createHash("sha256").update(row.id).digest().readUInt32BE(0) % 10000).toString().padStart(4, "0");
  const displayName = safe ? name : `Học viên #${alias()}`;
  const parts = displayName.split(" ");
  const initials = safe ? (parts.length > 1 ? [parts[0], parts[parts.length - 1]] : parts)
    .map((part) => Array.from(part)[0]).join("").toLocaleUpperCase("vi-VN") : "HV";
  const weeklyXp = Number(row.weeklyXp);
  return {
    rank: weeklyXp > 0 ? row.rank : null, displayName, initials, weeklyXp,
    streak: row.streak, isCurrentUser: row.id === viewerId,
  };
}

export async function getGamification(viewerId: string | null, now = new Date()) {
  const dates = studyDates(7, now);
  const from = dates[0];
  const today = dates[6];
  // Prisma lưu DateTime dưới dạng timestamp UTC, còn StudyLog dùng ngày địa phương.
  const startUtc = new Date(`${from}T00:00:00+07:00`).toISOString();
  const endUtc = now.toISOString();
  // Tổng hợp từng nguồn riêng để tránh nhân số thẻ với số bài thi khi JOIN.
  // Ngoài cửa sổ 7 ngày chỉ lấy dữ liệu tính tổng cho chính người đang xem.
  const rows = await prisma.$queryRaw<ScoreRow[]>`
    WITH study AS (
      SELECT "userId",
        SUM(points) FILTER (WHERE "dateKey" >= ${from}) AS weekly,
        SUM(points) AS lifetime,
        COUNT(*) FILTER (WHERE "dateKey" >= ${from}) AS days
      FROM (
        SELECT "userId", "dateKey",
          "cardsReviewed"::bigint * ${xpRates.review} + "unitsCompleted"::bigint * ${xpRates.unit} AS points
        FROM "StudyLog"
        WHERE "dateKey" <= ${today} AND ("dateKey" >= ${from} OR "userId" = ${viewerId}::text)
          AND ("minutesStudied" > 0 OR "cardsReviewed" > 0 OR "unitsCompleted" > 0)
      ) logs GROUP BY "userId"
    ), exams AS (
      SELECT "userId", COUNT(*) AS attempts,
        COUNT(*) FILTER (WHERE "createdAt" >= ${startUtc}::timestamp) AS weekly
      FROM "ExamAttempt"
      WHERE "createdAt" <= ${endUtc}::timestamp AND ("createdAt" >= ${startUtc}::timestamp OR "userId" = ${viewerId}::text)
      GROUP BY "userId"
    ), cards AS (
      SELECT "userId", COUNT(*) AS saved,
        COUNT(*) FILTER (WHERE state = ${State.Review}) AS mastered,
        COUNT(*) FILTER (WHERE state = ${State.Review} AND "lastReview" BETWEEN ${startUtc}::timestamp AND ${endUtc}::timestamp) AS weekly
      FROM "SrsCard"
      WHERE (state = ${State.Review} AND "lastReview" BETWEEN ${startUtc}::timestamp AND ${endUtc}::timestamp)
        OR "userId" = ${viewerId}::text
      GROUP BY "userId"
    ), scores AS (
      SELECT u.id, u.name, COALESCE(s.days, 0) AS days,
        (COALESCE(s.weekly, 0) + COALESCE(e.weekly, 0) * ${xpRates.exam} + COALESCE(c.weekly, 0) * ${xpRates.mastered})::bigint AS "weeklyXp",
        (COALESCE(s.lifetime, 0) + COALESCE(e.attempts, 0) * ${xpRates.exam} + COALESCE(c.mastered, 0) * ${xpRates.mastered})::bigint AS "totalXp",
        COALESCE(c.saved, 0)::int AS cards, COALESCE(e.attempts, 0)::int AS exams
      FROM "User" u LEFT JOIN study s ON s."userId" = u.id
        LEFT JOIN exams e ON e."userId" = u.id LEFT JOIN cards c ON c."userId" = u.id
      WHERE u.status = 'ACTIVE'
    ), ranked AS (
      SELECT *, (ROW_NUMBER() OVER (ORDER BY "weeklyXp" DESC, days DESC, id))::int AS rank
      FROM scores WHERE "weeklyXp" > 0 OR id = ${viewerId}::text
    ), selected AS (
      SELECT * FROM ranked WHERE rank <= 20 OR id = ${viewerId}::text
    )
    SELECT r.id, r.name, r.rank, r."weeklyXp", r."totalXp", r.cards, r.exams, runs.streak, runs."bestStreak"
    FROM selected r CROSS JOIN LATERAL (
      SELECT COALESCE(MAX(length) FILTER (WHERE last_day >= ${today}::date - 1), 0)::int AS streak,
        COALESCE(MAX(length), 0)::int AS "bestStreak"
      FROM (
        -- Ngày liên tiếp trừ số thứ tự có cùng một mốc. Chuỗi hôm qua còn hiệu lực hết hôm nay.
        SELECT COUNT(*) AS length, MAX(day) AS last_day FROM (
          SELECT "dateKey"::date AS day, (ROW_NUMBER() OVER (ORDER BY "dateKey"))::int AS n
          FROM "StudyLog" WHERE "userId" = r.id AND "dateKey" <= ${today}
            AND ("minutesStudied" > 0 OR "cardsReviewed" > 0 OR "unitsCompleted" > 0)
        ) d GROUP BY day - n
      ) groups_of_days
    ) runs ORDER BY r.rank
  `;

  const mine = rows.find((row) => row.id === viewerId);
  const top20 = rows.filter((row) => row.rank <= 20 && row.weeklyXp > 0).map((row) => publicEntry(row, viewerId));
  const currentUser = mine ? publicEntry(mine, viewerId) : null;
  return {
    from, today, top20, currentUser,
    personal: mine ? {
      totalXp: Number(mine.totalXp), badges: badgesFor(mine.cards, mine.streak, mine.exams, mine.bestStreak),
    } : null,
  };
}
