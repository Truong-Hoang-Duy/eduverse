"""Dựng nội dung file cho AI (Gemini Part / OpenAI content block) từ file
Storage (đề bài) hoặc bytes inline (bài làm)."""

import base64
import io
import json
import mimetypes
import urllib.parse
import urllib.request
import zipfile
from typing import Literal
from xml.etree import ElementTree

from fastapi import HTTPException
from google.genai import types
from supabase import Client, create_client

from app.config import get_settings

_CODE_EXTENSIONS = {
    ".py", ".js", ".mjs", ".cjs", ".ts", ".jsx", ".tsx", ".html", ".htm", ".css",
    ".scss", ".json", ".xml", ".yml", ".yaml", ".java", ".c", ".h", ".cpp", ".hpp",
    ".cs", ".php", ".rb", ".go", ".rs", ".kt", ".swift", ".dart", ".lua", ".r",
    ".sql", ".sh", ".bat", ".ipynb", ".vue", ".svelte", ".md", ".txt", ".csv",
}

# Chữ ký đầu file để phát hiện file hỏng/bị mã hóa TRƯỚC khi gửi Gemini
# (Gemini chỉ trả "Unable to process input image" rất khó hiểu).
_MAGIC_BYTES: dict[str, bytes] = {
    "image/png": b"\x89PNG\r\n\x1a\n",
    "image/jpeg": b"\xff\xd8\xff",
    "image/gif": b"GIF8",
    "application/pdf": b"%PDF",
}

# Phần mềm DLP/mã hóa của doanh nghiệp chèn marker này vào đầu file. Trình duyệt
# không được giải mã nên upload lên là bytes đã mã hóa.
_ENCRYPTED_MARKERS = (b"SECURE FILE", b"This file is encrypted")

ENCRYPTED_HINT = (
    "File \"{name}\" đang bị phần mềm bảo mật của công ty mã hóa nên hệ thống "
    "không đọc được nội dung thật. Hãy lưu file sang thư mục không bị mã hóa "
    "(VD Desktop cá nhân), hoặc dùng file .txt/.md, rồi upload lại."
)

# Gemini KHÔNG đọc được .docx trực tiếp (không nằm trong danh sách mime nó nhận),
# nên phải tự trích chữ. .docx là file ZIP chứa word/document.xml → zipfile +
# ElementTree của stdlib là đủ, không cần thêm dependency (python-docx/mammoth).
DOCX_MIME = (
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
)
_W_NS = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"

# Word/Excel/PowerPoint đời cũ là định dạng nhị phân đóng — không trích được chữ
# bằng stdlib. ⚠️ Bản đối chiếu phía web ở `web/src/lib/file-check.ts`
# (BLOCKED_EXTENSIONS) — sửa một bên nhớ xem bên kia.
_LEGACY_OFFICE = {
    ".doc": "Word đời cũ (.doc)",
    ".xls": "Excel đời cũ (.xls)",
    ".ppt": "PowerPoint đời cũ (.ppt)",
}


def _reject_if_unreadable(name: str, data: bytes) -> None:
    """Chặn sớm file bị mã hóa để báo lỗi cho người dùng biết đường xử lý."""
    head = data[:512]
    if any(marker in head for marker in _ENCRYPTED_MARKERS):
        raise HTTPException(status_code=400, detail=ENCRYPTED_HINT.format(name=name))


def docx_to_text(name: str, data: bytes) -> str:
    """Trích toàn bộ chữ trong .docx (kể cả bảng) theo từng đoạn `w:p`."""
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            document_xml = archive.read("word/document.xml")
        root = ElementTree.fromstring(document_xml)
    except (zipfile.BadZipFile, KeyError, ElementTree.ParseError) as exc:
        raise HTTPException(
            status_code=400,
            detail=(
                f"File \"{name}\" không phải file Word (.docx) đọc được — có thể "
                "bị hỏng, bị phần mềm bảo mật mã hóa, hoặc thực chất là .doc đời "
                "cũ đổi tên. Hãy mở bằng Word rồi \"Lưu thành\" .docx và thử lại."
            ),
        ) from exc

    paragraphs: list[str] = []
    for para in root.iter(f"{_W_NS}p"):
        chunks: list[str] = []
        for node in para.iter():
            if node.tag == f"{_W_NS}t":
                chunks.append(node.text or "")
            elif node.tag == f"{_W_NS}tab":
                chunks.append("\t")
            elif node.tag in (f"{_W_NS}br", f"{_W_NS}cr"):
                chunks.append("\n")
        paragraphs.append("".join(chunks))

    text = "\n".join(paragraphs).strip()
    if not text:
        raise HTTPException(
            status_code=400,
            detail=(
                f"File Word \"{name}\" không có chữ nào đọc được (bài làm có thể "
                "chỉ là ảnh chụp dán vào Word). Hãy dán code dạng chữ, hoặc lưu "
                "thành .pdf để hệ thống đọc được ảnh."
            ),
        )
    return text


