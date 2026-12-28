"""Test nhận xét theo chuẩn sư phạm, phân loại 5 môn học (Scratch, Game Maker, App, Web, CS) và chống trùng lặp."""

from app import prompts


def test_detect_course_domain() -> None:
    # 1. Scratch
    assert prompts.detect_course_domain("Khóa học Lập trình Scratch K12") == "scratch"
    # 2. Game Maker
    assert prompts.detect_course_domain("Thiết kế Game Maker 2D") == "gamemaker"
    # 3. App (Python & Qt Designer)
    assert prompts.detect_course_domain("Lập trình App Python Qt Designer") == "app"
    assert prompts.detect_course_domain("Khóa học App") == "app"
    assert prompts.detect_course_domain("Thiết kế ứng dụng PyQt GUI") == "app"
    assert prompts.detect_course_domain("Lập trình Python QtDesign") == "app"
    # 4. Web
    assert prompts.detect_course_domain("Web Frontend HTML CSS JS") == "web"
    # 5. Computer Science
    assert prompts.detect_course_domain("Khoa học máy tính Python cơ bản") == "computer_science"
    assert prompts.detect_course_domain("Toán tư duy") == "general"
    assert prompts.detect_course_domain(None) == "general"


def test_app_course_injects_app_guidelines() -> None:
    prompt = prompts.build_review_prompt(
        student_name="Huy",
        session_title="Buổi 3",
        session_content="Thiết kế giao diện máy tính bỏ túi trên Qt Designer và kết nối nút bấm bằng signal slot",
        strengths=["Thiết kế giao diện cẩn thận"],
        improvements=["Cần lưu ý đặt tên widget rõ ràng"],
        session_context=None,
        previous_comment=None,
        course_name="Lập trình App Python Qt Designer",
        session_number=3,
    )

    assert "PYTHON & QT DESIGNER" in prompt
    assert "Qt Designer" in prompt
    assert "Widget" in prompt
    assert "Signals & Slots" in prompt
    assert "BILINGUAL CLARITY FOR PARENTS" in prompt


def test_scratch_course_injects_scratch_guidelines_and_forbids_typing_code() -> None:
    prompt = prompts.build_review_prompt(
        student_name="Bảo",
        session_title="Buổi 2",
        session_content="Lập trình nhân vật mèo nhảy qua chướng ngại vật",
        strengths=["Tiếp thu nhanh"],
        improvements=["Cần cẩn thận hơn"],
        session_context=None,
        previous_comment=None,
        course_name="Lập trình Scratch",
        session_number=2,
    )

    assert "SCRATCH" in prompt
    assert "khối lệnh" in prompt
    assert "Không dùng các từ 'gõ code'" in prompt
    assert "BILINGUAL CLARITY FOR PARENTS" in prompt
    assert "CONTENT-ANCHORING" in prompt


def test_web_course_injects_web_guidelines() -> None:
    prompt = prompts.build_review_prompt(
        student_name="Linh",
        session_title="Buổi 4",
        session_content="Tạo bố cục trang web cá nhân với Flexbox",
        strengths=["Thẩm mỹ tốt"],
        improvements=["Chưa chú ý căn lề"],
        session_context=None,
        previous_comment=None,
        course_name="Thiết kế Web Frontend",
        session_number=4,
    )

    assert "LẬP TRÌNH WEB" in prompt
    assert "thẻ HTML" in prompt
    assert "CSS" in prompt
    assert "Responsive" in prompt


def test_gamemaker_course_injects_gamemaker_guidelines() -> None:
    prompt = prompts.build_review_prompt(
        student_name="Quân",
        session_title="Buổi 6",
        session_content="Xử lý va chạm nhân vật và thu thập vật phẩm",
        strengths=["Logic game tốt"],
        improvements=["Chưa chỉnh physics mượt"],
        session_context=None,
        previous_comment=None,
        course_name="Lập trình Game Maker",
        session_number=6,
    )

    assert "GAME MAKER" in prompt
    assert "Room" in prompt
    assert "Collision" in prompt


