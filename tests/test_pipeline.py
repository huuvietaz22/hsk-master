"""Kiểm thử ngoại tuyến: không dùng khóa AI, dịch vụ giọng nói hay database."""

import asyncio
import importlib
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from pipeline import ai, read_json, write_json
from pipeline.models import Listening, Reorder, Sentence
from pipeline.pronunciation import number, pinyin_from_numbers

enrich = importlib.import_module("02_enrich_vocab")
content = importlib.import_module("03_gen_content")


class PipelineTest(unittest.TestCase):
    def test_numbers_and_diacritics(self):
        for text in ("nü3 er2", "ni3 hao3", "xue2 sheng5", "liu2 shui3", "lü4 se4", "ou1 zhou1"):
            self.assertEqual(" ".join(map(number, pinyin_from_numbers(text).split())), text)

    def test_segment(self):
        raw = content.Line(zh="你好，老师！", py="Nǐ hǎo, lǎo shī!", vi="Em chào thầy!")
        line = content.segment(raw)
        self.assertEqual("".join(w["text"] for w in line["words"]), raw.zh)
        self.assertEqual(" ".join(w["toneNumbers"] for w in line["words"] if w["toneNumbers"]), "ni3 hao3 lao3 shi1")
        with self.assertRaises(ValueError):
            content.segment(raw.model_copy(update={"py": "Nǐ hǎo"}))
        line["words"].pop()
        with self.assertRaises(ValueError):
            Sentence.model_validate(line)

    def test_retry_and_cleaner(self):
        calls = []

        def complete(**kwargs):
            calls.append(kwargs)
            value = "không hợp lệ" if len(calls) < 4 else 'Lời dẫn\n```json\n{"ok":true}\n```'
            return SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(content=value))])

        sdk = SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=complete)))
        with patch.object(ai, "client", return_value=(sdk, "test")), patch.object(ai.time, "sleep") as sleep:
            self.assertEqual(ai.ask("Kiểm tra", {}, lambda value: value), {"ok": True})
            self.assertEqual([call.args[0] for call in sleep.call_args_list], [1, 2, 4])

    def test_batch_checkpoint(self):
        source = [{"hanzi": "我", "pinyin": "wǒ", "toneNumbers": "wo3", "hsk2Level": 1, "hsk3Level": None}]
        response = [{"hanzi": "我", "hanViet": "ngã", "partOfSpeech": "Đại từ", "meaningVi": "tôi",
                     "radical": "戈 (qua)", "mnemonic": "Nhìn phần giống bàn tay và nhớ động tác chỉ vào mình.",
                     "examples": [{"zh": "我爱你。", "py": "Wǒ ài nǐ.", "vi": "Tôi yêu bạn."},
                                  {"zh": "我是学生。", "py": "Wǒ shì xuésheng.", "vi": "Tôi là học sinh."}]}]
        with tempfile.TemporaryDirectory() as folder, patch.object(enrich, "GENERATED", Path(folder)), \
                patch.object(enrich, "ask", side_effect=lambda task, payload, validate: validate(response)) as mock:
            enrich.enrich(1, source, 20, 1)
            enrich.enrich(1, source, 5, None)
            mock.assert_called_once()
            path = Path(folder) / "vocab" / "hsk1_batch_001.json"
            self.assertIsNone(read_json(path)[0]["hsk3Level"])
            with self.assertRaises(ValueError):
                enrich.validate_batch(response * 2, source)

    def test_offline_audio_checkpoint(self):
        audio = importlib.import_module("04_gen_audio")
        calls = []
        active = peak = 0

        async def fake(text, voice, destination):
            nonlocal active, peak
            active += 1
            peak = max(active, peak)
            calls.append((text, voice))
            await asyncio.sleep(0)
            active -= 1
            destination.write_bytes(b"offline fixture")

        with tempfile.TemporaryDirectory() as folder:
            base = Path(folder)
            file = base / "exams" / "hsk1-full-1.json"
            choice = {"question": "谁是老师？", "answer": "爸爸", "options": ["妈妈", "爸爸"],
                      "explanationVi": "Bố là giáo viên."}
            listening = [{**choice, "id": f"l{i}", "audioUrl": "/api/audio?exam=hsk1-full-1",
                          "voice": "female" if i % 2 == 0 else "male", "transcriptZh": text}
                         for i, text in enumerate(["爸爸是老师。", "我爸爸是老师。", "爸爸是老师。", "爸爸是老师，妈妈是医生。"]) ]
            write_json(file, {"slug": file.stem, "title": "Thi thử HSK 1", "durationMinutes": 40, "hskLevel": 1,
                              "sections": {"listening": listening, "reading": [{**choice, "id": "r1", "passageZh": "爸爸是老师。"}], "writing": []}})
            for level in ("2", "1", "all"):
                status = audio.main(["--level", level, "--concurrency", "2"], generated=base,
                                    audio_dir=base / "audio", synthesize=fake)
                self.assertEqual(status, 0)
                self.assertEqual(len(calls), 0 if level == "2" else 3)
            self.assertEqual(peak, 2)
            self.assertEqual({voice for _, voice in calls}, set(audio.VOICES.values()))
            for question in read_json(file)["sections"]["listening"]:
                self.assertTrue((base / question["audioUrl"].lstrip("/")).is_file())

    def test_exam_and_unit_shapes(self):
        for count in range(1, 400):
            sizes = content.sizes(count)
            self.assertTrue(all(15 <= n <= 18 for n in sizes))
            self.assertLessEqual(sum(sizes), count)
            if count >= 75:
                self.assertEqual(sum(sizes), count)
        self.assertEqual(content.questions(1, "hsk1-full-1", "paragraph", 0, []), [])
        for level, (_, listen, read, reorder, paragraph) in content.BLUEPRINT.items():
            self.assertTrue(listen and read)
            self.assertEqual(bool(reorder + paragraph), level >= 3)
        with self.assertRaises(ValueError):
            Listening(id="l1", question="他是谁？", answer="老师", options=["学生", "学生"],
                      explanationVi="Người nói là giáo viên.", transcriptZh="我是老师。", voice="male", audioUrl="/audio/a.mp3")
        with self.assertRaises(ValueError):
            Reorder(id="w1", type="reorder", question="Sắp xếp thành câu.", tokens=["老师", "我", "是"],
                    answer="我是学生。", explanationVi="Dùng 是 để giới thiệu.")


if __name__ == "__main__":
    unittest.main()
