"""Pinyin có dấu ↔ số thanh (thanh nhẹ = 5). Không cần cài thêm từ điển."""

import re
import unicodedata

NUMBERED = r"[a-züv:]+[1-5](?: [a-züv:]+[1-5])*"
MARKS = "\u0304\u0301\u030c\u0300"
HAN = re.compile(r"[\u3400-\u9fff\uf900-\ufaff\U00020000-\U000323af]")


def numeric(value: str) -> str:
    return " ".join(value.lower().replace("u:", "ü").replace("v", "ü").split())


def number(syllable: str) -> str:
    decomposed = unicodedata.normalize("NFD", syllable.lower())
    marks = [ch for ch in decomposed if ch in MARKS]
    if len(marks) > 1:
        raise ValueError(f"Cần tách riêng các âm tiết: {syllable}")
    tone = MARKS.index(marks[0]) + 1 if marks else 5
    base = unicodedata.normalize("NFC", "".join(c for c in decomposed if c not in MARKS))
    if not re.fullmatch(r"[a-zü]+", base):
        raise ValueError(f"Âm tiết Pinyin không hợp lệ: {syllable}")
    return base + str(tone)


def marked(syllable: str) -> str:
    base, tone = syllable[:-1], int(syllable[-1])
    if tone == 5:
        return base
    pos = next((base.index(c) for c in ("a", "e", "ou") if c in base), None)
    if pos is None:
        pos = max((i for i, c in enumerate(base) if c in "iouü"), default=0)
    return unicodedata.normalize("NFC", base[:pos+1] + MARKS[tone-1] + base[pos+1:])


def compare_key(value: str) -> str:
    return re.sub(r"[\s'’()\-]", "", unicodedata.normalize("NFC", value.lower()))


def pinyin_from_numbers(numbers: str, example: str = "") -> str:
    parts = [marked(s) for s in numbers.split()]
    # Giữ viết hoa tên riêng theo nguồn nếu phiên âm khớp.
    source = compare_key(example)
    if source == "".join(parts) and example[:1].isupper():
        parts[0] = parts[0].capitalize()
    return " ".join(parts)
