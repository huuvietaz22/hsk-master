# SPEC: HSK Master — Multi-User Chinese Learning Platform (HSK 1–6 & Office Chinese)

## 1. Product Goal & Scope
Xây dựng nền tảng web đa người dùng với nội dung học chung, tiến độ riêng theo tài khoản, phục vụ tự học tiếng Trung toàn diện 4 kỹ năng (**Nghe – Nói – Đọc – Viết**) gồm:
- Lộ trình chuẩn **HSK 1 đến HSK 6** (gắn nhãn song song cả **HSK 2.0** và **HSK 3.0**).
- Hệ thống **Phòng thi thử HSK** chấm tự động Nghe/Đọc và dùng AI chấm Viết + giải thích lỗi sai.
- Phân hệ **Tiếng Trung Văn Phòng (Business Chinese / BCT)** tập trung hội thoại thực tế, nhập vai (AI Roleplay) và chuẩn hóa văn phong công sở.
- Toàn bộ giao diện hiển thị bằng **Tiếng Việt**, nội dung học bằng **Tiếng Trung Giản thể (Simplified Chinese)**.

## 2. Tech Stack & Environment
- **Framework:** Next.js (App Router), TypeScript (strict), Tailwind CSS.
- **UI Primitives & Motion:** `shadcn/ui`, `lucide-react`, `framer-motion`.
- **Database:** PostgreSQL + Prisma 6 (`prisma-client-js`).
- **Authentication:** Auth.js v5, phiên JWT; email/mật khẩu với bcryptjs, Google OAuth tùy chọn. Middleware Edge chỉ kiểm tra nhanh JWT; phía máy chủ kiểm tra lại vai trò và trạng thái tài khoản trước khi cấp quyền.
- **Learning Engines:** `ts-fsrs` (Spaced Repetition), `hanzi-writer` (stroke order animation & quiz), `zod` (runtime schema validation).
- **AI Gateway:** `openai` Node SDK kết nối tới proxy cục bộ `9router`.
- **Data & Audio Pipeline:** Python scripts trong `/scripts` sử dụng `openai`, `pydantic`, `jieba`, `edge-tts`.

### Environment Variables (`.env`)
```env
DATABASE_URL="postgresql://USER:PASSWORD@POOL_HOST:6543/DB?pgbouncer=true&connection_limit=1"
DIRECT_URL="postgresql://USER:PASSWORD@DIRECT_HOST:5432/DB"
AUTH_SECRET=""
AUTH_GOOGLE_ID=""
AUTH_GOOGLE_SECRET=""
ADMIN_EMAIL=""
ADMIN_PASSWORD=""
AI_BASE_URL="http://localhost:20128/v1"
AI_API_KEY="sk-local-9router"
AI_MODEL="gpt-6.3-astra"
AI_TIMEOUT_MS="45000"
```

Dùng URL thực do nhà cung cấp PostgreSQL cấp (mã hóa URL phần mật khẩu, không giữ dấu ngoặc mẫu). Cả hai URL phải trỏ tới cùng database/schema; `DIRECT_URL` dành cho migration, không dùng transaction pooler. Đặt `AUTH_SECRET` ngẫu nhiên, ổn định và chỉ có ở máy chủ. Nếu dùng Google, đặt cả hai biến và cấu hình callback `/api/auth/callback/google`. Máy chủ Vercel không truy cập được `localhost` trên máy cá nhân; cấu hình `AI_BASE_URL` phù hợp nếu sử dụng AI.

**Khởi tạo:** Với database phát triển mới, chạy `npx prisma migrate dev --name init_postgres_multiuser` và `npx prisma generate`. Trên database triển khai, dùng `npx prisma migrate deploy` để áp dụng migration đã kiểm tra, không dùng `migrate dev` và không reset database. Chạy riêng `npx prisma db seed` với email quản trị và mật khẩu từ 8 ký tự, tối đa 72 byte. Seed gán quyền Admin và cập nhật mật khẩu cho email đó, không chạy tự động trong build. Không đưa biến mật khẩu Admin vào môi trường chạy ứng dụng nếu không cần seed.

**Truy cập:** Khách có thể xem `/`, `/hsk` và các bài học, `/toolbox`, `/login`, `/register`. Cần tài khoản đang hoạt động để lưu tiến độ, sao lưu, dùng AI, vào `/hsk/review`, `/exam`, `/office` và `/profile`. Chỉ Admin vào `/admin`. Khi chuyển từ SQLite, xuất bản sao v1 trước, nạp nội dung tương ứng vào PostgreSQL, rồi đăng nhập đúng tài khoản đích để khôi phục; migration không tự nhập dữ liệu cũ.

