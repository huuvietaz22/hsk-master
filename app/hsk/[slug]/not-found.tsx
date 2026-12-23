import Link from "next/link";

export default function UnitNotFound() {
  return (
    <section className="panel space-y-4 p-8 text-center">
      <h1 className="section-title">Không tìm thấy bài học này</h1>
      <Link className="study-link" href="/hsk">Quay lại lộ trình HSK</Link>
    </section>
  );
}
