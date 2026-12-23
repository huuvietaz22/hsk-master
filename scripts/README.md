# Pipeline nội dung HSK

Chạy từ thư mục gốc dự án. Dùng Python 3.10+ với `python-dotenv`, `openai`, `pydantic` 2, `jieba`, `edge-tts` và các gói Node đã khai báo trong dự án. Bước 01 chỉ dùng thư viện chuẩn. Các lệnh dùng `-I` để không nạp module từ thư mục dữ liệu hoặc `PYTHONPATH`.

## Chạy thử có kiểm soát

```sh
python -I scripts/01_merge_raw.py
python -I scripts/02_enrich_vocab.py --level 1 --batch-size 20 --limit 30
python -I scripts/03_gen_content.py --level 1 --skip-exams --skip-office
```

Bước 02 và 03 gọi 9Router, có tính token. Cấu hình `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL` và tùy chọn `AI_TIMEOUT_MS` trong `.env`. `--limit` giới hạn số từ đầu trong tập được chọn, kể cả từ đã hoàn tất. Ví dụ trên đủ cho hai bài 15 từ. Không có `--limit` thì chạy hết cấp. Kiểm tra chất lượng Hán Việt, ngữ pháp, độ khó và đáp án trước khi tạo hàng loạt.

## Tạo thêm nội dung

```sh
python -I scripts/02_enrich_vocab.py --level all
python -I scripts/03_gen_content.py --level 1 --exams 2 --office 8
python -I scripts/04_gen_audio.py --level 1 --concurrency 4
npm run import:content
```

- Bước 03 chạy từng cấp 1–6. Dùng `--skip-units`, `--skip-exams`, `--skip-office` để bỏ qua từng loại. Từ dư chưa đủ nhóm 15–18 được giữ cho lần bổ sung tiếp theo. Các đề có số câu và thời lượng theo HSK 2.0; dạng cần tranh hoặc điền chữ được chuyển sang dạng giao diện hỗ trợ, không phải đề thi chính thức.
- Bước 04 gửi **văn bản tiếng Trung cần đọc** tới dịch vụ trực tuyến của Microsoft. `--level all` gồm bài đọc, câu nghe, hội thoại của mọi cấp và từ vựng cấp 1–2. Lỗi giữa chừng có thể chạy lại. Khi chưa sinh MP3, đề nghe dùng API audio có sẵn.
- `npm run import:content` nạp **tất cả cấp đã sinh**, không chỉ cấp vừa chạy. Kiểm tra `DATABASE_URL` và sao lưu tiến độ trước khi thực hiện. Bản ghi có cùng `hanzi` hoặc `slug` sẽ được cập nhật, gồm cả bài mẫu trùng slug. Không có thao tác dọn bảng; tệp không còn trên đĩa không xóa bản ghi đã nạp. Nếu sinh audio sau khi nạp, chạy lại lệnh import để cập nhật URL.

## Nguồn và checkpoint

- `data/generated/base_vocab.json`: hợp các từ HSK 1–6, một dòng dữ liệu cho mỗi `hanzi`. `old-*` là 2.0; `newest-*` là 3.0 bản 2025, `new-*` là bản 2021. Lấy cấp 2025 trong phạm vi 1–6 trước, nếu không có thì dùng 2021. Giữ riêng hai nhãn 3.0 và các nhãn gốc để đối chiếu. Chia lô theo `hsk2Level ?? hsk3Level` như ứng dụng, không cộng trùng. `components` giữ các âm gốc `kVietnamese`; `?` là âm chưa xác định. Không nhập tệp này trực tiếp vào SQLite.
- `data/generated/base_grammar_bct.json`: ngữ pháp theo cấp của hai bản và danh sách BCT A/B. Bước 03 dùng ngữ pháp 2025.
- `vocab/hskN_batch_001.json` là mảng từ. `units/`, `exams/`, `office/` chứa một đối tượng mỗi tệp. Dữ liệu JSON dùng các trường `examples`, `vocabHanzi`, `grammar`, `reading`, `sections`, `dialogue`, `keyPhrases`; importer kiểm tra Zod rồi mã hóa sang cột `*Json`. `.work/` chứa kế hoạch và phần đề chưa hoàn chỉnh, không được nhập.
- Chạy lại cùng lệnh sẽ dùng lại checkpoint hợp lệ. Không chạy song song các bước trên cùng thư mục; khi cần biên soạn lại từ đầu, chuyển bộ checkpoint cũ ra nơi khác trước.

Kiểm thử không gọi dịch vụ: `python -I tests/test_pipeline.py`.
