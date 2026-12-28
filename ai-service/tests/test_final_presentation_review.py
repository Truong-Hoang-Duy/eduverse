from app.prompts import build_final_presentation_review_prompt
from app.schemas import (
    DemoScoreBreakdown,
    DnlCriterionEvaluation,
    FinalPresentationReviewRequest,
    FinalPresentationReviewResponse,
    SessionReviewItem,
)


def test_final_presentation_review_prompt_includes_all_rubric_criteria() -> None:
    prompt = build_final_presentation_review_prompt(
        student_name="Nguyễn Văn A",
        class_code="CSI01",
        course_name="Computer Science Intermediate",
        academic_level="Giỏi",
        project_name="Trò chơi phiêu lưu không gian",
        project_description="Game bắn tàu vũ trụ viết bằng Python Pygame",
        project_features=["Điều khiển tàu", "Bắn laser", "Boss cuối", "Âm thanh sống động"],
        presentation_notes="Thuyết trình rất tự tin, demo mượt, trả lời tốt câu hỏi phản biện.",
        prior_reviews_text="- Buổi 1: mạnh [Tư duy tốt]; cần cải thiện [Gõ phím chậm]",
        current_strengths=["Thuyết trình lưu loát", "Sản phẩm hoàn thiện cao"],
        current_improvements=["Cần nói chậm lại một chút"],
    )

    assert "Nguyễn Văn A" in prompt
    assert "CSI01" in prompt
    assert "Trò chơi phiêu lưu không gian" in prompt
    assert "demo_score" in prompt
    assert "computational_thinking" in prompt
    assert "creative_thinking" in prompt
    assert "communication" in prompt
    assert "problem_solving" in prompt
    assert "computer_skills" in prompt
    assert "dnl_evaluations" in prompt
    assert "kien_thuc_tu_hoc" in prompt
    assert "kien_thuc_tai_lop" in prompt
    assert "ky_nang_giao_tiep" in prompt
    assert "ky_nang_may_tinh" in prompt
    assert "ky_nang_giai_quyet_van_de" in prompt
    assert "tu_duy_sang_tao" in prompt
    assert "tu_duy_may_tinh" in prompt
    assert "thai_do_tai_lop" in prompt
    assert "thai_do_ve_nha" in prompt


def test_final_presentation_review_response_schema_validation() -> None:
    demo = DemoScoreBreakdown(
        knowledge_score=4.0,
        computational_thinking=1.8,
        creative_thinking=0.4,
        communication=0.9,
        problem_solving=0.9,
        computer_skills=0.5,
        demo_total=4.5,
        total=8.5,
    )
    dnl_item = DnlCriterionEvaluation(
        score=5,
        level="Giỏi",
        comment="Học viên tiếp thu kiến thức xuất sắc.",
    )
    dnl_evals = {
        "kien_thuc_tu_hoc": dnl_item,
        "kien_thuc_tai_lop": dnl_item,
        "ky_nang_giao_tiep": dnl_item,
        "ky_nang_may_tinh": dnl_item,
        "ky_nang_giai_quyet_van_de": dnl_item,
        "tu_duy_sang_tao": dnl_item,
        "tu_duy_may_tinh": dnl_item,
        "thai_do_tai_lop": dnl_item,
        "thai_do_ve_nha": dnl_item,
    }
    resp = FinalPresentationReviewResponse(
        comment="Em A đã hoàn thành xuất sắc khóa học.",
        demo_score=demo,
        dnl_evaluations=dnl_evals,
    )
    assert resp.demo_score.knowledge_score == 4.0
    assert resp.demo_score.demo_total == 4.5
    assert resp.demo_score.total == 8.5
    assert resp.demo_score.total >= 6.0
    assert len(resp.dnl_evaluations) == 9
    assert resp.dnl_evaluations["kien_thuc_tu_hoc"].score == 5


