"""Sinh bài học, đề thi và tình huống văn phòng có checkpoint qua 9Router."""

from __future__ import annotations

import argparse
import hashlib
import json
import logging
import math
import re
import sys
import unicodedata
from collections import Counter
from functools import lru_cache
from pathlib import Path
from typing import get_args
from urllib.parse import urlencode

if sys.flags.isolated:
    sys.path.insert(0, str(Path(__file__).resolve().parent))

import jieba
from pydantic import Field, TypeAdapter

from pipeline import GENERATED, LEVELS, primary_level, read_json, write_json
from pipeline.ai import ask
from pipeline.models import (
    Category, Example, Grammar, Listening, MockExam, OfficeScenario, Paragraph, ReadingQuestion,
    Reorder, Sentence, Strict, Text, Unit, dump, load_content,
)
from pipeline.pronunciation import HAN, number

WORK = GENERATED / ".work"
# HSK 2.0: thời lượng (phút), Nghe, Đọc, Viết sắp xếp, Viết theo từ khóa.
# Các dạng ảnh/điền chữ được chuyển thành câu độc lập mà giao diện hiện có hỗ trợ.
BLUEPRINT = {1: (40, 20, 20, 0, 0), 2: (55, 35, 25, 0, 0), 3: (90, 40, 30, 5, 5),
             4: (105, 45, 40, 10, 5), 5: (125, 45, 45, 8, 2), 6: (140, 50, 50, 0, 1)}
CATEGORIES = get_args(Category)
SCENARIOS = {
    "WeChat": ["báo tiến độ giao hàng", "đổi giờ họp nhóm", "nhắc xác nhận tài liệu"],
    "Email": ["xin báo giá", "xác nhận lịch phỏng vấn", "phản hồi khiếu nại"],
    "Meeting": ["thảo luận kế hoạch bán hàng", "chốt thời hạn dự án", "đánh giá kết quả tháng"],
    "Boss": ["xin nghỉ và bàn giao", "đề xuất ngân sách", "báo cáo sự cố"],
    "Colleague": ["nhờ kiểm tra hợp đồng", "đổi ca làm việc", "hướng dẫn đồng nghiệp mới"],
    "Negotiation": ["thương lượng mức chiết khấu", "thống nhất kỳ hạn thanh toán", "điều chỉnh điều kiện vận chuyển"],
}


class Line(Strict):
    # Không strip: kể cả khoảng trắng của câu nguồn cũng phải ghép lại đúng.
    zh: str = Field(min_length=1)
    py: Text
    vi: Text


class DialogueLine(Line):
    speaker: Text


class LessonDraft(Strict):
    title: Text
    grammar: list[Grammar] = Field(min_length=2, max_length=3)
    readingTitle: Text
    paragraphs: list[Line] = Field(min_length=5)


class OfficeDraft(Strict):
    title: Text
    dialogue: list[DialogueLine] = Field(min_length=6, max_length=16)
    keyPhrases: list[Example] = Field(min_length=3)
    roleplaySystemPrompt: Text


class Group(Strict):
    topic: Text
    vocabHanzi: list[Text] = Field(min_length=15, max_length=18)


@lru_cache(maxsize=1)
def tokenizer():
    jieba.setLogLevel(logging.WARNING)
    return jieba.Tokenizer()


def segment(line: Line) -> dict:
    # Yêu cầu AI trả từng âm tiết có dấu cách, không cho AI tự chia biên từ.
    sounds = re.findall(r"[^\W\d_]+", unicodedata.normalize("NFC", line.py))
    if (not sounds or len(sounds) != len(HAN.findall(line.zh)) or re.search(r"\d", line.py)
            or re.search(r"[a-zA-Z0-9]", line.zh)):
        raise ValueError(f"Cần một âm tiết Pinyin cách nhau bằng dấu cách cho mỗi chữ trong: {line.zh[:90]}")
    offset = 0
    words = []
    for text in tokenizer().cut(line.zh, HMM=False):
        count = len(HAN.findall(text))
        py = [s.lower() for s in sounds[offset:offset + count]]
        offset += count
        words.append({"text": text, "pinyin": " ".join(py), "toneNumbers": " ".join(number(s) for s in py)})
    if "".join(w["text"] for w in words) != line.zh or offset != len(sounds):
        raise ValueError("jieba không khôi phục đúng nguyên văn câu.")
    return dump(Sentence(zh=line.zh, py=line.py, vi=line.vi, words=words))


