"""File đính kèm lớn: chỉ đọc phần đầu — KHÔNG gọi Supabase/Gemini thật."""

import pytest

from app import storage
from app.storage import (
    ATTACHMENT_HEAD_BYTES,
    _total_size,
    download_attachment_as_openai_content,
    download_attachment_as_part,
    oversized_attachment_text,
)


def test_small_attachment_goes_through_unchanged() -> None:
    data = b"id,text\n1,hello\n"
    assert oversized_attachment_text("test_data.csv", data, False, len(data)) is None


def test_truncated_csv_keeps_only_whole_lines_and_says_it_was_cut() -> None:
    data = b"id,text\n1,hello\n2,half-row-cut-he"
    text = oversized_attachment_text("train_data.csv", data, True, 100 * 1024 * 1024)
    assert text is not None
    assert "1,hello" in text
    assert "half-row-cut" not in text
    assert "100.0 MB" in text
    assert "CHỈ PHẦN ĐẦU" in text


def test_zip_attachment_is_described_not_sent_as_bytes() -> None:
    text = oversized_attachment_text("train_data.zip", b"PK\x03\x04", False, 30_000_000)
    assert text is not None
    assert "File nén" in text


def test_large_binary_attachment_is_replaced_by_a_note() -> None:
    text = oversized_attachment_text("slides.pdf", b"%PDF-1.7", True, 20_000_000)
    assert text is not None
    assert "quá lớn" in text


def test_total_size_reads_content_range_before_content_length() -> None:
    assert _total_size("bytes 0-262143/104857600", "262144") == 104857600
    assert _total_size(None, "1234") == 1234
    assert _total_size(None, None) is None


def test_download_attachment_uses_head_and_wraps_note(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: list[int] = []

    def fake_head(bucket: str, path: str, max_bytes: int) -> tuple[bytes, bool, int | None]:
        calls.append(max_bytes)
        return b"a,b\n1,2\n3,", True, 50_000_000

    monkeypatch.setattr(storage, "_download_head", fake_head)

    part = download_attachment_as_part("assignment-specs", "c1/1700000000-att-train.csv")
    assert calls == [ATTACHMENT_HEAD_BYTES]
    assert part.text is not None
    assert "train.csv" in part.text
    assert "1,2" in part.text

    block = download_attachment_as_openai_content(
        "assignment-specs", "c1/1700000000-att-train.csv"
    )
    assert block["type"] == "text"
    assert "1,2" in block["text"]


def test_download_attachment_small_file_uses_normal_path(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(
        storage, "_download_head", lambda *_: (b"print('hi')", False, 11)
    )
    part = download_attachment_as_part("assignment-specs", "c1/1700000000-att-vocab.py")
    assert part.text is not None
    assert "print('hi')" in part.text
