"""Ghép nguồn HSK, CVDICT, Unihan và Make Me a Hanzi. Không gọi AI hay mạng."""

from __future__ import annotations

import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

if sys.flags.isolated:
    sys.path.insert(0, str(Path(__file__).resolve().parent))

from pipeline import GENERATED, LEVELS, RAW, primary_level, read_json, write_json
from pipeline.pronunciation import NUMBERED, compare_key, numeric, pinyin_from_numbers

HSK = RAW / "hsk-3.0"
CVDICT = re.compile(r"^(\S+)\s+(\S+)\s+\[([^\]]+)\]\s+/(.+)/\s*$")
POS = {
    "v": "Động từ", "n": "Danh từ", "vn": "Động từ kiêm danh từ", "a": "Tính từ", "d": "Phó từ",
    "g": "Hình vị", "an": "Tính từ kiêm danh từ", "ad": "Tính từ kiêm phó từ", "b": "Từ phân biệt",
    "q": "Lượng từ", "t": "Từ chỉ thời gian", "l": "Cụm từ cố định", "f": "Từ chỉ phương vị",
    "c": "Liên từ", "r": "Đại từ", "nr": "Tên người", "p": "Giới từ", "s": "Từ chỉ nơi chốn",
    "m": "Số từ", "z": "Từ chỉ trạng thái", "nz": "Danh từ riêng", "u": "Trợ từ", "qv": "Động lượng từ",
    "y": "Trợ từ ngữ khí", "ns": "Địa danh", "tg": "Hình vị thời gian", "e": "Thán từ", "mq": "Số lượng từ",
    "k": "Hậu tố", "qt": "Lượng từ thời gian", "cc": "Liên từ", "o": "Từ tượng thanh", "Mg": "Hình vị số từ",
    "nt": "Tên tổ chức", "h": "Tiền tố", "Rg": "Hình vị đại từ",
    "叹": "Thán từ", "连": "Liên từ", "量": "Lượng từ", "前缀": "Tiền tố", "动": "Động từ", "数量": "Số lượng từ",
    "代": "Đại từ", "数": "Số từ", "副": "Phó từ", "形": "Tính từ", "介": "Giới từ", "后缀": "Hậu tố",
    "助": "Trợ từ", "名": "Danh từ", "拟声": "Từ tượng thanh",
}

# Một số mục kVietnamese của Unihan 8 là âm Nôm hoặc thiếu dạng giản thể.
# Giữ nguyên toàn bộ giá trị nguồn trong components, dùng gợi ý này cho bước biên tập.
COMMON_HV = {
    "你": "nhĩ", "好": "hảo", "她": "tha", "爸": "ba", "妈": "ma", "爱": "ái", "子": "tử",
    "女": "nữ", "儿": "nhi", "们": "môn", "这": "giá", "几": "kỷ", "和": "hòa", "东": "đông",
    "很": "ngận", "面": "diện", "以": "dĩ", "说": "thuyết", "电": "điện", "为": "vi", "量": "lượng",
    "产": "sản", "假": "giả", "问": "vấn", "而": "nhi", "么": "ma", "就": "tựu", "题": "đề",
    "告": "cáo", "办": "biện", "奖": "thưởng", "餐": "xan", "线": "tuyến", "录": "lục", "饭": "phạn",
    "笑": "tiếu", "赛": "tái", "改": "cải", "优": "ưu", "食": "thực", "资": "tư", "酒": "tửu",
    "者": "giả", "北": "bắc", "直": "trực", "型": "hình", "做": "tố", "识": "thức", "雨": "vũ",
    "看": "khán", "没": "một", "里": "lý", "年": "niên", "吗": "ma", "呢": "ni", "时": "thời",
    "谁": "thùy", "岁": "tuế", "水": "thủy", "校": "hiệu", "坐": "tọa", "钟": "chung", "昨": "tạc",
    "二": "nhị", "漂": "phiêu", "亮": "lượng", "睡": "thụy", "冷": "lãnh", "猫": "miêu", "喂": "uy",
    "菜": "thái", "期": "kỳ", "租": "tô", "零": "linh", "桌": "trác", "椅": "ỷ", "米": "mễ", "火": "hỏa",
}
POS_FALLBACK = {
    "Câu giao tiếp": "不客气 请进 请坐 你好 一路平安",
    "Danh từ": "公共汽车 画儿 笑话儿 电子邮件 红酒 名牌儿 微信 中华民族 寿司 水产品 华语 胡同儿 微博 车展 师范 玩意儿 元宵节 清明节 繁体字 心眼儿 简体字 取款机 墨水儿 摊儿 纽扣儿",
    "Cụm chỉ thời gian": "下周 那时候 下个月 一路上",
    "Động từ": "找出 打篮球 见过 穿上 做生意 下楼 隔开 放暑假 没想到 增产 出汗 油炸 使劲儿 杀毒 系领带 致力于 压制 捍卫 赶不上 用得着 俯仰 纳闷儿 招投标 指着",
    "Tính từ": "多云 有空儿 挺好 有劲儿 如一 不值 不怎么样 啰唆",
    "Thành ngữ": "各行各业 统筹兼顾 波涛汹涌 岂有此理 丢三落四 拔苗助长 人山人海 多才多艺",
    "Cụm từ": "一下儿 有一些 不一定 快点儿 能不能 一句话 却是 有没有 表面上",
}
EXTRA_POS = {word: pos for pos, terms in POS_FALLBACK.items() for word in terms.split()}

