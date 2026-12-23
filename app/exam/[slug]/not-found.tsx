import Link from "next/link";

export default function PaperNotFound() {
  return (
    <section className="panel space-y-4 p-8 text-center">
      <h1 className="section-title">Không tìm thấy đề thi hoặc kỹ năng này.</h1>
      <Link className="study-link" href="/exam">Chọn đề khác</Link>
    </section>
  );
}
