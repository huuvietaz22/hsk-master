export function TableSkeleton({ label, rows = 5 }: { label: string; rows?: number }) {
  return (
    <div role="status" className="divide-y">
      <span className="sr-only">{label}</span>
      <div className="hidden h-11 bg-muted md:block" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} aria-hidden className="grid grid-cols-2 items-center gap-4 p-4 md:grid-cols-[2fr_2fr_1fr_8rem]">
          <div className="col-span-2 space-y-2 md:col-span-1">
            <div className="shimmer h-5 w-2/3 rounded-md" />
            <div className="shimmer h-3 w-4/5 rounded-md" />
          </div>
          <div className="shimmer h-4 rounded-md" />
          <div className="shimmer h-4 rounded-md" />
          <div className="shimmer col-span-2 h-11 rounded-xl md:col-span-1" />
        </div>
      ))}
    </div>
  );
}

export function AdminSkeleton({ overview = false }: { overview?: boolean }) {
  return (
    <div className="space-y-5">
      <div className="shimmer h-10 w-72 max-w-full rounded-xl" />
      {overview ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {[1, 2, 3, 4, 5].map((key) => <div key={key} className="shimmer h-28 rounded-2xl first:col-span-2 sm:first:col-span-1" />)}
      </div> : <div className="shimmer h-40 rounded-2xl lg:h-24" />}
      <div className="panel overflow-hidden"><TableSkeleton label="Đang tải dữ liệu quản trị…" /></div>
    </div>
  );
}