def test_cs_course_injects_computer_science_guidelines() -> None:
    prompt = prompts.build_review_prompt(
        student_name="Đức",
        session_title="Buổi 5",
        session_content="Hàm kiểm tra số nguyên tố",
        strengths=["Tư duy thuật toán tốt"],
        improvements=["Hay quên cú pháp"],
        session_context=None,
        previous_comment=None,
        course_name="Computer Science Python",
        session_number=5,
    )

    assert "KHOA HỌC MÁY TÍNH" in prompt
    assert "thuật toán" in prompt
    assert "variable" in prompt
    assert "debug" in prompt


def test_prompt_forbids_cliche_transitions_and_handles_prior_progression() -> None:
    prompt = prompts.build_review_prompt(
        student_name="An",
        session_title="Buổi 6",
        session_content="Luyện tập hàm",
        strengths=["Chăm chỉ"],
        improvements=["Hay gõ vội"],
        session_context=None,
        previous_comment=None,
        prior_comments=["Buổi 5: Em nắm bài tốt nhưng còn gõ vội."],
        course_name="Python CS",
        session_number=6,
    )

    assert "CẤM CÁC TỪ NỐI RẬP KHUÔN" in prompt
    assert "TIẾN TRÌNH THỜI GIAN VÀ CHỐNG TRÙNG LẶP" in prompt
    assert "giai đoạn giữa khóa (buổi 4-8)" in prompt


def test_project_period_injects_project_name_and_features() -> None:
    prompt = prompts.build_review_prompt(
        student_name="Bảo",
        session_title="Buổi 10",
        session_content="Thực hành làm sản phẩm cuối khóa",
        strengths=[],
        improvements=[],
        session_context=None,
        previous_comment=None,
        course_name="Thiết kế Game Maker 2D",
        session_number=10,
        is_project_period=True,
        project_progress_notes=["Tự vẽ nhân vật chính", "Tư duy logic va chạm tốt"],
        project_name="Mèo Vượt Chướng Ngại Vật",
        project_description="Game vượt chướng ngại vật tính điểm",
        project_features=["Nhảy tránh bẫy", "Nhặt cá vàng tăng điểm"],
    )

    assert "Mèo Vượt Chướng Ngại Vật" in prompt
    assert "Nhặt cá vàng tăng điểm" in prompt
    assert "Tự vẽ nhân vật chính" in prompt
    assert "IN-PROGRESS" in prompt


def test_session_13_positive_completion_guideline() -> None:
    prompt = prompts.build_review_prompt(
        student_name="Bảo",
        session_title="Buổi 13",
        session_content="Hoàn thiện sản phẩm cuối khóa",
        strengths=[],
        improvements=[],
        session_context=None,
        previous_comment=None,
        course_name="Thiết kế Game Maker 2D",
        session_number=13,
        is_project_period=True,
        project_progress_notes=["Đã đóng gói game hoàn chỉnh", "Chạy thử không có lỗi"],
        project_name="Mèo Vượt Chướng Ngại Vật",
        project_description="Game vượt chướng ngại vật",
        project_features=["Nhảy tránh bẫy", "Tính điểm"],
    )

    assert "BUỔI HOÀN THÀNH SẢN PHẨM CUỐI KHÓA" in prompt
    assert "TÍCH CỰC, KHÍCH LỆ VÀ GHI NHẬN THÀNH QUẢ" in prompt
    assert "thuyết trình trước lớp ở buổi 14 Demo Day" in prompt


def test_review_prompt_forbids_robotic_starters_and_transitions() -> None:
    prompt = prompts.build_review_prompt(
        student_name="Huy",
        session_title="Buổi 3",
        session_content="Thiết kế giao diện máy tính bỏ túi",
        strengths=["Tiếp thu nhanh"],
        improvements=["Cần cẩn thận"],
        session_context=None,
        previous_comment=None,
    )

    assert "CẤM MỞ ĐẦU VĂN MẪU SÁO RỖNG" in prompt
    assert "TUYỆT ĐỐI CẤM mở đầu bằng các từ sáo rỗng, máy móc như 'Đáng khen là...'" in prompt
    assert "'Đáng khen là...', 'Riêng ở phần...'" not in prompt


