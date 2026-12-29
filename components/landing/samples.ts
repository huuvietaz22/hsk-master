// Mỗi thẻ chỉ dạy một nghĩa ngắn. Dùng đường dẫn phát âm trong kho nếu đã có tệp cho từ này.
export const sampleWords = [
  { hanzi: "学习", pinyin: "xué xí", toneNumbers: "xue2 xi2", meaningVi: "Học tập",
    example: "我学习汉语。", translation: "Tôi học tiếng Trung.", note: "学 là học, 习 là luyện tập." },
  { hanzi: "老师", pinyin: "lǎo shī", toneNumbers: "lao3 shi1", meaningVi: "Thầy, cô giáo",
    example: "老师，您好！", translation: "Em chào thầy cô!", note: "师 là thầy. 老 ở đây thể hiện sự kính trọng." },
  { hanzi: "工作", pinyin: "gōng zuò", toneNumbers: "gong1 zuo4", meaningVi: "Làm việc",
    example: "我在这里工作。", translation: "Tôi làm việc ở đây.", note: "工 gợi việc làm, 作 là làm hoặc tạo ra." },
  { hanzi: "汉语", pinyin: "Hàn yǔ", toneNumbers: "han4 yu3", meaningVi: "Tiếng Trung",
    example: "你会说汉语吗？", translation: "Bạn biết nói tiếng Trung không?", note: "汉 chỉ người Hán, 语 là ngôn ngữ." },
];

export const stages = [
  { title: "Chào hỏi và làm quen", topic: "Giới thiệu bản thân, hỏi tên và nói về những người thân quen.",
    word: "朋友", py: "péng you", tones: "peng2 you5", meaning: "bạn bè",
    zh: "他是我的朋友。", pinyin: "Tā shì wǒ de péngyou.", vi: "Anh ấy là bạn của tôi." },
  { title: "Giao tiếp hằng ngày", topic: "Hẹn giờ, hỏi đường và lên kế hoạch cho một chuyến đi.",
    word: "旅游", py: "lǚ yóu", tones: "lü3 you2", meaning: "du lịch",
    zh: "你想去哪儿旅游？", pinyin: "Nǐ xiǎng qù nǎr lǚyóu?", vi: "Bạn muốn đi du lịch ở đâu?" },
  { title: "Sắp xếp công việc", topic: "Xác nhận lịch họp, kể lại sự việc và giải thích một thay đổi.",
    word: "会议", py: "huì yì", tones: "hui4 yi4", meaning: "cuộc họp",
    zh: "请问，会议几点开始？", pinyin: "Qǐngwèn, huìyì jǐ diǎn kāishǐ?", vi: "Xin hỏi, cuộc họp bắt đầu lúc mấy giờ?" },
  { title: "Trao đổi quan điểm", topic: "So sánh các phương án và trình bày ý kiến trong một cuộc thảo luận.",
    word: "交流", py: "jiāo liú", tones: "jiao1 liu2", meaning: "trao đổi",
    zh: "我们可以交流一下经验。", pinyin: "Wǒmen kěyǐ jiāoliú yíxià jīngyàn.", vi: "Chúng ta có thể trao đổi kinh nghiệm một chút." },
  { title: "Đọc hiểu văn bản dài", topic: "Xác định ý chính và nhận ra chi tiết quan trọng trong văn bản công việc.",
    word: "合同", py: "hé tong", tones: "he2 tong5", meaning: "hợp đồng",
    zh: "签合同之前，请仔细阅读。", pinyin: "Qiān hétong zhīqián, qǐng zǐxì yuèdú.", vi: "Vui lòng đọc kỹ trước khi ký hợp đồng." },
  { title: "Lập luận và tổng hợp", topic: "Đọc nhiều góc nhìn, tóm tắt thông tin và bảo vệ một đề xuất.",
    word: "策略", py: "cè lüè", tones: "ce4 lüe4", meaning: "chiến lược",
    zh: "我们需要调整市场策略。", pinyin: "Wǒmen xūyào tiáozhěng shìchǎng cèlüè.", vi: "Chúng ta cần điều chỉnh chiến lược thị trường." },
];
