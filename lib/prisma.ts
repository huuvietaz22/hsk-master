import { PrismaClient } from "@prisma/client";

// Next.js nạp lại các module khi phát triển; dùng lại kết nối SQLite hiện có.
const globalForPrisma = globalThis as typeof globalThis & { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