LINE_INSTRUCTION = """Mỗi câu {zh, py, vi}: zh chỉ gồm chữ Hán giản thể và dấu câu, viết số bằng chữ Hán. py là Pinyin có dấu thanh, PHẢI cách từng âm tiết bằng khoảng trắng, một âm tiết cho một chữ, không dùng số thanh (ví dụ 'Wǒ shì xué sheng.'). vi dịch đầy đủ tiếng Việt. Không trả words hay audioUrl."""


def checkpoint(path: Path, validate, generate):
    if path.exists():
        try:
            return validate(read_json(path))
        except (ValueError, TypeError, KeyError, IndexError):
            print(f"Checkpoint không hợp lệ, sinh lại: {path.name}")
    value = generate()
    write_json(path, value)
    return value


def sizes(n: int) -> list[int]:
    """Chia đều 15–18 từ. Nếu đang làm thử ít từ, dành số dư cho lần bổ sung tiếp theo."""
    groups = min(n // 15, math.ceil(n / 18))
    if not groups:
        return []
    used = min(n, groups * 18)
    size, extra = divmod(used, groups)
    return [size + int(i < extra) for i in range(groups)]


def topics(level: int, words: list[dict], lengths: list[int]) -> list[dict]:
    payload = {"level": level, "sizes": lengths, "words": [[w["hanzi"], w["meaningVi"][:65]] for w in words]}
    digest = hashlib.sha256(json.dumps(payload, ensure_ascii=False).encode()).hexdigest()[:24]
    path = WORK / "topics" / f"hsk{level}-{digest}.json"
    instruction = """Phân các từ theo chủ đề sinh hoạt sát nghĩa, chủ đề có thể là một tình huống giao tiếp. Trả mảng [{topic: tên chủ đề bằng tiếng Việt, vocabHanzi: mảng chuỗi Hán tự}]. Số nhóm và số từ từng nhóm phải đúng mảng sizes theo thứ tự. Giữ nguyên từng từ, dùng tất cả đúng một lần, không thêm từ khác."""

    def validate(data):
        groups = TypeAdapter(list[Group]).validate_python(data)
        if [len(g.vocabHanzi) for g in groups] != lengths or Counter(t for g in groups for t in g.vocabHanzi) != Counter(w["hanzi"] for w in words):
            raise ValueError("Chia nhóm sai số lượng hoặc thừa/thiếu từ so với danh sách.")
        return [dump(g) for g in groups]

    return checkpoint(path, validate, lambda: ask(instruction, payload, validate))


def generate_unit(level: int, index: int, group: dict, vocab: dict, points: list[dict]) -> dict:
    terms = group["vocabHanzi"]
    slug = f"hsk{level}-unit-{index}"
    start = (index - 1) * 7
    references = [points[(start + i) % len(points)] for i in range(min(len(points), 15))]
    payload = {"level": level, "topic": group["topic"], "words": [[h, vocab[h]["pinyin"], vocab[h]["meaningVi"]] for h in terms],
               "grammarReferences": references}
    instruction = """Soạn một bài HSK đúng cấp, theo topic. Trả JSON {title, grammar, readingTitle, paragraphs}. Hai tiêu đề viết bằng tiếng Việt.
grammar có 2–3 mục khác nhau bám sát grammarReferences, mỗi mục {pattern: công thức, explanationVi: giải thích cụ thể bằng tiếng Việt, examples: mảng 2 ví dụ {zh,py,vi}}. Bài đọc là một câu chuyện liền mạch 6–12 câu trong paragraphs, mỗi mục là một câu, dùng ít nhất 70% từ được giao đúng nguyên văn. """ + LINE_INSTRUCTION

    def validate(data):
        draft = LessonDraft.model_validate(data)
        return dump(Unit(slug=slug, hskLevel=level, orderIndex=index, title=draft.title, topic=group["topic"],
                         vocabHanzi=terms, grammar=draft.grammar,
                         reading={"title": draft.readingTitle, "paragraphs": [segment(line) for line in draft.paragraphs]}))

    return ask(instruction, payload, validate)


def units(level: int, catalog: dict) -> None:
    words = {}
    for path in sorted((GENERATED / "vocab").glob(f"hsk{level}_batch_*.json")):
        for word in load_content("vocab", path):
            if primary_level(word) != level or word["hanzi"] in words:
                raise ValueError(f"Sai cấp hoặc trùng từ trong {path.name}: {word['hanzi']}")
            words[word["hanzi"]] = word
    if not words:
        raise ValueError(f"Chưa có từ đã làm giàu HSK {level}. Chạy bước 02 hoặc dùng --skip-units.")
    folder = GENERATED / "units"
    assigned = set()
    existing = set()
    for path in folder.glob(f"hsk{level}-unit-*.json"):
        try:
            saved = load_content("units", path)
        except ValueError:
            print(f"Cần sinh lại bài lỗi: {path.name}")
            continue
        terms = set(saved["vocabHanzi"])
        i = saved["orderIndex"]
        if saved["hskLevel"] != level or saved["slug"] != f"hsk{level}-unit-{i}" or not terms <= words.keys() or terms & assigned:
            raise ValueError(f"Checkpoint không khớp từ vựng hoặc trùng từ: {path.name}.")
        assigned.update(terms)
        existing.add(i)
    pending = [word for key, word in words.items() if key not in assigned]
    lengths = sizes(len(pending))
    print(f"HSK {level}: đã có {len(existing)} bài, sinh {len(lengths)} bài; chờ thêm từ cho {len(pending)-sum(lengths)} từ dư.")
    if not lengths:
        return
    points = catalog["grammar"][str(level)]
    if not points:
        raise ValueError("Thiếu danh mục ngữ pháp.")
    # Chốt toàn bộ kế hoạch trước khi tạo bài để giữ nhóm từ khi chạy tiếp.
    plan_path = WORK / f"hsk{level}-plan.json"
    plan = []
    if plan_path.exists():
        try:
            prior = TypeAdapter(list[Group]).validate_python(read_json(plan_path))
            rest = [dump(g) for g in prior if not set(g.vocabHanzi) <= assigned]
            if Counter(t for g in rest for t in g["vocabHanzi"]) == Counter(w["hanzi"] for w in pending[:sum(lengths)]):
                plan = rest
        except ValueError:
            pass
    if not plan:
        offset = 0
        for start in range(0, len(lengths), 5):
            part = lengths[start:start+5]
            plan.extend(topics(level, pending[offset:offset + sum(part)], part))
            offset += sum(part)
        write_json(plan_path, plan)
    index = 1
    for group in plan:
        while index in existing:
            index += 1
        print(f"  Bài {index}: {group['topic']}", flush=True)
        item = generate_unit(level, index, group, words, points)
        write_json(folder / f"{item['slug']}.json", item)
        existing.add(index)


def questions(level: int, slug: str, section: str, count: int, previous: list[dict]) -> list[dict]:
    if not count:
        return []
    instruction = """Soạn câu thi thử HSK mới, đúng cấp độ, mỗi câu độc lập, tránh trùng nội dung. Trả đúng một mảng JSON có count câu. Mỗi câu có question, answer, explanationVi (giải thích tiếng Việt cụ thể ít nhất hai câu, nêu căn cứ và bẫy); không tự đặt id, voice hay audioUrl. """
    if section in ("listening", "reading"):
        field = "transcriptZh" if section == "listening" else "passageZh"
        instruction += f"Thêm {field} (ngữ liệu tiếng Trung hoàn chỉnh) và options (3–4 chuỗi tiếng Trung không ghi A/B/C). Câu hỏi bằng tiếng Trung. Chỉ một đáp án đúng, answer trùng nguyên văn một lựa chọn. Thay đổi vị trí đáp án. Không dựa vào tranh hay câu khác."
    elif section == "reorder":
        instruction += "Thêm tokens (3–9 cụm từ tiếng Trung đã đảo thứ tự). question là yêu cầu sắp xếp bằng tiếng Việt. answer ghép từng cụm đúng một lần, chỉ thêm dấu cuối câu."
    else:
        instruction += "Thêm keywords (từ khóa giản thể), question là yêu cầu viết bằng tiếng Việt, answer là bài mẫu giản thể dùng đủ từ khóa. "
        instruction += {3: "Viết câu ngắn với từ cho sẵn.", 4: "Đặt câu theo tình huống với từ cho sẵn.",
                        5: "Viết đoạn khoảng 80 chữ theo chủ đề và từ khóa.",
                        6: "Đưa văn bản nguồn tiếng Trung vào question và yêu cầu tóm tắt khoảng 400 chữ, không chép nguyên văn."}[level]
    model = {"listening": Listening, "reading": ReadingQuestion, "reorder": Reorder, "paragraph": Paragraph}[section]
    def question_key(q):
        return q["question"], q.get("transcriptZh") or q.get("passageZh") or q["answer"]

    output = []
    for start in range(0, count, 5):
        amount = min(5, count - start)
        path = WORK / "exams" / slug / f"{section}-{start:03d}.json"
        used = {question_key(q) for q in previous + output}
        payload = {"level": level, "exam": slug, "section": section, "start": start + 1, "count": amount,
                   "avoid": [q["question"][:120] for q in output[-10:]]}

        def validate(rows):
            if not isinstance(rows, list) or len(rows) != amount:
                raise ValueError(f"Cần đúng {amount} câu.")
            seen, questions = set(used), []
            for i, row in enumerate(rows, start + 1):
                if not isinstance(row, dict):
                    raise ValueError("Mỗi câu hỏi phải là một đối tượng.")
                question_id = f"{slug}-{section}-{i}"
                fields = {**row, "id": question_id}
                if section == "listening":
                    fields.update(voice="female" if i % 2 else "male", audioUrl="/api/audio?" + urlencode({"exam": slug, "questionId": question_id}))
                elif section in ("reorder", "paragraph"):
                    fields["type"] = section
                question = dump(model.model_validate(fields))
                key = question_key(question)
                if key in seen:
                    raise ValueError("Câu hỏi trùng lặp.")
                seen.add(key)
                questions.append(question)
            return questions

        output.extend(checkpoint(path, validate, lambda: ask(instruction, payload, validate)))
    return output


def exams(level: int, count: int) -> None:
    minutes, listening, reading, reorder, paragraph = BLUEPRINT[level]
    for index in range(1, count + 1):
        slug = f"hsk{level}-full-{index}"
        path = GENERATED / "exams" / f"{slug}.json"
        if path.exists():
            try:
                existing = load_content("exams", path)
                sections = existing["sections"]
                if (existing["hskLevel"] == level and existing["durationMinutes"] == minutes
                        and len(sections["listening"]) == listening and len(sections["reading"]) == reading
                        and Counter(q["type"] for q in sections["writing"]) == Counter(reorder=reorder, paragraph=paragraph)):
                    print(f"Bỏ qua {slug}.")
                    continue
            except ValueError:
                pass
        print(f"Đang sinh {slug}…", flush=True)
        listen = questions(level, slug, "listening", listening, [])
        read = questions(level, slug, "reading", reading, listen)
        write = questions(level, slug, "reorder", reorder, [])
        write.extend(questions(level, slug, "paragraph", paragraph, write))
        exam = MockExam(slug=slug, hskLevel=level, title=f"HSK {level} – Đề thi thử số {index}", durationMinutes=minutes,
                        sections={"listening": listen, "reading": read, "writing": write})
        write_json(path, dump(exam))


def office(level: int, count: int, catalog: dict) -> None:
    bct = [word for word in catalog["bct"]["A" if level <= 3 else "B"] if re.fullmatch(r"[\u3400-\u9fff]{2,}", word)]
    if not bct:
        raise ValueError("Thiếu từ vựng BCT.")
    instruction = """Soạn tình huống công sở thuộc category, theo chủ đề topic. Dùng ít nhất 3 từ bct được cung cấp, ưu tiên từ phù hợp hoàn cảnh. Trả JSON {title, dialogue, keyPhrases, roleplaySystemPrompt}. title bằng tiếng Việt. dialogue gồm 8–12 lượt xen kẽ của đúng hai người, mỗi lượt có speaker (tên cố định), zh, py, vi. keyPhrases gồm 4–6 cụm thực tế trong hội thoại, mỗi mục {zh,py,vi}. roleplaySystemPrompt bằng tiếng Việt xác định vai AI, vai người học, ngữ cảnh, mục tiêu, cách hỏi tiếp và cách kết thúc tự nhiên. """ + LINE_INSTRUCTION
    for i in range(count):
        category = CATEGORIES[i % len(CATEGORIES)]
        slug = f"office-hsk{level}-{category.lower()}-{i+1}"
        path = GENERATED / "office" / f"{slug}.json"
        if path.exists():
            try:
                item = load_content("office", path)
                if item["category"] == category and item["level"] == level:
                    print(f"Bỏ qua {slug}.")
                    continue
            except ValueError:
                pass
        themes = SCENARIOS[category]
        topic = themes[(i // len(CATEGORIES)) % len(themes)]
        terms = [bct[(i * 43 + j * 17) % len(bct)] for j in range(min(90, len(bct)))]
        payload = {"category": category, "topic": topic, "level": level, "bct": terms, "index": i+1}

        def validate(data):
            draft = OfficeDraft.model_validate(data)
            cast = list(dict.fromkeys(line.speaker for line in draft.dialogue))
            if len(cast) != 2 or any(line.speaker != cast[n % 2] for n, line in enumerate(draft.dialogue)):
                raise ValueError("Cần 2 người nói xen kẽ nhau.")
            if sum(any(term in line.zh for line in draft.dialogue) for term in set(terms)) < 3:
                raise ValueError("Hội thoại cần dùng ít nhất ba từ BCT đã cho.")
            lines = [{**segment(line), "speaker": line.speaker, "voice": "female" if n % 2 == 0 else "male"}
                     for n, line in enumerate(draft.dialogue)]
            return dump(OfficeScenario(slug=slug, level=level, category=category, title=draft.title,
                                       dialogue=lines, keyPhrases=draft.keyPhrases,
                                       roleplaySystemPrompt=draft.roleplaySystemPrompt))

        print(f"Đang sinh {slug}…", flush=True)
        write_json(path, ask(instruction, payload, validate))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--level", type=int, choices=LEVELS, default=1)
    parser.add_argument("--exams", type=int, default=2)
    parser.add_argument("--office", type=int, default=8)
    for kind in ("units", "exams", "office"):
        parser.add_argument(f"--skip-{kind}", action="store_true")
    args = parser.parse_args()
    if args.exams < 0 or args.office < 0:
        parser.error("Số đề và số tình huống phải không âm.")
    catalog = read_json(GENERATED / "base_grammar_bct.json") if not args.skip_units or (not args.skip_office and args.office) else {}
    if not args.skip_units:
        units(args.level, catalog)
    if not args.skip_exams:
        exams(args.level, args.exams)
    if not args.skip_office and args.office:
        office(args.level, args.office, catalog)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, RuntimeError, KeyError) as error:
        sys.exit(f"Không hoàn tất bước 03: {error}")
