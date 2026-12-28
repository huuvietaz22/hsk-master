# HSK Master · Nét & Nhịp

**Design System Master · v1.0 đề xuất · 28/12/2026 · Chờ duyệt**  
Sản phẩm: học tiếng Trung giản thể cho người Việt, từ HSK 1–6 đến giao tiếp công sở cùng AI.  
Nền tảng: Next.js App Router, Tailwind CSS v4, Framer Motion. Đây là đặc tả, không phải mô tả các tính năng đã triển khai.

**Quy tắc sử dụng:** trước khi thiết kế một trang, kiểm tra `pages/<tên-trang>.md` cùng thư mục. Quy tắc riêng chỉ thay thế phần được ghi rõ; các phần còn lại dùng MASTER này. Không hạ chuẩn tương phản, bàn phím hoặc giảm chuyển động bằng ngoại lệ của từng trang.

## 1. Ý tưởng chủ đạo

**Chữ Hán là tâm điểm. Chuyển động cho biết điều gì vừa thay đổi.** Khi người học dừng để đọc, giao diện cũng dừng.

| Ngữ cảnh | Người học cần làm gì? | Quyết định giao diện |
|---|---|---|
| Khám phá | Hiểu phương pháp trước khi đăng ký | Cho lật và nghe một thẻ thật ngay sau phần giới thiệu. Một nút chính, một liên kết xem lộ trình. |
| Vào buổi học | Biết việc tiếp theo trong một lần nhìn | Đưa số thẻ đến hạn và nút **Ôn ngay** lên đầu. Nếu không có thẻ, thay bằng **Tiếp tục bài học**. |
| Đọc, viết, thi | Tập trung vào câu đang học | Một cột đọc, nền tĩnh, thanh công cụ nhỏ. Không chạy chữ, đếm XP hay nghiêng mặt bài thi. |
| Luyện công sở | Đọc và sửa lời nói một cách tự nhiên | Hội thoại trước, gợi ý AI thu gọn dưới câu. Có bản gốc và bản đề xuất, không tự ghi đè. |
| Hoàn thành | Thấy rõ kết quả và bước tiếp theo | Phản hồi ngay tại thao tác, một lần cho mỗi kết quả đã lưu. Có thể xem lại lỗi hoặc tiếp tục học. |

**Phong cách:** khối màu rõ ràng (*Vibrant & Block-based*) ở trang khám phá và tổng quan; độ nổi nhẹ (*Claymorphism*) dành cho nút học, flashcard và huy hiệu. Trang đọc, phòng thi và CMS dùng mặt phẳng ít bóng. Dấu hiệu nhận diện là **đường thanh điệu** ngang, lên, võng, xuống: dùng làm nét nhấn nhỏ ở thẻ mẫu hoặc trạng thái âm thanh, không trải dưới đoạn văn.

## 2. Bảng màu theo chức năng

Dùng tên ngữ nghĩa cho Tailwind, ví dụ `bg-card`, `text-foreground`, `text-brand`. Một vai trò có hai giá trị theo giao diện. Không ghi trực tiếp mã màu vào từng trang.

| Vai trò | Sáng | Tối | Cách dùng |
|---|---|---|---|
| `background` | `#F8FAFC` | `#0B1120` | Nền trang, tránh trắng hoặc đen tuyệt đối trên diện rộng |
| `card` | `#FFFFFF` | `#111827` | Thẻ, nội dung đọc, hộp thoại; ưu tiên nền đặc |
| `primary-soft` | `#EEF2FF` | `#1E254A` | Vùng đang chọn, thẻ gợi ý, hàng của tôi |
| `foreground` | `#0F172A` | `#F8FAFC` | Văn bản chính và chữ Hán |
| `muted-foreground` | `#475569` | `#A8B5C9` | Pinyin không tô thanh, mô tả, chú thích |
| `heading-accent` | `#312E81` | `#E0E7FF` | Nhấn một cụm trong tiêu đề |
| `brand` / `focus` | `#4F46E5` | `#A5B4FC` | Indigo cho liên kết, lựa chọn, vòng focus |
| `brand-decoration` | `#818CF8` | `#818CF8` | Minh họa, không dùng làm chữ nhỏ trên nền sáng |
| `cta` → `cta-hover` | `#22C55E` → `#16A34A` | `#4ADE80` → `#22C55E` | Hành động học chính, tối đa một nút nổi bật trong mỗi vùng quyết định |
| `on-cta` | `#0F172A` | `#0F172A` | Chữ và icon trên nút xanh lá, kể cả khi hover |
| `progress` / `track` | `#15803D` / `#E2E8F0` | `#4ADE80` / `#25344B` | Phần hoàn thành / rãnh thanh tiến độ |
| `success-text` | `#047857` | `#6EE7B7` | Đã lưu, hoàn thành; có nhãn hoặc dấu kiểm |
| `warning-text` | `#92400E` | `#FCD34D` | Chuỗi ngày, thời gian sắp hết; kèm nội dung cụ thể |
| `danger-text` | `#BE123C` | `#FDA4AF` | Lỗi và thao tác nguy hiểm; kèm lý do, cách khắc phục |
| `border` | `#E2E8F0` | `#29364B` | Phân cách trang trí, không là tín hiệu duy nhất |
| `control-border` | `#64748B` | `#8293AA` | Ranh giới trường nhập cần nhận biết |

