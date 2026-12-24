"use client";

import { useEffect, useState } from "react";
import type { HskWord } from "@/lib/hsk-types";
import { FlashcardDeck } from "./FlashcardDeck";
import { useAccountFetch } from "@/lib/use-account-fetch";

export function DueReview() {
  const accountFetch = useAccountFetch();
  const [cards, setCards] = useState<HskWord[] | null>();
  const [attempt, setAttempt] = useState(0);
  const [complete, setComplete] = useState(false);
  const [session, setSession] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await accountFetch("/api/srs/due", { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error();
        const data: { cards: HskWord[] } = await response.json();
        if (controller.signal.aborted) return;
        setCards(data.cards);
        setComplete(false);
        setSession((value) => value + 1);
      } catch {
        if (!controller.signal.aborted) setCards(null);
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt, accountFetch]);

  if (cards === undefined) return <p role="status" className="panel p-8 text-center text-sm text-muted-foreground">Đang tải thẻ đến hạn…</p>;
  return (
    <>
      {cards ? <FlashcardDeck key={session} scope="due" words={cards} onFinish={() => setComplete(true)} />
        : <p role="alert" className="text-center text-sm text-destructive">Không tải được thẻ đến hạn.</p>}
      {(!cards?.length || complete) && (
        <div className="mt-4 text-center">
          <button className="study-link" onClick={() => { setCards(undefined); setComplete(false); setAttempt(attempt + 1); }}>
            {cards ? "Kiểm tra thẻ mới đến hạn" : "Thử lại"}
          </button>
        </div>
      )}
    </>
  );
}
