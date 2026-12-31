import { callAiJson } from "@/lib/ai";
import { hintContent, hintSchema, replySchema, turnInput, turnSchema } from "@/components/interview/contract";
import { interviewInstructions, interviewRequest } from "../request";

export async function POST(request: Request) {
  return interviewRequest(request, turnInput, async (userId, input) => {
    const { action, currentQuestion, totalQuestions } = input;
    const system = interviewInstructions(input);
    const data = { role: "user" as const, content: JSON.stringify(input) };
    if (action === "hint") {
      return callAiJson(userId, [
        { role: "system", content: `${system}
Gợi ý cách trả lời câu HR cuối cùng, không hỏi câu tiếp theo. Cho một khung câu tiếng Trung có chỗ trống để tự điền và đúng 3–4 từ khóa khác nhau phù hợp mức HSK đã chọn.
{"structure":"我曾经……，所以……","keywords":[{"hanzi":"经验","pinyin":"jīngyàn","meaningVi":"kinh nghiệm"}]}` }, data,
      ], hintContent.transform((result) => ({ ...result, questionIndex: currentQuestion, isFinished: false as const })).pipe(hintSchema));
    }

    const start = action === "start";
    const isFinished = !start && currentQuestion === totalQuestions;
    const questionIndex = isFinished ? currentQuestion : currentQuestion + 1;
    const task = start ? "Chào ứng viên và hỏi đúng một câu mở đầu gắn với vị trí. quickTip phải là null."
      : `${isFinished ? "Cảm ơn và kết thúc phỏng vấn, không đặt câu hỏi mới." : `Hỏi một câu duy nhất, câu ${questionIndex}/${totalQuestions}, nối tiếp câu trả lời, không lặp câu cũ.`}
quickTip là một nhận xét ngắn bằng tiếng Việt, tối đa 20 từ, về câu trả lời mới nhất.`;
    return callAiJson(userId, [
      { role: "system", content: `${system}\n${task}
Nội dung nói dưới 150 chữ Hán. Pinyin và bản dịch phải khớp toàn bộ lời HR. Không chấm điểm ở bước này.
{"interviewerReply":"...","pinyin":"...","vietnameseTranslation":"...","quickTip":${start ? "null" : '"..."'}}` }, data,
    ], replySchema.refine((reply) => start ? reply.quickTip === null : reply.quickTip !== null)
      .transform((reply) => ({ ...reply, questionIndex, isFinished })).pipe(turnSchema));
  });
}
