export default function Loading() {
  return (
    <div role="status" className="space-y-6">
      <span className="sr-only">Đang tải nội dung…</span>
      <div className="shimmer h-10 w-48 max-w-full rounded-xl" />
      <div aria-hidden className="panel min-h-64 space-y-5 p-6">
        <div className="shimmer h-5 w-2/5 rounded-full" />
        <div className="h-4 w-3/4 rounded-full bg-muted" />
        <div className="h-4 w-2/3 rounded-full bg-muted" />
      </div>
    </div>
  );
}
