import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowDown, ArrowRight, ArrowUpRight, BookOpen, BookOpenCheck, BriefcaseBusiness,
  ClipboardCheck, GraduationCap, Languages, Layers3, MessagesSquare, PenLine, Sparkles,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { AcademyLogo } from "@/components/layout/AcademyLogo";
import { AcademyIllustration } from "./AcademyIllustration";
import { MiniFlashcards } from "./MiniFlashcards";

const format = new Intl.NumberFormat("vi-VN").format;
const features = [
  { icon: Layers3, title: "Ôn từ đúng lúc", href: "/hsk/review", tone: "bg-primary-soft text-brand",
    description: "Đánh giá từng thẻ từ. Thuật toán FSRS dùng mức độ ghi nhớ của bạn để lên lịch ôn lần sau." },
  { icon: PenLine, title: "Viết đúng nét, nói rõ câu", href: "/hsk", tone: "bg-[var(--mint-soft)] text-success",
    description: "Tập viết chữ Hán theo thứ tự nét. Nghe câu mẫu rồi đọc đuổi theo để luyện nhịp và phát âm." },
  { icon: ClipboardCheck, title: "Thi thử có bấm giờ", href: "/exam", tone: "bg-secondary-soft text-warning",
    description: "Làm trọn đề hoặc luyện từng kỹ năng. Nhận góp ý từ AI cho phần Viết và xem giải thích câu sai." },
  { icon: MessagesSquare, title: "Nhập vai cùng AI", href: "/office", tone: "bg-primary-soft text-brand",
    description: "Tập trả lời tin nhắn, phát biểu trong cuộc họp và viết email tiếng Trung phù hợp với người nhận." },
];
const stages = [
  ["Làm quen", "Chào hỏi, số đếm"], ["Giao tiếp", "Mua sắm, hỏi đường"], ["Tự tin trò chuyện", "Kể chuyện hằng ngày"],
  ["Diễn đạt ý kiến", "Thảo luận, so sánh"], ["Đọc chuyên sâu", "Tin tức, bài luận"], ["Vận dụng linh hoạt", "Tóm tắt, lập luận"],
];