def test_review_prompt_includes_homework_pedagogy_and_exam_abstraction_rules() -> None:
    prompt = prompts.build_review_prompt(
        student_name="An",
        session_title="Buổi 5",
        session_content="Kiểm tra định kỳ Checkpoint 1",
        strengths=["Nắm vững lý thuyết"],
        improvements=["Chưa làm bài tập về nhà (0/5) bài"],
        session_context="Buổi kiểm tra định kỳ 45 phút",
        previous_comment=None,
        course_name="Computer Science Advance (CSA)",
        session_number=5,
        is_periodic_test=True,
        test_process_notes=["TRẮC NGHIỆM: Đúng 1..10", "THỰC HÀNH: Đã làm sạch cột Price, Câu 1 xe BMW $22,000"],
    )

    assert "HOMEWORK PEDAGOGY RULE" in prompt
    assert "EXAM ABSTRACTION RULE" in prompt
    assert "TUYỆT ĐỐI CẤM TƯỜNG THUẬT VỤN VẶT" in prompt
    assert "KHÔNG dùng từ ngữ mang tính chỉ trích, phán xét nhân cách tiêu cực" in prompt
    assert "khái quát hóa năng lực lý thuyết và kỹ năng thực hành theo chuyên đề bài học" in prompt


def test_review_prompts_strictly_use_thay_and_forbid_co() -> None:
    for is_periodic in (False, True):
        prompt = prompts.build_review_prompt(
            student_name="An",
            session_title="Buổi 5",
            session_content="Kiểm tra định kỳ Checkpoint 1",
            strengths=["Nắm vững lý thuyết"],
            improvements=["Chưa làm bài tập về nhà (0/5) bài"],
            session_context=None,
            previous_comment=None,
            is_periodic_test=is_periodic,
        )
        assert "CHỈ dùng từ 'thầy'" in prompt
        assert "TUYỆT ĐỐI KHÔNG dùng từ 'cô', 'thầy cô' hay 'thầy/cô'" in prompt
        assert "trao đổi với thầy cô" not in prompt
        assert "hỏi thầy cô" not in prompt

    summary_prompt = prompts.build_student_summary_prompt(
        student_name="An",
        class_code="CSA05",
        course_name="Computer Science Advance",
        reviews_text="- Buổi 1: Tiếp thu tốt",
    )
    assert "CHỈ dùng từ 'thầy'" in summary_prompt
    assert "TUYỆT ĐỐI KHÔNG dùng từ 'cô', 'thầy cô' hay 'thầy/cô'" in summary_prompt

    zalo_prompt = prompts.build_zalo_summary_prompt(
        class_code="CSA05",
        session_title="Buổi 1",
        session_content="Làm quen Python",
        reviews_text="- An: tốt",
    )
    assert "CHỈ dùng từ 'thầy'" in zalo_prompt
    assert "TUYỆT ĐỐI KHÔNG dùng từ 'cô', 'thầy cô' hay 'thầy/cô'" in zalo_prompt




def test_zalo_summary_adapts_to_session_formats():
    for fmt, keyword in [
        ("standard", "BUỔI HỌC TIÊU CHUẨN"),
        ("project_period", "LÀM ĐỒ ÁN / SẢN PHẨM CUỐI KHÓA (SPCK)"),
        ("periodic_test", "BÀI KIỂM TRA ĐỊNH KỲ / CHECKPOINT"),
        ("final_presentation", "THUYẾT TRÌNH BÁO CÁO SẢN PHẨM CUỐI KHÓA (DEMO DAY)"),
    ]:
        p = prompts.build_zalo_summary_prompt(
            class_code="CSB01",
            session_title="Buổi kiểm tra",
            session_content="Nội dung",
            reviews_text="- An: tốt",
            session_format=fmt,
        )
        assert keyword in p
        assert "CHỈ dùng từ 'thầy'" in p


def test_review_prompt_includes_individual_student_note():
    prompt = prompts.build_review_prompt(
        student_name="An",
        session_title="Buổi 3",
        session_content="Lập trình hàm và thuật toán sắp xếp",
        strengths=["Tư duy thuật toán tốt"],
        improvements=["Cần chú ý thụt lề code"],
        session_context=None,
        previous_comment=None,
        student_note="Em tự lập trình thêm thuật toán QuickSort mở rộng, rất đam mê",
    )
    assert "Ghi chú riêng của giáo viên về học viên này trong buổi học" in prompt
    assert "Em tự lập trình thêm thuật toán QuickSort mở rộng, rất đam mê" in prompt
    assert "HƯỚNG DẪN XỬ LÝ GHI CHÚ RIÊNG" in prompt


