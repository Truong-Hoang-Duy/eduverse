"""Unit tests cho kiểm tra hồ sơ SPCK (slide Canva/Google Slides, GitHub, demo)
và cấu trúc nhận xét 3 phần khoa học (Phương án 1)."""

from app import prompts
from app.project_audit import (
    audit_project_submission,
    classify_url,
    clean_project_features,
    clean_project_title,
)


def test_classify_url_recognizes_slides_github_drive_demo_and_localhost() -> None:
    assert classify_url("https://canva.link/ggqzg2dhimgb3np") == ("slide", "Canva")
    assert classify_url("https://www.canva.com/design/DAHWYFxCgng/abc/edit") == (
        "slide",
        "Canva",
    )
    assert classify_url(
        "https://docs.google.com/presentation/d/1geXTiFJ1GvZ6/edit?usp=sharing"
    ) == ("slide", "Google Slides")
    assert classify_url("https://my-portfolio.my.canva.site") == (
        "live_demo",
        "Canva Website",
    )
    assert classify_url(
        "https://corncard.github.io/sturdy-guacamole-cooffee/coffee_slides.html"
    ) == ("web_slide", "Web Slide")
    assert classify_url("https://www.figma.com/slides/abc123/Coffee-Report") == (
        "slide",
        "Figma Slides",
    )
    assert classify_url(
        "https://github.com/PHUCVO1502/Phan-Tich-Thi-Truong-Bat-Dong-San"
    ) == ("github_repo", "GitHub")
    assert classify_url("https://github.com/PHUCVO1502") == (
        "github_incomplete",
        "GitHub",
    )
    assert classify_url("https://github.com") == ("github_incomplete", "GitHub")
    assert classify_url(
        "https://drive.google.com/drive/folders/1Z77Q4oKdIXio?usp=sharing"
    ) == ("google_drive", "Google Drive")
    assert classify_url("https://phantichthitruongnha.streamlit.app/") == (
        "live_demo",
        "Streamlit",
    )
    assert classify_url("http://localhost:3000") == ("localhost", "localhost")
    assert classify_url("not-a-url") == ("invalid", None)


def test_clean_title_and_features_strip_all_caps_and_markdown() -> None:
    assert (
        clean_project_title(
            "XÂY DỰNG MÔ HÌNH MACHINE LEARNING DỰ ĐOÁN GIÁ XE Ô TÔ"
        )
        == "Xây dựng mô hình machine learning dự đoán giá xe ô tô"
    )
    assert (
        clean_project_title("DỰ ÁN AI PHÂN TÍCH 50.000 VIỆC LÀM")
        == "Dự án AI phân tích 50.000 việc làm"
    )
    assert (
        clean_project_title("Mèo Vượt Chướng Ngại Vật")
        == "Mèo Vượt Chướng Ngại Vật"
    )

    cleaned = clean_project_features(
        [
            "## CÁC CHỨC NĂNG CHÍNH CỦA DỰ ÁN",
            "1. **Đọc dữ liệu:** Tiếp nhận từ file `data.csv`.",
            "2. **Đánh giá:** Tính chỉ số $R^2 = 0.9687$.",
            "Các chức năng chính của dự án",
        ]
    )
    assert cleaned == [
        "Đọc dữ liệu: Tiếp nhận từ file data.csv.",
        "Đánh giá: Tính chỉ số R² = 0.9687.",
    ]


def test_audit_real_case_valid_github_and_demo_but_missing_slide() -> None:
    audit = audit_project_submission(
        project_name="Phân tích thị trường bất động sản và dự đoán giá nhà",
        project_description="Dự án phân tích 1.500 tin đăng bất động sản và dự đoán giá nhà.",
        project_features=["Làm sạch dữ liệu", "Vẽ biểu đồ đa chiều", "Dự đoán giá nhà"],
        project_repo_url="https://github.com/PHUCVO1502/Phan-Tich-Thi-Truong-Bat-Dong-San",
        project_demo_url="https://phantichthitruongnha.streamlit.app/",
        project_extra_notes=None,
        project_image_count=6,
        session_number=12,
    )

    assert audit.has_project is True
    assert audit.repo_status == "valid"
    assert audit.demo_status == "valid"
    assert audit.slide_status == "missing"
    assert audit.has_live_web_demo is True
    assert any("GitHub" in s for s in audit.strength_signals)
    assert any("Streamlit" in s for s in audit.strength_signals)
    assert any("6 hình ảnh" in s for s in audit.strength_signals)
    assert any(
        "slide thuyết trình" in i and "gửi lại cho thầy" in i
        for i in audit.issue_signals
    )
    assert not any("mục " in i or "trên hệ thống" in i for i in audit.issue_signals)