def test_final_exam_review_prompt_for_session_14() -> None:
    prompt = build_final_presentation_review_prompt(
        student_name="Trần Thị B",
        class_code="JSB01",
        course_name="Javascript Basic",
        academic_level="Khá",
        project_name=None,
        project_description=None,
        project_features=[],
        presentation_notes="Làm bài kiểm tra nghiêm túc, hoàn thành nhanh, tự kiểm tra lại bài trước khi nộp.",
        prior_reviews_text="- Buổi 1: mạnh [Tư duy tốt]; cần cải thiện [Hay quên cú pháp]",
        current_strengths=["Hoàn thành bài sớm", "Tư duy logic tốt"],
        current_improvements=["Cần chú ý lỗi chính tả"],
        is_exam=True,
    )

    assert "Trần Thị B" in prompt
    assert "BÀI KIỂM TRA CUỐI KHÓA" in prompt
    assert "buổi kiểm tra" in prompt
    assert "dnl_evaluations" in prompt
    assert "kien_thuc_tu_hoc" in prompt
    assert "demo_score" in prompt
    assert "CHUYÊN CẦN / ĐI HỌC" in prompt


def test_session_review_item_is_absent_field() -> None:
    item_present = SessionReviewItem(session_number=1, session_title="Buổi 1")
    assert item_present.is_absent is False

    item_absent = SessionReviewItem(session_number=2, session_title="Buổi 2", is_absent=True)
    assert item_absent.is_absent is True


def test_periodic_exam_review_prompt_for_session_5() -> None:
    prompt = build_final_presentation_review_prompt(
        student_name="Nguyễn Văn C",
        class_code="CSI01",
        course_name="Computer Science Intro",
        academic_level="Khá",
        project_name=None,
        project_description=None,
        project_features=[],
        presentation_notes="Tập trung làm bài, hoàn thành tốt các câu hỏi cơ bản.",
        prior_reviews_text="THỐNG KÊ CHUYÊN CẦN: Đi học đầy đủ 4/4 buổi (100%)\n- Buổi 1: mạnh [Hiểu bài]",
        current_strengths=[],
        current_improvements=[],
        is_exam=True,
        is_periodic_exam=True,
        session_number=5,
    )

    assert "Nguyễn Văn C" in prompt
    assert "BÀI KIỂM TRA ĐỊNH KỲ (Buổi 5)" in prompt
    assert "CHƯA PHẢI kết thúc khóa học" in prompt
    assert "nhận xét bài kiểm tra định kỳ gửi phụ huynh" in prompt
    assert "dnl_evaluations" in prompt


def test_detect_course_level() -> None:
    from app.prompts import detect_course_level

    assert detect_course_level("Scratch Basic") == "basic"
    assert detect_course_level("CSB01") == "basic"
    assert detect_course_level("Lập trình Game Maker cơ bản") == "basic"

    assert detect_course_level("Computer Scientist Advance") == "advance"
    assert detect_course_level("CSA05") == "advance"
    assert detect_course_level("Web Nâng cao") == "advance"

    assert detect_course_level("Computer Science Intensive") == "intensive"
    assert detect_course_level("CSI02") == "intensive"
    assert detect_course_level("Scratch Chuyên sâu") == "intensive"


def test_resolve_next_mindx_course_strictly_no_jumping() -> None:
    from app.prompts import resolve_next_mindx_course

    # 1. Scratch
    sc_basic = resolve_next_mindx_course("Scratch Basic")
    assert sc_basic["next_course"] == "Scratch Advance"
    assert sc_basic["is_final_level"] is False

    sc_adv = resolve_next_mindx_course("Scratch Advance")
    assert sc_adv["next_course"] == "Scratch Intensive"
    assert sc_adv["is_final_level"] is False

    sc_int = resolve_next_mindx_course("Scratch Intensive")
    assert "GameMaker" in str(sc_int["next_course"]) or "App" in str(sc_int["next_course"])
    assert sc_int["is_final_level"] is True

    # 2. Computer Science: CSB -> CSA -> CSI
    csb = resolve_next_mindx_course("Computer Science Basic (CSB)")
    assert csb["next_course"] == "Computer Science Advance (CSA)"
    assert csb["is_final_level"] is False

    csa = resolve_next_mindx_course("Computer Scientist Advance")
    assert csa["next_course"] == "Computer Science Intensive (CSI)"
    assert csa["is_final_level"] is False

    csi = resolve_next_mindx_course("CSI01")
    assert "Luyện thi" in str(csi["next_course"]) or "AI" in str(csi["next_course"])
    assert csi["is_final_level"] is True