def test_natural_vietnamese_style_rule_injected_in_all_review_prompts() -> None:
    review_prompt = prompts.build_review_prompt(
        student_name="An",
        session_title="Buổi 5",
        session_content="Phân tích dữ liệu bằng biểu đồ",
        strengths=["Chủ động tìm hiểu"],
        improvements=["Cần kiểm tra lại kết quả"],
        session_context=None,
        previous_comment=None,
    )
    summary_prompt = prompts.build_student_summary_prompt(
        student_name="An",
        class_code="CSA05",
        course_name="Computer Science Advance",
        reviews_text="- Buổi 1: Tiếp thu tốt",
    )
    zalo_prompt = prompts.build_zalo_summary_prompt(
        class_code="CSA05",
        session_title="Buổi 5",
        session_content="Phân tích dữ liệu",
        reviews_text="- An: tốt",
    )

    for p in (review_prompt, summary_prompt, zalo_prompt):
        assert "NATURAL VIETNAMESE WRITING" in p
        assert "Bài làm cho thấy em..." in p
        assert "TUYỆT ĐỐI KHÔNG viết 'Bài làm thể hiện em...'" in p

    assert "QUY TẮC RÕ RANH GIỚI & ĐA DẠNG CÂU GIỮA 5 MỤC" in summary_prompt
    assert "như thầy nhắn tin trực tiếp cho nhóm phụ huynh cuối buổi" in zalo_prompt

    # Đảm bảo ví dụ mớm cũ không còn trong build_review_prompt
    assert "Em thể hiện tư duy logic mạch lạc" not in review_prompt


def test_polish_review_phrasing_fixes_awkward_the_hien_and_preserves_valid_vietnamese() -> None:
    from app.routes.reviews import polish_review_phrasing

    assert (
        polish_review_phrasing(
            "Bài làm thể hiện em biết kết hợp nhiều bước phân tích dữ liệu."
        )
        == "Bài làm cho thấy em biết kết hợp nhiều bước phân tích dữ liệu."
    )
    assert (
        polish_review_phrasing(
            "Sản phẩm của em thể hiện rằng em đã nắm chắc kiến thức."
        )
        == "Sản phẩm của em cho thấy em đã nắm chắc kiến thức."
    )
    assert (
        polish_review_phrasing(
            "Bài kiểm tra đã thể hiện rõ em hiểu bản chất thuật toán."
        )
        == "Bài kiểm tra đã cho thấy rõ em hiểu bản chất thuật toán."
    )
    assert (
        polish_review_phrasing(
            "Kết quả thể hiện các em nắm vững nội dung buổi học."
        )
        == "Kết quả cho thấy các em nắm vững nội dung buổi học."
    )
    assert (
        polish_review_phrasing("Qua đó, điều này thể hiện em khá chủ động.")
        == "Qua đó, điều này cho thấy em khá chủ động."
    )

    # Cách dùng tiếng Việt tự nhiên / hợp lệ phải được giữ nguyên
    valid_1 = "Em thể hiện sự tự tin khi thuyết trình trước lớp."
    valid_2 = "Bài làm thể hiện sự cẩn thận và chỉn chu."
    valid_3 = "Em cần kiểm tra email thông báo lịch học."
    assert polish_review_phrasing(valid_1) == valid_1
    assert polish_review_phrasing(valid_2) == valid_2
    assert polish_review_phrasing(valid_3) == valid_3