**Kiểm tra số học WCAG trên màu đặc:** chữ chính trên thẻ đạt 17,85:1 sáng và 16,96:1 tối. Chữ nút chính đạt 7,83:1 và 10,25:1; khi hover thấp nhất 5,42:1. Chữ trắng trên xanh `#22C55E` chỉ đạt 2,28:1, vì vậy không dùng. Thanh tiến độ so với rãnh đạt 4,07:1 và 7,21:1. Khi triển khai phải đo lại sau phối nền, đặc biệt với gradient, trạng thái chọn và lớp phủ.

### Thanh điệu là dữ liệu học, không phải màu đúng/sai

| Thanh | Mẫu hiển thị | Đường nét | Sáng | Tối |
|---|---|---|---|---|
| 1 · ngang | 妈 · mā · ma1 | Ngang | `#BE123C` | `#FDA4AF` |
| 2 · lên | 麻 · má · ma2 | Đi lên | `#AD4E08` | `#FBBF24` |
| 3 · võng | 马 · mǎ · ma3 | Xuống rồi lên | `#047857` | `#34D399` |
| 4 · xuống | 骂 · mà · ma4 | Đi xuống | `#1D4ED8` | `#60A5FA` |
| Nhẹ | 吗 · ma · ma5 | Trung tính | `#475569` | `#A8B5C9` |

Mức tương phản thấp nhất của năm màu trên ba nền `background`, `card`, `primary-soft`: **4,85:1 sáng, 5,82:1 tối**. Mặc định chỉ tô từng âm tiết Pinyin; chữ Hán giữ màu mực chính. Cho phép tắt màu, ẩn Pinyin và ẩn bản dịch độc lập. Khi sửa phát âm, thêm nhãn **Đúng thanh** hoặc **Cần nghe lại**, không đổi màu thanh gốc để báo lỗi.

## 3. Typography song ngữ

**Cặp chính: Be Vietnam Pro + Noto Sans SC.** Dùng Noto Serif SC có chọn lọc ở mặt chữ lớn. Không dùng font trang trí trẻ em cho phần giải thích, hội thoại hoặc đề thi.

| Vai trò | Họ chữ, độ đậm | Cỡ mobile → desktop | Giãn dòng |
|---|---|---|---|
| Tiêu đề mở đầu | Be Vietnam Pro 700 | 34 → 60 px | 1,20–1,25 |
| Tên trang / tên khối | Be Vietnam Pro 700 / 600 | 26 → 32 / 18 → 22 px | 1,3–1,4 |
| Nội dung Việt, câu trả lời AI | Be Vietnam Pro 400 / 500 | 16 → 17 px | 1,65 |
| Nút, điều hướng, trường nhập | Be Vietnam Pro 500 / 600 | 16 px cho ô nhập; 14–16 px cho nhãn | 1,5 |
| Câu đọc, câu thoại giản thể | Noto Sans SC 400 / 500 | 20 → 24 px | 1,7; 2,4–2,8 khi có ruby |
| Mặt trước flashcard | Noto Serif SC 600 | 64 → 96 px | 1,2; giảm cỡ cho cụm dài, không cắt nét |
| Pinyin | Be Vietnam Pro 500, dự phòng Noto Sans | 14 → 16 px ở ruby; 20–24 px trên thẻ | 1,5 trở lên |
| XP, thời gian, điểm | Số cùng chiều rộng, JetBrains Mono nếu đã có | 14–16 px; điểm chính 28–40 px | 1,3 |

