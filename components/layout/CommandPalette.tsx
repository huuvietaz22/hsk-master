"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, BriefcaseBusiness, CornerDownLeft, Languages, Search } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useLookup } from "@/components/chinese/LookupProvider";
import type { SearchResult } from "@/lib/study";
import { blocksStudyShortcut, dialogIsOpen } from "@/lib/shortcuts";
import { cn } from "@/lib/utils";

const icons = { vocab: Languages, unit: BookOpen, office: BriefcaseBusiness };

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const shortcutOrigin = useRef<HTMLElement | null>(null);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.ctrlKey === event.metaKey || event.key.toLowerCase() !== "k") return;
      if (blocksStudyShortcut(event) || dialogIsOpen()) return;
      event.preventDefault();
      // Ctrl+K có thể được gọi từ một thẻ đang ôn, kể cả khi thanh đầu trang bị ẩn.
      shortcutOrigin.current = document.activeElement instanceof HTMLElement && document.activeElement !== document.body
        ? document.activeElement : document.getElementById("noi-dung");
      setOpen(true);
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger ref={trigger} type="button" aria-label="Tìm kiếm nhanh" aria-keyshortcuts="Control+k Meta+k"
        className="icon-button sm:w-auto sm:gap-2.5 sm:border sm:bg-background sm:px-3 sm:text-sm lg:w-56 lg:justify-start xl:w-80">
        <Search size={18} aria-hidden /><span className="hidden sm:inline">Tìm kiếm<span className="hidden xl:inline"> từ vựng, bài học</span>…</span>
        <kbd className="ml-auto hidden rounded-md border bg-card px-1.5 py-0.5 font-mono text-xs lg:block">Ctrl K</kbd>
      </DialogTrigger>
      <DialogContent finalFocus={() => {
        const origin = shortcutOrigin.current;
        shortcutOrigin.current = null;
        return origin?.isConnected ? origin : trigger.current;
      }} className="top-[12dvh] max-h-[76dvh] origin-top translate-y-0 grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:max-w-xl">
        <DialogTitle className="sr-only">Tìm kiếm nhanh</DialogTitle>
        <DialogDescription className="sr-only">Dùng phím mũi tên để chọn, Enter để mở kết quả.</DialogDescription>
        <SearchBox close={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function SearchBox({ close }: { close: () => void }) {
  const { openLookup } = useLookup();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<SearchResult[] | null>();
  const [active, setActive] = useState(0);
  const [retry, setRetry] = useState(0);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`, { signal: controller.signal });
        if (!response.ok) throw new Error();
        const data: { results: SearchResult[] } = await response.json();
        if (!controller.signal.aborted) setFound(data.results);
      } catch {
        if (!controller.signal.aborted) setFound(null);
      }
    }, query ? 180 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, retry]);

  function select(item: SearchResult) {
    close();
    if (item.kind === "vocab") openLookup(item.hanzi);
    else router.push(item.href);
  }

  return (
    <>
      <div className="flex items-center gap-3 border-b px-5 pr-14 focus-within:border-brand">
        <Search size={19} aria-hidden className="shrink-0 text-muted-foreground" />
        <input autoFocus role="combobox" aria-label="Từ khóa" aria-expanded="true" aria-controls="ket-qua"
          aria-autocomplete="list" aria-activedescendant={found?.[active] ? `goi-y-${active}` : undefined}
          placeholder="Từ vựng, bài học, hội thoại…" maxLength={100} value={query}
          className="my-1.5 h-11 min-w-0 flex-1 rounded-lg bg-transparent px-2 text-base"
          onChange={(event) => { setQuery(event.target.value); setActive(0); setFound(undefined); }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 || !found?.length) return;
            if (event.key === "Enter") { event.preventDefault(); select(found[active]); }
            if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
            event.preventDefault();
            const next = (active + (event.key === "ArrowDown" ? 1 : -1) + found.length) % found.length;
            setActive(next);
            list.current?.children[next]?.scrollIntoView({ block: "nearest" });
          }} />
      </div>
      <div className="min-h-0 overflow-y-auto px-2 pt-2 pb-3">
        <div role="status" className="px-3 py-2 text-xs text-muted-foreground">
          {found === undefined ? "Đang tìm…" : found === null ? <>
            Không thể tìm kiếm. <button type="button" className="study-link min-h-11" onClick={() => { setFound(undefined); setRetry(retry + 1); }}>Thử lại</button>
          </> : !found.length ? "Không có kết quả phù hợp." : query ? "Kết quả tìm kiếm" : "Gợi ý cho bạn"}
        </div>
        <div role="listbox" aria-label="Kết quả" id="ket-qua" ref={list}>
          {found?.map((item, i) => {
            const Icon = icons[item.kind];
            return (
              <button type="button" key={item.kind === "vocab" ? item.hanzi : item.href} role="option" aria-selected={i === active}
                id={`goi-y-${i}`} tabIndex={-1} onMouseMove={() => setActive(i)} onClick={() => select(item)}
                className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left", active === i && "bg-muted")}>
                <Icon className="shrink-0 text-brand" size={18} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className={cn("font-medium", item.kind === "vocab" && "font-zh-sans text-lg")}>{item.title}</span>
                  <span className="truncate text-xs text-muted-foreground">{item.subtitle}</span>
                </span>
                {i === active && <CornerDownLeft className="text-muted-foreground" size={16} />}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