def test_final_presentation_review_prompt_includes_mindx_letter() -> None:
    prompt = build_final_presentation_review_prompt(
        student_name="Đinh Duy Khôi",
        class_code="CSA05",
        course_name="Computer Scientist Advance",
        academic_level="Giỏi",
        project_name="Hệ thống Quản lý Thư viện Thông minh",
        project_description="Phần mềm quản lý sách viết bằng Python",
        project_features=["Quản lý đầu sách", "Mượn trả sách", "Thống kê"],
        presentation_notes="Thuyết trình rất tự tin, phong thái chững chạc.",
        prior_reviews_text="THỐNG KÊ CHUYÊN CẦN: Đi học đầy đủ 13/13 buổi (100%)",
        current_strengths=["Tư duy thuật toán tốt"],
        current_improvements=["Cần chú ý tối ưu code"],
    )

    assert "mindx_letter" in prompt
    assert "learned_from_mindx" in prompt
    assert "suggestions_from_mindx" in prompt
    assert "future_direction" in prompt
    assert "QUY TẮC CẤM NHẢY CÓC BỘ MÔN" in prompt
    assert "Computer Science Intensive (CSI)" in prompt


def test_homework_pedagogy_and_exam_abstraction_rules_included() -> None:
    prompt = build_final_presentation_review_prompt(
        student_name="Nguyễn Văn A",
        class_code="CSA01",
        course_name="Computer Science Advance",
        academic_level="Khá",
        project_name=None,
        project_description=None,
        project_features=[],
        presentation_notes="Chưa làm bài tập về nhà (0/5) bài. TRẮC NGHIỆM: Đúng 1..10. THỰC HÀNH: Đã làm sạch cột Price...",
        prior_reviews_text="- Buổi 1: mạnh [Tư duy tốt]",
        current_strengths=[],
        current_improvements=[],
        is_exam=True,
        is_periodic_exam=True,
        session_number=5,
        session_title="Checkpoint 1 - Tiền xử lý và phân tích dữ liệu",
        session_content="Kiểm tra trắc nghiệm lý thuyết và thực hành làm sạch dữ liệu với Python/Pandas",
        session_context="Học sinh làm bài kiểm tra 45 phút trên lớp",
    )

    assert "HOMEWORK PEDAGOGY RULE" in prompt
    assert "EXAM ABSTRACTION RULE" in prompt
    assert "Chưa làm bài tập về nhà" in prompt
    assert "Checkpoint 1 - Tiền xử lý và phân tích dữ liệu" in prompt
    assert "Kiểm tra trắc nghiệm lý thuyết" in prompt
    assert "CRITERION INDEPENDENCE" in prompt
    assert "TUYỆT ĐỐI KHÔNG cho điểm từ 3 đến 5" in prompt
    assert "level': 'TB'" in prompt
    assert "TUYỆT ĐỐI CẤM TƯỜNG THUẬT VỤN VẶT" in prompt
    assert "CHỈ dùng từ 'thầy'" in prompt
    assert "TUYỆT ĐỐI KHÔNG dùng từ 'cô', 'thầy cô' hay 'thầy/cô'" in prompt
    assert "thầy cô/bạn bè" not in prompt
    assert "trao đổi với thầy cô" not in prompt
    assert "hỏi thầy cô" not in prompt
    assert "NATURAL VIETNAMESE WRITING" in prompt
    assert "Bài làm cho thấy em..." in prompt
    assert "PHẢI đa dạng cách mở câu và chuyển ý giữa các tiêu chí" in prompt
    assert "từng bước biết..." in prompt
    assert "LIỀN MẠCH Ý" in prompt
    assert "không kéo sang chuyện sửa lỗi/debug lạc đề" in prompt


