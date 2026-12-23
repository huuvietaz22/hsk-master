"""Tiện ích ngoại tuyến dùng chung; bước ghép chỉ cần thư viện chuẩn Python."""

import argparse
import json
import os
import sys
import tempfile
from pathlib import Path

# Python trên Windows có thể chọn cp1252 khi chuyển hướng đầu ra của CLI.
if sys.platform == "win32":
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data" / "raw"
GENERATED = ROOT / "data" / "generated"
LEVELS = range(1, 7)


def read_json(path: Path):
    with path.open(encoding="utf-8-sig") as source:
        return json.load(source)


def write_json(path: Path, data) -> None:
    """Ghi nguyên tử để ngắt tiến trình không để lại checkpoint dở dang."""
    path.parent.mkdir(parents=True, exist_ok=True)
    output = tempfile.NamedTemporaryFile(mode="w", dir=path.parent, encoding="utf-8", newline="\n",
                                         suffix=".tmp", delete=False)
    temporary = Path(output.name)
    try:
        with output:
            json.dump(data, output, ensure_ascii=False, indent=2, allow_nan=False)
            output.write("\n")
            output.flush()
            os.fsync(output.fileno())
        temporary.replace(path)
    finally:
        temporary.unlink(missing_ok=True)


def positive(value: str) -> int:
    number = int(value)
    if number < 1:
        raise argparse.ArgumentTypeError("Giá trị phải là số nguyên dương.")
    return number


def primary_level(word: dict) -> int:
    return word["hsk2Level"] or word["hsk3Level"]
