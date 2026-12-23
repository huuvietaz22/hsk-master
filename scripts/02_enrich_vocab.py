"""Chuẩn hóa lô từ HSK qua 9Router; chạy lại chỉ sinh các từ còn thiếu."""

import argparse
import sys
from pathlib import Path

if sys.flags.isolated:
    sys.path.insert(0, str(Path(__file__).resolve().parent))

from pydantic import TypeAdapter

from pipeline import GENERATED, LEVELS, positive, primary_level, read_json, write_json
from pipeline.ai import ask
from pipeline.models import Enrichment, Vocabulary, dump, load_content

PROMPT = """Trả mảng JSON đúng một mục cho từng hanzi trong words, không bỏ sót, không thêm từ.
Mỗi mục chỉ có {hanzi,hanViet,partOfSpeech,radical,meaningVi,mnemonic,examples:[{zh,py,vi},{zh,py,vi}]}.
- Giữ nguyên hanzi. Chọn nghĩa thường dùng đúng phiên âm, ghi từ loại bằng tiếng Việt. Ghi âm Hán Việt từng chữ chứ không dịch nghĩa; kiểm tra lại gợi ý Unihan vì có thể thiếu, đa âm hoặc là âm Nôm. Bổ sung mọi chỗ thiếu, không để dấu hỏi thay thế.
- radical: bộ thủ kèm tên tiếng Việt cho từng chữ. mnemonic: 1–2 câu mẹo nhớ cấu tạo cụ thể, dựa trên components, không bịa nguồn gốc chữ. meaningVi: ngắn gọn và tự nhiên.
- Hai ví dụ khác nhau đều chứa nguyên văn hanzi, chỉ dùng từ đơn giản trong phạm vi HSK từ cấp 1 đến level. Mỗi ví dụ có câu zh, phiên âm py chính xác và bản dịch vi. Không tạo đường dẫn âm thanh."""
IDENTITY = ("hanzi", "pinyin", "toneNumbers", "hsk2Level", "hsk3Level")
ENRICHED = TypeAdapter(list[Enrichment])


def validate_batch(data: object, source: list[dict]) -> list[dict]:
    items = ENRICHED.validate_python(data)
    by_hanzi = {item.hanzi: item for item in items}
    if len(items) != len(source) or set(by_hanzi) != {word["hanzi"] for word in source}:
        raise ValueError("Danh sách hanzi trả về phải trùng chính xác danh sách đầu vào, không có từ lặp.")
    output = []
    for word in source:
        item = by_hanzi[word["hanzi"]]
        if any(example.audioUrl is not None for example in item.examples):
            raise ValueError("Không thêm audioUrl vào ví dụ.")
        fixed = {field: word[field] for field in IDENTITY}
        output.append(dump(Vocabulary.model_validate({**dump(item), **fixed})))
    return output


def enrich(level: int, words: list[dict], batch_size: int, limit: int | None):
    folder = GENERATED / "vocab"
    sources = {w["hanzi"]: w for w in words}
    if not sources or len(sources) != len(words):
        raise ValueError(f"Nguồn HSK {level} trống hoặc có từ trùng. Chạy lại bước 01.")
    completed = set()
    invalid = []
    prefix = f"hsk{level}_batch_"
    # Không lấy chỉ số lô làm định danh duy nhất: --limit có thể kết thúc giữa lô,
    # và kích thước lô có thể thay đổi giữa hai lần chạy.
    for path in sorted(folder.glob(f"{prefix}*.json")):
        try:
            rows = load_content("vocab", path)
        except (ValueError, OSError):
            invalid.append(path)
            continue
        for row in rows:
            key = row["hanzi"]
            if key not in sources or any(sources[key][k] != row[k] for k in IDENTITY):
                raise ValueError(f"{path.name}: dữ liệu gốc của {key} đã đổi. Hãy chuyển lô cũ ra ngoài trước khi chạy lại.")
            if key in completed:
                raise ValueError(f"Trùng từ {key} trong checkpoint {path.name}.")
            completed.add(key)
    selected = words[:limit]
    pending = [word for word in selected if word["hanzi"] not in completed]
    print(f"HSK {level}: bỏ qua {len(selected) - len(pending)}/{len(selected)} từ đã kiểm tra, cần sinh {len(pending)}.")
    index = 1
    for start in range(0, len(pending), batch_size):
        batch = pending[start:start + batch_size]
        if invalid:
            path = invalid.pop(0)
        else:
            path = folder / f"{prefix}{index:03d}.json"
            while path.exists():
                index += 1
                path = folder / f"{prefix}{index:03d}.json"
        print(f"  {path.name}: {len(batch)} từ", flush=True)
        fields = (*IDENTITY, "partOfSpeech", "hanViet", "meaningVi", "radical", "components")
        payload = {"level": level, "words": [{k: word.get(k) for k in fields} for word in batch]}
        rows = ask(PROMPT, payload, lambda data: validate_batch(data, batch))
        write_json(path, rows)
    if invalid:
        raise ValueError(f"Lô lỗi chưa được thay: {invalid[0].name}. Hãy kiểm tra hoặc chạy lại không dùng --limit.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--level", choices=[*map(str, LEVELS), "all"], default="1")
    parser.add_argument("--batch-size", type=positive, default=20)
    parser.add_argument("--limit", type=positive, help="Chỉ xử lý N từ đầu, tính trên tất cả cấp đã chọn.")
    args = parser.parse_args()
    base = read_json(GENERATED / "base_vocab.json")
    remaining = args.limit
    for level in LEVELS if args.level == "all" else [int(args.level)]:
        words = [w for w in base if primary_level(w) == level]
        enrich(level, words, args.batch_size, remaining)
        if remaining is not None:
            remaining -= len(words)
            if remaining <= 0:
                break


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, RuntimeError) as error:
        sys.exit(f"Không hoàn tất bước 02: {error}")