def test_final_presentation_route_polishes_dnl_and_letter_phrasing(monkeypatch) -> None:
    from app.routes import reviews as reviews_route

    dnl_template = {
        "score": 3,
        "level": "Khá",
        "comment": "Bài làm thể hiện em biết kết hợp nhiều bước phân tích dữ liệu.",
    }
    fake_ai_response = {
        "comment": "Sản phẩm thể hiện em nắm chắc kiến thức cơ bản.",
        "demo_score": {
            "knowledge_score": 4.0,
            "computational_thinking": 1.6,
            "creative_thinking": 0.4,
            "communication": 0.8,
            "problem_solving": 0.8,
            "computer_skills": 0.4,
            "demo_total": 4.0,
            "total": 8.0,
        },
        "dnl_evaluations": {
            k: dict(dnl_template)
            for k in (
                "kien_thuc_tu_hoc",
                "kien_thuc_tai_lop",
                "ky_nang_giao_tiep",
                "ky_nang_may_tinh",
                "ky_nang_giai_quyet_van_de",
                "tu_duy_sang_tao",
                "tu_duy_may_tinh",
                "thai_do_tai_lop",
                "thai_do_ve_nha",
            )
        },
        "mindx_letter": {
            "learned_from_mindx": "Bài kiểm tra thể hiện em đã vận dụng tốt Python.",
            "suggestions_from_mindx": "Em nên duy trì thói quen luyện tập.",
            "future_direction": "Dự án thể hiện em sẵn sàng học lên CSA.",
        },
    }

    monkeypatch.setattr(reviews_route, "generate_json", lambda *args, **kwargs: fake_ai_response)

    req = FinalPresentationReviewRequest(
        student_name="Nguyễn Văn A",
        class_code="CSA01",
        course_name="Computer Science Advance",
    )
    resp = reviews_route.generate_final_presentation_review(req)

    assert resp.comment == "Sản phẩm cho thấy em nắm chắc kiến thức cơ bản."
    assert (
        resp.dnl_evaluations["kien_thuc_tu_hoc"].comment
        == "Bài làm cho thấy em biết kết hợp nhiều bước phân tích dữ liệu."
    )
    assert (
        resp.mindx_letter.learned_from_mindx
        == "Bài kiểm tra cho thấy em đã vận dụng tốt Python."
    )
    assert (
        resp.mindx_letter.future_direction
        == "Dự án cho thấy em sẵn sàng học lên CSA."
    )


def test_grading_summary_and_bullet_structure_for_periodic_and_final_evaluations() -> None:
    ml_grading = (
        "THỰC HÀNH - Đã chọn đúng X gồm Size, Age và y là Price; xây dựng, huấn luyện và "
        "dự đoán bằng mô hình LinearRegression đúng yêu cầu. - Đã chia dữ liệu train/test "
        "theo tỷ lệ 80:20 và đánh giá bằng R²; kết quả R² = 0.9821 cho thấy mô hình dự đoán rất tốt. "
        "- Nên sửa cách đọc file để tránh lỗi housing_data (3).csv; bỏ import thừa seaborn và mean_squared_error."
    )
    prompt_periodic = build_final_presentation_review_prompt(
        student_name="Lê Minh D",
        class_code="CSI04",
        course_name="Computer Science Intensive",
        academic_level="Giỏi",
        project_name=None,
        project_description=None,
        project_features=[],
        presentation_notes="Tập trung cao độ, hoàn thành bài sớm.",
        grading_summary=ml_grading,
        prior_reviews_text="THỐNG KÊ CHUYÊN CẦN: Đi học đầy đủ 8/8 buổi\n- Buổi 1: mạnh [Nắm bài nhanh]",
        current_strengths=[],
        current_improvements=[],
        is_exam=True,
        is_periodic_exam=True,
        session_number=9,
        session_title="Buổi 9: Checkpoint 2 - Hồi quy tuyến tính",
        session_content="Xây dựng và đánh giá mô hình hồi quy tuyến tính dự đoán giá nhà",
    )

    assert "MÔ TẢ CHI TIẾT BÀI LÀM TỪ CÔNG CỤ CHẤM BÀI AI" in prompt_periodic
    assert ml_grading in prompt_periodic
    assert "HƯỚNG DẪN CHUYỂN HÓA BÀI LÀM" in prompt_periodic
    assert "TRÌNH BÀY DẠNG GẠCH ĐẦU DÒNG 2 PHẦN" in prompt_periodic
    assert "Quá trình học tập các buổi vừa qua:" in prompt_periodic
    assert "Kết quả bài kiểm tra định kỳ:" in prompt_periodic
    assert "LinearRegression" in prompt_periodic
    assert "R² = 0.9821" in prompt_periodic
    assert "housing_data (3).csv" in prompt_periodic
    assert "TẤT CẢ CÁC BUỔI TRƯỚC ĐÓ" in prompt_periodic