def test_audit_creative_web_slide_on_github_pages_is_praised_not_criticized() -> None:
    coffee_slides = (
        "https://corncard.github.io/sturdy-guacamole-cooffee/coffee_slides.html"
    )
    audit = audit_project_submission(
        project_name="Phân tích Doanh thu Chuỗi Cửa hàng Cà phê",
        project_description="Khảo sát 149.116 giao dịch tại 3 chi nhánh ở New York.",
        project_features=[
            "Làm sạch dữ liệu giao dịch",
            "Phân tích khung giờ cao điểm và nhóm sản phẩm chủ lực",
        ],
        project_repo_url="https://github.com/corncard/sturdy-guacamole-cooffee",
        project_extra_notes=coffee_slides,
        project_image_count=4,
        session_number=12,
    )

    assert audit.slide_status == "present"
    assert audit.slide_platform == "Web Slide"
    assert audit.issue_signals == []
    assert any(
        "trang web trình chiếu trực tuyến" in s and "sáng tạo" in s
        for s in audit.strength_signals
    )

    # Kể cả khi học viên dán coffee_slides.html vào ô demo_url và bỏ trống extra_notes
    audit_in_demo = audit_project_submission(
        project_name="Phân tích Doanh thu Chuỗi Cửa hàng Cà phê",
        project_description="Khảo sát 149.116 giao dịch tại 3 chi nhánh ở New York.",
        project_features=["Làm sạch dữ liệu giao dịch"],
        project_demo_url=coffee_slides,
        project_extra_notes=None,
        project_image_count=2,
        session_number=12,
    )
    assert audit_in_demo.slide_status == "present"
    assert audit_in_demo.slide_platform == "Web Slide"
    assert audit_in_demo.demo_status == "valid"
    assert audit_in_demo.issue_signals == []


def test_audit_real_case_canva_slide_with_drive_pasted_in_github_and_demo() -> None:
    drive = "https://drive.google.com/drive/folders/1Z77Q4oKdIXio?usp=sharing"
    audit = audit_project_submission(
        project_name="Phân tích steam games",
        project_description="Khai thác dữ liệu 8.000 trò chơi trên nền tảng Steam.",
        project_features=["Lọc dữ liệu", "Tạo chỉ số mới", "Xếp hạng yếu tố thành công"],
        project_repo_url=drive,
        project_demo_url=drive,
        project_extra_notes="https://canva.link/ggqzg2dhimgb3np",
        project_image_count=2,
        session_number=12,
    )

    assert audit.slide_status == "present"
    assert audit.slide_platform == "Canva"
    assert audit.repo_status == "wrong_drive"
    assert audit.demo_status == "wrong_drive"
    assert audit.duplicate_repo_demo is True
    assert audit.has_live_web_demo is False
    assert any("slide thuyết trình trên Canva" in s for s in audit.strength_signals)
    # Link GitHub và Link demo không bắt buộc -> dù bỏ trống hay dán link Drive vào cũng KHÔNG chê/nhắc trong issue_signals
    assert audit.issue_signals == []
    for msg in [*audit.strength_signals, *audit.issue_signals]:
        for forbidden in ("mục Link", "mục slide", "ô link", "dán nhầm", "trên hệ thống"):
            assert forbidden not in msg


def test_audit_real_case_canva_slide_but_empty_features() -> None:
    audit = audit_project_submission(
        project_name="Phân tích dữ liệu & Dự đoán tình trạng nghỉ việc của nhân viên",
        project_description="Mô hình dự đoán nghỉ việc trên 1.470 nhân viên.",
        project_features=[],
        project_extra_notes="https://canva.link/lwxjzqmh6r27dvm",
        project_image_count=4,
        session_number=12,
    )

    assert audit.has_project is True
    assert audit.has_features is False
    assert audit.slide_status == "present"
    assert any("slide thuyết trình trên Canva" in s for s in audit.strength_signals)
    assert any(
        "tính năng chính" in i and "gửi lại cho thầy" in i
        for i in audit.issue_signals
    )


