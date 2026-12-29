import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight, ArrowUpRight, BookOpen, BriefcaseBusiness, ClipboardCheck, GraduationCap,
  Headphones, Languages, Layers3, MessagesSquare, PenLine,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { AcademyLogo } from "@/components/layout/AcademyLogo";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { MiniFlashcards } from "./MiniFlashcards";
import { ExamDemo, OfficeDemo, ScheduleDemo, ShadowingDemo, WritingDemo } from "./FeatureDemos";
import { Roadmap } from "./Roadmap";
import { VocabularyMarquee } from "./VocabularyMarquee";
import { sampleWords } from "./samples";

const format = new Intl.NumberFormat("vi-VN").format;

async function Inventory() {
  const totals = await Promise.all([
    prisma.vocabulary.count(), prisma.unit.count(), prisma.mockExam.count(), prisma.officeScenario.count(),
  ]).catch(() => null);
  if (!totals) return <p className="panel p-5 text-center text-sm text-muted-foreground">Chưa tải được số liệu kho học liệu. Bạn vẫn có thể học thử trên thẻ.</p>;
  const metrics = [
    { label: "Từ vựng", icon: Languages }, { label: "Bài đọc", icon: BookOpen },
    { label: "Đề thi thử", icon: ClipboardCheck }, { label: "Tình huống văn phòng", icon: BriefcaseBusiness },
  ];
  return (
    <dl aria-label="Học liệu hiện có" className="panel grid grid-cols-2 gap-y-5 py-5 lg:grid-cols-4">
      {metrics.map(({ label, icon: Icon }, i) => (
        <div key={label} className="flex min-w-0 items-center gap-2 px-3 odd:border-r sm:gap-4 sm:px-6 lg:border-r lg:last:border-0">
          <Icon aria-hidden size={24} className="hidden shrink-0 text-brand sm:block" />
          <div className="flex min-w-0 flex-col-reverse gap-1">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="text-2xl font-bold tracking-tight tabular-nums wrap-anywhere sm:text-3xl">{format(totals[i])}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

async function HeroDeck() {
  const rows = await prisma.vocabulary.findMany({
    where: { hanzi: { in: sampleWords.map(({ hanzi }) => hanzi) } },
    select: { hanzi: true, audioUrl: true },
  }).catch(() => []);
  return <MiniFlashcards audio={Object.fromEntries(rows.map(({ hanzi, audioUrl }) => [hanzi, audioUrl]))} />;
}

function Hero() {
  return (
    <section className="landing-hero relative isolate" aria-labelledby="hero-title">
      <div aria-hidden className="hero-aurora" />
      <div className="landing-container">
        <div className="grid min-w-0 items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.15fr_1fr] lg:gap-8">
          <div className="min-w-0 max-lg:mx-auto max-lg:max-w-2xl max-lg:text-center">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand/20 bg-primary-soft px-3.5 py-2 text-sm font-semibold text-brand">
              <GraduationCap size={18} aria-hidden /> Tiếng Trung cho người Việt
            </p>
            <ScrollReveal as="h1" id="hero-title" staggerChildren={0.06}
              className="text-[clamp(2.125rem,4.15vw,3.625rem)] leading-[1.22] font-bold tracking-[-.04em] text-balance">
              <span className="block">Chinh phục <span className="whitespace-nowrap text-brand">HSK 1–6.</span></span>{" "}
              <span className="block">Tự tin nơi công sở.</span>
            </ScrollReveal>
            <p className="mt-5 max-w-lg text-base leading-[1.65] text-pretty text-muted-foreground max-lg:mx-auto lg:text-[17px]">
              Ôn từ vựng bằng flashcard, luyện đề HSK và thực hành tiếng Trung văn phòng cùng AI.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 max-lg:justify-center">
              <Link href="/register" className="action btn-3d hero-cta max-sm:w-full">Tạo tài khoản miễn phí <ArrowRight size={18} aria-hidden /></Link>
              <a href="#lo-trinh" className="study-link min-h-11">Khám phá lộ trình <ArrowUpRight size={17} aria-hidden /></a>
            </div>
          </div>
          <div className="relative min-w-0 px-2 sm:px-6">
            <svg viewBox="0 0 112 32" aria-hidden className="absolute -top-7 right-10 h-6 w-24" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4">
              <path d="M4 12h15" stroke="var(--tone-1)" /><path d="M32 20 46 7" stroke="var(--tone-2)" />
              <path d="m60 12 7 11L78 5" stroke="var(--tone-3)" /><path d="M92 7l16 14" stroke="var(--tone-4)" />
            </svg>
            <Suspense fallback={<div className="shimmer mx-auto min-h-[398px] max-w-[27rem] rounded-3xl" role="status"><span className="sr-only">Đang tải thẻ học thử…</span></div>}>
              <HeroDeck />
            </Suspense>
          </div>
        </div>
        <Suspense fallback={<div className="panel shimmer h-44 lg:h-28" role="status"><span className="sr-only">Đang tải số liệu học liệu…</span></div>}>
          <Inventory />
        </Suspense>
      </div>
    </section>
  );
}

const features = [
  { title: "Flashcard FSRS", icon: Layers3, href: "/hsk/review", demo: ScheduleDemo, span: "lg:col-span-7", tint: "bg-primary-soft",
    description: "Bạn nhớ từ đến đâu? Thử chọn một mức để xem lịch ôn minh họa." },
  { title: "Tập viết Mễ Tự Cách", icon: PenLine, href: "/toolbox", demo: WritingDemo, span: "lg:col-span-5", tint: "bg-muted",
    description: "Quan sát từng nét chữ 木 trên ô có đường dẫn hướng." },
  { title: "Đọc Shadowing", icon: Headphones, href: "/hsk", demo: ShadowingDemo, span: "lg:col-span-4", tint: "bg-muted",
    description: "Nghe câu mẫu rồi đọc đuổi theo để bắt nhịp và luyện thanh điệu." },
  { title: "Phòng thi thử HSK", icon: ClipboardCheck, href: "/exam", demo: ExamDemo, span: "lg:col-span-4", tint: "bg-secondary-soft",
    description: "Thử một câu đọc hiểu. Khi thi, bạn có thể nhờ AI góp ý phần Viết." },
  { title: "Tiếng Trung văn phòng AI", icon: MessagesSquare, href: "/office", demo: OfficeDemo, span: "sm:col-span-2 lg:col-span-4", tint: "bg-primary-soft",
    description: "So sánh hai cách nhờ gửi tài liệu trước khi nhập vai cùng AI." },
];

function Features() {
  return (
    <section id="tinh-nang" aria-labelledby="features-title" className="landing-section border-y bg-card">
      <div className="landing-container py-12 sm:py-16">
        <p className="landing-kicker">Năm cách luyện tập</p>
        <h2 id="features-title" className="landing-heading mt-3">Từ nét chữ đến cuộc hội thoại</h2>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">Học thử ngay tại đây. Các ví dụ không lưu điểm và không dùng lượt AI.</p>
        <div className="mt-8 grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-12">
          {features.map(({ title, description, icon: Icon, href, demo: Demo, span, tint }) => (
            <article key={title} className={`panel flex min-w-0 flex-col gap-4 p-4 sm:p-5 ${span}`}>
              <div className="flex min-w-0 items-center gap-2">
                <Icon size={21} aria-hidden className="shrink-0 text-brand" />
                <h3 className="min-w-0 flex-1 text-lg leading-snug font-semibold tracking-tight">{title}</h3>
                <Link href={href} className="icon-button border text-brand hover:bg-primary-soft" aria-label={`Mở ${title}`}><ArrowUpRight size={18} aria-hidden /></Link>
              </div>
              <p className="text-base leading-relaxed text-muted-foreground">{description}</p>
              <div className={`flex min-h-48 min-w-0 flex-1 items-center justify-center rounded-2xl px-3 py-5 sm:px-4 ${tint}`}><Demo /></div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function LandingPage() {
  return (
    <>
      <main id="noi-dung" tabIndex={-1}>
        <Hero />
        <VocabularyMarquee />
        <Roadmap />
        <Features />
        <section className="landing-container py-12 sm:py-16">
          <div className="panel relative isolate flex flex-wrap items-center justify-between gap-6 overflow-hidden bg-primary-soft p-6 sm:p-10">
            <div className="practice-grid absolute inset-y-0 right-0 -z-10 w-1/2 opacity-60" aria-hidden />
            <div className="max-w-xl">
              <h2 className="landing-heading text-heading-accent">Hôm nay bạn học từ nào?</h2>
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">Tạo tài khoản để lưu từ mới, đặt mục tiêu và tiếp tục học vào ngày mai.</p>
            </div>
            <Link href="/register" className="action btn-3d hero-cta">Bắt đầu miễn phí <ArrowRight size={17} aria-hidden /></Link>
          </div>
        </section>
      </main>
      <footer className="border-t bg-card">
        <div className="landing-container flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-7">
          <Link href="/" aria-label="HSK Master · Trang chủ" className="flex min-h-11 items-center"><AcademyLogo /></Link>
          <nav aria-label="Liên kết cuối trang" className="flex flex-wrap gap-x-5 text-sm text-muted-foreground">
            {[["/hsk", "Lộ trình HSK"], ["/toolbox", "Tra cứu"], ["/login", "Đăng nhập"], ["/register", "Đăng ký"]].map(([href, label]) => (
              <Link key={href} href={href} className="inline-flex min-h-11 items-center hover:text-brand">{label}</Link>
            ))}
          </nav>
          <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} HSK Master</p>
        </div>
      </footer>
    </>
  );
}