- Cột tiếng Việt tối đa 65–75 ký tự; câu Hán khoảng 24–32 chữ mỗi dòng trên desktop, thu theo màn hình nhỏ. Không ép canh đều. Đặt bản dịch ngay dưới câu tương ứng.
- Đánh dấu ngôn ngữ `vi`, `zh-Hans` hoặc `zh-CN`, `zh-Latn` đúng nội dung. Pinyin nằm trên từ bằng `ruby`/`rt`; không dồn chữ bằng tracking âm. Không cắt dấu khi tăng cỡ chữ 200%.
- Mẫu nghiệm thu: **“Ngữ pháp, kỹ năng viết và hội thoại công sở”**, **“请问，会议几点开始？”**, **“Qǐngwèn, huìyì jǐ diǎn kāishǐ?”** và **“nǚ · lǜ · lüè · yuǎn”**. Thử cả dấu tổ hợp và ký tự dựng sẵn.
- Dùng `next/font` ở layout gốc, ưu tiên bộ ký tự tiếng Việt; không preload toàn bộ CJK. Dự phòng `PingFang SC`, `Microsoft YaHei`, sans-serif; chỉ tải serif ở nơi thực sự cần.

## 4. Bố cục và thành phần

**Khoảng cách:** 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 px. Khoảng cách giữa khối lớn trên landing 48–64 px, giữa thẻ 16–24 px. Bo góc 12 px cho nút và ô nhập, 16 px cho thẻ, 20–24 px cho flashcard, dạng viên thuốc cho trạng thái. Bóng nhẹ `0 4px 16px -8px rgb(15 23 42 / 16%)`; dark mode ưu tiên viền và chênh bề mặt hơn bóng dày.

| Khung nhìn | Bố cục đề xuất |
|---|---|
| 375 px | Một cột chính, lề 16 px, điều hướng dưới có safe area. Bộ lọc xuống dòng, không ép cuộn ngang toàn trang. |
| 768 px | Lề 24 px, hai cột khi đủ không gian; thanh bên thu gọn 72 px. |
| 1024 px | Lưới 12 cột, bảng điều khiển chia 8/4; thanh bên có thể mở rộng đến 224 px. |
| 1440 px | Khung nội dung tối đa 1.152 px; cột đọc riêng 680 px. Không kéo dòng văn bản rộng theo màn hình. |

**Lớp giao diện:** nội dung 0, thanh công cụ 10, header/navigation 20, thanh audio 30, popover 40, modal và backdrop 50, thông báo 60. Header nổi cách mép 16 px khi đủ chỗ. Thanh âm thanh nằm trên điều hướng đáy, có khoảng đệm tương ứng. Không để bàn phím ảo che ô nhập hoặc nút gửi.

| Thành phần | Hành vi phải có |
|---|---|
| Nút chính | Nền `cta`, chữ `on-cta`, cao 48 px. Nút phụ nền thẻ, chữ `brand`. Diện tích chạm tối thiểu 44 × 44 px. Khi gửi: giữ chiều rộng, khóa gửi lặp, hiện nhãn hành động đang chạy. |
| Thẻ và điều hướng | Chỉ thẻ bấm được mới có con trỏ và hiệu ứng nổi. Mục đang chọn có nền, nhãn đậm và `aria-current`. Không phụ thuộc hover. |
| Flashcard | Mặt trước là chữ Hán và nút nghe độc lập. Mặt sau lần lượt là Pinyin, nghĩa ngắn, ví dụ, chiết tự. Chạm hoặc Enter/Space để lật; phím 1–4 chỉ chấm khi đã lật, không có modal và không đang nhập liệu. |
| Nghe và nói | Nút nghe, dừng, tốc độ và phát lại có tên truy cập được. Phân biệt đang tải, đang phát, tạm dừng, lỗi. Không tự phát. Có văn bản thay thế khi luyện; phòng thi không làm lộ đáp án trước khi nộp. |
| Tiến độ | Một thanh ngang cho mỗi mục tiêu, luôn có nhãn số như “18/30 từ · 60%” (minh họa). Không có học liệu thì hiện “Chưa có dữ liệu”, không hiển thị 0% giả. Lịch nhiệt có bảng chi tiết; không chỉ dùng màu để truyền đạt kết quả. |
| AI | Tách đề xuất khỏi câu gốc. Các trạng thái: sẵn sàng, đang xử lý, thành công, mất kết nối, hết lượt. Giữ bản nháp khi lỗi. Hiển thị thời điểm cấp lại lượt khi có thông tin, không gợi ý bấm thử liên tục. |
| Biểu mẫu và modal | Nhãn luôn hiện, lỗi tiếng Việt sát trường, focus vào lỗi đầu tiên. Modal dùng tiêu đề rõ, Escape để đóng, giữ focus bên trong và trả focus về nút mở. Nút chỉ có icon phải có tên truy cập. |

