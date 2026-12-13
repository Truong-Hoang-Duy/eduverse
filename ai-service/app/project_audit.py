"""Phân tích & kiểm tra chất lượng dữ liệu sản phẩm cuối khóa (SPCK).

Mục tiêu:
- Làm sạch tiêu đề / tính năng do học viên copy-paste (bỏ ALL CAPS, bỏ rác Markdown `##`, `**`, backtick).
- Kiểm tra chính xác các đường dẫn thực tế:
  + Slide thuyết trình (Canva `canva.com` / `canva.link`, Google Slides, PowerPoint Online, Pitch, Prezi, Gamma...)
  + Kho mã nguồn GitHub (`github.com/<owner>/<repo>`, phát hiện dán nhầm Google Drive / Canva / localhost / chỉ trang chủ)
  + Link chạy thử trực tuyến (`demo_url`, phát hiện dán nhầm Drive / GitHub / slide / localhost / trùng repo)
- Trả về tín hiệu sự thật 100% để prompt AI nhận xét đúng thực tế (cấm bịa giao diện, khen đúng điểm đã làm, nhắc khéo đúng chỗ thiếu hoặc dán nhầm đường dẫn).
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Literal
from urllib.parse import urlparse

UrlKind = Literal[
    "slide",
    "github_repo",
    "git_repo",
    "github_incomplete",
    "google_drive",
    "localhost",
    "live_demo",
    "invalid",
]

SlideStatus = Literal["present", "misplaced", "wrong_link", "missing"]
RepoStatus = Literal[
    "valid",
    "wrong_drive",
    "wrong_slide",
    "wrong_demo",
    "wrong_localhost",
    "wrong_incomplete",
    "wrong_other",
    "missing",
]
DemoStatus = Literal[
    "valid",
    "wrong_drive",
    "wrong_slide",
    "wrong_repo",
    "wrong_localhost",
    "wrong_other",
    "missing",
]

_URL_RE = re.compile(r"https?://[^\s<>\"')]+", flags=re.IGNORECASE)

_GITHUB_RESERVED_SEGMENTS = frozenset(
    {
        "features",
        "pricing",
        "login",
        "signup",
        "join",
        "explore",
        "marketplace",
        "settings",
        "notifications",
        "pulls",
        "issues",
        "new",
        "organizations",
        "orgs",
        "topics",
        "collections",
        "sponsors",
        "about",
        "contact",
        "security",
        "enterprise",
    }
)

_SLIDE_HOSTS = frozenset(
    {
        "canva.link",
        "slides.google.com",
        "slides.com",
        "pitch.com",
        "prezi.com",
        "gamma.app",
        "beautiful.ai",
        "slidesgo.com",
        "powerpoint.office.com",
        "sway.office.com",
    }
)

_FEATURE_HEADER_RE = re.compile(
    r"^(?:#{1,6}\s*)?(?:\*\*)?\s*(?:các\s+)?(?:chức\s+năng|tính\s+năng)(?:\s+chính)?(?:\s+của\s+(?:dự\s+án|sản\s+phẩm))?\s*:?\s*(?:\*\*)?$",
    flags=re.IGNORECASE,
)

_LEADING_BULLET_RE = re.compile(r"^(?:[-*•+]\s+|\d+[.)]\s*)")
_MARKDOWN_BOLD_RE = re.compile(r"\*\*(.+?)\*\*")
_MARKDOWN_CODE_RE = re.compile(r"`([^`]+)`")
_LATEX_R2_RE = re.compile(r"\$\s*R\^2\s*(?:=\s*([^$]+))?\$", flags=re.IGNORECASE)

_KNOWN_ACRONYMS = frozenset(
    {
        "AI",
        "ML",
        "SQL",
        "API",
        "HTML",
        "CSS",
        "JS",
        "UI",
        "UX",
        "2D",
        "3D",
        "USD",
        "VND",
        "PSA",
        "CSV",
        "PDF",
        "KPI",
        "HR",
        "EDA",
        "MAE",
        "MSE",
        "RMSE",
        "IQR",
        "CS",
        "CSA",
        "CSB",
        "CSI",
        "IT",
        "VN",
        "GAME",
        "STEAM",
        "PYTHON",
        "LINEAR",
        "REGRESSION",
    }
)


def normalize_url_for_compare(raw: str | None) -> str:
    if not raw:
        return ""
    cleaned = raw.strip().rstrip("/")
    return cleaned.lower()


def extract_urls(text: str | None) -> list[str]:
    if not text:
        return []
    return [m.group(0).rstrip(".,;:") for m in _URL_RE.finditer(text)]


def _host_matches(host: str, domain: str) -> bool:
    return host == domain or host.endswith(f".{domain}")


def classify_url(raw_url: str | None) -> tuple[UrlKind, str | None]:
    """Phân loại URL và trả về `(kind, platform_label)`."""
    if not raw_url or not raw_url.strip():
        return ("invalid", None)

    url = raw_url.strip()
    if url.lower().startswith("file://"):
        return ("localhost", "tệp cục bộ")

    parsed = urlparse(url)
    scheme = (parsed.scheme or "").lower()
    host = (parsed.hostname or "").lower()
    path = (parsed.path or "").strip()
    segments = [seg for seg in path.split("/") if seg]

    if scheme not in ("http", "https") or not host:
        return ("invalid", None)

    if host in ("localhost", "127.0.0.1", "0.0.0.0", "::1") or host.endswith(".local"):
        return ("localhost", "localhost")

    if "." not in host:
        return ("invalid", None)

    # 1. Slide thuyết trình (Canva, Google Slides, PowerPoint, Gamma, Pitch...)
    if _host_matches(host, "canva.site"):
        # canva.site là trang web xuất bản (demo), không phải slide trình chiếu
        return ("live_demo", "Canva Website")
    if _host_matches(host, "canva.com") or _host_matches(host, "canva.link"):
        return ("slide", "Canva")
    if host == "docs.google.com" and path.lower().startswith("/presentation"):
        return ("slide", "Google Slides")
    if any(_host_matches(host, d) for d in _SLIDE_HOSTS):
        platform = "Google Slides" if "google" in host else "slide trực tuyến"
        return ("slide", platform)
    if host == "1drv.ms" and path.lower().startswith("/p/"):
        return ("slide", "PowerPoint")
    if (
        _host_matches(host, "sharepoint.com") or _host_matches(host, "onedrive.live.com")
    ) and any(k in url.lower() for k in (".ppt", ".pptx", "presentation", ":p:")):
        return ("slide", "PowerPoint")

    # 2. GitHub / Git repository
    if _host_matches(host, "github.com"):
        if len(segments) >= 2 and segments[0].lower() not in _GITHUB_RESERVED_SEGMENTS:
            return ("github_repo", "GitHub")
        return ("github_incomplete", "GitHub")
    if _host_matches(host, "gitlab.com") or _host_matches(host, "bitbucket.org"):
        if len(segments) >= 2:
            return ("git_repo", "GitLab" if "gitlab" in host else "Bitbucket")
        return ("github_incomplete", "Git")

    # 3. Google Drive / Google Docs / Google Sheets
    if _host_matches(host, "drive.google.com"):
        return ("google_drive", "Google Drive")
    if host == "docs.google.com":
        return ("google_drive", "Google Docs/Sheets")

    # 4. Các đường dẫn công khai khác → ứng viên live demo / sản phẩm trực tuyến
    if _host_matches(host, "streamlit.app"):
        return ("live_demo", "Streamlit")
    if _host_matches(host, "vercel.app"):
        return ("live_demo", "Vercel")
    if _host_matches(host, "netlify.app"):
        return ("live_demo", "Netlify")
    if _host_matches(host, "github.io"):
        return ("live_demo", "GitHub Pages")
    if _host_matches(host, "scratch.mit.edu"):
        return ("live_demo", "Scratch")
    if _host_matches(host, "itch.io"):
        return ("live_demo", "itch.io")
    return ("live_demo", None)


def clean_project_title(raw_name: str | None) -> str:
    """Làm gọn tên sản phẩm, chuyển tiêu đề ALL CAPS sang chữ viết thường tự nhiên."""
    if not raw_name:
        return ""
    cleaned = " ".join(raw_name.strip().split())
    if not cleaned:
        return ""

    letters = [ch for ch in cleaned if ch.isalpha()]
    upper_ratio = (
        sum(1 for ch in letters if ch.isupper()) / len(letters) if letters else 0.0
    )
    if len(letters) >= 8 and upper_ratio >= 0.85:
        lowered = cleaned.lower()
        # Viết hoa chữ cái đầu tiên
        lowered = lowered[0].upper() + lowered[1:]
        # Khôi phục một số từ viết tắt kỹ thuật quen thuộc
        for acr in ("AI", "ML", "SQL", "API", "HTML", "CSS", "JS", "UI", "UX", "2D", "3D"):
            lowered = re.sub(
                rf"\b{acr.lower()}\b",
                acr,
                lowered,
                flags=re.IGNORECASE,
            )
        return lowered
    return cleaned


def clean_project_features(raw_features: list[str] | None) -> list[str]:
    """Lọc dòng tiêu đề thừa và ký hiệu Markdown/LaTeX trong danh sách tính năng."""
    if not raw_features:
        return []
    out: list[str] = []
    for raw in raw_features:
        if not raw:
            continue
        for subline in raw.splitlines():
            line = subline.strip()
            if not line:
                continue
            if _FEATURE_HEADER_RE.match(line):
                continue
            line = _LEADING_BULLET_RE.sub("", line).strip()
            line = _MARKDOWN_BOLD_RE.sub(r"\1", line)
            line = _MARKDOWN_CODE_RE.sub(r"\1", line)
            line = _LATEX_R2_RE.sub(
                lambda m: f"R² = {m.group(1).strip()}" if m.group(1) else "R²",
                line,
            )
            line = re.sub(r"^#{1,6}\s*", "", line).strip()
            line = re.sub(r":(?=\S)", ": ", line)
            line = " ".join(line.split())
            if line:
                out.append(line)
    return out


def clean_project_description(raw_desc: str | None) -> str:
    if not raw_desc:
        return ""
    text = _MARKDOWN_BOLD_RE.sub(r"\1", raw_desc)
    text = _MARKDOWN_CODE_RE.sub(r"\1", text)
    text = _LATEX_R2_RE.sub(
        lambda m: f"R² = {m.group(1).strip()}" if m.group(1) else "R²",
        text,
    )
    # Gọn lặp kiểu "𝑅2 = 0.9687\nR2 = 0.9687"
    text = re.sub(r"𝑅\s*2", "R²", text)
    text = " ".join(text.split())
    return text.strip()


@dataclass
class ProjectAudit:
    has_project: bool
    clean_name: str
    clean_description: str
    has_description: bool
    clean_features: list[str]
    has_features: bool
    image_count: int
    slide_status: SlideStatus
    slide_platform: str | None
    slide_misplaced_in: str | None
    repo_status: RepoStatus
    demo_status: DemoStatus
    duplicate_repo_demo: bool
    has_live_web_demo: bool
    strength_signals: list[str] = field(default_factory=list)
    issue_signals: list[str] = field(default_factory=list)


def audit_project_submission(
    *,
    project_name: str | None = None,
    project_description: str | None = None,
    project_features: list[str] | None = None,
    project_repo_url: str | None = None,
    project_demo_url: str | None = None,
    project_extra_notes: str | None = None,
    project_image_count: int = 0,
    session_number: int | None = None,
    require_slide_check: bool = True,
) -> ProjectAudit:
    """Kiểm tra toàn diện hồ sơ SPCK và sinh danh sách tín hiệu sự thật cho prompt."""
    clean_name = clean_project_title(project_name)
    clean_desc = clean_project_description(project_description)
    clean_feats = clean_project_features(project_features)
    has_project = bool(clean_name)
    has_description = len(clean_desc) >= 15
    has_features = len(clean_feats) > 0
    img_count = max(0, int(project_image_count or 0))

    # --- Phân tích 3 trường đường dẫn ---
    repo_raw = (project_repo_url or "").strip()
    demo_raw = (project_demo_url or "").strip()
    notes_raw = (project_extra_notes or "").strip()

    repo_kind, _repo_plat = classify_url(repo_raw) if repo_raw else ("invalid", None)
    demo_kind, demo_plat = classify_url(demo_raw) if demo_raw else ("invalid", None)

    notes_urls = extract_urls(notes_raw)
    notes_classified = [(u, *classify_url(u)) for u in notes_urls]

    duplicate_repo_demo = bool(
        repo_raw
        and demo_raw
        and normalize_url_for_compare(repo_raw) == normalize_url_for_compare(demo_raw)
    )

    # 1) Trạng thái Slide thuyết trình (ưu tiên ô Link Canva / extra_notes, kiểm tra cả 2 ô kia nếu dán nhầm)
    slide_status: SlideStatus = "missing"
    slide_platform: str | None = None
    slide_misplaced_in: str | None = None

    notes_slide = next((item for item in notes_classified if item[1] == "slide"), None)
    if notes_slide:
        slide_status = "present"
        slide_platform = notes_slide[2] or "Canva"
    elif demo_raw and demo_kind == "slide":
        slide_status = "misplaced"
        slide_platform = demo_plat or "Canva"
        slide_misplaced_in = "mục Link demo"
    elif repo_raw and repo_kind == "slide":
        slide_status = "misplaced"
        slide_platform = _repo_plat or "Canva"
        slide_misplaced_in = "mục Link GitHub"
    elif notes_urls:
        # Có dán đường dẫn vào ô Link Canvas nhưng không phải slide (VD: dán Drive hoặc GitHub)
        slide_status = "wrong_link"
    else:
        slide_status = "missing"

    # 2) Trạng thái Link GitHub (repo_url)
    repo_status: RepoStatus = "missing"
    if repo_raw:
        if repo_kind in ("github_repo", "git_repo"):
            repo_status = "valid"
        elif repo_kind == "google_drive":
            repo_status = "wrong_drive"
        elif repo_kind == "slide":
            repo_status = "wrong_slide"
        elif repo_kind == "localhost":
            repo_status = "wrong_localhost"
        elif repo_kind == "github_incomplete":
            repo_status = "wrong_incomplete"
        elif repo_kind == "live_demo":
            repo_status = "wrong_demo"
        else:
            repo_status = "wrong_other"

    # 3) Trạng thái Link Demo (demo_url)
    demo_status: DemoStatus = "missing"
    if demo_raw:
        if demo_kind == "live_demo":
            demo_status = "valid"
        elif demo_kind == "google_drive":
            demo_status = "wrong_drive"
        elif demo_kind == "slide":
            demo_status = "wrong_slide"
        elif demo_kind in ("github_repo", "git_repo", "github_incomplete"):
            demo_status = "wrong_repo"
        elif demo_kind == "localhost":
            demo_status = "wrong_localhost"
        else:
            demo_status = "wrong_other"

    has_live_web_demo = demo_status == "valid"

    # --- Tổng hợp tín hiệu sự thật cho AI ---
    strengths: list[str] = []
    issues: list[str] = []

    if has_project:
        if slide_status == "present":
            plat_label = f" ({slide_platform})" if slide_platform else ""
            strengths.append(f"Đã chuẩn bị slide thuyết trình đầy đủ{plat_label}.")
        elif slide_status == "misplaced":
            plat_label = f" ({slide_platform})" if slide_platform else ""
            strengths.append(f"Đã chuẩn bị slide thuyết trình{plat_label}.")
            issues.append(
                f"Đang dán nhầm đường dẫn slide thuyết trình vào {slide_misplaced_in} — cần chuyển sang đúng mục link slide để giáo viên dễ mở xem."
            )

        if repo_status == "valid":
            strengths.append("Đã tải và gắn đúng đường dẫn kho mã nguồn GitHub cho sản phẩm.")

        if demo_status == "valid":
            plat_hint = f" ({demo_plat})" if demo_plat else ""
            strengths.append(
                f"Đã triển khai đường dẫn chạy thử sản phẩm trực tuyến{plat_hint}."
            )

        if img_count >= 1:
            strengths.append(f"Đã đính kèm {img_count} hình ảnh/biểu đồ minh họa cho sản phẩm.")

        # --- Các lỗi/thiếu sót cần nhắc khéo ---
        if not has_features:
            issues.append(
                "Đã nhập tên và mô tả nhưng chưa điền danh sách các chức năng chính của sản phẩm — cần bổ sung rõ từng chức năng đã làm."
            )

        # Kiểm tra thiếu slide: từ buổi 11 trở đi (hoặc không rõ số buổi) thì nhắc khéo;
        # buổi 10 (buổi đầu chọn đề tài) chưa bắt buộc slide trừ khi dán sai link.
        should_remind_missing_slide = require_slide_check and (
            session_number is None or session_number >= 11
        )
        if slide_status == "missing" and should_remind_missing_slide:
            issues.append(
                "Chưa có đường dẫn slide thuyết trình (Canva / Google Slides) — cần sớm chuẩn bị và cập nhật đường dẫn slide để phục vụ buổi thuyết trình."
            )
        elif slide_status == "wrong_link":
            issues.append(
                "Đường dẫn ở mục slide thuyết trình hiện chưa phải là link slide (Canva / Google Slides) — cần kiểm tra và cập nhật lại đúng đường dẫn."
            )

        # Kiểm tra dán sai đường dẫn vào GitHub / Demo
        if duplicate_repo_demo and repo_status == "wrong_drive" and demo_status == "wrong_drive":
            issues.append(
                "Đang dán nhầm cùng một đường dẫn Google Drive vào cả mục Link GitHub và mục Link demo — cần kiểm tra lại và cập nhật đúng đường dẫn mã nguồn GitHub (nếu dùng) và đường dẫn chạy thử."
            )
        else:
            if repo_status == "wrong_drive":
                issues.append(
                    "Đang dán nhầm đường dẫn Google Drive vào mục Link GitHub — cần kiểm tra và gắn lại đúng đường dẫn kho mã nguồn GitHub."
                )
            elif repo_status == "wrong_incomplete":
                issues.append(
                    "Đường dẫn ở mục Link GitHub mới chỉ là trang chủ hoặc trang tài khoản cá nhân, chưa trỏ thẳng vào kho mã nguồn dự án — cần cập nhật lại đúng đường dẫn dự án."
                )
            elif repo_status == "wrong_localhost":
                issues.append(
                    "Đang dán nhầm địa chỉ chạy nội bộ trên máy cá nhân (localhost) vào mục Link GitHub nên người khác chưa mở xem được — cần cập nhật lại đường dẫn kho mã nguồn trực tuyến."
                )
            elif repo_status == "wrong_demo":
                issues.append(
                    "Đang dán nhầm đường dẫn trang web demo vào mục Link GitHub — cần tách đúng đường dẫn mã nguồn GitHub và đường dẫn dùng thử."
                )
            elif repo_status == "wrong_other":
                issues.append(
                    "Đường dẫn nộp ở mục Link GitHub chưa đúng định dạng kho mã nguồn GitHub — cần kiểm tra và cập nhật lại cho chính xác."
                )

            if demo_status == "wrong_drive":
                issues.append(
                    "Đang dán nhầm đường dẫn thư mục Google Drive vào mục Link demo thay vì đường dẫn chạy thử trực tuyến — cần kiểm tra lại cho đúng mục."
                )
            elif demo_status == "wrong_repo":
                issues.append(
                    "Đang dán nhầm đường dẫn kho mã nguồn GitHub vào mục Link demo — cần cập nhật lại nếu sản phẩm có đường dẫn chạy thử trực tuyến."
                )
            elif demo_status == "wrong_localhost":
                issues.append(
                    "Đường dẫn ở mục Link demo đang là địa chỉ chạy nội bộ (localhost) nên thầy và phụ huynh chưa mở xem được — cần kiểm tra lại."
                )
            elif demo_status == "wrong_other":
                issues.append(
                    "Đường dẫn ở mục Link demo chưa hợp lệ — cần kiểm tra và cập nhật lại."
                )

        if img_count == 0 and (session_number is None or session_number >= 12):
            issues.append(
                "Chưa bổ sung hình ảnh hoặc biểu đồ minh họa cho sản phẩm — nên chụp lại các kết quả chính để phần giới thiệu trực quan hơn."
            )
    else:
        issues.append(
            "Chưa cập nhật thông tin sản phẩm cuối khóa (tên đề tài, mô tả, các chức năng chính và đường dẫn slide thuyết trình) — cần sớm tổng hợp và điền đầy đủ để thầy theo dõi sát tiến độ."
        )

    return ProjectAudit(
        has_project=has_project,
        clean_name=clean_name,
        clean_description=clean_desc,
        has_description=has_description,
        clean_features=clean_feats,
        has_features=has_features,
        image_count=img_count,
        slide_status=slide_status,
        slide_platform=slide_platform,
        slide_misplaced_in=slide_misplaced_in,
        repo_status=repo_status,
        demo_status=demo_status,
        duplicate_repo_demo=duplicate_repo_demo,
        has_live_web_demo=has_live_web_demo,
        strength_signals=strengths,
        issue_signals=issues,
    )
