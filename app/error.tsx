"use client";

export default function PageError({ retry }: { retry: () => void }) {
  return (
    <section className="panel space-y-4 px-5 py-12 text-center" role="alert">
      <h2 className="section-title">Không tải được nội dung học tập</h2>
      <p className="text-sm text-muted-foreground">Hãy kiểm tra kết nối mạng và thử lại sau ít phút.</p>
      <button type="button" className="action" onClick={retry}>Thử lại</button>
    </section>
  );
}
