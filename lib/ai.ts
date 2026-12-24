import { setTimeout as delay } from "node:timers/promises";
import OpenAI, { APIConnectionError, APIConnectionTimeoutError, APIError } from "openai";
import { z } from "zod";
import { consumeAiQuota, refundAiQuota, type AiQuota } from "./ai-quota";

const retryDelays = [1_000, 2_000, 4_000];
let client: OpenAI | undefined;

export class AiError extends Error {
  constructor(message: string, readonly status: number, readonly quota?: AiQuota) {
    super(message);
  }

  toResponse() {
    return Response.json({ error: this.message, quota: this.quota }, {
      status: this.status, headers: { "Cache-Control": "private, no-store" },
    });
  }
}

// Khởi tạo khi có yêu cầu, không kết nối lúc build hoặc tự chuyển sang máy chủ khác.
function getClient() {
  if (client) return client;
  const baseURL = process.env.AI_BASE_URL?.trim();
  const apiKey = process.env.AI_API_KEY?.trim();
  const timeout = Number(process.env.AI_TIMEOUT_MS ?? 45_000);
  if (!baseURL || !apiKey || !Number.isSafeInteger(timeout) || timeout <= 0) {
    throw new AiError("Hãy kiểm tra cấu hình kết nối 9Router.", 503);
  }
  // Tắt retry mặc định của SDK để cả lỗi mạng và lỗi JSON dùng chung một hạn mức.
  client = new OpenAI({ baseURL, apiKey, timeout, maxRetries: 0 });
  return client;
}

/** Lấy đúng khối JSON đầu tiên, bỏ lời dẫn/kết mà không cắt nhầm dấu ngoặc trong chuỗi. */
export function extractCleanJson(rawText: string): string {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(rawText);
  const source = (fenced?.[1] ?? rawText).trim();
  if (source.startsWith('"')) return source;
  const start = source.search(/[{\[]/);
  if (start < 0) return source;

  let depth = 0;
  let quoted = false;
  for (let i = start; i < source.length; i++) {
    const char = source[i];
    if (quoted && char === "\\") {
      i++;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (!quoted && (char === "{" || char === "[")) {
      depth++;
    } else if (!quoted && (char === "}" || char === "]")) {
      if (--depth === 0) return source.slice(start, i + 1);
    }
  }
  return source; // JSON bị cắt giữa chừng: để JSON.parse báo lỗi và thử lại.
}

function retryable(error: unknown) {
  if (error instanceof APIConnectionError || error instanceof SyntaxError || error instanceof z.ZodError) {
    return true;
  }
  return error instanceof APIError && error.status !== undefined &&
    (error.status === 408 || error.status === 429 || error.status >= 500);
}

// Chỉ tính một lượt cho cả chuỗi retry. Mọi route phải xác thực và kiểm tra đầu vào trước khi gọi.
export async function callAiJson<T>(
  userId: string,
  messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[],
  zodSchema: z.ZodType<T>,
): Promise<T> {
  const decision = await consumeAiQuota(userId);
  if ("reason" in decision) {
    if (decision.reason === "banned") throw new AiError("Tài khoản của bạn đã bị khóa.", 403);
    throw new AiError("Bạn cần đăng nhập để tiếp tục.", 401);
  }
  const { allowed, ...quota } = decision;
  if (!allowed) {
    throw new AiError(`Bạn đã dùng hết lượt trợ lý AI hôm nay (${quota.used}/${quota.quota}). Vui lòng quay lại vào ngày mai.`, 429, quota);
  }
  try {
    return await requestAiJson(messages, zodSchema);
  } catch (error) {
    try {
      await refundAiQuota(userId, quota.dateKey);
    } catch {
      console.error("Không thể hoàn lượt AI sau khi yêu cầu thất bại.");
    }
    throw error;
  }
}

async function requestAiJson<T>(
  messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[],
  zodSchema: z.ZodType<T>,
): Promise<T> {
  const model = process.env.AI_MODEL?.trim();
  if (!model) throw new AiError("Chưa cấu hình mô hình AI cho 9Router.", 503);
  const ai = getClient();
  for (let attempt = 0; ; attempt++) {
    try {
      const result = await ai.chat.completions.create({ model, messages });
      const raw = result.choices?.[0]?.message?.content ?? "";
      const parsed: unknown = JSON.parse(extractCleanJson(raw));
      return zodSchema.parse(parsed);
    } catch (error) {
      if (!retryable(error)) {
        throw new AiError("9Router không chấp nhận yêu cầu. Hãy kiểm tra cấu hình AI.", 502);
      }
      if (attempt >= retryDelays.length) {
        if (error instanceof SyntaxError || error instanceof z.ZodError) {
          throw new AiError("Phản hồi AI không đúng định dạng. Vui lòng thử lại.", 502);
        }
        if (error instanceof APIConnectionTimeoutError || (error instanceof APIError && (error.status === 408 || error.status === 504))) {
          throw new AiError("9Router phản hồi quá lâu. Hãy thử lại.", 504);
        }
        if (error instanceof APIConnectionError) {
          throw new AiError("Không kết nối được với 9Router. Hãy kiểm tra dịch vụ và thử lại.", 503);
        }
        throw new AiError("9Router đang bận. Vui lòng thử lại sau ít phút.", 503);
      }
      await delay(retryDelays[attempt]);
    }
  }
}

export async function checkAiHealth() {
  const model = process.env.AI_MODEL?.trim() ?? "";
  const started = performance.now();
  let online = false;
  try {
    await getClient().models.list({ timeout: 3_000, fetchOptions: { cache: "no-store" } });
    online = true;
  } catch {
    // Không trả khóa API, địa chỉ nội bộ hay chi tiết lỗi của SDK về trình duyệt.
  }
  return { online, model, latencyMs: Math.round(performance.now() - started) };
}