async function Inventory() {
  const totals = await Promise.all([
    prisma.vocabulary.count(), prisma.unit.count(), prisma.mockExam.count(), prisma.officeScenario.count(),
  ]).catch(() => null);
  if (!totals) return <p className="panel p-6 text-center text-sm text-muted-foreground">Chưa tải được số liệu kho học liệu. Vui lòng thử lại sau.</p>;
  const metrics = [
    { label: "Từ vựng", icon: Languages }, { label: "Bài đọc", icon: BookOpen },
    { label: "Đề thi thử", icon: ClipboardCheck }, { label: "Tình huống văn phòng", icon: BriefcaseBusiness },
  ];
  return (
    <dl aria-label="Học liệu hiện có" className="panel grid grid-cols-2 overflow-hidden py-2 sm:py-5 lg:grid-cols-4">
      {metrics.map(({ label, icon: Icon }, i) => (
        <div key={label} className="grid min-w-0 grid-cols-[auto_1fr] items-center gap-x-3 px-4 py-3 odd:border-r sm:px-8 lg:border-r lg:last:border-0">
          <dt className="col-span-2 row-start-2 text-xs leading-relaxed text-muted-foreground sm:col-span-1 sm:col-start-2 sm:text-sm">
            {label}
          </dt>
          <dd className="col-span-2 col-start-1 row-start-1 flex items-center gap-2.5 text-2xl font-bold tracking-tight tabular-nums sm:contents">
            <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-primary-soft text-brand sm:row-span-2 sm:row-start-1 sm:size-12"><Icon aria-hidden size={21} /></span>
            <span className="min-w-0 wrap-anywhere sm:col-start-2 sm:row-start-1 sm:text-[28px]">{format(totals[i])}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

async function Trial() {
  const words = await prisma.vocabulary.findMany({
    where: { OR: [{ hsk2Level: 1 }, { hsk3Level: 1 }] },
    orderBy: { id: "asc" }, take: 6,
    select: { hanzi: true, pinyin: true, toneNumbers: true, meaningVi: true, radical: true, mnemonic: true, audioUrl: true },
  }).catch(() => null);
  if (!words?.length) return (
    <div className="panel space-y-4 p-8 text-center text-sm text-muted-foreground">
      <BookOpen size={32} aria-hidden className="mx-auto text-brand" />
      <p>{words ? "Chưa có từ vựng HSK 1 để học thử." : "Chưa tải được thẻ học thử. Vui lòng thử lại sau."}</p>
      <Link href="/hsk?level=1" className="study-link">Xem bài học HSK 1 <ArrowRight size={16} /></Link>
    </div>
  );
  return <MiniFlashcards words={words} />;
}

function Hero() {
  return (
    <section className="landing-hero border-b" aria-labelledby="hero-title">
      <div className="landing-container pb-10 sm:pb-14">
        <div className="grid items-center gap-5 pt-12 pb-9 sm:pt-16 lg:grid-cols-[1.13fr_1fr] lg:gap-8 lg:py-16 xl:py-20">
          <div className="min-w-0 max-lg:mx-auto max-lg:max-w-2xl max-lg:text-center">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand/15 bg-primary-soft px-3.5 py-2 text-xs font-semibold text-brand sm:text-sm">
              <GraduationCap size={18} aria-hidden /> Học tiếng Trung cho người Việt
            </p>
            <h1 id="hero-title" className="text-[clamp(2rem,5.1vw,4.25rem)] leading-[1.17] font-bold tracking-[-.045em] text-balance">
              Chinh phục <span className="whitespace-nowrap text-brand">HSK 1–6.</span><br />Tự tin nơi công sở.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-pretty text-muted-foreground max-lg:mx-auto sm:text-lg sm:leading-8">
              Học từ mới với lịch ôn SRS, luyện đề HSK và thực hành tiếng Trung văn phòng cùng AI. Bắt đầu từ một chữ Hán, tiến tới cả cuộc hội thoại.
            </p>
            <div className="mt-8 flex flex-wrap gap-3 max-lg:justify-center">
              <Link href="/register" className="action min-h-12 max-sm:w-full">Tạo tài khoản miễn phí <ArrowRight size={18} aria-hidden /></Link>
              <Link href="/hsk" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-input bg-card px-5 text-sm font-semibold transition-colors hover:border-brand hover:text-brand max-sm:w-full">
                <BookOpenCheck size={18} aria-hidden /> Khám phá lộ trình HSK
              </Link>
            </div>
            <a href="#hoc-thu" className="study-link mt-5 min-h-9"><ArrowDown size={16} aria-hidden /> Học thử không cần đăng nhập</a>
          </div>
          <div className="mx-auto w-full max-w-[32rem] max-sm:max-w-[22rem] lg:max-w-none"><AcademyIllustration /></div>
        </div>
        <Suspense fallback={<div className="panel ai-shimmer h-40 lg:h-28" role="status"><span className="sr-only">Đang tải số liệu học liệu…</span></div>}>
          <Inventory />
        </Suspense>
      </div>
    </section>
  );
}

function TrialSection() {
  return (
    <section id="hoc-thu" className="landing-section landing-container grid items-center gap-10 py-16 sm:py-24 lg:grid-cols-[.9fr_1.1fr] lg:gap-16" aria-labelledby="trial-title">
      <div className="max-w-lg max-lg:mx-auto">
        <p className="landing-kicker">Học thử · HSK 1</p>
        <h2 id="trial-title" className="landing-heading mt-3">Bạn nhớ nghĩa của chữ này không?</h2>
        <p className="mt-4 leading-7 text-muted-foreground">Thử đoán trước khi lật thẻ. Sau đó nghe lại và đọc thành tiếng để nhớ cả mặt chữ lẫn cách phát âm.</p>
        <ol className="mt-6 space-y-3 text-sm font-medium">
          {["Bấm vào thẻ để xem Pinyin, nghĩa và chiết tự.", "Bấm loa để nghe phát âm.", "Chuyển thẻ bằng mũi tên trái và phải."].map((step, index) => (
            <li key={step} className="flex items-center gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-bold text-brand">{index + 1}</span>{step}</li>
          ))}
        </ol>
      </div>
      <div className="min-w-0 px-1 sm:px-5">
        <Suspense fallback={<div className="panel ai-shimmer h-96" role="status"><span className="sr-only">Đang tải thẻ…</span></div>}><Trial /></Suspense>
      </div>
    </section>
  );
}

function Features() {
  return (
    <section id="tinh-nang" aria-labelledby="features-title" className="landing-section border-y bg-card">
      <div className="landing-container py-16 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="landing-kicker">Tính năng</p>
          <h2 id="features-title" className="landing-heading mt-3">Từ luyện chữ đến luyện thi</h2>
          <p className="mt-4 text-muted-foreground">Bốn cách thực hành xuyên suốt lộ trình HSK 1–6.</p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ title, description, icon: Icon, tone, href }) => (
            <Link key={href} href={href} className="panel group flex flex-col items-start gap-3 bg-background p-5 transition-colors hover:border-brand/50 sm:p-6">
              <div className="mb-2 flex w-full items-start justify-between">
                <span className={`grid size-12 place-items-center rounded-2xl ${tone}`}><Icon size={24} aria-hidden /></span>
                <ArrowUpRight size={18} className="text-muted-foreground group-hover:text-brand" aria-hidden />
              </div>
              <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
              <p className="text-sm leading-6 text-muted-foreground">{description}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function Roadmap() {
  return (
    <section id="lo-trinh" aria-labelledby="roadmap-title" className="landing-section landing-container py-16 sm:py-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="landing-kicker">Lộ trình HSK</p>
          <h2 id="roadmap-title" className="landing-heading mt-3">Chọn chặng học của bạn</h2>
        </div>
        <Link href="/hsk" className="study-link min-h-10">Xem toàn bộ lộ trình <ArrowRight size={16} aria-hidden /></Link>
      </div>
      <ol className="relative mt-9 grid gap-2 before:absolute before:top-7 before:bottom-7 before:left-[1.375rem] before:border-l-2 before:border-dashed before:border-brand/30 lg:grid-cols-6 lg:gap-3 lg:before:top-[1.375rem] lg:before:right-[8%] lg:before:bottom-auto lg:before:left-[8%] lg:before:border-t-2 lg:before:border-l-0">
        {stages.map(([title, topic], i) => (
          <li className="relative min-w-0" key={title}>
            <Link href={`/hsk?level=${i + 1}`} className="group flex items-center gap-4 rounded-2xl lg:h-full lg:flex-col">
              <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-brand/40 bg-card font-mono text-sm font-semibold text-brand ring-4 ring-background transition-colors group-hover:bg-primary group-hover:text-primary-foreground">0{i + 1}</span>
              <div className="panel flex w-full flex-1 flex-col gap-1 p-4 transition-colors group-hover:border-brand/60">
                <div className="mb-1 flex items-center justify-between gap-1 text-sm font-bold text-brand">HSK {i + 1}<ArrowUpRight aria-hidden size={16} /></div>
                <h3 className="text-sm leading-relaxed font-semibold">{title}</h3>
                <p className="text-[13px] leading-relaxed text-muted-foreground">{topic}</p>
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function LandingPage() {
  return (
    <>
      <main id="noi-dung">
        <Hero />
        <TrialSection />
        <Features />
        <Roadmap />
        <section className="landing-container pb-16 sm:pb-20">
          <div className="relative isolate overflow-hidden rounded-2xl bg-indigo-700 px-5 py-12 text-center text-white sm:p-16">
            <div className="practice-grid absolute inset-0 -z-10 opacity-20" aria-hidden />
            <span lang="zh-CN" aria-hidden className="absolute -bottom-10 -left-4 -z-10 rotate-[-12deg] text-[14rem] leading-none font-bold text-white/10">学</span>
            <span lang="zh-CN" aria-hidden className="absolute -top-12 -right-2 -z-10 rotate-12 text-[14rem] leading-none font-bold text-white/10">习</span>
            <Sparkles aria-hidden className="mx-auto mb-5 text-amber-300" size={30} />
            <h2 className="landing-heading">Bắt đầu với bài học đầu tiên</h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-indigo-100 sm:text-base">Lưu từ bạn muốn nhớ, đặt mục tiêu học mỗi ngày và theo dõi tiến độ của riêng bạn.</p>
            <Link href="/register" className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 text-sm font-semibold text-indigo-700 hover:bg-indigo-50">Bắt đầu miễn phí <ArrowRight size={17} aria-hidden /></Link>
          </div>
        </section>
      </main>
      <footer className="border-t bg-card">
        <div className="landing-container flex flex-wrap items-center justify-between gap-6 py-8">
          <Link href="/" aria-label="HSK Master · Trang chủ" className="flex"><AcademyLogo /></Link>
          <nav aria-label="Liên kết cuối trang" className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted-foreground">
            <Link href="/hsk" className="hover:text-brand">Lộ trình HSK</Link><Link href="/toolbox" className="hover:text-brand">Tra cứu</Link>
            <Link href="/login" className="hover:text-brand">Đăng nhập</Link><Link href="/register" className="hover:text-brand">Đăng ký</Link>
          </nav>
          <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} HSK Master</p>
        </div>
      </footer>
    </>
  );
}