# Các mục của nguồn hiện có bị dính âm hoặc thiếu số thanh, không tự suy đoán cách đọc.
REPAIRS = {
    "不一会儿": "bu4 yi1 hui3 r5", "城里": "cheng2 li3", "电动车": "dian4 dong4 che1",
    "很难说": "hen3 nan2 shuo1", "胡同儿": "hu2 tong4 r5", "见过": "jian4 guo4",
    "没法儿": "mei2 fa3 r5", "名牌儿": "ming2 pai2 r5", "能不能": "neng2 bu4 neng2",
    "纽扣儿": "niu3 kou4 r5", "小偷儿": "xiao3 tou1 r5", "笑话儿": "xiao4 hua5 r5",
    "眼里": "yan3 li5", "有劲儿": "you3 jin4 r5", "有空儿": "you3 kong4 r5",
    "这时候": "zhe4 shi2 hou4", "真的": "zhen1 de5", "指着": "zhi3 zhe5", "致力于": "zhi4 li4 yu2",
    "新媒体": "xin1 mei2 ti3", "新能源": "xin1 neng2 yuan2",
}


def levels(labels: list[str], prefix: str) -> int | None:
    return min((int(tag[-1]) for tag in labels if re.fullmatch(prefix + r"-[1-6]", tag)), default=None)


def curriculum():
    """Mỗi hanzi chỉ có một bản ghi; các cách đọc khác vẫn có trong forms."""
    rows = {row["simplified"]: row for row in read_json(RAW / "hsk-complete.json")}
    latest, earlier = {}, {}
    for level in LEVELS:
        file = HSK / "New HSK (2025)" / "HSK Words" / "temp" / f"HSK_Level_{level}_words.txt"
        for line in file.read_text(encoding="utf-8-sig").splitlines():
            if not line.strip():
                continue
            _, _, text, py, pos = line.split("\t")
            # 1, 2... phân biệt nghĩa; phần trong ngoặc là biến thể tùy chọn.
            text = re.sub(r"\d+$", "", text.strip())
            variants = [(text.replace("（", "").replace("）", ""), py.replace("(", "").replace(")", ""))]
            if "（" in text:
                variants.append((re.sub("（.*?）", "", text), re.sub(r"\(.*?\)", "", py)))
            for hanzi, reading in variants:
                latest.setdefault(hanzi, (level, reading.split("/")[0], pos))
                rows.setdefault(hanzi, {"level": [], "forms": [], "pos": [], "frequency": None})
        file = HSK / "New HSK (2021)" / "HSK List (Meaning)" / f"HSK {level}.tsv"
        for line in file.read_text(encoding="utf-8-sig").splitlines():
            trad, word, py, _ = line.split("\t", 3)
            if word in rows:
                earlier.setdefault(word, (level, py, trad))
    for hanzi, row in rows.items():
        tags = row["level"]
        old = levels(tags, "old")
        updated, pronunciation, pos = latest.get(hanzi, (None, "", ""))
        previous, py21, traditional = earlier.get(hanzi, (None, "", hanzi))
        updated = levels(tags, "newest") or updated
        previous = levels(tags, "new") or previous
        if not (old or updated or previous):
            continue
        yield hanzi, row, old, updated, previous, (pronunciation, py21, traditional, pos)