def test_polish_review_phrasing_fixes_mid_sentence_capitalization_and_preserves_sentence_starts() -> None:
    from app.routes.reviews import polish_review_phrasing

    assert (
        polish_review_phrasing("Em đã vắng 1 buổi ở Buổi 2, vì vậy mạch kiến thức bị gián đoạn.")
        == "Em đã vắng 1 buổi ở buổi 2, vì vậy mạch kiến thức bị gián đoạn."
    )
    assert (
        polish_review_phrasing("Từ Buổi 1 đến Buổi 13, em hoàn thành tốt Sản phẩm cuối khóa.")
        == "Từ buổi 1 đến buổi 13, em hoàn thành tốt sản phẩm cuối khóa."
    )
    assert (
        polish_review_phrasing("Em vắng 1 buổi (Buổi 2) và chưa nộp Bài tập về nhà.")
        == "Em vắng 1 buổi (buổi 2) và chưa nộp bài tập về nhà."
    )
    assert (
        polish_review_phrasing("Ở Buổi 5, em làm tốt trong Bài kiểm tra định kỳ.")
        == "Ở buổi 5, em làm tốt trong bài kiểm tra định kỳ."
    )

    # Đầu câu, đầu dòng, sau dấu chấm, sau gạch đầu dòng và danh từ riêng phải giữ nguyên viết hoa
    keep_1 = "Buổi 2 em nghỉ học. Buổi 3 em đã theo kịp lớp với Python và MindX."
    keep_2 = "Kết quả bài kiểm tra:\n- Bài làm cho thấy em nắm chắc bài.\n- Buổi 5 em rất tập trung."
    assert polish_review_phrasing(keep_1) == keep_1
    assert polish_review_phrasing(keep_2) == keep_2


def test_student_summary_parent_friendly_mode_toggles_jargon_free_guidance() -> None:
    default_prompt = prompts.build_student_summary_prompt(
        student_name="Đồng Nghĩa Phú",
        class_code="CSA06",
        course_name="Computer Science Advanced",
        reviews_text="- Buổi 1: Tiếp thu tốt",
    )
    assert "CHẾ ĐỘ BÁO CÁO DỄ HIỂU DÀNH CHO PHỤ HUYNH" not in default_prompt
    assert "kèm ví dụ hoạt động/kiến thức cụ thể" in default_prompt

    parent_prompt = prompts.build_student_summary_prompt(
        student_name="Đồng Nghĩa Phú",
        class_code="CSA06",
        course_name="Computer Science Advanced",
        reviews_text="- Buổi 1: Tiếp thu tốt",
        parent_friendly=True,
        attendance_summary="Có mặt 6/7 buổi; Nghỉ có phép & ĐÃ HỌC BÙ 1 buổi (Buổi 3)",
    )
    assert (
        "CHẾ ĐỘ BÁO CÁO DỄ HIỂU DÀNH CHO PHỤ HUYNH — GIẢM CHUYÊN MÔN, TẬP TRUNG TÌNH HÌNH HỌC TẬP"
        in parent_prompt
    )
    assert (
        "CẤM LIỆT KÊ THUẬT NGỮ KỸ THUẬT, TÊN THUẬT TOÁN, MÔ HÌNH HAY BÀI TOÁN CODE KHÓ HIỂU"
        in parent_prompt
    )
    assert "QUY TẮC VĂN PHONG ĐIỀM ĐẠM, MẠCH LẠC, CHỪNG MỰC" in default_prompt
    assert "QUY TẮC VĂN PHONG ĐIỀM ĐẠM, MẠCH LẠC, CHỪNG MỰC" in parent_prompt
    assert "CẤM GIẢ TẠO, THẢO MAI, LẤY LÒNG HOẶC NÓI QUÁ" in parent_prompt
    assert "Điều thầy quý ở em là..." in parent_prompt
    assert "tiến bộ rõ trong việc hiểu bản chất vấn đề" in parent_prompt
    assert "Có mặt 6/7 buổi; Nghỉ có phép & ĐÃ HỌC BÙ 1 buổi (Buổi 3)" in parent_prompt
    assert "CHỈ dùng từ 'thầy'" in parent_prompt
    assert "TUYỆT ĐỐI KHÔNG dùng từ 'cô', 'thầy cô' hay 'thầy/cô'" in parent_prompt