## 3. Core Learning & Technical Mechanics

### 3.1. Tone Colors & Ruby Display
- Mọi từ vựng và bài đọc hỗ trợ hiển thị Pinyin kèm màu thanh điệu chuẩn hóa (định nghĩa chi tiết trong `DESIGN.md`).
- Các công tắc điều khiển bài đọc kiểu Du Chinese (lưu tùy chọn vào `UserSettings`): Bật/tắt Pinyin, Bật/tắt dịch tiếng Việt từng câu, Bật/tắt màu thanh điệu, Tốc độ audio (`0.75x`, `1.0x`, `1.25x`).

### 3.2. Global Click-to-Lookup & Deterministic Word Segmentation
- Mọi từ Hán tự trong Bài đọc (`/hsk`) và Hội thoại (`/office`) đều bấm vào được để mở **Lookup Drawer** bên phải hiển thị: Hán tự lớn, Pinyin tô màu, badge HSK 2.0/3.0, Âm Hán Việt, Nghĩa tiếng Việt, Chiết tự bộ thủ, 2 câu ví dụ, nút nghe audio và nút `+ Lưu vào SRS`.
- **Quy tắc tách từ:** Không phó mặc cho AI tự tách mảng từ mà thiếu kiểm chứng. Dữ liệu sinh từ Python được tách chuẩn bằng `jieba` và kiểm tra ghép chuỗi khớp 100% văn bản gốc. Ở phía Web, nếu đoạn văn nào chưa có mảng `words` (ví dụ phản hồi chat AI Roleplay), sử dụng `Intl.Segmenter('zh-CN', { granularity: 'word' })` để tách từ theo thời gian thực.

### 3.3. Speaking Practice (Shadowing & Voice Roleplay)
- Tích hợp nút Micro dùng **Web Speech API** (`window.SpeechRecognition || window.webkitSpeechRecognition`, cấu hình `lang = 'zh-CN'`, `interimResults = true`).
- Ứng dụng tại 2 vị trí:
  1. **Shadowing (trong Bài đọc & Hội thoại văn phòng):** Nghe câu mẫu -> bấm mic đọc lại -> so khớp chuỗi nhận diện với Hán tự gốc (bỏ dấu câu), tô xanh chữ khớp và tô đỏ chữ sai/thiếu kèm điểm phần trăm.
  2. **Voice Roleplay (trong `/office`):** Cho phép nói trực tiếp tiếng Trung vào micro để chuyển thành văn bản gửi cho AI Roleplay.
- **Fallback:** Tự động kiểm tra trình duyệt hỗ trợ; nếu không hỗ trợ (ví dụ trình duyệt không bật Web Speech), ẩn nút mic hoặc hiển thị tooltip gợi ý dùng Chrome/Edge/Cốc Cốc, không làm crash UI.

### 3.4. Hybrid Audio Strategy (Pre-generated + On-Demand Cache)
- **Pre-generated (tĩnh trong `public/audio/`):** Toàn bộ từ vựng HSK 1–2, bài đọc phân cấp, đề thi Nghe và hội thoại văn phòng được sinh sẵn MP3 bằng `edge-tts` (giọng nữ `zh-CN-XiaoxiaoNeural`, giọng nam `zh-CN-YunxiNeural`).
- **On-Demand + Cache (`/api/audio`):** Endpoint `GET /api/audio?text=<hanzi>&voice=<female|male>` băm nội dung thành tên file SHA-256 (`public/audio/cache/<hash>.mp3`):
  1. Nếu file tồn tại -> trả về stream audio ngay.
  2. Nếu chưa tồn tại -> gọi CLI `edge-tts` (nếu có sẵn trong môi trường máy) để sinh 1 lần duy nhất, lưu vào `public/audio/cache/` rồi trả về.
  3. **Client Fallback:** Nếu `/api/audio` trả lỗi hoặc không có file, helper `playChineseAudio()` ở client tự động chuyển sang `window.speechSynthesis` (`lang = 'zh-CN'`).

### 3.5. 9Router AI Resilience Layer (`lib/ai.ts`)
- **Single Point of Entry:** 100% lệnh gọi LLM đi qua `lib/ai.ts` trên Server Route Handlers (`/api/ai/*`). Tuyệt đối không gọi API AI trực tiếp từ Client Component.
- **JSON Sanitizer & Zod Validation:** Viết hàm `extractCleanJson(rawText)` tự động gỡ bỏ markdown fences (` ```json ... ``` `) hoặc văn bản thừa trước khi `JSON.parse()`, sau đó parse qua Zod schema tương ứng.
- **Retry with Exponential Backoff:** Tự động thử lại tối đa **3 lần** (delay `1s -> 2s -> 4s`) khi gặp lỗi mạng, timeout, HTTP 429/5xx hoặc lỗi parse JSON.
- **Health Check:** Endpoint `GET /api/ai/health` ping nhanh `AI_BASE_URL/models` (timeout 3s) để cập nhật chấm trạng thái 9Router trên Topbar.