def ipynb_to_text(name: str, data: bytes) -> str:
    """Trích xuất mã nguồn và markdown từ Jupyter Notebook (.ipynb).

    Lấy code cells, markdown cells và text outputs (bỏ ảnh base64 trong outputs
    để tránh tràn token khi gửi AI). Hỗ trợ cả UTF-8 BOM (`utf-8-sig`) lẫn
    notebook v3 (`worksheets[].cells`). Nếu không phải JSON notebook hợp lệ thì
    đính kèm cảnh báo hệ thống để AI không chấm nhầm nội dung HTML/lỗi tải.
    """
    raw_str = data.decode("utf-8-sig", errors="replace")
    invalid_notice = (
        f"[CẢNH BÁO HỆ THỐNG] File \"{name}\" có đuôi .ipynb nhưng KHÔNG phải "
        "Jupyter Notebook hợp lệ (không đọc được JSON notebook) — có thể file bị hỏng "
        "hoặc hệ thống đã tải nhầm nội dung. Đừng mô tả nội dung bên dưới như bài làm "
        "thật; hãy báo giáo viên kiểm tra lại file gốc.\n--- Nội dung thô ---\n"
    )
    try:
        nb = json.loads(raw_str)
    except ValueError:
        return invalid_notice + raw_str

    cells: list[object] | None = None
    if isinstance(nb, dict):
        if isinstance(nb.get("cells"), list):
            cells = nb["cells"]
        elif isinstance(nb.get("worksheets"), list):
            merged: list[object] = []
            for ws in nb["worksheets"]:
                if isinstance(ws, dict) and isinstance(ws.get("cells"), list):
                    merged.extend(ws["cells"])
            cells = merged

    if not isinstance(cells, list):
        return invalid_notice + raw_str

    parts: list[str] = []
    for idx, cell in enumerate(cells, start=1):
        if not isinstance(cell, dict):
            continue
        cell_type = cell.get("cell_type", "code")
        source = cell.get("source", cell.get("input", ""))
        if isinstance(source, list):
            source_text = "".join(str(line) for line in source).strip()
        else:
            source_text = str(source).strip()

        if not source_text:
            continue

        if cell_type == "markdown":
            parts.append(f"# [Cell {idx} - Markdown]\n{source_text}")
        elif cell_type == "code":
            cell_str = f"# [Cell {idx} - Code]\n{source_text}"
            outputs = cell.get("outputs", [])
            output_texts: list[str] = []
            if isinstance(outputs, list):
                for out in outputs:
                    if not isinstance(out, dict):
                        continue
                    if "text" in out:
                        t = out["text"]
                        text_str = "".join(t) if isinstance(t, list) else str(t)
                        if text_str.strip():
                            output_texts.append(text_str.strip())
                    elif "data" in out and isinstance(out["data"], dict):
                        data_obj = out["data"]
                        if "text/plain" in data_obj:
                            t = data_obj["text/plain"]
                            text_str = "".join(t) if isinstance(t, list) else str(t)
                            if text_str.strip():
                                output_texts.append(text_str.strip())
                    elif out.get("output_type") == "error":
                        ename = out.get("ename", "")
                        evalue = out.get("evalue", "")
                        output_texts.append(f"Error: {ename}: {evalue}".strip())

            if output_texts:
                combined_output = "\n".join(output_texts)
                if len(combined_output) > 2000:
                    combined_output = combined_output[:2000] + "\n... [Output truncated]"
                cell_str += f"\n# [Output]\n# " + combined_output.replace("\n", "\n# ")
            parts.append(cell_str)
        else:
            parts.append(f"# [Cell {idx} - {cell_type}]\n{source_text}")

    if not parts:
        return raw_str
    return "\n\n".join(parts)


def _supabase() -> Client:
    settings = get_settings()
    return create_client(settings.supabase_url, settings.supabase_service_key)


def _is_code_file(name: str) -> bool:
    return any(name.lower().endswith(ext) for ext in _CODE_EXTENSIONS)