def read_sources(terms: set[str]):
    chars = set("".join(terms))
    cv = defaultdict(list)
    with (RAW / "cvdict.u8").open(encoding="utf-8-sig") as source:
        for line in source:
            match = CVDICT.match(line)
            if not match or match[2] not in terms:
                continue
            trad, word, pronunciation, meanings = match.groups()
            cv[word].append((numeric(pronunciation), trad, meanings.split("/")))
    readings = {}
    with (RAW / "Unihan_Readings.txt").open(encoding="utf-8-sig") as source:
        for line in source:
            if "\tkVietnamese\t" in line:
                code, _, value = line.strip().split("\t")
                readings[chr(int(code[2:], 16))] = value.split()
    shapes = {}
    with (RAW / "makemeahanzi.txt").open(encoding="utf-8-sig") as source:
        for line in source:
            if line.strip():
                data = json.loads(line)
                if data["character"] in chars:
                    shapes[data["character"]] = data
    return cv, readings, shapes


def pronunciation_for(hanzi, forms, dictionary, hints):
    py25, py21, trad, _ = hints
    targets = [compare_key(py25), compare_key(py21)]
    candidates = []
    for form in forms:
        transcription = form["transcriptions"]
        numbers = numeric(transcription["numeric"])
        gloss = " ".join(form["meanings"][:1]).lower()
        rare = any(key in gloss for key in ("surname", "variant of", "archaic", "used in "))
        candidates.append((numbers, transcription["pinyin"], form["traditional"], rare))
    if not forms or not any(re.fullmatch(NUMBERED, c[0]) for c in candidates):
        candidates.extend((num, py25 or py21, traditional, False) for num, traditional, _ in dictionary)
    if hanzi in REPAIRS:
        candidates.append((REPAIRS[hanzi], py25 or py21, forms[0]["traditional"] if forms else trad, False))
    valid = []
    for numbers, original, traditional, rare in candidates:
        if not re.fullmatch(NUMBERED, numbers) or len(numbers.split()) != len(hanzi):
            continue
        py = pinyin_from_numbers(numbers, original)
        normalized = compare_key(py)
        priority = targets.index(normalized) if normalized in targets else 2
        valid.append(((priority, rare, original[:1].isupper()), numbers, py, traditional))
    if not valid:
        raise ValueError(f"Không tìm được phiên âm hợp lệ cho {hanzi}.")
    _, numbers, py, traditional = min(valid, key=lambda item: item[0])
    return numbers, py, traditional


