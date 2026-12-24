import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { vietnamDateKey } from "./ai-quota";
import { prisma } from "./prisma";

const role = z.enum(["USER", "ADMIN"]);
const status = z.enum(["ACTIVE", "BANNED"]);
const pageSize = 20;
const filters = z.object({
  q: z.string().trim().max(254).default(""),
  role: role.optional(),
  status: status.optional(),
  page: z.string().regex(/^[1-9]\d{0,8}$/).transform(Number).default(1),
});

export function parseUserFilters(params: Record<string, string | string[] | undefined>) {
  return filters.safeParse({ q: params.q, role: params.role || undefined, status: params.status || undefined, page: params.page });
}

export const adminPatchSchema = z.strictObject({
  role: role.optional(),
  status: status.optional(),
  aiDailyQuota: z.int().min(0).max(500).optional(),
  resetAiQuota: z.literal(true).optional(),
}).refine((row) => Object.keys(row).length > 0);

export type AdminPatch = z.infer<typeof adminPatchSchema>;

export async function getAdminUsers({ q, role, status, page }: z.infer<typeof filters>) {
  // Prisma dùng ILIKE trên PostgreSQL. Dấu % và _ trong tên/email là ký tự tìm kiếm thông thường.
  const term = q.replace(/[\\%_]/g, "\\$&");
  const where: Prisma.UserWhereInput = {
    role, status,
    ...(term && { OR: [
      { name: { contains: term, mode: "insensitive" } },
      { email: { contains: term, mode: "insensitive" } },
    ] }),
  };
  const total = await prisma.user.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, totalPages);
  const rows = await prisma.user.findMany({
    where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (currentPage - 1) * pageSize, take: pageSize,
    select: {
      id: true, name: true, email: true, role: true, status: true, createdAt: true,
      aiDailyQuota: true, aiDailyUsed: true, aiQuotaDate: true,
      _count: { select: { srsCards: true, examAttempts: true } },
    },
  });
  const dateKey = vietnamDateKey();
  const users = rows.map(({ id, name, email, role, status, createdAt, aiDailyQuota, aiDailyUsed, aiQuotaDate, _count }) => ({
    id, name, email, role, status, createdAt: createdAt.toISOString(), aiDailyQuota,
    aiDailyUsed: aiQuotaDate === dateKey ? aiDailyUsed : 0,
    srsCardCount: _count.srsCards, examAttemptCount: _count.examAttempts,
  }));
  return { users, total, page: currentPage, pageSize, totalPages, dateKey };
}

export type AdminUser = Awaited<ReturnType<typeof getAdminUsers>>["users"][number];