def _classify(
    name: str, data: bytes, mime: str | None = None
) -> tuple[Literal["text", "binary"], str, str | None]:
    """Quyết định file là TEXT hay BINARY — DÙNG CHUNG cho cả Gemini lẫn OpenAI.

    Trả (kind, text, resolved_mime): `text` chỉ có nghĩa khi kind=="text"
    (rỗng khi "binary"); `resolved_mime` chỉ có nghĩa khi kind=="binary". Tách
    khỏi `bytes_to_part` để `bytes_to_openai_content` không phải chép lại luật
    docx/.doc cũ/magic-bytes — hai provider phải coi cùng 1 file là text hay
    nhị phân GIỐNG NHAU.
    """
    _reject_if_unreadable(name, data)

    if not mime:
        mime, _ = mimetypes.guess_type(name)

    lowered = name.lower()

    legacy = next((v for k, v in _LEGACY_OFFICE.items() if lowered.endswith(k)), None)
    if legacy:
        raise HTTPException(
            status_code=400,
            detail=(
                f"File \"{name}\" là {legacy} — định dạng này không trích được "
                "chữ. Hãy mở bằng Word/Office rồi \"Lưu thành\" .docx (hoặc .pdf) "
                "và thử lại."
            ),
        )

    # Đặt TRƯỚC nhánh text: mimetypes đoán .docx ra mime riêng (không phải text/*)
    # nên nếu để rơi xuống dưới sẽ gửi bytes ZIP thô cho AI và nó từ chối.
    if lowered.endswith(".docx") or mime == DOCX_MIME:
        return "text", docx_to_text(name, data), None

    if lowered.endswith(".ipynb"):
        return "text", ipynb_to_text(name, data), None

    if not mime or mime.startswith("text/") or _is_code_file(name):
        return "text", data.decode("utf-8", errors="replace"), None

    # Ảnh/PDF hỏng → báo rõ thay vì để AI trả lỗi khó hiểu.
    expected = _MAGIC_BYTES.get(mime)
    if expected and not data.startswith(expected):
        raise HTTPException(
            status_code=400,
            detail=(
                f"File \"{name}\" không phải {mime} hợp lệ (nội dung không khớp "
                "định dạng). File có thể bị hỏng hoặc bị phần mềm bảo mật mã hóa — "
                "hãy thử upload lại bằng file khác."
            ),
        )
    return "binary", "", mime


def bytes_to_part(name: str, data: bytes, mime: str | None = None) -> types.Part:
    """Bọc bytes thành Part cho Gemini: code/text dạng text, còn lại (PDF/ảnh) nhị phân."""
    kind, text, resolved_mime = _classify(name, data, mime)
    if kind == "text":
        return types.Part.from_text(text=f"--- File: {name} ---\n{text}")
    return types.Part.from_bytes(data=data, mime_type=resolved_mime)


def bytes_to_openai_content(name: str, data: bytes, mime: str | None = None) -> dict:
    """Bọc bytes thành 1 content block Chat Completions của OpenAI.

    Ảnh đi qua `image_url` kiểu data URI base64 (chuẩn OpenAI hỗ trợ file
    nhị phân qua chat, không cần Files API riêng); PDF qua `file` cùng cách.
    """
    kind, text, resolved_mime = _classify(name, data, mime)
    if kind == "text":
        return {"type": "text", "text": f"--- File: {name} ---\n{text}"}

    b64 = base64.b64encode(data).decode("ascii")
    mime_type = resolved_mime or "application/octet-stream"
    if mime_type == "application/pdf":
        return {
            "type": "file",
            "file": {
                "filename": name,
                "file_data": f"data:{mime_type};base64,{b64}",
            },
        }
    return {
        "type": "image_url",
        "image_url": {"url": f"data:{mime_type};base64,{b64}"},
    }


def _download_bytes(bucket: str, path: str) -> bytes:
    try:
        return _supabase().storage.from_(bucket).download(path)
    except Exception as exc:
        raise HTTPException(
            status_code=404, detail=f"Không tải được file: {bucket}/{path}"
        ) from exc


def _clean_spec_filename(path: str) -> str:
    raw_name = path.split("/")[-1]
    # Bỏ tiền tố timestamp vd: 1729600000-hw3_data.csv hoặc 1729600000-att-hw3_data.csv
    parts = raw_name.split("-")
    if len(parts) >= 2 and parts[0].isdigit():
        if parts[1] == "att" and len(parts) >= 3:
            return "-".join(parts[2:])
        return "-".join(parts[1:])
    return raw_name


# File đính kèm (dữ liệu CSV/JSON...) có thể nặng hàng chục MB: chỉ lấy phần đầu
# đủ để AI nắm cấu trúc dữ liệu, không kéo cả file về mỗi lần chấm (tốn băng
# thông Supabase) và không nhồi quá giới hạn đầu vào của model.
ATTACHMENT_HEAD_BYTES = 256 * 1024

_ARCHIVE_EXTENSIONS = (".zip", ".rar", ".7z", ".tar", ".gz", ".bz2", ".xz")


