import { requirePageUser } from "@/lib/auth-guard";
import { InterviewRoom } from "@/components/interview/InterviewRoom";

export const metadata = { title: "Phỏng vấn AI bằng tiếng Trung" };

export default async function InterviewPage() {
  const user = await requirePageUser("/interview");
  return <InterviewRoom key={user.id} accountId={user.id} />;
}
