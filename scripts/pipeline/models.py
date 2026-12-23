"""Hợp đồng JSON trước khi Prisma mã hóa các cột *Json (xem lib/types.ts)."""

from __future__ import annotations

import re
import unicodedata
from functools import lru_cache
from pathlib import Path
from typing import Annotated, Literal, Self

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, TypeAdapter, model_validator

from . import read_json
from .pronunciation import HAN, NUMBERED, compare_key, numeric, pinyin_from_numbers

Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
Level = Annotated[int, Field(ge=1, le=6)]
Slug = Annotated[str, StringConstraints(pattern=r"^[a-z0-9]+(-[a-z0-9]+)*$", max_length=150)]
Voice = Literal["female", "male"]
Category = Literal["WeChat", "Email", "Meeting", "Boss", "Colleague", "Negotiation"]
Tones = Annotated[str, StringConstraints(pattern=rf"^{NUMBERED}$", max_length=200)]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)


class Example(Strict):
    zh: Text
    py: Text
    vi: Text
    audioUrl: Text | None = None

    @model_validator(mode="after")
    def check_content(self) -> Self:
        if not HAN.search(self.zh) or not re.search(r"[a-zA-Z]", unicodedata.normalize("NFD", self.py)):
            raise ValueError("Ví dụ phải có chữ Hán và Pinyin.")
        return self


class Enrichment(Strict):
    hanzi: Text
    hanViet: Text
    meaningVi: Text
    partOfSpeech: Text
    radical: Text
    mnemonic: Text
    examples: list[Example] = Field(min_length=2, max_length=2)

    @model_validator(mode="after")
    def check_examples(self) -> Self:
        if "?" in self.hanViet or "？" in self.hanViet or not HAN.search(self.hanzi):
            raise ValueError("Chưa có đủ chữ Hán hoặc âm Hán Việt.")
        if len({e.zh for e in self.examples}) != 2 or not all(self.hanzi in e.zh for e in self.examples):
            raise ValueError(f"Cần hai câu khác nhau có chứa {self.hanzi}.")
        return self


class Vocabulary(Enrichment):
    pinyin: Text
    toneNumbers: Tones
    hsk2Level: Level | None
    hsk3Level: Level | None
    audioUrl: Text | None = None

    @model_validator(mode="after")
    def check_reading(self) -> Self:
        if self.hsk2Level is None and self.hsk3Level is None:
            raise ValueError("Từ vựng cần ít nhất một cấp HSK.")
        if compare_key(self.pinyin) != compare_key(pinyin_from_numbers(numeric(self.toneNumbers))):
            raise ValueError(f"Pinyin không khớp số thanh cho {self.hanzi}.")
        return self


class Word(Strict):
    text: str = Field(min_length=1)
    pinyin: str
    toneNumbers: Tones | Literal[""]

    @model_validator(mode="after")
    def check_sound(self) -> Self:
        if HAN.search(self.text):
            if not self.pinyin.strip() or not self.toneNumbers:
                raise ValueError("Từ Hán thiếu phiên âm.")
            if compare_key(self.pinyin) != compare_key(pinyin_from_numbers(numeric(self.toneNumbers))):
                raise ValueError("Phiên âm token không khớp số thanh.")
        return self


class Sentence(Example):
    zh: str = Field(min_length=1)
    words: list[Word] = Field(min_length=1)

    @model_validator(mode="after")
    def check_tokens(self) -> Self:
        if "".join(w.text for w in self.words) != self.zh:
            raise ValueError("Các từ không khớp câu gốc.")
        return self


class Reading(Strict):
    title: Text
    paragraphs: list[Sentence] = Field(min_length=1)
    audioUrl: Text | None = None


class Grammar(Strict):
    pattern: Text
    explanationVi: Text
    examples: list[Example] = Field(min_length=1)


class Unit(Strict):
    slug: Slug
    hskLevel: Level
    orderIndex: int = Field(gt=0)
    title: Text
    topic: Text
    vocabHanzi: list[Text] = Field(min_length=15, max_length=18)
    grammar: list[Grammar] = Field(min_length=2, max_length=3)
    reading: Reading

    @model_validator(mode="after")
    def check_unit(self) -> Self:
        if len(set(self.vocabHanzi)) != len(self.vocabHanzi):
            raise ValueError("Trùng từ trong bài.")
        if len({point.pattern for point in self.grammar}) != len(self.grammar):
            raise ValueError("Các điểm ngữ pháp phải khác nhau.")
        sentences = [line.zh for line in self.reading.paragraphs]
        used = sum(any(word in line for line in sentences) for word in self.vocabHanzi)
        if used * 2 <= len(self.vocabHanzi):
            raise ValueError(f"Bài đọc mới dùng {used}/{len(self.vocabHanzi)} từ, cần hơn một nửa.")
        return self


