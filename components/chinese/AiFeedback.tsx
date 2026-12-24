import { Sparkles } from "lucide-react";

export function AiPending({ label }: { label: string }) {
  return (
    <div className="space-y-3" role="status" aria-live="polite">
      <p className="flex items-center gap-2 text-sm leading-relaxed font-medium"><Sparkles aria-hidden size={16} className="shrink-0 text-brand" />{label}</p>
      <div aria-hidden className="ai-shimmer h-3.5 w-11/12 rounded-full" />
      <div aria-hidden className="ai-shimmer h-3.5 w-2/3 rounded-full" />
    </div>
  );
}

/** Proxy có thể trả HTML thay cho JSON khi hết thời gian chờ. */
export async function aiErrorMessage(response: Response) {
  if (response.status === 408 || response.status === 504) return "9Router phản hồi quá lâu. Hãy thử lại.";
  const data: unknown = await response.json().catch(() => null);
  if (data && typeof data === "object" && "error" in data && typeof data.error === "string" && data.error.trim()) {
    return data.error;
  }
  if (response.status === 429) return "Bạn đã dùng hết lượt trợ lý AI hôm nay. Lượt mới được cấp lúc 0 giờ Việt Nam.";
  return "Không kết nối được với 9Router. Hãy kiểm tra dịch vụ và thử lại.";
}