def test_generate_student_summary_route_formats_attendance_and_parent_friendly(
    monkeypatch,
) -> None:
    from app.routes import reviews as reviews_route
    from app.schemas import SessionReviewItem, StudentSummaryRequest

    captured: dict[str, str] = {}

    def fake_generate_json(prompt: str, **_kwargs):
        captured["prompt"] = prompt
        return {
            "qua_trinh_hoc": "Bài làm thể hiện em đi học đúng giờ và giữ thái độ tập trung.",
            "diem_manh": "Em chủ động đặt câu hỏi mỗi khi chưa rõ yêu cầu.",
            "diem_yeu": "Thói quen ôn bài ở nhà của em chưa thật đều.",
            "dinh_huong": "Thời gian tới, em rèn thói quen xem lại ghi chú sau mỗi buổi.",
            "kho_khan": "Gia đình nhắc nhẹ em dành 20 phút cuối tuần hoàn thành bài tập.",
        }

    monkeypatch.setattr(reviews_route, "generate_json", fake_generate_json)

    req = StudentSummaryRequest(
        student_name="Đồng Nghĩa Phú",
        class_code="CSA06",
        course_name="Computer Science Advanced",
        parent_friendly=True,
        reviews=[
            SessionReviewItem(
                session_number=1,
                session_title="Làm quen",
                strengths=["Tập trung nghe giảng"],
                improvements=[],
                comment="Em chủ động hỏi bài.",
            ),
            SessionReviewItem(
                session_number=2,
                session_title="Thực hành",
                is_absent=True,
                is_makeup_done=True,
            ),
            SessionReviewItem(
                session_number=3,
                session_title="Ôn tập",
                is_absent=True,
                is_makeup_done=False,
            ),
        ],
    )

    resp = reviews_route.generate_student_summary(req)
    prompt = captured["prompt"]

    assert "[NGHỈ CÓ PHÉP — ĐÃ HỌC BÙ]" in prompt
    assert "[VẮNG HỌC — CHƯA HỌC BÙ]" in prompt
    assert (
        "CHẾ ĐỘ BÁO CÁO DỄ HIỂU DÀNH CHO PHỤ HUYNH — GIẢM CHUYÊN MÔN, TẬP TRUNG TÌNH HÌNH HỌC TẬP"
        in prompt
    )
    assert "Có xin phép nghỉ 1/3 buổi (buổi 2)" in prompt
    assert resp.qua_trinh_hoc == "Bài làm cho thấy em đi học đúng giờ và giữ thái độ tập trung."


def test_refine_student_summary_section_prompt_and_route(monkeypatch) -> None:
    from app.routes import reviews as reviews_route
    from app.schemas import RefineSummarySectionRequest

    draft = "Bạn có cái nhìn tốt về bài làm nên có thể phù hợp với lập trình"
    prompt = prompts.build_refine_student_summary_section_prompt(
        section_key="dinh_huong",
        draft_text=draft,
        student_name="Đồng Nghĩa Phú",
        class_code="CSA06",
        course_name="Computer Science Advanced",
        parent_friendly=True,
        current_summary={
            "qua_trinh_hoc": "Em đi học đầy đủ, đúng giờ.",
            "dinh_huong": draft,
        },
    )
    assert draft in prompt
    assert "Định hướng sắp tới (dinh_huong)" in prompt
    assert "BẮT BUỘC đổi toàn bộ sang 'em'" in prompt
    assert "CHỈ dùng từ 'thầy'" in prompt
    assert "CẤM GIẢ TẠO, THẢO MAI, LẤY LÒNG HOẶC NÓI QUÁ" in prompt
    assert "CHẾ ĐỘ BÁO CÁO DỄ HIỂU DÀNH CHO PHỤ HUYNH" in prompt
    assert "- Trong quá trình học: Em đi học đầy đủ, đúng giờ." in prompt
    assert "- Định hướng sắp tới:" not in prompt

    tech_prompt = prompts.build_refine_student_summary_section_prompt(
        section_key="diem_manh",
        draft_text="Em nắm chắc cấu trúc dữ liệu",
        parent_friendly=False,
    )
    assert "CHẾ ĐỘ BÁO CÁO DỄ HIỂU DÀNH CHO PHỤ HUYNH" not in tech_prompt

    def fake_generate_json(_prompt: str, **_kwargs):
        return {
            "refined_text": (
                "  Bài làm thể hiện em có tư duy khá nhạy và phù hợp để tiếp tục "
                "theo học môn lập trình. Ở các buổi tới, thầy sẽ hướng dẫn em thử sức "
                "với các bài tập mở rộng để phát triển vững hướng đi này.  "
            )
        }

    monkeypatch.setattr(reviews_route, "generate_json", fake_generate_json)
    resp = reviews_route.refine_student_summary_section(
        RefineSummarySectionRequest(
            section_key="dinh_huong",
            draft_text=draft,
            student_name="Đồng Nghĩa Phú",
            class_code="CSA06",
            course_name="Computer Science Advanced",
            parent_friendly=True,
        )
    )
    assert resp.refined_text.startswith(
        "Bài làm cho thấy em có tư duy khá nhạy"
    )