**Biểu tượng:** Lucide SVG, khung 24 × 24, nét 1,75–2 px; logo đối tác dùng tài sản chính thức. Không dùng emoji thay icon. Ảnh mang thông tin có mô tả; minh họa trang trí ẩn khỏi trình đọc màn hình.

## 5. Chuyển động: phản hồi theo nhịp học

Một khung nhìn chỉ có **1–2 điểm chuyển động** cùng lúc. Màn đọc dài, thi và soạn email không có chuyển động nền lặp. Ưu tiên `transform`, `opacity`; `clip-path` chỉ dùng nếu đã kiểm tra hiệu năng. Không nội suy kích thước, vị trí bố cục, blur hay bóng đổ. Dùng lớp phủ tĩnh và thay đổi độ mờ khi cần.

| Tình huống | Chế độ thường | `prefers-reduced-motion: reduce` |
|---|---|---|
| Nút, chuyển trạng thái | Nhấn lún 2 px, 150 ms; thả 180 ms. Phản hồi lúc focus không dịch bố cục. | Đổi trạng thái ngay, không lún. |
| Điều hướng, modal | Pill trượt 200–240 ms; modal scale 0,97 → 1 và fade 200 ms; thoát 150 ms. Nền mờ tĩnh. | Không trượt hoặc zoom; giữ focus và nhãn. |
| Flashcard 3D | `rotateY` 0 → 180°, 300 ms. Giữ kích thước, ẩn mặt sau khi chưa lật; không nghiêng trong lúc đọc. | Đổi mặt trực tiếp, chỉ mặt hiện tại nhận focus và được đọc. |
| Sóng âm | 5 cột `scaleY`, lệch pha 90–140 ms, chu kỳ 700–900 ms. Chạy khi trình phát xác nhận đang phát; dừng khi pause, end hoặc lỗi. | Biểu tượng tĩnh và nhãn “Đang phát”. |
| Tiến độ và XP | Thanh `scaleX` từ trái, 260 ms. Số có chỗ cố định, chạy tối đa 450 ms. Hiện thưởng một lần sau xác nhận lưu, không tự cộng điểm. | Hiện giá trị cuối và thông báo tĩnh; `aria-live=polite` đọc một lần. |
| Khám phá | Reveal dịch lên 12 px, 240 ms, từng thẻ cách 60 ms. Nghiêng tối đa 3° chỉ trên thiết bị có chuột. | Nội dung hiện sẵn, không tilt, không trì hoãn. |
| Chờ và hoàn thành | Skeleton đúng kích thước. Chỉ dùng pháo giấy ngắn ở cột mốc thật, không làm gián đoạn nút tiếp tục. | Skeleton tĩnh và dấu kiểm. Không dùng canvas hoặc hiệu ứng bay. |

Vào dùng `ease-out`, ra dùng `ease-in`. Dừng vòng lặp khi khuất màn hình hoặc tab bị ẩn. Mọi chuyển động tự chạy quá 5 giây phải có cách dừng. Việc phát âm, chấm thẻ, gửi bài và bàn phím vẫn hoạt động khi tắt hiệu ứng.

**Triển khai sau khi duyệt:** mặc định là Server Component; chỉ lớp tương tác dùng `"use client"`. Framer Motion dùng `MotionConfig reducedMotion="user"` và kiểm tra riêng cho canvas, bộ đếm, CSS. Tailwind v4 ánh xạ token theo theme. Không cập nhật React state từng khung hình; ưu tiên MotionValue và ref. Giữ chỗ cho nội dung tải chậm, tải động phần trang trí, dọn hiệu ứng khi rời trang. Không yêu cầu thư viện mới trong đặc tả này.

