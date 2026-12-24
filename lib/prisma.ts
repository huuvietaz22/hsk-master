import { PrismaClient } from "@prisma/client";

// Dùng lại nhóm kết nối PostgreSQL khi Next.js nạp lại module trong môi trường phát triển.
const globalForPrisma = globalThis as typeof globalThis & { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
