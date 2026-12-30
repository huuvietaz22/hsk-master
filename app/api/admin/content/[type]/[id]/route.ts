import { z } from "zod";
import { requireAdmin } from "@/lib/auth-guard";
import { contentException, contentFailure, deleteContent, findContent, privateHeaders, updateContent } from "@/lib/admin-content";
import { contentError, contentId, contentSchemas, contentType } from "@/lib/admin-content-schema";

type Context = { params: Promise<{ type: string; id: string }> };
const target = z.object({ type: contentType, id: contentId });
const invalidTarget = () => contentFailure("Loại nội dung hoặc mã bản ghi không hợp lệ.");

export async function GET(_request: Request, { params }: Context) {
  const admin = await requireAdmin();
  if (admin instanceof Response) return admin;
  const parsed = target.safeParse(await params);
  if (!parsed.success) return invalidTarget();
  try {
    const item = await findContent(parsed.data.type, parsed.data.id);
    return Response.json({ item }, { headers: privateHeaders });
  } catch (error) { return contentException(error); }
}

export async function PATCH(request: Request, { params }: Context) {
  const admin = await requireAdmin();
  if (admin instanceof Response) return admin;
  const parsed = target.safeParse(await params);
  if (!parsed.success) return invalidTarget();
  if (request.headers.get("sec-fetch-site") === "cross-site") return contentFailure("Yêu cầu khác nguồn bị từ chối.", 403);
  const input: unknown = await request.json().catch(() => null);
  if (!input || typeof input !== "object" || Array.isArray(input) || !Object.keys(input).length) {
    return contentFailure("Hãy gửi một đối tượng JSON có ít nhất một trường cần sửa.");
  }
  const patch = contentSchemas[parsed.data.type].partial().safeParse(input);
  if (!patch.success) return Response.json(contentError(patch.error), { status: 400, headers: privateHeaders });
  if (!Object.keys(patch.data).length) return contentFailure("Không có trường hợp lệ để cập nhật.");
  try {
    const item = await updateContent(parsed.data.type, parsed.data.id, patch.data);
    return Response.json({ item }, { headers: privateHeaders });
  } catch (error) { return contentException(error); }
}

export async function DELETE(request: Request, { params }: Context) {
  const admin = await requireAdmin();
  if (admin instanceof Response) return admin;
  const parsed = target.safeParse(await params);
  if (!parsed.success) return invalidTarget();
  if (request.headers.get("sec-fetch-site") === "cross-site") return contentFailure("Yêu cầu khác nguồn bị từ chối.", 403);
  try {
    await deleteContent(parsed.data.type, parsed.data.id);
    return new Response(null, { status: 204, headers: privateHeaders });
  } catch (error) { return contentException(error); }
}