def test_final_presentation_route_forwards_all_prior_session_contents_and_grading_summary(
    monkeypatch,
) -> None:
    from app.routes import reviews as reviews_route

    captured_prompt: dict[str, str] = {}

    def fake_generate_json(prompt: str, *args, **kwargs):
        captured_prompt["text"] = prompt
        dnl_item = {"score": 4, "level": "Khá", "comment": "Bài làm cho thấy em nắm chắc bài."}
        return {
            "comment": "Quá trình học tập các buổi vừa qua:\n- Em đi học đầy đủ.",
            "demo_score": {
                "knowledge_score": 4.0,
                "computational_thinking": 1.6,
                "creative_thinking": 0.4,
                "communication": 0.8,
                "problem_solving": 0.8,
                "computer_skills": 0.4,
                "demo_total": 4.0,
                "total": 8.0,
            },
            "dnl_evaluations": {
                k: dict(dnl_item)
                for k in (
                    "kien_thuc_tu_hoc",
                    "kien_thuc_tai_lop",
                    "ky_nang_giao_tiep",
                    "ky_nang_may_tinh",
                    "ky_nang_giai_quyet_van_de",
                    "tu_duy_sang_tao",
                    "tu_duy_may_tinh",
                    "thai_do_tai_lop",
                    "thai_do_ve_nha",
                )
            },
            "mindx_letter": {
                "learned_from_mindx": "Em học tốt.",
                "suggestions_from_mindx": "Em nên rà soát lại bài.",
                "future_direction": "Tiếp tục phát triển.",
            },
        }

    monkeypatch.setattr(reviews_route, "generate_json", fake_generate_json)

    req = FinalPresentationReviewRequest(
        student_name="Lê Minh D",
        class_code="CSI04",
        course_name="Computer Science Intensive",
        is_exam=True,
        is_periodic_exam=True,
        session_number=5,
        grading_summary="THỰC HÀNH - Đã huấn luyện mô hình dự đoán và vẽ đủ hai biểu đồ phân tán.",
        prior_reviews=[
            SessionReviewItem(
                session_number=1,
                session_title="Buổi 1",
                session_content="Làm quen hồi quy tuyến tính",
                strengths=["Tiếp thu nhanh"],
                improvements=["Cần ghi chú kỹ hơn"],
                comment="Em nắm bài nhanh.",
            ),
            SessionReviewItem(
                session_number=2,
                session_title="Buổi 2",
                session_content="Đánh giá mô hình và trực quan hóa dữ liệu",
                strengths=["Thực hành chủ động"],
                improvements=["Chú ý dọn gọn code"],
                comment="Em hoàn thành tốt bài thực hành.",
            ),
        ],
    )

    reviews_route.generate_final_presentation_review(req)
    sent = captured_prompt["text"]
    assert "Đi học đầy đủ 2/2 buổi học trước" in sent
    assert "[Nội dung: Làm quen hồi quy tuyến tính]" in sent
    assert "[Nội dung: Đánh giá mô hình và trực quan hóa dữ liệu]" in sent
    assert "MÔ TẢ CHI TIẾT BÀI LÀM TỪ CÔNG CỤ CHẤM BÀI AI" in sent
    assert "Đã huấn luyện mô hình dự đoán và vẽ đủ hai biểu đồ phân tán." in sent


