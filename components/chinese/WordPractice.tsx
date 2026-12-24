"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { MiZiGeCanvas } from "./MiZiGeCanvas";
import { RubyWord } from "./RubyWord";
import { useLookup } from "./LookupProvider";
import { StudyLoginLink, useStudyUserId } from "./StudyAccess";

interface WordPreview {
  hanzi: string;
  pinyin: string;
  toneNumbers: string;
}

type PracticeProps = { words: WordPreview[]; review: boolean };

export function WordPractice({ words, review }: PracticeProps) {
  const userId = useStudyUserId();
  if (review && !userId) return (
    <div className="panel p-6 text-center text-sm" role="status">
      {userId === undefined ? "Đang tải thẻ…" : <StudyLoginLink>Đăng nhập để xem thẻ đến hạn</StudyLoginLink>}
    </div>
  );
  return <Dictionary key={userId ?? "guest"} words={words} review={review} userId={userId} />;
}

function Dictionary({ words, review, userId }: PracticeProps & { userId: string | null | undefined }) {
  const { openLookup } = useLookup();
  const [query, setQuery] = useState("");
  const [character, setCharacter] = useState("学");
  const chars = Array.from(new Set(Array.from(`学${words.map((word) => word.hanzi).join("")}${query}`).filter((c) => /\p{Script=Han}/u.test(c))));
  const term = query.trim();
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <section className="panel p-5 sm:p-6">
        <form className="mb-6 flex items-center gap-2 rounded-xl border bg-background p-1.5 pl-3 focus-within:border-brand" onSubmit={(event) => {
          event.preventDefault();
          if (!/\p{Script=Han}/u.test(term)) return;
          openLookup(term);
          const first = Array.from(term).find((c) => /\p{Script=Han}/u.test(c));
          if (first) setCharacter(first);
        }}>
          <Search size={18} className="shrink-0 text-muted-foreground" />
          <input aria-label="Chữ Hán cần tra" value={query} onChange={(event) => setQuery(event.target.value)} maxLength={100}
            className="h-9 min-w-0 flex-1 bg-transparent text-sm outline-none" placeholder="Nhập chữ Hán…" />
          <button className="action min-h-9 px-3 disabled:opacity-50" disabled={!/\p{Script=Han}/u.test(term)}>Tra từ <ArrowRight size={15} /></button>
        </form>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="section-title">{review ? "Thẻ đến hạn" : "Từ vựng HSK"}</h2>
          {userId ? (
            <Link className="study-link" href={review ? "/toolbox" : "/toolbox?srs=1"}>{review ? "Xem từ vựng" : "Thẻ đến hạn"}</Link>
          ) : userId === null && (
            <Link className="study-link" href={{ pathname: "/login", query: { callbackUrl: "/toolbox?srs=1" } }}>
              Đăng nhập để xem thẻ đến hạn
            </Link>
          )}
        </div>
        <div className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(min(100%,5.75rem),1fr))] gap-2 sm:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4">
          {words.map((word) => <RubyWord key={word.hanzi} text={word.hanzi} pinyin={word.pinyin} toneNumbers={word.toneNumbers} className="min-h-[72px] rounded-xl border" />)}
        </div>
        {!words.length && <p className="text-sm text-muted-foreground">{review ? "Chưa có thẻ đến hạn ôn tập." : "Chưa có từ vựng."}</p>}
      </section>
      <section className="panel p-5 sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="section-title">Luyện viết</h2>
          <select className="rounded-xl border bg-background px-3 py-1 font-zh-sans text-lg" aria-label="Chọn chữ để viết" value={character}
            onChange={(event) => setCharacter(event.target.value)}>
            {!chars.includes(character) && <option>{character}</option>}
            {chars.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <MiZiGeCanvas character={character} />
      </section>
    </div>
  );
}
