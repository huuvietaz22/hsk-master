export function AuthSkeleton() {
  return (
    <main id="noi-dung" className="flex items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
      <div className="panel grid min-h-[32rem] w-full max-w-lg overflow-hidden lg:max-w-5xl lg:grid-cols-2" role="status">
        <span className="sr-only">Đang tải biểu mẫu…</span>
        <div aria-hidden className="space-y-6 self-center p-5 sm:p-8 lg:p-10 xl:p-12">
          <div className="shimmer h-10 w-1/2 rounded-xl" />
          <div className="h-5 w-3/4 rounded-xl bg-muted" />
          <div className="h-12 rounded-xl bg-muted" />
          <div className="h-12 rounded-xl bg-muted" />
          <div className="h-12 rounded-xl bg-primary-soft" />
        </div>
        <div aria-hidden className="hidden min-h-[36rem] bg-primary-soft lg:block" />
      </div>
    </main>
  );
}
