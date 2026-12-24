import { requireAdmin } from "@/lib/auth-guard";
import { contentException, contentFailure, createContent, listContent, privateHeaders } from "@/lib/admin-content";
import { contentQuery, contentType } from "@/lib/admin-content-schema";

type Context = { params: Promise<{ type: string }> };

export async function GET(request: Request, { params }: Context) {
  const admin = await requireAdmin();
  if (admin instanceof Response) return admin;
  const type = contentType.safeParse((await params).type);
  if (!type.success) return contentFailure("Loại nội dung không hợp lệ.");
  const query = contentQuery.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!query.success || (query.data.category && type.data !== "office")) {
    return contentFailure("Hãy kiểm tra từ khóa, cấp HSK (1–6), chủ đề và phân trang (1–100 mục/trang).");
  }
  try {
    return Response.json(await listContent(type.data, query.data), { headers: privateHeaders });
  } catch (error) { return contentException(error); }
}

export async function POST(request: Request, { params }: Context) {
  const admin = await requireAdmin();
  if (admin instanceof Response) return admin;
  const type = contentType.safeParse((await params).type);
  if (!type.success) return contentFailure("Loại nội dung không hợp lệ.");
  if (request.headers.get("sec-fetch-site") === "cross-site") return contentFailure("Yêu cầu khác nguồn bị từ chối.", 403);
  const input: unknown = await request.json().catch(() => null);
  if (!input) return contentFailure("Không đọc được JSON của yêu cầu.");
  try {
    const item = await createContent(type.data, input);
    return Response.json({ item }, { status: 201, headers: privateHeaders });
  } catch (error) { return contentException(error); }
}