def merge_vocabulary():
    items = list(curriculum())
    cv, readings, shapes = read_sources({entry[0] for entry in items})
    result = []
    for hanzi, row, old, updated, previous, hints in items:
        entries = cv[hanzi]
        numbers, py, traditional = pronunciation_for(hanzi, row["forms"], entries, hints)
        matches = [entry for entry in entries if entry[0] == numbers]
        senses = list(dict.fromkeys(s.strip() for _, _, meanings in matches or entries for s in meanings if s.strip()))
        pos = row["pos"] or re.split(r"[、（）]", hints[3])
        labels = list(dict.fromkeys(POS[tag] for tag in pos if tag in POS))
        components = []
        for i, char in enumerate(hanzi):
            shape = shapes.get(char, {})
            alternatives = [char, traditional[i], hints[2][i]]
            alternatives.extend(entry[1][i] for entry in matches if len(entry[1]) == len(hanzi))
            source = next((c for c in alternatives if c in readings), None)
            components.append({
                "character": char, "traditional": traditional[i], "hanVietSource": source,
                "kVietnamese": readings.get(source, []),
                "radical": shape.get("radical") or (row.get("radical") if i == 0 else None),
                "decomposition": shape.get("decomposition"), "etymology": shape.get("etymology"),
            })
        result.append({
            "hanzi": hanzi, "pinyin": py, "toneNumbers": numbers,
            "hsk2Level": old, "hsk3Level": updated or previous,
            "hsk3Level2021": previous, "hsk3Level2025": updated, "sourceLevels": list(dict.fromkeys(row["level"])),
            "partOfSpeech": ", ".join(labels) or EXTRA_POS.get(hanzi), "posTags": row["pos"],
            "hanViet": " ".join(COMMON_HV.get(c["character"]) or next(iter(c["kVietnamese"]), "?") for c in components),
            "meaningVi": "; ".join(senses), "components": components,
            "radical": "; ".join(f"{c['character']}: {c['radical']}" for c in components if c["radical"]),
            "frequency": row["frequency"],
        })
    # Thứ tự ổn định cho checkpoint; cùng quy tắc chọn cấp với lib/hsk.ts.
    result.sort(key=lambda w: (primary_level(w), w["frequency"] or 10**9, w["hanzi"]))
    return result


def catalog():
    grammar, grammar21 = {}, {}
    for level in LEVELS:
        folder = HSK / "New HSK (2025)" / "HSK Grammar" / "json"
        points = read_json(folder / f"HSK {level}.json")
        grammar[str(level)] = [{
            "category": p["类别"], "name": p["类别名称"], "detail": p["细目"],
            "pattern": p["语法内容"] or p["细目"] or p["类别名称"],
        } for p in points]
        file = HSK / "New HSK (2021)" / "HSK Grammar" / f"HSK {level}.txt"
        grammar21[str(level)] = [m[1].strip() for line in file.read_text(encoding="utf-8-sig").splitlines()
                                 if (m := re.match(r"^【[一二三四五六]\d+[】］](.+)$", line.strip()))]
        if not grammar[str(level)] or not grammar21[str(level)]:
            raise ValueError(f"Không đọc được ngữ pháp HSK {level}.")
    bct = {}
    for group in ("A", "B"):
        file = HSK / "BCT" / f"BCT{group}_cihui.txt"
        entries = []
        for line in file.read_text(encoding="utf-8-sig").splitlines():
            index, text = line.split("\t", 1)
            if not index.isdigit() or not text.strip():
                raise ValueError(f"Dòng BCT không hợp lệ: {line!r}")
            entries.append("".join(text.split()))
        bct[group] = entries
    return {"grammar": grammar, "grammar2021": grammar21, "bct": bct}


def main():
    vocab, other = merge_vocabulary(), catalog()
    if not vocab:
        raise ValueError("Không có từ vựng HSK 1–6. Không ghi đè kết quả cũ.")
    write_json(GENERATED / "base_vocab.json", vocab)
    write_json(GENERATED / "base_grammar_bct.json", other)
    counts = [Counter(w[field] for w in vocab) for field in ("hsk2Level", "hsk3Level2021", "hsk3Level2025")]
    chosen = Counter(primary_level(w) for w in vocab)
    print("Cấp   HSK 2.0   3.0/2021   3.0/2025   Lô xử lý   Ngữ pháp 2025")
    for i in LEVELS:
        print(f"HSK {i} {counts[0][i]:7} {counts[1][i]:10} {counts[2][i]:10} {chosen[i]:10} {len(other['grammar'][str(i)]):12}")
    print(f"Tổng: {len(vocab)} từ riêng biệt. BCT A: {len(other['bct']['A'])}, BCT B: {len(other['bct']['B'])}.")
    print(f"Thiếu nghĩa CVDICT: {sum(not w['meaningVi'] for w in vocab)} từ; "
          f"cần bổ sung âm Hán Việt: {sum('?' in w['hanViet'] for w in vocab)} từ.")


if __name__ == "__main__":
    main()
