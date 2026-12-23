"""Tạo MP3 tĩnh cho bài học. Khi chạy, edge-tts gửi phần tiếng Trung cần đọc đến dịch vụ trực tuyến."""

from __future__ import annotations

import argparse
import asyncio
import hashlib
import shutil
import sys
import tempfile
from collections import defaultdict
from collections.abc import Awaitable, Callable, Iterator
from itertools import cycle
from pathlib import Path

if sys.flags.isolated:
    sys.path.insert(0, str(Path(__file__).resolve().parent))

from pipeline import GENERATED, LEVELS, ROOT, positive, primary_level, read_json, write_json
from pipeline.models import load_content

AUDIO = ROOT / "public" / "audio"
FOLDERS = {"vocab": "vocab", "units": "reading", "exams": "exam", "office": "office"}
VOICES = {"female": "zh-CN-XiaoxiaoNeural", "male": "zh-CN-YunxiNeural"}
Synthesizer = Callable[[str, str, Path], Awaitable[None]]


async def save_edge_tts(text: str, voice: str, destination: Path) -> None:
    try:
        import edge_tts
    except ImportError as error:
        raise RuntimeError("Không nạp được edge-tts. Hãy kiểm tra môi trường Python.") from error
    await edge_tts.Communicate(text=text, voice=voice).save(str(destination))


def tracks(kind: str, data, narrators: dict[int, Iterator[str]]):
    """Mỗi mục gồm đối tượng sở hữu audioUrl, văn bản tiếng Trung và tên giọng Edge."""
    if kind == "vocab":
        for word in data:
            level = primary_level(word)
            if level in narrators:
                yield word, word["hanzi"].strip(), next(narrators[level])
    elif kind == "units":
        voices = narrators[data["hskLevel"]]
        reading = data["reading"]
        paragraphs = reading["paragraphs"]
        yield reading, "\n".join(p["zh"] for p in paragraphs), next(voices)
        for paragraph in paragraphs:
            yield paragraph, paragraph["zh"], next(voices)
    elif kind == "exams":
        for question in data["sections"]["listening"]:
            yield question, question["transcriptZh"].strip(), VOICES[question["voice"]]
    elif kind == "office":
        # Bước 03 gán giọng theo nhân vật; load_content kiểm tra tính nhất quán.
        for turn in data["dialogue"]:
            yield turn, turn["zh"], VOICES[turn["voice"]]


async def ensure_mp3(text: str, voice: str, folder: Path, sources: dict[str, Path],
                     limit: asyncio.Semaphore, synthesize: Synthesizer) -> tuple[str, bool]:
    if not text.strip():
        raise ValueError("Nội dung cần đọc trống.")
    name = hashlib.sha256(f"{voice}\0{text}".encode("utf-8")).hexdigest() + ".mp3"
    path = folder / name
    url = f"/audio/{folder.name}/{name}"
    if path.is_file() and path.stat().st_size > 0:
        sources[name] = path
        return url, False

    async with limit:
        folder.mkdir(parents=True, exist_ok=True)
        # Đóng tệp trước khi Edge mở lại trên Windows. Đổi tên trong cùng thư mục.
        with tempfile.NamedTemporaryFile(dir=folder, suffix=".tmp", delete=False) as output:
            temporary = Path(output.name)
        try:
            source = sources.get(name)
            if source is None:
                await synthesize(text, voice, temporary)
            else:
                # Cùng nội dung và giọng, nhưng cần URL trong một thư mục khác.
                shutil.copyfile(source, temporary)
            if not temporary.is_file() or temporary.stat().st_size == 0:
                raise ValueError("Không nhận được dữ liệu MP3.")
            temporary.replace(path)
        finally:
            temporary.unlink(missing_ok=True)
    sources[name] = path
    return url, True


async def generate_audio(level: str, concurrency: int, *, generated: Path, audio_dir: Path,
                         synthesize: Synthesizer) -> int:
    if concurrency < 1:
        raise ValueError("Số tác vụ đồng thời phải là số nguyên dương.")
    levels = set(LEVELS) if level == "all" else {int(level)}
    limit = asyncio.Semaphore(concurrency)
    sources = {}
    created = reused = failed = updated = file_errors = 0

    for kind, folder in FOLDERS.items():
        selected = levels & {1, 2} if kind == "vocab" else levels
        if not selected:
            continue
        # Tách bộ đếm theo cấp để --level all và chạy riêng từng cấp cho cùng URL.
        narrators = {n: cycle(VOICES.values()) for n in selected}
        for path in sorted((generated / kind).glob("*.json")):
            try:
                stamp = path.stat().st_mtime_ns
                data = read_json(path)
                if kind == "vocab":
                    if data and not any(primary_level(word) in selected for word in data):
                        continue
                elif data["level" if kind == "office" else "hskLevel"] not in selected:
                    continue
                # Kiểm tra hợp đồng, nhưng sửa bản gốc để không chuẩn hóa lại chuỗi
                # hay làm mất các trường tùy chọn có giá trị null khi ghi JSON.
                load_content(kind, path)

                # Xử lý tuần tự từng tệp; trong một tệp chỉ tạo một tác vụ cho
                # mỗi cặp văn bản/giọng, kể cả khi nhiều vị trí cùng dùng nó.
                jobs = defaultdict(list)
                for target, text, voice in tracks(kind, data, narrators):
                    jobs[text, voice].append(target)
                results = await asyncio.gather(*(
                    ensure_mp3(text, voice, audio_dir / folder, sources, limit, synthesize)
                    for text, voice in jobs
                ), return_exceptions=True)

                changed = False
                for targets, result in zip(jobs.values(), results):
                    if isinstance(result, BaseException):
                        failed += 1
                        print(f"{path.name}: không tạo được âm thanh: {result}", file=sys.stderr)
                        continue
                    url, is_new = result
                    if is_new:
                        created += 1
                    else:
                        reused += 1
                    for target in targets:
                        if target.get("audioUrl") != url:
                            target["audioUrl"] = url
                            changed = True
                if changed:
                    if path.stat().st_mtime_ns != stamp:
                        raise ValueError("Tệp đã thay đổi trong lúc tạo âm thanh, hãy chạy lại.")
                    write_json(path, data)
                    updated += 1
            except (OSError, ValueError, KeyError, TypeError) as error:
                file_errors += 1
                print(f"{path.name}: không xử lý được tệp: {error}", file=sys.stderr)

    status = 1 if failed or file_errors else 0
    print(f"Bước 04: tạo {created} MP3, dùng lại {reused}, cập nhật {updated} tệp JSON; "
          f"lỗi {failed} bản âm thanh và {file_errors} tệp JSON.",
          file=sys.stderr if status else sys.stdout)
    return status


def main(argv: list[str] | None = None, *, generated: Path = GENERATED, audio_dir: Path = AUDIO,
         synthesize: Synthesizer = save_edge_tts) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--level", choices=[*map(str, LEVELS), "all"], default="all")
    parser.add_argument("--concurrency", type=positive, default=4)
    args = parser.parse_args(argv)
    return asyncio.run(generate_audio(args.level, args.concurrency, generated=generated,
                                      audio_dir=audio_dir, synthesize=synthesize))


if __name__ == "__main__":
    sys.exit(main())