def test_summary_time_horizon_adapts_to_mid_course_vs_end_of_course() -> None:
    mid_prompt = prompts.build_student_summary_prompt(
        student_name="Đồng Nghĩa Phú",
        class_code="CSA06",
        course_name="Computer Science Advanced",
        reviews_text="- Buổi 1..7: Tiếp thu tốt",
        parent_friendly=True,
        reviewed_sessions_count=7,
        total_sessions=14,
    )
    assert "Học viên hiện mới học 7/14 buổi (khóa học VẪN CÒN 7 buổi phía sau)" in mid_prompt
    assert "Trong những buổi học còn lại," in mid_prompt
    assert "TUYỆT ĐỐI KHÔNG dùng cụm 'ở chặng học tới'" in mid_prompt

    end_prompt = prompts.build_refine_student_summary_section_prompt(
        section_key="dinh_huong",
        draft_text="Em phù hợp tiếp tục theo học lập trình",
        reviewed_sessions_count=14,
        total_sessions=14,
    )
    assert "Học viên đã hoàn thành trọn khóa (14/14 buổi" in end_prompt
    assert "TUYỆT ĐỐI KHÔNG viết 'những buổi học còn lại'" in end_prompt
    assert "Khi bước sang khóa học tiếp theo," in end_prompt
    assert "TUYỆT ĐỐI KHÔNG dùng cụm 'ở chặng học tới'" in end_prompt






def test_polish_review_phrasing_should_strip_teacher_source_citations() -> None:
    from app.routes.reviews import polish_review_phrasing

    # Lead-in clauses citing the teacher's confirmation/notes are dropped and
    # the sentence is re-capitalised.
    assert (
        polish_review_phrasing(
            "Theo xác nhận của thầy, em chưa làm bài tập về nhà. Vì chưa dành thời gian tự thực hành, kiến thức chưa chắc."
        )
        == "Em chưa làm bài tập về nhà. Vì chưa dành thời gian tự thực hành, kiến thức chưa chắc."
    )
    assert (
        polish_review_phrasing("Em làm bài khá tốt. Theo quan sát của thầy, em tập trung suốt giờ học.")
        == "Em làm bài khá tốt. Em tập trung suốt giờ học."
    )
    assert polish_review_phrasing("- Theo ghi chú, em đã hoàn thành sản phẩm.") == "- Em đã hoàn thành sản phẩm."

    # "Thầy ghi nhận em..." at a sentence start or after a comma.
    assert (
        polish_review_phrasing("Thầy ghi nhận em chủ động xem lại tài liệu và tra cứu cách dùng lệnh.")
        == "Em chủ động xem lại tài liệu và tra cứu cách dùng lệnh."
    )
    assert polish_review_phrasing("Giáo viên xác nhận rằng em đi học đầy đủ.") == "Em đi học đầy đủ."
    assert (
        polish_review_phrasing("Trong bài kiểm tra, thầy ghi nhận em biết tự rà soát lại bài.")
        == "Trong bài kiểm tra, em biết tự rà soát lại bài."
    )

    # Parenthetical asides mid-sentence.
    assert (
        polish_review_phrasing("Em, theo xác nhận của thầy, chưa làm bài tập về nhà.")
        == "Em chưa làm bài tập về nhà."
    )
    assert (
        polish_review_phrasing("Em chưa làm bài tập về nhà, theo xác nhận của thầy.")
        == "Em chưa làm bài tập về nhà."
    )


def test_polish_review_phrasing_should_keep_legitimate_teacher_mentions() -> None:
    from app.routes.reviews import polish_review_phrasing

    for text in (
        "Thầy khuyến khích em duy trì thói quen này.",
        "Em biết theo dõi thông tin của bài toán và ghi nhận kết quả.",
        "Thầy ghi nhận sự cố gắng của em.",
        "Em vận dụng tốt phần thầy hướng dẫn trên lớp.",
    ):
        assert polish_review_phrasing(text) == text
