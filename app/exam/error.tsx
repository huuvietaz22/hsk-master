"use client";

export default function ExamError({ retry }: { retry: () => void }) {
  return <div className="panel space-y-4 p-8 text-center" role="alert">
    <p>Không tải được đề thi. Hãy kiểm tra kết nối rồi thử lại.</p>
    <button className="action" onClick={retry}>Thử lại</button>
  </div>;
}
