# DESIGN SYSTEM: Modern Zen Editorial (HSK Master)

## 1. Visual Aesthetic & Color Tokens
- **Phong cách:** Modern Minimalist SaaS pha cảm hứng **"Giấy & Mực"** Á Đông hiện đại — thoáng mắt, sắc nét, tập trung tuyệt đối vào việc đọc chữ Hán và tiếng Việt trong thời gian dài, không rườm rà màu mè kiểu game trẻ con.
- **Định nghĩa toàn bộ màu qua biến CSS trong `app/globals.css`** để đảm bảo Light Mode và Dark Mode đồng bộ 100%.

### Surface & Text Palette
| Token | Light Mode (Default) | Dark Mode | Mục đích |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#FAF9F6` (Trắng ngà giấy đọc) | `#0E0F12` (Đen than sâu) | Nền chính toàn trang |
| `--bg-surface` | `#FFFFFF` | `#16181D` | Card, Sidebar, Drawer, Modal |
| `--bg-subtle` | `#F3F1EC` | `#1E2128` | Nền tab phụ, badge, ô input phụ |
| `--border-subtle` | `#EAE7E1` | `#262932` | Viền mảnh `1px solid` |
| `--text-primary` | `#18181B` (Đen mực) | `#F4F4F5` | Tiêu đề, Hán tự, nội dung chính |
| `--text-secondary` | `#71717A` | `#A1A1AA` | Pinyin phụ, chú thích, metadata |

### Brand Accents
- **Primary (Đỏ Son Triện):** `#D93829` | Hover: `#B92B1E` | Soft tint: `#FEF2F2` (Light) / `#2A1415` (Dark).
- **Secondary (Vàng Hổ Phách — Streak & Huy hiệu):** `#D97706` | Soft tint: `#FFFBEB` (Light) / `#291F0D` (Dark).
- **Semantic Status:** Success `#059669` / `#34D399` | Warning `#D97706` / `#FBBF24` | Danger `#DC2626` / `#F87171`.

### Tone Colors (Chuẩn hóa dịu mắt cho cả 2 chế độ)
Khai báo 5 class dùng chung `.tone-1` đến `.tone-5`:
- `.tone-1` (Thanh ngang): `#E11D48` (Light) / `#FB7185` (Dark)
- `.tone-2` (Thanh sắc): `#059669` (Light) / `#34D399` (Dark)
- `.tone-3` (Thanh hỏi): `#2563EB` (Light) / `#60A5FA` (Dark)
- `.tone-4` (Thanh huyền): `#7C3AED` (Light) / `#A78BFA` (Dark)
- `.tone-5` (Thanh nhẹ): `#71717A` (Light) / `#A1A1AA` (Dark)

## 2. Typography (`next/font/google`)
Load đầy đủ trong `app/layout.tsx` và gắn biến CSS vào thẻ `<html>`:
- **UI & Tiếng Việt (`--font-sans`):** `Be Vietnam Pro` (`400, 500, 600, 700`) — tối ưu dấu tiếng Việt, không cắt dấu mũ.
- **Hán tự đọc văn bản (`--font-zh-sans`):** `Noto Sans SC` (`400, 500, 700`) — rõ nét ở cỡ chữ trung bình (`18px–24px`).
- **Hán tự hiển thị lớn (`--font-zh-serif`):** `Noto Serif SC` (`500, 700`) — dùng cho mặt trước Flashcard, tiêu đề Lookup Drawer và ô tập viết để tạo cảm giác thư pháp hiện đại.
- **Số liệu / Đồng hồ thi / Pinyin gõ (`--font-mono`):** `JetBrains Mono` (`400, 500`) kết hợp `tabular-nums`.

## 3. Layout Shell & Geometry
- **Sidebar trái:** Cố định rộng `240px` trên Desktop, có nút thu gọn còn `68px` (icon-only + tooltip). Tự động chuyển thành **Bottom Navigation Bar** gọn gàng trên màn hình Mobile (`< 768px`). Dưới đáy Sidebar có widget nhỏ hiển thị Streak ngày học và nút chuyển Dark/Light mode.
- **Topbar:** Cao `56px`, nền kính mờ (`backdrop-blur-md`), hiển thị Breadcrumb, nút mở **Command Palette (`Ctrl + K`)** để tìm nhanh mọi từ vựng/bài học, và **9Router Status Pill** (chấm xanh `9Router Online` / chấm đỏ `Offline` kèm tooltip cấu hình).
- **Bo góc đồng nhất:** Card lớn `rounded-2xl`, nút bấm/Input `rounded-xl`, Badge/Pill `rounded-full`.
- **Độ rộng nội dung:** Container tối đa `max-w-6xl mx-auto px-6 py-8`; riêng cột bài đọc chữ Hán khóa gọn trong `max-w-2xl mx-auto` để dễ quét mắt.

