"""Test dựng Part từ file bài làm — KHÔNG gọi Gemini thật."""

import io
import zipfile

import pytest
from fastapi import HTTPException

from app.storage import bytes_to_openai_content, bytes_to_part, docx_to_text

_DOCX_XML = """<?xml version="1.0" encoding="UTF-8"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p><w:r><w:t>Bai lam cua em:</w:t></w:r></w:p>
    <w:p>
      <w:r><w:t>for i in</w:t></w:r>
      <w:r><w:tab/><w:t>range(5):</w:t></w:r>
    </w:p>
    <w:p><w:r><w:t>{content}</w:t></w:r></w:p>
  </w:body>
</w:document>
"""


def make_docx(content: str = "print(i)") -> bytes:
    """Dựng file .docx tối thiểu thật (ZIP + word/document.xml)."""
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as archive:
        archive.writestr("word/document.xml", _DOCX_XML.format(content=content))
    return buffer.getvalue()


def test_docx_to_text_keeps_paragraphs_and_tabs() -> None:
    text = docx_to_text("bai.docx", make_docx())

    assert text.splitlines() == [
        "Bai lam cua em:",
        "for i in\trange(5):",
        "print(i)",
    ]


def test_docx_becomes_text_part_not_raw_bytes() -> None:
    part = bytes_to_part("bai.docx", make_docx())

    # Gemini không đọc được .docx nhị phân → buộc phải là Part dạng chữ.
    assert part.text is not None
    assert "print(i)" in part.text
    assert part.inline_data is None


def test_docx_detected_by_mime_when_name_has_no_extension() -> None:
    part = bytes_to_part(
        "bai-lam",
        make_docx(),
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    )

    assert part.text is not None
    assert "print(i)" in part.text


def test_should_reject_docx_that_is_not_a_zip() -> None:
    with pytest.raises(HTTPException) as exc:
        bytes_to_part("bai.docx", b"khong phai zip")

    assert exc.value.status_code == 400
    assert "Word" in exc.value.detail


def make_textless_docx() -> bytes:
    """Bài làm chỉ là ảnh chụp dán vào Word — không có node `w:t` nào."""
    body = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<w:document xmlns:w="http://schemas.openxmlformats.org/'
        'wordprocessingml/2006/main"><w:body><w:p><w:r><w:drawing/></w:r>'
        "</w:p></w:body></w:document>"
    )
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as archive:
        archive.writestr("word/document.xml", body)
    return buffer.getvalue()


def test_should_reject_docx_with_no_readable_text() -> None:
    with pytest.raises(HTTPException) as exc:
        bytes_to_part("anh-chup.docx", make_textless_docx())

    assert exc.value.status_code == 400
    assert "không có chữ nào đọc được" in exc.value.detail


def test_should_reject_legacy_doc_with_hint_to_save_as_docx() -> None:
    with pytest.raises(HTTPException) as exc:
        bytes_to_part("bai.doc", b"\xd0\xcf\x11\xe0 noi dung word cu")

    assert exc.value.status_code == 400
    assert ".docx" in exc.value.detail


def test_code_file_still_goes_through_as_text() -> None:
    part = bytes_to_part("index.html", b"<h1>Xin chao</h1>")

    assert part.text is not None
    assert "<h1>Xin chao</h1>" in part.text


def test_ipynb_becomes_text_part_with_extracted_cells() -> None:
    notebook_json = b"""{
        "cells": [
            {"cell_type": "markdown", "source": ["# Tieu de\\n", "Mo ta"]},
            {
                "cell_type": "code",
                "source": ["import math\\n", "print(math.pi)"],
                "outputs": [
                    {"text": ["3.141592653589793\\n"]},
                    {"data": {"image/png": "iVBORw0KGgoAAAANSUhEUgAA...base64..."}}
                ]
            }
        ]
    }"""
    part = bytes_to_part("solution.ipynb", notebook_json)

    assert part.text is not None
    assert "[Cell 1 - Markdown]" in part.text
    assert "# Tieu de" in part.text
    assert "[Cell 2 - Code]" in part.text
    assert "print(math.pi)" in part.text
    assert "3.141592653589793" in part.text
    assert "base64" not in part.text
    assert part.inline_data is None


def test_ipynb_with_html_payload_is_flagged_as_invalid_notebook() -> None:
    html_page = b"<!DOCTYPE html><html><head><title>Google Sheets</title></head></html>"
    part = bytes_to_part("1795877006066-ls3.ipynb", html_page)

    assert part.text is not None
    assert "KHÔNG phải Jupyter Notebook hợp lệ" in part.text
    assert "1795877006066-ls3.ipynb" in part.text


def test_ipynb_json_without_cells_is_flagged_as_invalid_notebook() -> None:
    part = bytes_to_part("lab.ipynb", b'["not", "a", "notebook"]')

    assert part.text is not None
    assert "KHÔNG phải Jupyter Notebook hợp lệ" in part.text


def test_ipynb_with_utf8_bom_and_nbformat_v3_worksheets_is_parsed_cleanly() -> None:
    bom_notebook = b'\xef\xbb\xbf{"nbformat": 3, "worksheets": [{"cells": [{"cell_type": "code", "input": ["x = 10\\n", "print(x)"]}]}]}'
    part = bytes_to_part("quad.ipynb", bom_notebook)

    assert part.text is not None
    assert "KHÔNG phải Jupyter Notebook hợp lệ" not in part.text
    assert "[Cell 1 - Code]" in part.text
    assert "print(x)" in part.text


# ---------- bytes_to_openai_content: cùng luật phân loại text/binary với
# bytes_to_part (dùng chung app.storage._classify), chỉ khác kiểu bọc ra. ----------


def test_openai_content_code_file_is_text_block() -> None:
    block = bytes_to_openai_content("index.html", b"<h1>Xin chao</h1>")

    assert block == {"type": "text", "text": "--- File: index.html ---\n<h1>Xin chao</h1>"}


def test_openai_content_ipynb_is_text_block() -> None:
    notebook_json = b"""{
        "cells": [
            {"cell_type": "code", "source": "print(42)", "outputs": [{"text": "42"}]}
        ]
    }"""
    block = bytes_to_openai_content("lab.ipynb", notebook_json)

    assert block["type"] == "text"
    assert "print(42)" in block["text"]
    assert "42" in block["text"]


def test_openai_content_docx_is_text_block() -> None:
    block = bytes_to_openai_content("bai.docx", make_docx())

    assert block["type"] == "text"
    assert "print(i)" in block["text"]


def test_openai_content_image_is_base64_image_url() -> None:
    png_bytes = b"\x89PNG\r\n\x1a\n" + b"\x00" * 20
    block = bytes_to_openai_content("anh.png", png_bytes, "image/png")

    assert block["type"] == "image_url"
    assert block["image_url"]["url"].startswith("data:image/png;base64,")


def test_openai_content_pdf_is_base64_file_block() -> None:
    pdf_bytes = b"%PDF-1.4\n" + b"\x00" * 20
    block = bytes_to_openai_content("de-bai.pdf", pdf_bytes, "application/pdf")

    assert block["type"] == "file"
    assert block["file"]["filename"] == "de-bai.pdf"
    assert block["file"]["file_data"].startswith("data:application/pdf;base64,")


def test_openai_content_rejects_legacy_doc_same_as_gemini_path() -> None:
    with pytest.raises(HTTPException) as exc:
        bytes_to_openai_content("bai.doc", b"\xd0\xcf\x11\xe0 noi dung word cu")

    assert exc.value.status_code == 400
    assert ".docx" in exc.value.detail