def test_all_nine_dnl_criteria_adapt_scope_between_exam_and_presentation() -> None:
    exam_prompt = build_final_presentation_review_prompt(
        student_name="Lê Minh D",
        class_code="CSI04",
        course_name="Computer Science Intensive",
        academic_level="Khá",
        project_name=None,
        project_description=None,
        project_features=[],
        presentation_notes="Tập trung làm bài.",
        prior_reviews_text="THỐNG KÊ CHUYÊN CẦN: Đi học đầy đủ 4/4 buổi",
        current_strengths=[],
        current_improvements=[],
        is_exam=True,
        is_periodic_exam=True,
        session_number=5,
    )
    presentation_prompt = build_final_presentation_review_prompt(
        student_name="Lê Minh D",
        class_code="CSI04",
        course_name="Computer Science Intensive",
        academic_level="Giỏi",
        project_name="App dự đoán giá nhà",
        project_description="Ứng dụng trực quan hóa và dự đoán",
        project_features=["Biểu đồ", "Dự đoán"],
        presentation_notes="Thuyết trình tự tin.",
        prior_reviews_text="THỐNG KÊ CHUYÊN CẦN: Đi học đầy đủ 13/13 buổi",
        current_strengths=[],
        current_improvements=[],
        is_exam=False,
        is_periodic_exam=False,
        session_number=14,
    )

    # Cả 2 đều có ranh giới rõ cho cả 9 khối ĐNL & Thư từ MindX
    for p in (exam_prompt, presentation_prompt):
        assert "BẮT BUỘC GIỮ ĐÚNG RANH GIỚI TỪNG KHỐI" in p
        assert "suy luận theo trình tự" in p
        assert "TOÀN BỘ 3 phần đều BẮT BUỘC tuân thủ NATURAL_VIETNAMESE_STYLE_RULE" in p

    # Buổi kiểm tra (Buổi 5/9) KHÔNG bịa chuyện thuyết trình hay sản phẩm cuối khóa
    assert "KHÔNG bịa chuyện thuyết trình" in exam_prompt
    assert "hoàn thành tốt bài kiểm tra định kỳ" in exam_prompt
    assert "hoàn thành tốt sản phẩm cuối khóa" not in exam_prompt

    # Buổi thuyết trình (Buổi 14) bám sát thuyết trình & sản phẩm cuối khóa
    assert "phong thái tự tin, rõ ràng khi thuyết trình" in presentation_prompt
    assert "ý tưởng kịch bản mới mẻ" in presentation_prompt
    assert "hoàn thành tốt sản phẩm cuối khóa và buổi thuyết trình" in presentation_prompt


def test_final_presentation_demo_day_preserves_teacher_product_demo_note() -> None:
    demo_note = (
        "Có website demo về định giá cho thẻ pokemon (tên pokemon, bộ phát hành, "
        "độ hiếm, phiên bản, ngôn ngữ, hệ, điểm thẩm định PSA Grade, năm phát hành, chỉ số HP).\n"
        "Thỉnh thoảng hơi vấp."
    )
    prompt = build_final_presentation_review_prompt(
        student_name="Nguyễn Hoàng Nhân",
        class_code="CSA06",
        course_name="Computer Science Advance",
        academic_level="Giỏi",
        project_name="Dự đoán giá thẻ Pokémon (Pokemon Card Price Predictor)",
        project_description="Dự án phân tích và làm sạch bộ dữ liệu thẻ Pokémon",
        project_features=["Dự đoán giá bán thẻ", "Tra cứu thẻ thật trong data có sẵn"],
        presentation_notes="Thuyết trình khá tự tin. Demo mượt mà, ổn định.",
        grading_summary=demo_note,
        prior_reviews_text="THỐNG KÊ CHUYÊN CẦN: Đi học đầy đủ 12/12 buổi",
        current_strengths=[],
        current_improvements=[],
        is_exam=False,
        is_periodic_exam=False,
        session_number=14,
    )

    assert (
        "MÔ TẢ BÀI LÀM / GHI CHÚ SẢN PHẨM, BẢN DEMO & PHẦN THUYẾT TRÌNH DO GIÁO VIÊN TRỰC TIẾP BỔ SUNG"
        in prompt
    )
    assert demo_note in prompt
    assert "KHÔNG ĐƯỢC làm mất thông tin về bản website/ứng dụng demo" in prompt


