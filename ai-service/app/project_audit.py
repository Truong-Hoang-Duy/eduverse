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
    "web_slide",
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
        "tome.app",
        "genially.com",
        "view.genial.ly",
        "visme.co",
        "ahaslides.com",
        "mentimeter.com",
        "speakerdeck.com",
        "slideshare.net",
        "decktopus.com",
        "ludus.one",
        "marp.app",
        "sli.dev",
    }
)

_WEB_SLIDE_HINT_RE = re.compile(
    r"(?:^|[/\-_.\s])(?:slides?|presentations?|decks?|pitch|slidev|reveal|marp|baocao|bao[-_]?cao|thuyet[-_]?trinh|demo[-_]?day)(?:$|[/\-_.\s\d])",
    flags=re.IGNORECASE,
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

    # 1. Slide thuyết trình (Canva, Google Slides, PowerPoint, Gamma, Pitch, Figma Slides...)
    if _host_matches(host, "canva.site"):
        if _WEB_SLIDE_HINT_RE.search(f"{host}{path}"):
            return ("web_slide", "Web Slide")
        # canva.site có thể là trang web xuất bản (demo) hoặc trang trình chiếu Canva xuất bản dạng web
        return ("live_demo", "Canva Website")
    if _host_matches(host, "canva.com") or _host_matches(host, "canva.link"):
        return ("slide", "Canva")
    if host == "docs.google.com" and path.lower().startswith("/presentation"):
        return ("slide", "Google Slides")
    if _host_matches(host, "figma.com") and (
        path.lower().startswith("/slides") or path.lower().startswith("/deck")
    ):
        return ("slide", "Figma Slides")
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

    # 4. Các đường dẫn công khai khác → kiểm tra trang web thuyết trình tự thiết kế trước, rồi tới live demo
    if _host_matches(host, "scratch.mit.edu"):
        return ("live_demo", "Scratch")
    if _host_matches(host, "itch.io"):
        return ("live_demo", "itch.io")
    if _WEB_SLIDE_HINT_RE.search(f"{host}{path}"):
        return ("web_slide", "Web Slide")
    if _host_matches(host, "streamlit.app"):
        return ("live_demo", "Streamlit")
    if _host_matches(host, "vercel.app"):
        return ("live_demo", "Vercel")
    if _host_matches(host, "netlify.app"):
        return ("live_demo", "Netlify")
    if _host_matches(host, "github.io"):
        return ("live_demo", "GitHub Pages")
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

    # 1) Trạng thái Slide thuyết trình (chấp nhận cả slide truyền thống lẫn website thuyết trình sáng tạo)
    slide_status: SlideStatus = "missing"
    slide_platform: str | None = None
    slide_misplaced_in: str | None = None
    is_custom_web_slide = False
    accepted_slide_url = ""

    notes_web_slide = next(
        (item for item in notes_classified if item[1] == "web_slide"), None
    )
    notes_trad_slide = next(
        (item for item in notes_classified if item[1] == "slide"), None
    )
    # Học viên chủ động tự dựng trang web báo cáo/trình chiếu (GitHub Pages, Vercel, Netlify, Canva Website...)
    # và gắn vào ô slide thuyết trình (không trùng lặp với app demo tương tác như Streamlit/Scratch/itch.io)
    notes_hosted_deck = next(
        (
            item
            for item in notes_classified
            if item[1] == "live_demo"
            and item[2] not in ("Scratch", "itch.io", "Streamlit")
            and (
                not demo_raw
                or normalize_url_for_compare(item[0])
                != normalize_url_for_compare(demo_raw)
            )
        ),
        None,
    )

    if notes_web_slide:
        slide_status = "present"
        slide_platform = "Web Slide"
        is_custom_web_slide = True
        accepted_slide_url = notes_web_slide[0]
    elif notes_trad_slide:
        slide_status = "present"
        slide_platform = notes_trad_slide[2] or "Canva"
        accepted_slide_url = notes_trad_slide[0]
    elif notes_hosted_deck:
        slide_status = "present"
        if notes_hosted_deck[2] == "Canva Website":
            slide_platform = "Canva"
        else:
            slide_platform = "Web Slide"
            is_custom_web_slide = True
        accepted_slide_url = notes_hosted_deck[0]
    elif demo_raw and demo_kind == "web_slide":
        slide_status = "present"
        slide_platform = "Web Slide"
        is_custom_web_slide = True
        accepted_slide_url = demo_raw
    elif demo_raw and demo_kind == "slide":
        slide_status = "misplaced"
        slide_platform = demo_plat or "Canva"
        slide_misplaced_in = "mục Link demo"
        accepted_slide_url = demo_raw
    elif repo_raw and repo_kind in ("slide", "web_slide"):
        slide_status = "misplaced"
        slide_platform = "Web Slide" if repo_kind == "web_slide" else (_repo_plat or "Canva")
        is_custom_web_slide = repo_kind == "web_slide"
        slide_misplaced_in = "mục Link GitHub"
        accepted_slide_url = repo_raw
    elif notes_urls:
        # Gửi localhost / thư mục Drive / kho GitHub thô thay vì bản trình chiếu xem được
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
        elif repo_kind in ("slide", "web_slide"):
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
        if demo_kind in ("live_demo", "web_slide"):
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

    has_live_web_demo = demo_status == "valid" and demo_kind == "live_demo"

    # --- Tổng hợp tín hiệu sự thật cho AI (100% ngôn ngữ lớp học tự nhiên, KHÔNG nhắc tên ô nhập/giao diện hệ thống) ---
    strengths: list[str] = []
    issues: list[str] = []

    if has_project:
        if slide_status in ("present", "misplaced"):
            if is_custom_web_slide:
                strengths.append(
                    "Đã chủ động và sáng tạo tự xây dựng trang web trình chiếu trực tuyến để giới thiệu dự án thay cho slide truyền thống, giúp phần trình bày trực quan và sinh động."
                )
            else:
                plat_label = f" trên {slide_platform}" if slide_platform else ""
                strengths.append(
                    f"Đã chuẩn bị đầy đủ nội dung slide thuyết trình{plat_label} phục vụ buổi báo cáo sản phẩm."
                )

        if repo_status == "valid":
            strengths.append(
                "Đã chủ động tổng hợp và gửi đầy đủ mã nguồn dự án trên GitHub cho thầy kiểm tra."
            )

        if demo_status == "valid" and (
            not accepted_slide_url
            or normalize_url_for_compare(demo_raw)
            != normalize_url_for_compare(accepted_slide_url)
        ):
            plat_hint = f" ({demo_plat})" if demo_plat else ""
            strengths.append(
                f"Đã đưa sản phẩm lên chạy thử trực tuyến{plat_hint} để thầy và mọi người dễ trải nghiệm thực tế."
            )

        if img_count >= 1:
            strengths.append(
                f"Đã chuẩn bị {img_count} hình ảnh/biểu đồ minh họa kết quả thực tế của dự án."
            )

        # --- Các điểm cần hoàn thiện & gửi lại cho thầy (TUYỆT ĐỐI không nhắc tên ô nhập / mục đường dẫn của hệ thống) ---
        if not has_features:
            issues.append(
                "Em cần hệ thống lại rõ ràng danh sách các phần việc và tính năng chính của sản phẩm rồi gửi lại cho thầy để thầy theo dõi và góp ý sát hơn."
            )

        # Kiểm tra thiếu slide: từ buổi 11 trở đi (hoặc không rõ số buổi) thì nhắc khéo;
        # buổi 10 (buổi đầu chọn đề tài) chưa bắt buộc slide trừ khi gửi bản chưa mở xem được.
        should_remind_missing_slide = require_slide_check and (
            session_number is None or session_number >= 11
        )
        if slide_status == "missing" and should_remind_missing_slide:
            issues.append(
                "Phần slide thuyết trình hiện em chưa hoàn thiện và chưa gửi lại cho thầy xem trước; em cần sớm hoàn tất để kịp chuẩn bị cho buổi báo cáo."
            )
        elif slide_status == "wrong_link":
            issues.append(
                "Phần slide thuyết trình hiện em chưa hoàn thiện và chưa gửi lại cho thầy xem trước; em hãy sớm hoàn tất để chuẩn bị tốt cho buổi báo cáo."
            )

        # Lưu ý (user chốt 2026-12-20): Link GitHub và Link Demo là TÙY CHỌN — khi
        # học viên bỏ trống hoặc chủ động dán link khác (Google Drive...) vào 2 ô đó,
        # TUYỆT ĐỐI KHÔNG đưa vào `issues` để AI không chê hay nhắc bổ sung.

        if img_count == 0 and (session_number is None or session_number >= 12):
            issues.append(
                "Em nên lưu và bổ sung thêm một số hình ảnh hoặc biểu đồ kết quả chính của sản phẩm để phần giới thiệu trực quan hơn."
            )
    else:
        issues.append(
            "Chưa cập nhật thông tin sản phẩm cuối khóa gửi lại cho thầy — em cần sớm chốt đề tài, tóm tắt các phần việc chính và gửi cho thầy để thầy đồng hành, hỗ trợ kịp thời."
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