## 6. Bốn đợt triển khai đề xuất

| Đợt | Phạm vi | Điều kiện duyệt trước khi chuyển đợt |
|---|---|---|
| **1 · Nền tảng và điều hướng** | Màu, chữ, khoảng cách, nút, form, focus, trạng thái tải, điều hướng desktop/mobile, quy tắc motion. | Duyệt một màn sáng và tối với câu Việt–Hán, Pinyin và các trạng thái tương tác. Kiểm tra bàn phím, giảm chuyển động, 4 kích thước màn hình. |
| **2 · Học HSK** | Lộ trình 1–6, flashcard 3D, tra từ, luyện viết, bài đọc, phát âm, shadowing. | Hoàn tất một lượt bằng chuột, cảm ứng và bàn phím; nghe/dừng đúng; đọc thử 20 phút, không cắt dấu hay có hoạt ảnh làm phân tâm. |
| **3 · Khám phá và duy trì** | Landing có học thử trực tiếp, đăng nhập, dashboard, mục tiêu, XP, huy hiệu và xếp hạng. | Khách học thử được, học viên quay lại đúng bài; tiến độ bằng dữ liệu thật, không báo thưởng lặp hay lộ thông tin riêng. |
| **4 · Thi, công sở và hoàn thiện** | Thi thử, kết quả, góp ý AI, roleplay, chỉnh email, hồ sơ, công cụ và CMS. | Nộp bài, thử lại khi AI lỗi/hết lượt, không mất nháp. Kiểm tra responsive, tương phản, hiệu năng và build toàn bộ. |

### Danh sách nghiệm thu chung — chưa triển khai

- [ ] Kiểm tra 375 / 768 / 1024 / 1440 px, phóng to 200%, Light và Dark; không tràn ngang toàn trang, không che nội dung, không nhảy bố cục khi hover/tải.
- [ ] Chữ thường ≥ 4,5:1; điều khiển, focus và đồ họa thiết yếu ≥ 3:1. Focus 2 px, khoảng cách 2 px với nút, có chỉ dấu ngoài màu.
- [ ] Tab theo thứ tự nhìn, Escape và trả focus đúng; nhãn đầy đủ, nút cảm ứng ≥ 44 × 44 px, không dùng thao tác chỉ có hover.
- [ ] Thử toàn bộ trạng thái trống, lỗi, chờ, thành công, ngoại tuyến, âm thanh không khả dụng, micro bị từ chối và AI hết lượt.
- [ ] Đo trên thiết bị thật, kiểm tra giảm chuyển động khi đang dùng. Mục tiêu tại phân vị 75: LCP ≤ 2,5 giây, INP ≤ 200 ms, CLS ≤ 0,1.

## 7. Cơ sở lựa chọn

Khởi tạo bằng **UI/UX Pro Max** qua `search.py --design-system --persist -p "HSK Master" -f markdown` với truy vấn `education edtech language learning platform interactive gamification flashcards Vietnamese Chinese HSK professional AI tutoring accessible light dark mode`. Đối chiếu thêm hướng học người lớn, các miền `product`, `style`, `color`, `typography`, `landing`, `ux`, `web`, `chart` và stack `nextjs`, `html-tailwind`, `react`.

- Giữ hướng **Language Learning App**, Indigo và Green của skill. Dành màu nhạt cho nhấn chọn thay vì phủ toàn bộ nền đọc. Đổi chữ nút từ trắng sang xanh đen theo kết quả đo tương phản.
- Phối hai gợi ý **Vietnamese Friendly** và **Chinese Simplified** thay cho cặp font thiếu nhi của lần sinh đầu. Noto Serif SC chỉ dùng khi cần phóng lớn cấu trúc nét.
- Chọn **Product Demo + Features** cho landing, dùng hành trình sáu chặng trong lộ trình và một cột tinh giản khi đọc. Không bắt trang cuộn ngang, không dựng đánh giá hoặc số liệu học viên giả.
- Nếu sinh lại bằng CLI, xuất bản nháp sang thư mục khác rồi so sánh trước khi thay MASTER đã hiệu chỉnh.
