import { setTimeout as delay } from "node:timers/promises";
import OpenAI, { APIConnectionError, APIConnectionTimeoutError, APIError } from "openai";
import { z } from "zod";
import { consumeAiQuota, refundAiQuota, type AiQuota } from "./ai-quota";

const retryDelays = [1_000, 2_000, 4_000];
const defaultTimeout = 45_000;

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

// Chỉ dùng endpoint đã khai báo. Không để SDK tự chọn máy chủ khi thiếu biến môi trường.
function getClient() {
  const baseURL = process.env.AI_BASE_URL?.trim().replace(/\/+$/, "");
  const apiKey = process.env.AI_API_KEY?.trim();
  const model = process.env.AI_MODEL?.trim();
  const configuredTimeout = Number(process.env.AI_TIMEOUT_MS?.trim() || defaultTimeout);
  const production = process.env.NODE_ENV === "production" || process.env.VERCEL === "1";
  const url = baseURL && URL.canParse(baseURL) ? new URL(baseURL) : null;
  if (!url || !apiKey || !model || !Number.isSafeInteger(configuredTimeout) || configuredTimeout < 1 ||
      !["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash ||
      (production && /^(localhost\.?|127\..*|0\.0\.0\.0|\[::1\])$/i.test(url.hostname))) {
    throw new AiError("Trợ lý AI đang ngoại tuyến. Vui lòng thử lại sau.", 503);
  }
  // Cả chuỗi retry dùng chung thời gian chờ, chừa thời gian hoàn lượt trước khi hàm kết thúc.
  const timeout = production ? Math.min(defaultTimeout, configuredTimeout) : configuredTimeout;
  const ai = new OpenAI({ baseURL, apiKey, timeout, maxRetries: 0 });
  return { ai, model, timeout };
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
  const { ai, model, timeout } = getClient();
  const deadline = performance.now() + timeout;
  const timedOut = () => new AiError("Trợ lý AI phản hồi quá lâu. Hãy thử lại.", 504);
  for (let attempt = 0; ; attempt++) {
    const remaining = Math.floor(deadline - performance.now());
    if (remaining <= 0) throw timedOut();
    try {
      const result = await ai.chat.completions.create({ model, messages }, {
        timeout: remaining, signal: AbortSignal.timeout(remaining), fetchOptions: { cache: "no-store", redirect: "error" },
      });
      const raw = result.choices?.[0]?.message?.content ?? "";
      const parsed: unknown = JSON.parse(extractCleanJson(raw));
      return zodSchema.parse(parsed);
    } catch (error) {
      if (performance.now() >= deadline || error instanceof APIConnectionTimeoutError ||
        (error instanceof Error && (error.name === "APIUserAbortError" || error.name === "TimeoutError"))) throw timedOut();
      if (!retryable(error)) {
        throw new AiError("Dịch vụ AI không chấp nhận yêu cầu. Hãy kiểm tra cấu hình AI.", 502);
      }
      if (attempt >= retryDelays.length || performance.now() + retryDelays[attempt] >= deadline) {
        if (error instanceof SyntaxError || error instanceof z.ZodError) {
          throw new AiError("Phản hồi AI không đúng định dạng. Vui lòng thử lại.", 502);
        }
        if (error instanceof APIError && (error.status === 408 || error.status === 504)) throw timedOut();
        if (error instanceof APIConnectionError) {
          throw new AiError("Không kết nối được với trợ lý AI. Vui lòng thử lại.", 503);
        }
        throw new AiError("Dịch vụ AI đang bận. Vui lòng thử lại sau ít phút.", 503);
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
    const { ai, timeout } = getClient();
    const budget = Math.min(timeout, 3_000);
    await ai.models.list({ timeout: budget, signal: AbortSignal.timeout(budget), fetchOptions: { cache: "no-store", redirect: "error" } });
    online = true;
  } catch {
    // Không trả khóa API, địa chỉ nội bộ hay chi tiết lỗi của SDK về trình duyệt.
  }
  return { online, model, latencyMs: Math.round(performance.now() - started) };
}
