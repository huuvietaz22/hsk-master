"use client";

export default function HskError({ retry }: { retry: () => void }) {
  return (
    <section role="alert" className="panel space-y-4 p-8 text-center">
      <h2 className="section-title">Không tải được nội dung HSK.</h2>
      <button className="action" onClick={retry}>Thử lại</button>
    </section>
  );
}