## 4. Shared Chinese Learning Components (`components/chinese/`)
1. **`<RubyWord />`:** Hiển thị Hán tự kèm Pinyin nằm cân đối phía trên (dùng thẻ `<ruby>` hoặc flex column căn giữa). Hover nổi nền đỏ son siêu nhạt (`hover:bg-red-500/10 rounded-md px-0.5 cursor-pointer transition-colors`).
2. **`<LookupDrawer />`:** Sheet trượt bên phải rộng `400px` (`max-w-full`). Phần đầu hiển thị Hán tự cực lớn (`text-6xl font-zh-serif`), nút phát audio tròn, Pinyin tô màu thanh điệu, badge `HSK 2.0` / `HSK 3.0`, và nhãn **Âm Hán Việt** viết hoa nổi bật. Bên dưới chia khối: Nghĩa tiếng Việt -> Hộp Chiết tự bộ thủ (nền `--bg-subtle`) -> 2 câu ví dụ -> Nút CTA cố định đáy `+ Lưu vào SRS` (hoặc trạng thái `Đã có trong SRS`).
3. **`<AudioPlayerBar />`:** Thanh phát audio nổi dạng viên thuốc (floating pill) ở đáy vùng đọc, có Play/Pause, thanh tua mượt, nút chọn tốc độ `0.75x / 1x / 1.25x` và nút lặp lại câu hiện tại.
4. **`<MiZiGeCanvas />`:** Khung luyện viết ô Mễ Tự Cách (`米字格`) nền giấy ngà `#FCFBF7` (Light) / `#1A1D24` (Dark) có 2 đường chéo và chữ thập nét đứt mảnh (`stroke-dasharray`), đi kèm thanh công cụ: *Xem nét mẫu*, *Tự viết*, *Hiện nét mờ*, *Xóa*.
5. **`<VoiceRecorderButton />`:** Nút Micro có vòng sóng pulse nhẹ khi đang ghi âm; hiển thị văn bản nhận diện tạm thời ngay cạnh nút và thanh so khớp màu xanh/đỏ sau khi đọc xong.

## 5. Screen-by-Screen Visual Blueprint
- **Dashboard (`/`):** Bố cục **Bento Grid 12 cột**:
  - Hero Card (8 cột): "Tiếp tục học hôm nay" kèm vòng tròn tiến độ SVG phút học và nút CTA đỏ son.
  - SRS Due Card (4 cột): Số lớn (`JetBrains Mono`) thẻ cần ôn hôm nay + nút vào ôn ngay.
  - HSK Mastery Strip (12 cột): 6 thẻ nhỏ HSK 1–6 với thanh progress mảnh và tỷ lệ từ đã thuộc.
  - Study Heatmap (8 cột) + Quick Actions / Backup Status (4 cột): Biểu đồ nhiệt 30 ngày kiểu GitHub.
- **HSK Unit (`/hsk/[level]/[unitId]`):**
  - *Flashcard:* Thẻ lớn căn giữa có hiệu ứng lật 3D (`framer-motion` `rotateY`), mặt trước cực thoáng (`text-7xl font-zh-serif`), mặt sau chia 3 tầng rõ ràng. 4 nút đánh giá SRS (Again/Hard/Good/Easy) hiển thị kèm khoảng thời gian ôn tiếp theo (`10m`, `1d`, `4d`) và chú thích phím tắt (`Space`, `1-4`).
  - *Bài đọc:* Dòng thoáng (`leading-[2.8]`), khoảng cách đoạn rõ ràng, thanh công cụ nổi nhỏ gọn góc trên phải để bật/tắt Pinyin, Dịch Việt, Màu thanh điệu; mỗi câu có icon loa nhỏ và icon micro Shadowing khi hover.
- **Phòng thi (`/exam/[id]`):** Chia 2 cột cố định trên Desktop — **70% trái** (vùng câu hỏi thoáng, thẻ lựa chọn to dễ bấm) và **30% phải** (đồng hồ đếm ngược `JetBrains Mono` tự chuyển màu đỏ khi còn dưới 5 phút + lưới số câu hỏi đánh dấu Đã làm / Chưa làm / Cắm cờ). Màn hình chấm điểm Viết trình bày sửa lỗi trực quan: gạch ngang phần sai màu đỏ nhạt, phần sửa nổi màu xanh lục.
- **Tiếng Trung Văn Phòng (`/office`):** Thẻ kịch bản dạng Gallery có badge danh mục và cấp độ. Khung **AI Roleplay** thiết kế như ứng dụng chat công sở hiện đại: mỗi tin nhắn AI có nút thu gọn/mở Pinyin & Dịch Việt ngay trong bong bóng; ngay dưới tin nhắn của người dùng có hộp gấp nhỏ "Góp ý cách nói tự nhiên hơn". **Office Polisher** chia 2 cột: bên trái nhập câu văn nói, bên phải 3 thẻ kết quả (Thân mật / Lịch sự / Email) có nút Copy 1 chạm.

## 6. Motion, Loading & Feedback Polish
- Sử dụng `framer-motion` tiết chế: lật Flashcard 3D, trượt thanh active Sidebar/Tabs (`layoutId`), đóng mở Drawer. Không dùng hiệu ứng nảy quá đà gây mỏi mắt.
- Mọi thao tác gọi AI qua 9Router (chấm viết, giải thích lỗi, Roleplay, Polisher) bắt buộc hiển thị **Skeleton Shimmer** hoặc trạng thái "AI đang phân tích..." mượt mà, kèm nút **Thử lại** rõ ràng nếu 9Router timeout hoặc offline.