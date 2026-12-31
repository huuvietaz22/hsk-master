import { callAiJson } from "@/lib/ai";
import { z } from "zod";
import { evaluationInput, improvementSchema, reportSchema } from "@/components/interview/contract";
import { interviewInstructions, interviewRequest } from "../request";

export async function POST(request: Request) {
  return interviewRequest(request, evaluationInput, async (userId, input) => {
    const originals = input.history.filter((item) => item.role === "candidate").map((item) => item.content);
    const answers = new Set(originals);
    // Gắn câu gốc theo số thứ tự ngay trên máy chủ, không để AI chép lại hay tự viết câu thay thế.
    const indexed = improvementSchema.omit({ originalAnswer: true }).extend({
      answerIndex: z.int().min(1).max(originals.length),
    }).transform(({ answerIndex, ...correction }) => ({ ...correction, originalAnswer: originals[answerIndex - 1] }));
    const groundedReport = reportSchema.extend({
      improvements: z.array(indexed).min(2).max(4),
    }).pipe(reportSchema).refine((report) => {
      const { improvements, keyVocabulary, overallScore, verdict } = report;
      const sources = new Set(improvements.map((item) => item.originalAnswer));
      return sources.size === Math.min(answers.size, improvements.length)
        && new Set(improvements.map((item) => item.upgradedChinese)).size === improvements.length
        && new Set(keyVocabulary.map((item) => item.hanzi)).size === keyVocabulary.length
        && verdict === (overallScore >= 75 ? "PASS" : overallScore >= 60 ? "BORDERLINE" : "RETRY");
    });
    return callAiJson(userId, [
      { role: "system", content: `${interviewInstructions(input)}
Chấm phần ứng viên đã trả lời, kể cả khi kết thúc sớm. Đây là phản hồi luyện tiếng Trung, không phải quyết định tuyển dụng. Không chấm giọng nói, phát âm hoặc tốc độ vì chỉ có bản chữ. Chỉ dựa vào nội dung có thật. Không bịa kinh nghiệm hoặc thành tích khi sửa.
Cho điểm nguyên 0–100 về mạch lạc, từ vựng, ngữ pháp và mức sát câu hỏi. overallScore là điểm tổng, verdict: PASS từ 75, BORDERLINE từ 60 đến dưới 75, RETRY dưới 60. summaryVi nhận xét ngắn bằng tiếng Việt, nêu bước luyện tiếp theo.
Đưa 2–4 mục sửa khác nhau. Mỗi answerIndex là số thứ tự của câu trả lời candidate (chỉ đếm tin candidate, bắt đầu từ 1, tối đa ${originals.length}). Không trả trường originalAnswer. Dùng các câu trả lời khác nhau, chỉ lặp lại nguồn khi không đủ câu riêng biệt. Nếu chỉ có một câu, đưa hai cách cải thiện khác nhau cho câu đó. Bổ sung 4–6 từ/cụm từ không trùng nhau gắn với buổi phỏng vấn.
Cấu trúc (mảng minh họa một phần tử, cần đủ số lượng như trên):
{"overallScore":80,"verdict":"PASS","summaryVi":"...","scores":{"fluency":80,"vocabulary":80,"grammar":80,"relevance":80},"improvements":[{"answerIndex":1,"issueVi":"...","upgradedChinese":"...","upgradedPinyin":"...","upgradedVi":"..."}],"keyVocabulary":[{"hanzi":"...","pinyin":"...","meaningVi":"..."}]}` },
      { role: "user", content: JSON.stringify(input) },
    ], groundedReport);
  });
}
