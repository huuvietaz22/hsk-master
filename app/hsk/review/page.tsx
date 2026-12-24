import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { DueReview } from "@/components/chinese/DueReview";
import { requirePageUser } from "@/lib/auth-guard";

export const metadata = { title: "Ôn tập SRS" };

export default async function ReviewPage() {
  await requirePageUser("/hsk/review");
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/hsk" className="study-link"><ChevronLeft size={16} /> Lộ trình HSK</Link>
      <h1 className="page-title mt-4 mb-6">Ôn tập SRS</h1>
      <DueReview />
    </div>
  );
}