class Question(Strict):
    id: Text = Field(max_length=200)
    question: Text = Field(max_length=4000)
    answer: Text = Field(max_length=4000)
    explanationVi: Text


class Choice(Question):
    options: list[Annotated[Text, Field(max_length=1000)]] = Field(min_length=2, max_length=12)

    @model_validator(mode="after")
    def check_choice(self) -> Self:
        if len(set(self.options)) != len(self.options) or self.answer not in self.options:
            raise ValueError("Đáp án phải trùng một trong các lựa chọn riêng biệt.")
        return self


class Listening(Choice):
    transcriptZh: Text = Field(max_length=2000)
    voice: Voice
    audioUrl: Text


class ReadingQuestion(Choice):
    passageZh: Text = Field(max_length=8000)


class Reorder(Question):
    type: Literal["reorder"]
    tokens: list[Text] = Field(min_length=2, max_length=16)

    @model_validator(mode="after")
    def check_reorder(self) -> Self:
        sentence = self.answer.rstrip("。！？.!?")

        @lru_cache(maxsize=None)
        def matches(offset: int, rest: tuple[str, ...]) -> bool:
            if not rest:
                return offset == len(sentence)
            return any(sentence.startswith(token, offset) and
                       matches(offset + len(token), rest[:i] + rest[i+1:]) for i, token in enumerate(rest))

        if not matches(0, tuple(self.tokens)):
            raise ValueError("Câu mẫu phải ghép đúng các cụm từ đã cho.")
        return self


class Paragraph(Question):
    type: Literal["paragraph"]
    keywords: list[Text] = Field(min_length=1)

    @model_validator(mode="after")
    def check_keywords(self) -> Self:
        if not all(word in self.answer for word in self.keywords):
            raise ValueError("Bài mẫu chưa dùng đủ từ khóa.")
        return self


class Sections(Strict):
    listening: list[Listening] = Field(min_length=1)
    reading: list[ReadingQuestion] = Field(min_length=1)
    writing: list[Annotated[Reorder | Paragraph, Field(discriminator="type")]]

    @model_validator(mode="after")
    def check_ids(self) -> Self:
        ids = [q.id for q in self.listening + self.reading + self.writing]
        if len(ids) != len(set(ids)):
            raise ValueError("Trùng mã câu hỏi.")
        return self


class MockExam(Strict):
    slug: Slug
    hskLevel: Level
    title: Text
    durationMinutes: int = Field(gt=0)
    sections: Sections

    @model_validator(mode="after")
    def check_skills(self) -> Self:
        if bool(self.sections.writing) != (self.hskLevel >= 3):
            raise ValueError("Chỉ HSK 3–6 có phần Viết.")
        return self


class Turn(Sentence):
    speaker: Text
    voice: Voice


class OfficeScenario(Strict):
    slug: Slug
    category: Category
    title: Text
    level: Level
    dialogue: list[Turn] = Field(min_length=6)
    keyPhrases: list[Example] = Field(min_length=1)
    roleplaySystemPrompt: Text

    @model_validator(mode="after")
    def check_speakers(self) -> Self:
        if len({turn.speaker for turn in self.dialogue}) != 2 or len({(turn.speaker, turn.voice) for turn in self.dialogue}) != 2:
            raise ValueError("Cần đúng hai nhân vật, mỗi người có giọng đọc nhất quán.")
        return self


CONTENT = {
    "vocab": TypeAdapter(list[Vocabulary]), "units": TypeAdapter(Unit),
    "exams": TypeAdapter(MockExam), "office": TypeAdapter(OfficeScenario),
}


def dump(model: Strict) -> dict:
    # Hai nhãn HSK được phép null; đường dẫn âm thanh chưa có phải được bỏ hẳn.
    value = model.model_dump(exclude_none=True)
    if isinstance(model, Vocabulary):
        value.update(hsk2Level=model.hsk2Level, hsk3Level=model.hsk3Level)
    return value


def load_content(kind: str, path: Path):
    validated = CONTENT[kind].validate_python(read_json(path))
    if kind == "vocab":
        if not validated:
            raise ValueError(f"Lô rỗng: {path.name}")
        return [dump(word) for word in validated]
    if validated.slug != path.stem:
        raise ValueError(f"Slug không khớp tên tệp {path.name}.")
    return dump(validated)
