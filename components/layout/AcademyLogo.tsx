export function AcademyLogo({ compact = false, responsive = false, sidebar = false }: { compact?: boolean; responsive?: boolean; sidebar?: boolean }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap" aria-hidden="true">
      <svg viewBox="0 0 40 40" className="size-9 shrink-0" fill="none">
        <rect width="40" height="40" rx="12" fill="var(--primary)" />
        <path d="M6.5 12.5c5 0 8.8 1 12 3.6v15c-3.4-2.5-7-3.7-12-3.7z" fill="var(--on-primary)" />
        <path d="M33.5 12.5c-5 0-8.8 1-12 3.6v15c3.4-2.5 7-3.7 12-3.7z" fill="var(--on-primary)" fillOpacity=".82" />
        <path d="m20 4 1.8 4.1L26 10l-4.2 1.7L20 16l-1.8-4.3L14 10l4.2-1.9z" fill="var(--medal-gold)" />
        <path d="M25 20.4c1.7-1.1 3.3-1.6 5.2-1.9m-5.2 6c1.7-1.1 3.3-1.6 5.2-1.9" stroke="var(--primary)" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
      {!compact && <span className={`text-[17px] font-bold tracking-tight sm:text-lg ${responsive ? "max-[350px]:hidden" : sidebar ? "wide-only" : ""}`}>HSK<span className={responsive ? "text-brand max-[420px]:hidden" : "text-brand"}> Master</span></span>}
    </span>
  );
}