#### Required AI Endpoints
- `GET /api/ai/health`: Kiểm tra trạng thái 9Router & model cấu hình.
- `POST /api/ai/grade-writing`: Chấm bài viết HSK 3–6. Trả về JSON: `{ score, maxScore, corrections: [{ original, fixed, reasonVi }], overallFeedbackVi, upgradedVersionZh, upgradedVersionVi }`.
- `POST /api/ai/explain-mistake`: Giải thích sâu câu sai trong đề thi (vì sao đáp án đúng, bẫy ngữ pháp/từ vựng).
- `POST /api/ai/roleplay`: Hội thoại nhập vai công sở theo `roleplaySystemPrompt`. Trả về JSON: `{ replyZh, replyPinyin, replyVi, userFeedbackVi, betterPhraseZh, betterPhrasePinyin }`.
- `POST /api/ai/polish`: Chuyển câu văn nói tiếng Trung sang 3 mức văn phong công sở (`casualColleague`, `politeBoss`, `formalEmail`), mỗi mức gồm `{ zh, pinyin, vi, explanationVi }`.

## 4. Database Schema (`prisma/schema.prisma`)
Tách biệt rõ ràng giữa **Content Tables** (dữ liệu học, có thể cập nhật/upsert an toàn) và **User Progress Tables** (dữ liệu học tập cá nhân, tuyệt đối không bị ghi đè khi nạp dữ liệu mới).

### Content Tables
- `Vocabulary`: `id`, `hanzi` (`@unique`), `pinyin`, `toneNumbers` (vd `"ni3 hao3"`), `hanViet`, `meaningVi`, `hsk2Level` (`Int?`), `hsk3Level` (`Int?`), `partOfSpeech`, `radical`, `mnemonic`, `examplesJson` (JSON array `{ zh, py, vi, audioUrl? }`), `audioUrl` (`String?`).
- `Unit`: `id`, `slug` (`@unique`), `hskLevel` (`Int`), `orderIndex` (`Int`), `title`, `topic`, `vocabHanziJson` (array các chữ Hán để liên kết bền vững không phụ thuộc auto-increment ID), `grammarJson` (array `{ pattern, explanationVi, examples }`), `readingJson` (`{ title, audioUrl?, paragraphs: [{ zh, py, vi, words: [{ text, pinyin, toneNumbers }] }] }`).
- `MockExam`: `id`, `slug` (`@unique`), `hskLevel` (`Int`), `title`, `durationMinutes` (`Int`), `sectionsJson` (cấu trúc Listening / Reading / Writing gồm câu hỏi, audioUrl, đáp án, `explanationVi`).
- `OfficeScenario`: `id`, `slug` (`@unique`), `category` (`WeChat | Email | Meeting | Boss | Colleague | Negotiation`), `title`, `level` (`Int`), `dialogueJson` (array `{ speaker, voice, zh, py, vi, audioUrl?, words }`), `keyPhrasesJson`, `roleplaySystemPrompt`.

