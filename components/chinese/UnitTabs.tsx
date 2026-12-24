"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { BookOpen, BookText, ChevronLeft, ChevronRight, Layers, LibraryBig, Volume2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTheme } from "@/components/layout/ThemeProvider";
import { playChineseAudio } from "@/lib/audio";
import type { HskWord, UnitDetail } from "@/lib/hsk-types";
import { useLookup } from "./LookupProvider";
import { SaveCard } from "./LookupDrawer";
import { lastUnitKey, StudyLoginLink, useStudyUserId } from "./StudyAccess";
import { RubyWord } from "./RubyWord";
import { MiZiGeCanvas } from "./MiZiGeCanvas";
import { FlashcardDeck } from "./FlashcardDeck";
import { PinyinPractice } from "./PinyinPractice";
import { UnitGrammar } from "./UnitGrammar";
import { UnitReading } from "./UnitReading";

const sections = [
  { label: "Từ vựng", icon: LibraryBig }, { label: "Luyện tập", icon: Layers },
  { label: "Ngữ pháp", icon: BookText }, { label: "Bài đọc", icon: BookOpen },
];

function VocabularyGrid({ words, canSave }: { words: HskWord[]; canSave: boolean }) {
  const { openLookup } = useLookup();
  const { settings } = useTheme();
  const [failed, setFailed] = useState<string>();
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {words.map((word) => (
        <li key={word.id} className="panel flex flex-col p-5">
          <div className="flex items-center justify-between gap-2">
            <RubyWord text={word.hanzi} pinyin={word.pinyin} toneNumbers={word.toneNumbers}
              showPinyin={settings.showPinyin} showToneColors={settings.showToneColors} className="min-h-16 text-[32px] font-medium" />
            <button type="button" aria-label={`Nghe ${word.hanzi}`} className="icon-button rounded-full bg-muted text-foreground hover:bg-primary-soft hover:text-brand"
              onClick={async () => {
                const ok = await playChineseAudio({ text: word.hanzi, audioUrl: word.audioUrl });
                setFailed(ok ? undefined : word.hanzi);
              }}><Volume2 size={18} /></button>
          </div>
          {failed === word.hanzi && <p role="alert" className="text-xs text-destructive">Không phát được. Hãy thử lại.</p>}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold tracking-wide text-brand uppercase">{word.hanViet}</span>
            {canSave && word.mastered && <span className="text-muted-foreground">Đã thuộc</span>}
          </div>
          <p className="mt-1.5 mb-5 flex-1 leading-relaxed">{word.meaningVi}</p>
          <div className="flex flex-wrap items-center justify-between gap-1.5 border-t pt-3">
            <button className="flex h-9 items-center gap-1 text-[13px] text-muted-foreground hover:text-brand" onClick={() => openLookup(word.hanzi)}>
              Chi tiết <ChevronRight size={14} />
            </button>
            {canSave && <SaveCard compact hanzi={word.hanzi} inSrs={!!word.srsCard} />}
          </div>
        </li>
      ))}
    </ul>
  );
}

function WritingPractice({ words }: { words: HskWord[] }) {
  const characters = Array.from(new Set(words.flatMap((word) => Array.from(word.hanzi)))).filter((c) => /\p{Script=Han}/u.test(c));
  const [index, setIndex] = useState(0);
  if (!characters.length) return <p>Chưa có chữ Hán để luyện viết.</p>;
  return (
    <div className="panel mx-auto max-w-2xl p-4 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-center gap-3">
        <button className="icon-button border" disabled={index === 0} onClick={() => setIndex(index - 1)} aria-label="Chữ trước"><ChevronLeft size={17} /></button>
        <select aria-label="Chọn chữ để viết" className="rounded-xl border bg-background px-3 py-2" value={index} onChange={(event) => setIndex(Number(event.target.value))}>
          {characters.map((c, i) => <option key={c} value={i}>{c} · {i + 1} / {characters.length}</option>)}
        </select>
        <button className="icon-button border" disabled={index === characters.length - 1} onClick={() => setIndex(index + 1)} aria-label="Chữ tiếp theo"><ChevronRight size={17} /></button>
      </div>
      <MiZiGeCanvas character={characters[index]} />
    </div>
  );
}

function Practice({ words }: { words: HskWord[] }) {
  const [mode, setMode] = useState("cards");
  return (
    <Tabs value={mode} onValueChange={setMode} className="gap-5">
      <TabsList aria-label="Chế độ luyện tập" className="mx-auto w-full max-w-md rounded-xl group-data-horizontal/tabs:h-11">
        <TabsTrigger value="cards" className="rounded-lg text-xs sm:text-sm">Thẻ SRS</TabsTrigger>
        <TabsTrigger value="write" className="rounded-lg text-xs sm:text-sm">Tập viết</TabsTrigger>
        <TabsTrigger value="type" className="rounded-lg text-xs sm:text-sm">Gõ Pinyin</TabsTrigger>
      </TabsList>
      <TabsContent value="cards"><FlashcardDeck words={words} scope="unit" active={mode === "cards"} /></TabsContent>
      <TabsContent value="write"><WritingPractice words={words} /></TabsContent>
      <TabsContent value="type"><PinyinPractice words={words} /></TabsContent>
    </Tabs>
  );
}

export function UnitTabs({ unit }: { unit: UnitDetail }) {
  const [tab, setTab] = useState(0);
  const userId = useStudyUserId();
  useEffect(() => {
    if (!userId) return;
    try { localStorage.setItem(lastUnitKey(userId), unit.slug); } catch { /* Dùng tiến độ SRS thay thế. */ }
  }, [unit.slug, userId]);
  return (
    <Tabs value={tab} onValueChange={setTab} className="gap-6">
      <TabsList variant="line" aria-label="Nội dung bài học" className="w-full justify-start border-b p-0 group-data-horizontal/tabs:h-12 sm:gap-4">
        {sections.map(({ label, icon: Icon }, i) => (
          <TabsTrigger key={label} value={i} className="min-w-0 rounded-none px-0 text-xs after:hidden min-[390px]:text-[13px] sm:flex-none sm:px-2 sm:text-sm lg:px-4">
            <Icon className="hidden sm:block" />{label}
            {tab === i && <motion.span layoutId="unit-tab" className="absolute inset-x-0 -bottom-0.5 h-0.5 bg-primary" transition={{ duration: 0.2 }} />}
          </TabsTrigger>
        ))}
      </TabsList>
      <motion.div key={`${userId ?? "guest"}:${tab}`} initial={{ opacity: 0.6, y: 3 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
        <TabsContent value={0}>
          {userId === null && <p className="mb-4 text-sm text-muted-foreground">
            <StudyLoginLink>Đăng nhập</StudyLoginLink> để lưu từ vào SRS và theo dõi tiến độ.
          </p>}
          <VocabularyGrid words={unit.vocabulary} canSave={!!userId} />
        </TabsContent>
        <TabsContent value={1}><Practice words={unit.vocabulary} /></TabsContent>
        <TabsContent value={2}><UnitGrammar grammar={unit.grammar} /></TabsContent>
        <TabsContent value={3}><UnitReading reading={unit.reading} /></TabsContent>
      </motion.div>
    </Tabs>
  );
}
