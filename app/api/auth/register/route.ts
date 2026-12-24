import { Prisma } from "@prisma/client";
import { hash } from "bcryptjs";
import { registrationSchema } from "@/lib/auth-validation";
import { prisma } from "@/lib/prisma";

const conflict = () => Response.json({ error: "Email này đã được đăng ký. Hãy đăng nhập hoặc dùng email khác." }, { status: 409 });

export async function POST(request: Request) {
  const parsed = registrationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const error = issue.path.length ? issue.message : "Thông tin đăng ký không hợp lệ.";
    return Response.json({ error }, { status: 400 });
  }
  const { email, name, password } = parsed.data;
  try {
    if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) return conflict();
    const passwordHash = await hash(password, 12);
    await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({ data: { name, email, passwordHash, role: "USER" }, select: { id: true } });
      await tx.userSettings.create({ data: { userId: user.id } });
    });
    return Response.json({ message: "Đăng ký thành công." }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return conflict();
    return Response.json({ error: "Chưa tạo được tài khoản. Vui lòng thử lại." }, { status: 500 });
  }
}
