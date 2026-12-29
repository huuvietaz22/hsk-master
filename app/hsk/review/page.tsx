import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { DueReview } from "@/components/chinese/DueReview";
import { FocusSpace } from "@/components/chinese/FocusSpace";
import { requirePageUser } from "@/lib/auth-guard";

export const metadata = { title: "Ôn tập SRS" };

export default async function ReviewPage() {
  await requirePageUser("/hsk/review");
  return (
    <div className="mx-auto max-w-reading">
      <FocusSpace title="Ôn tập SRS" backLink={
        <Link href="/hsk" className="study-link min-h-11"><ChevronLeft size={16} /> Lộ trình HSK</Link>
      }>
        <DueReview />
      </FocusSpace>
    </div>
  );
}
