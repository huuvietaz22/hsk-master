import { savedReportSchema, type SavedReport } from "./contract";

export function historyKey(accountId: string) {
  return `hsk:interview:v1:${accountId}`;
}

export function readHistory(accountId: string): SavedReport[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(historyKey(accountId)) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return raw.slice(0, 10).flatMap((item) => {
      const parsed = savedReportSchema.safeParse(item);
      return parsed.success ? [parsed.data] : [];
    });
  } catch { return []; }
}

export function saveHistory(accountId: string, items: SavedReport[]) {
  try {
    if (items.length) localStorage.setItem(historyKey(accountId), JSON.stringify(items.slice(0, 10)));
    else localStorage.removeItem(historyKey(accountId));
    return true;
  } catch { return false; }
}