def test_audit_misplaced_slide_in_repo_url_and_session_10_missing_slide() -> None:
    misplaced = audit_project_submission(
        project_name="App học từ vựng",
        project_description="Ứng dụng ôn từ vựng tiếng Anh cho học sinh.",
        project_features=["Flashcard", "Trắc nghiệm nhanh"],
        project_repo_url="https://www.canva.com/design/DAF123/edit",
        session_number=12,
    )
    assert misplaced.slide_status == "misplaced"
    assert misplaced.slide_misplaced_in == "mục Link GitHub"
    assert any("slide thuyết trình" in s for s in misplaced.strength_signals)
    assert not any("dán nhầm" in i or "mục Link" in i for i in misplaced.issue_signals)

    early = audit_project_submission(
        project_name="Dự đoán điểm thi",
        project_description="Thu thập dữ liệu ôn tập để dự đoán điểm thi cuối kỳ.",
        project_features=["Đọc dữ liệu"],
        session_number=10,
    )
    assert early.slide_status == "missing"
    assert not any("slide thuyết trình" in i for i in early.issue_signals)


def test_build_review_prompt_injects_spck_audit_and_blocks_old_homework_loop() -> None:
    prompt = prompts.build_review_prompt(
        student_name="Trần Minh",
        session_title="Buổi 12",
        session_content="Hoàn thiện sản phẩm cuối khóa",
        strengths=[],
        improvements=[],
        session_context=None,
        previous_comment=None,
        prior_comments=["Buổi 9: Việc tự luyện ở nhà chưa đều, em hãy dành 30-45 phút."],
        course_name="Computer Science Advance",
        session_number=12,
        is_project_period=True,
        project_name="Phân tích steam games",
        project_description="Khai thác dữ liệu 8.000 trò chơi trên nền tảng Steam.",
        project_features=["Lọc dữ liệu", "Tạo chỉ số mới"],
        project_repo_url="https://drive.google.com/drive/folders/abc",
        project_demo_url="https://drive.google.com/drive/folders/abc",
        project_extra_notes="https://canva.link/ggqzg2dhimgb3np",
        project_image_count=2,
    )

    assert "Sản phẩm:" in prompt
    assert "Những phần em đã thực hiện:" in prompt
    assert "Điểm cần lưu ý & cải thiện:" in prompt
    assert "Hướng thực hiện tiếp theo:" in prompt
    assert "Đã chuẩn bị đầy đủ nội dung slide thuyết trình trên Canva" in prompt
    assert "QUY TẮC CẤM NHẮC GIAO DIỆN / Ô NHẬP HỆ THỐNG" in prompt
    assert "QUY TẮC BỎ QUA LINK GITHUB & LINK DEMO" in prompt
    assert "QUY TẮC CHỐNG LẶP BTVN CŨ" in prompt
    assert "không tự suy diễn em đang làm giao diện web nhập liệu" in prompt


def test_final_presentation_prompt_also_receives_slide_and_link_audit() -> None:
    prompt = prompts.build_final_presentation_review_prompt(
        student_name="Gia Phúc",
        class_code="CSA06",
        course_name="Computer Science Advance",
        academic_level="Giỏi",
        project_name="Phân tích thị trường bất động sản và dự đoán giá nhà",
        project_description="Dự đoán giá nhà trên 1.500 tin đăng.",
        project_features=["Làm sạch dữ liệu", "Dự đoán giá nhà"],
        presentation_notes="Thuyết trình tự tin",
        prior_reviews_text="Đi học đầy đủ",
        current_strengths=[],
        current_improvements=[],
        is_exam=False,
        session_number=14,
        project_repo_url="https://github.com/PHUCVO1502/Phan-Tich-Nha",
        project_demo_url="https://phantichthitruongnha.streamlit.app/",
        project_extra_notes=None,
        project_image_count=6,
    )

    assert "SPCK PLAIN LANGUAGE" in prompt
    assert "Đã chủ động tổng hợp và gửi đầy đủ mã nguồn dự án trên GitHub" in prompt
    assert "Đã đưa sản phẩm lên chạy thử trực tuyến (Streamlit)" in prompt
    assert "Phần slide thuyết trình hiện em chưa hoàn thiện và chưa gửi lại cho thầy" in prompt
