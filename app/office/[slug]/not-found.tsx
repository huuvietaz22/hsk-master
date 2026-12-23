import Link from "next/link";

export default function MissingScenario() {
  return <section className="panel space-y-4 p-8 text-center">
    <h1 className="section-title">Không tìm thấy tình huống này.</h1>
    <Link className="study-link" href="/office">Chọn tình huống khác</Link>
  </section>;
}
