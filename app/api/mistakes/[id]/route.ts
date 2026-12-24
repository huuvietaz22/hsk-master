import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guard";

type Context = { params: Promise<{ id: string }> };
const noteId = z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(z.int32().positive());
const invalid = () => Response.json({ error: "Thông tin ghi chú không hợp lệ." }, { status: 400 });

function failure(error: unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
    return Response.json({ error: "Ghi chú không còn tồn tại. Hãy tải lại trang." }, { status: 404 });
  }
  return Response.json({ error: "Không cập nhật được sổ lỗi sai. Vui lòng thử lại." }, { status: 500 });
}

export async function PATCH(request: Request, { params }: Context) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  const { id } = await params;
  const key = noteId.safeParse(id);
  const body = z.strictObject({ resolved: z.boolean() }).safeParse(await request.json().catch(() => null));
  if (!key.success || !body.success) return invalid();
  try {
    const saved = await prisma.mistakeNote.update({ where: { id: key.data, userId: user.id }, data: body.data, select: { id: true, resolved: true } });
    return Response.json(saved);
  } catch (error) { return failure(error); }
}

export async function DELETE(_request: Request, { params }: Context) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  const { id } = await params;
  const key = noteId.safeParse(id);
  if (!key.success) return invalid();
  try {
    await prisma.mistakeNote.delete({ where: { id: key.data, userId: user.id } });
    return new Response(null, { status: 204 });
  } catch (error) { return failure(error); }
}