def test_teacher_clarifications_and_dnl_level_normalization(monkeypatch) -> None:
    from app.routes import reviews as reviews_route

    prompt = build_final_presentation_review_prompt(
        student_name="Lê Minh E",
        class_code="CSA06",
        course_name="Computer Science Advance",
        academic_level="Khá",
        project_name="Dự đoán doanh thu cửa hàng cà phê",
        project_description="Phân tích dữ liệu và dự đoán doanh thu",
        project_features=["Dự đoán doanh thu"],
        presentation_notes="Thuyết trình khá tự tin.",
        prior_reviews_text="THỐNG KÊ CHUYÊN CẦN: Đi học đầy đủ 12/12 buổi",
        current_strengths=[],
        current_improvements=[],
        is_exam=False,
        is_periodic_exam=False,
        session_number=14,
        teacher_clarifications=[
            "[ĐNL 02 - Kiến thức học viên tự học]: Giáo viên xác nhận em CÓ chủ động tự tìm hiểu tạo website thuyết trình.",
            "[ĐNL 08 - Thái độ luyện tập về nhà]: Giáo viên xác nhận em hoàn thành bài tập về nhà đầy đủ.",
        ],
    )
    assert "XÁC NHẬN TRỰC TIẾP CỦA GIÁO VIÊN TRƯỚC KHI TẠO ĐÁNH GIÁ" in prompt
    assert "tự tìm hiểu tạo website thuyết trình" in prompt
    assert "TUYỆT ĐỐI CẤM viết câu tự mâu thuẫn" in prompt
    # Teacher answers are input data: the comment must state facts directly,
    # never narrate the source ("Theo xác nhận của thầy...", "Thầy ghi nhận em...").
    assert "KHÔNG NÊU NGUỒN THÔNG TIN" in prompt
    assert "CẤM 'Theo xác nhận của thầy...'" in prompt
    assert "'Thầy ghi nhận em...'" in prompt
    assert "thầy thấy em" not in prompt

    # Kiểm tra route tự chuẩn hóa score <-> level (VD model trả score=3, level='TB' -> phải sửa thành 'Khá')
    def fake_review_json(*args, **kwargs):
        dnl_keys = (
            "kien_thuc_tu_hoc",
            "kien_thuc_tai_lop",
            "ky_nang_giao_tiep",
            "ky_nang_may_tinh",
            "ky_nang_giai_quyet_van_de",
            "tu_duy_sang_tao",
            "tu_duy_may_tinh",
            "thai_do_tai_lop",
            "thai_do_ve_nha",
        )
        dnl = {k: {"score": 4, "level": "Khá", "comment": "Em làm tốt."} for k in dnl_keys}
        dnl["kien_thuc_tu_hoc"] = {"score": 3, "level": "TB", "comment": "Em nắm bài trên lớp."}
        dnl["thai_do_ve_nha"] = {"score": 2, "level": "Khá", "comment": "Em còn thiếu BTVN."}
        dnl["tu_duy_sang_tao"] = {"score": 5, "level": "Khá", "comment": "Ý tưởng mới mẻ."}
        return {
            "comment": "Tổng kết tốt.",
            "demo_score": {
                "knowledge_score": 4.0,
                "computational_thinking": 1.6,
                "creative_thinking": 0.4,
                "communication": 0.8,
                "problem_solving": 0.8,
                "computer_skills": 0.4,
                "demo_total": 4.0,
                "total": 8.0,
            },
            "dnl_evaluations": dnl,
            "mindx_letter": {
                "learned_from_mindx": "Học tốt.",
                "suggestions_from_mindx": "Luyện đều.",
                "future_direction": "Học tiếp CSI.",
            },
        }

    monkeypatch.setattr(reviews_route, "generate_json", fake_review_json)
    resp = reviews_route.generate_final_presentation_review(
        FinalPresentationReviewRequest(
            student_name="Lê Minh E",
            class_code="CSA06",
            course_name="Computer Science Advance",
            teacher_clarifications=["Em tự làm website thuyết trình"],
        )
    )
    assert resp.dnl_evaluations["kien_thuc_tu_hoc"].score == 3
    assert resp.dnl_evaluations["kien_thuc_tu_hoc"].level == "Khá"
    assert resp.dnl_evaluations["thai_do_ve_nha"].score == 2
    assert resp.dnl_evaluations["thai_do_ve_nha"].level == "TB"
    assert resp.dnl_evaluations["tu_duy_sang_tao"].score == 5
    assert resp.dnl_evaluations["tu_duy_sang_tao"].level == "Giỏi"