def _format_size(n: int) -> str:
    if n >= 1024 * 1024:
        return f"{n / (1024 * 1024):.1f} MB"
    return f"{max(1, round(n / 1024))} KB"


def _total_size(content_range: str | None, content_length: str | None) -> int | None:
    """Kích thước THẬT của file: lấy từ `Content-Range: bytes 0-N/TOTAL` (206),
    hoặc `Content-Length` khi server bỏ qua Range và trả cả file (200)."""
    if content_range and "/" in content_range:
        tail = content_range.rsplit("/", 1)[1].strip()
        if tail.isdigit():
            return int(tail)
    if content_length and content_length.isdigit():
        return int(content_length)
    return None


def _download_head(bucket: str, path: str, max_bytes: int) -> tuple[bytes, bool, int | None]:
    """Tải tối đa `max_bytes` đầu file qua HTTP Range.

    Trả (bytes, truncated, total_size). Dùng urllib của stdlib thay vì client
    supabase-py vì client đó không hỗ trợ Range.
    """
    settings = get_settings()
    key = settings.supabase_service_key
    url = (
        f"{settings.supabase_url.rstrip('/')}/storage/v1/object/"
        f"{bucket}/{urllib.parse.quote(path, safe='/')}"
    )
    req = urllib.request.Request(
        url,
        headers={
            "apikey": key,
            "Authorization": f"Bearer {key}",
            "Range": f"bytes=0-{max_bytes - 1}",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = resp.read(max_bytes + 1)
            total = _total_size(
                resp.headers.get("Content-Range"), resp.headers.get("Content-Length")
            )
    except Exception as exc:
        raise HTTPException(
            status_code=404, detail=f"Không tải được file: {bucket}/{path}"
        ) from exc
    truncated = len(data) > max_bytes or (total is not None and total > len(data))
    return data[:max_bytes], truncated, total


def oversized_attachment_text(
    name: str, data: bytes, truncated: bool, total: int | None
) -> str | None:
    """Nội dung chữ thay thế cho file đính kèm AI không nên/không thể đọc trọn.

    None = file bình thường, cứ đi đường `bytes_to_part` như cũ.
    """
    lowered = name.lower()
    size_label = _format_size(total if total is not None else len(data))

    if lowered.endswith(_ARCHIVE_EXTENSIONS):
        return (
            f"--- File đính kèm: {name} ({size_label}) ---\n"
            "[File nén — AI không đọc nội dung bên trong; dựa vào mô tả dữ liệu "
            "trong đề bài.]"
        )
    if not truncated:
        return None

    looks_text = _is_code_file(name) or lowered.endswith(".tsv")
    if looks_text and b"\x00" not in data[:4096]:
        text = data.decode("utf-8", errors="replace")
        # Bỏ dòng cuối bị cắt dở để AI không đọc một bản ghi CSV hỏng.
        if "\n" in text:
            text = text[: text.rfind("\n")]
        return (
            f"--- File: {name} (CHỈ PHẦN ĐẦU {_format_size(len(data))} / {size_label}) ---\n"
            f"{text}\n"
            "[... file gốc còn dài hơn — phần trên chỉ để nắm cấu trúc dữ liệu]"
        )
    return (
        f"--- File đính kèm: {name} ({size_label}) ---\n"
        "[File quá lớn nên không gửi nội dung cho AI; dựa vào mô tả trong đề bài.]"
    )


def download_attachment_as_part(bucket: str, path: str) -> types.Part:
    """Như `download_as_part` nhưng chỉ đọc phần đầu file đính kèm lớn."""
    name = _clean_spec_filename(path)
    data, truncated, total = _download_head(bucket, path, ATTACHMENT_HEAD_BYTES)
    note = oversized_attachment_text(name, data, truncated, total)
    if note is not None:
        return types.Part.from_text(text=note)
    return bytes_to_part(name, data)


def download_attachment_as_openai_content(bucket: str, path: str) -> dict:
    """Bản OpenAI của `download_attachment_as_part`."""
    name = _clean_spec_filename(path)
    data, truncated, total = _download_head(bucket, path, ATTACHMENT_HEAD_BYTES)
    note = oversized_attachment_text(name, data, truncated, total)
    if note is not None:
        return {"type": "text", "text": note}
    return bytes_to_openai_content(name, data)


def download_as_part(bucket: str, path: str) -> types.Part:
    """Tải 1 file từ Storage và bọc thành Part cho Gemini (multimodal)."""
    return bytes_to_part(_clean_spec_filename(path), _download_bytes(bucket, path))


def download_as_openai_content(bucket: str, path: str) -> dict:
    """Tải 1 file từ Storage và bọc thành content block cho OpenAI."""
    return bytes_to_openai_content(_clean_spec_filename(path), _download_bytes(bucket, path))