### Tài khoản và tiến độ cá nhân (Protected)
- Auth.js sử dụng `User`, `Account`, `Session`, `VerificationToken`. `User` có `passwordHash` tùy chọn, `role` (`USER`/`ADMIN`), `status` (`ACTIVE`/`BANNED`), hạn mức AI mặc định 15/ngày và các trường theo dõi sử dụng.
- Cả 5 bảng bên dưới có `userId` bắt buộc, FK tới `User` với `onDelete: Cascade`. Chỉ lấy `userId` từ phiên phía máy chủ; tệp sao lưu không chứa ID tài khoản hay ID nội bộ. `ExamAttempt` có chỉ mục `(userId, createdAt)`.
- `SrsCard`: `id`, `vocabId` (FK -> `Vocabulary`), `vocabHanzi` (duy nhất theo tài khoản như `vocabId`; chỉ mục `(userId, due)`), `due` (`DateTime`), `stability` (`Float`), `difficulty` (`Float`), `elapsedDays` (`Int`), `scheduledDays` (`Int`), `reps` (`Int`), `lapses` (`Int`), `state` (`Int`), `lastReview` (`DateTime?`).
- `ExamAttempt`: `id`, `examId` (FK -> `MockExam`), `examSlug`, `mode` (`full | listening | reading | writing`), `scoreTotal` (`Float`), `scoreBreakdownJson`, `userAnswersJson`, `aiFeedbackJson`, `createdAt`.
- `MistakeNote`: `id`, `sourceType` (`vocab | exam | office`), `refKey` (duy nhất theo tài khoản), `contentJson`, `noteVi`, `resolved` (`Boolean`, default `false`), `createdAt`.
- `StudyLog`: `id`, `dateKey` (duy nhất theo tài khoản, định dạng `"YYYY-MM-DD"`), `minutesStudied` (`Int`), `cardsReviewed` (`Int`), `unitsCompleted` (`Int`).
- `UserSettings`: `id` (`String @default(cuid())`), `userId` (`@unique`), `dailyGoalMinutes` (`Int @default(20)`), `targetHskLevel` (`Int @default(1)`), `showPinyin` (`Boolean @default(true)`), `showToneColors` (`Boolean @default(true)`), `showTranslation` (`Boolean @default(true)`), `theme` (`String @default("light")`).

## 5. User Progress Protection (Backup & Safe Import)
- **Export Backup (`GET /api/backup/export`):** Xuất 1 file JSON chứa toàn bộ `SrsCard` (map theo `vocabHanzi`), `ExamAttempt` (map theo `examSlug`), `MistakeNote`, `StudyLog`, `UserSettings` kèm timestamp và `schemaVersion`.
- **Import Backup (`POST /api/backup/import`):** Validate bằng Zod, thực hiện `upsert` vào các bảng tiến độ cá nhân mà không làm hỏng dữ liệu nội dung.
- **Content Import Script (`prisma/import-content.ts`):** Chỉ dùng `upsert` theo `hanzi` / `slug` cho 4 bảng Content; tuyệt đối không chạy `deleteMany` lên bảng tiến độ.

## 6. Navigation & Feature Map (5 Main Tabs)
1. **`/` — Dashboard:** Mục tiêu phút học hôm nay, số thẻ SRS đến hạn (nút ôn ngay), tiến độ phủ từ HSK 1–6, Heatmap 30 ngày từ `StudyLog`, và nút truy cập nhanh Backup/Restore dữ liệu cá nhân.
2. **`/hsk` — Lộ trình HSK 1–6:** Chọn cấp HSK 1–6 -> danh sách Unit -> Trang chi tiết Unit gồm 4 tab:
   - *Từ vựng:* Danh sách thẻ có màu thanh điệu, âm Hán Việt, audio, nút lưu SRS.
   - *Luyện tập:* 3 chế độ — Flashcard SRS (`ts-fsrs` + phím tắt `Space`, `1-4`), Tập viết `hanzi-writer` (ô Mễ Tự Cách), Mini-game gõ Pinyin (`ni3 hao3` hoặc không dấu).
   - *Ngữ pháp:* Công thức, giải thích tiếng Việt, ví dụ có audio.
   - *Bài đọc:* Đọc phân cấp kiểu Du Chinese, bấm từng từ tra Lookup Drawer, kèm nút Mic luyện Shadowing từng câu.
3. **`/exam` — Phòng thi HSK:** Chọn cấp HSK -> Chế độ Thi thật (đồng hồ đếm ngược, nộp bài mới chấm) hoặc Luyện kỹ năng. Tự động lưu câu sai vào `MistakeNote`. Chấm tự động Nghe/Đọc, gọi `/api/ai/grade-writing` cho phần Viết HSK 3–6 và `/api/ai/explain-mistake` khi xem lại bài.
4. **`/office` — Tiếng Trung Văn Phòng:** Lọc theo danh mục công sở. Trang chi tiết gồm:
   - *Hội thoại 3 nấc:* Đủ chữ + Pinyin -> Ẩn Pinyin -> Nghe mù, kèm Shadowing từng câu.
   - *AI Roleplay:* Khung chat mô phỏng tình huống thực tế (hỗ trợ gõ chữ và nói qua Micro).
   - *Office Polisher:* Tab/công cụ chuyển câu tiếng Trung văn nói sang 3 văn phong công sở (Thân mật / Lịch sự / Email) có nút Copy 1 chạm.
5. **`/toolbox` — Kho tra cứu & Sổ lỗi sai:** Bảng Pinyin tương tác (bấm nghe âm), tra cứu 214 bộ thủ, bảng lượng từ thông dụng, quản lý `MistakeNote` và mục **Cài đặt / Backup & Restore Tiến độ**.