def test_should_score_demo_with_the_course_rubric(monkeypatch) -> None:
    from app.routes import reviews as reviews_route
    from app.schemas import DemoRubricInput

    csa = DemoRubricInput(
        area_name="Demo2024 | CSA",
        max_scores={
            "computational_thinking": 2,
            "creative_thinking": 0.5,
            "communication": 1,
            "problem_solving": 0.75,
            "computer_skills": 0.75,
        },
    )
    captured: dict[str, str] = {}

    def fake_review_json(prompt: str, *args: object, **kwargs: object) -> dict[str, object]:
        captured["prompt"] = prompt
        return {
            "comment": "Tổng kết tốt.",
            "demo_score": {
                "knowledge_score": 4.0,
                "computational_thinking": 1.6,
                "creative_thinking": 0.4,
                "communication": 0.8,
                "problem_solving": 1.0,  # over CSA's 0.75
                "computer_skills": 0.4,
                "demo_total": 4.2,
                "total": 8.2,
            },
            "dnl_evaluations": {},
            "mindx_letter": {"learned_from_mindx": "", "suggestions_from_mindx": "", "future_direction": ""},
        }

    monkeypatch.setattr(reviews_route, "generate_json", fake_review_json)
    resp = reviews_route.generate_final_presentation_review(
        FinalPresentationReviewRequest(
            student_name="Lê Minh E",
            class_code="CSA06",
            course_name="Computer Science Advance",
            demo_rubric=csa,
        )
    )

    assert "Demo2024 | CSA" in captured["prompt"]
    assert "problem_solving (Giải quyết vấn đề): tối đa 0.75 điểm" in captured["prompt"]
    assert "computer_skills (Kỹ năng sử dụng máy tính): tối đa 0.75 điểm" in captured["prompt"]
    assert resp.demo_score.problem_solving == 0.75
    assert resp.demo_score.demo_total == 3.95
    assert resp.demo_score.total == 7.95


def test_should_keep_csi_rubric_when_course_rubric_is_missing(monkeypatch) -> None:
    from app.routes import reviews as reviews_route

    captured: dict[str, str] = {}

    def fake_review_json(prompt: str, *args: object, **kwargs: object) -> dict[str, object]:
        captured["prompt"] = prompt
        return {
            "comment": "Tổng kết.",
            "demo_score": {
                "knowledge_score": 2.0,
                "computational_thinking": 0.5,
                "creative_thinking": 0.1,
                "communication": 0.2,
                "problem_solving": 0.2,
                "computer_skills": 0.9,  # over CSI's 0.5
                "demo_total": 1.9,
                "total": 3.9,
            },
            "dnl_evaluations": {},
            "mindx_letter": {"learned_from_mindx": "", "suggestions_from_mindx": "", "future_direction": ""},
        }

    monkeypatch.setattr(reviews_route, "generate_json", fake_review_json)
    resp = reviews_route.generate_final_presentation_review(
        FinalPresentationReviewRequest(student_name="A", class_code="X", course_name="")
    )
    assert "computer_skills (Kỹ năng sử dụng máy tính): tối đa 0.5 điểm" in captured["prompt"]
    # Under the 6.0 floor → knowledge 3.0 + demo 3.0 split by CSI proportions.
    assert resp.demo_score.total == 6.0
    assert resp.demo_score.computational_thinking == 1.2
    assert resp.demo_score.computer_skills == 0.3
