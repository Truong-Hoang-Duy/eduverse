from app import prompts


def _build(**kwargs: object) -> str:
    base: dict[str, object] = {
        "class_code": "DSA01",
        "session_title": "Buổi 3",
        "session_content": "Series, DataFrame, Mean/Median/Mode",
        "reviews_text": "- An: mạnh [Chủ động hỏi bài], cần cải thiện [Gõ chậm]",
    }
    base.update(kwargs)
    return prompts.build_zalo_summary_prompt(**base)  # type: ignore[arg-type]


def test_should_keep_legacy_loi_nhan_when_narrative_style_is_off() -> None:
    prompt = _build()

    assert "câu cuối đưa ra lời dặn dò hoặc định hướng học tập" in prompt
    assert "VĂN PHONG QUAN SÁT LỚP HỌC" not in prompt


def test_should_use_class_observation_flow_when_narrative_style_is_on() -> None:
    prompt = _build(narrative_style=True, absent_count=0)

    assert "VĂN PHONG QUAN SÁT LỚP HỌC" in prompt
    assert "NỀ NẾP & THÁI ĐỘ" in prompt
    assert "tương tác với thầy" in prompt
    assert "'Nhờ vậy,'" in prompt
    assert "ĐÚNG 3 vế năng lực" in prompt
    assert "Thời gian tới, em hãy..." in prompt  # listed as forbidden
    assert prompts.ZALO_NARRATIVE_STYLE_EXAMPLE in prompt
    # Legacy structure must not leak in.
    assert "câu cuối đưa ra lời dặn dò hoặc định hướng học tập" not in prompt


def test_should_allow_full_attendance_praise_only_when_nobody_is_absent() -> None:
    assert "KHÔNG có ai vắng" in _build(narrative_style=True, absent_count=0)

    with_absent = _build(narrative_style=True, absent_count=2)
    assert "CÓ 2 học viên vắng" in with_absent
    assert "KHÔNG viết 'đi học đầy đủ'" in with_absent

    unknown = _build(narrative_style=True)
    assert "Không có dữ liệu chuyên cần" in unknown


def test_should_address_single_student_as_em_in_one_on_one_narrative() -> None:
    prompt = _build(narrative_style=True, is_one_on_one=True, absent_count=0)

    assert "Xưng hô 'em' NHẤT QUÁN" in prompt
    assert "QUY TẮC SỐ ĐÔNG" not in prompt
    assert "'Em ngoan, vào học đúng giờ và...'" in prompt


def test_zalo_route_forwards_narrative_style_and_absent_count(monkeypatch) -> None:
    from app.routes import reviews as reviews_route
    from app.schemas import StudentReviewItem, ZaloSummaryRequest

    captured: dict[str, str] = {}

    def fake_generate_json(prompt: str, *args: object, **kwargs: object) -> dict[str, str]:
        captured["prompt"] = prompt
        return {"tom_tat": "- Series", "loi_nhan": "Lớp học ngoan."}

    monkeypatch.setattr(reviews_route, "generate_json", fake_generate_json)

    res = reviews_route.generate_zalo_summary(
        ZaloSummaryRequest(
            class_code="DSA01",
            session_title="Buổi 3",
            reviews=[StudentReviewItem(student_name="An", strengths=["Chủ động"])],
            narrative_style=True,
            absent_count=1,
        )
    )

    assert res.loi_nhan == "Lớp học ngoan."
    assert "VĂN PHONG QUAN SÁT LỚP HỌC" in captured["prompt"]
    assert "CÓ 1 học viên vắng" in captured["prompt"]


def test_should_forbid_inventing_prior_knowledge_without_previous_content() -> None:
    without_prev = _build(narrative_style=True)
    assert "TUYỆT ĐỐI KHÔNG bịa 'nhớ tốt kiến thức" in without_prev
    assert "Nội dung buổi trước:" not in without_prev

    with_prev = _build(
        narrative_style=True, previous_session_content="Dữ liệu định lượng và định tính"
    )
    assert "Nội dung buổi trước: Dữ liệu định lượng và định tính" in with_prev
    assert "liên hệ phần 'Nội dung buổi trước'" in with_prev


def test_should_adapt_interaction_sentence_to_periodic_test() -> None:
    prompt = _build(narrative_style=True, session_format="periodic_test")

    assert "thái độ làm bài" in prompt
    assert "KHÔNG viết 'phát biểu sôi nổi'" in prompt


def test_should_include_teacher_context_only_in_narrative_style() -> None:
    legacy = _build(session_context="Lớp hơi ồn đầu giờ")
    narrative = _build(narrative_style=True, session_context="Lớp hơi ồn đầu giờ")

    assert "Lớp hơi ồn đầu giờ" not in legacy
    assert "Ghi chú của thầy về buổi học: Lớp hơi ồn đầu giờ" in narrative


def test_should_teach_with_multiple_diverse_examples() -> None:
    prompt = _build(narrative_style=True)

    assert len(prompts.ZALO_NARRATIVE_FEW_SHOTS) >= 2
    for _data, text in prompts.ZALO_NARRATIVE_FEW_SHOTS:
        assert text in prompt


def test_zalo_route_adds_saved_comments_only_in_narrative_style(monkeypatch) -> None:
    from app.routes import reviews as reviews_route
    from app.schemas import StudentReviewItem, ZaloSummaryRequest

    prompts_seen: list[str] = []

    def fake_generate_json(prompt: str, *args: object, **kwargs: object) -> dict[str, str]:
        prompts_seen.append(prompt)
        return {"tom_tat": "- Series", "loi_nhan": "Lớp học ngoan."}

    monkeypatch.setattr(reviews_route, "generate_json", fake_generate_json)
    review = StudentReviewItem(
        student_name="An", strengths=["Chủ động"], comment="Em hay giơ tay phát biểu."
    )

    for narrative in (False, True):
        reviews_route.generate_zalo_summary(
            ZaloSummaryRequest(
                class_code="DSA01",
                session_title="Buổi 3",
                reviews=[review],
                narrative_style=narrative,
            )
        )

    assert "Em hay giơ tay phát biểu." not in prompts_seen[0]
    assert "nhận xét đã gửi: Em hay giơ tay phát biểu." in prompts_seen[1]


def test_should_prefer_collective_opening_and_avoid_repeating_cac_em() -> None:
    prompt = _build(narrative_style=True)

    assert "Ưu tiên mở câu (1) bằng chủ ngữ tập thể" in prompt
    assert "TRÁNH LẶP TỪ 'các em'" in prompt
    for _data, text in prompts.ZALO_NARRATIVE_FEW_SHOTS:
        assert not text.startswith("Các em")

    one_on_one = _build(narrative_style=True, is_one_on_one=True)
    assert "TRÁNH LẶP TỪ 'các em'" not in one_on_one


def test_should_split_strengths_and_feedback_for_final_presentation() -> None:
    prompt = _build(narrative_style=True, session_format="final_presentation")

    assert "CHỈ ĐIỂM TỐT" in prompt
    assert "ĐIỂM CẦN NÂNG CẤP" in prompt
    assert "ĐÚNG BA mảnh" in prompt
    assert '"gop_y"' in prompt
    for text in prompts.ZALO_PRESENTATION_STYLE_EXAMPLE:
        assert text in prompt
    # The four-beat flow forces "Nhờ vậy" right after a weakness.
    assert "MẠCH 4 NHỊP" not in prompt


def test_should_not_request_feedback_part_outside_narrative_presentation() -> None:
    for prompt in (
        _build(session_format="final_presentation"),
        _build(narrative_style=True),
    ):
        assert "gop_y" not in prompt
        assert "ĐÚNG HAI mảnh" in prompt
        assert '"loi_nhan": "<đoạn nhận xét chung>"}' in prompt


def test_should_not_invent_preparation_without_previous_session() -> None:
    kwargs = {"narrative_style": True, "session_format": "final_presentation"}

    assert "KHÔNG bịa việc chuẩn bị từ buổi trước" in _build(**kwargs)
    assert "KHÔNG bịa việc chuẩn bị từ buổi trước" not in _build(
        **kwargs, previous_session_content="Kiểm thử, làm slide"
    )


def test_zalo_route_returns_feedback_only_for_narrative_presentation(monkeypatch) -> None:
    from app.routes import reviews as reviews_route
    from app.schemas import ZaloSummaryRequest

    required: list[list[str]] = []

    def fake_generate_json(prompt: str, *args: object, **kwargs: object) -> dict[str, str]:
        schema = kwargs["response_schema"]
        assert isinstance(schema, dict)
        required.append(schema["required"])
        return {field: f"{field}." for field in schema["required"]}

    monkeypatch.setattr(reviews_route, "generate_json", fake_generate_json)

    def call(session_format: str) -> str:
        return reviews_route.generate_zalo_summary(
            ZaloSummaryRequest(
                class_code="DSA01",
                session_title="Buổi 14",
                session_format=session_format,
                narrative_style=True,
            )
        ).gop_y

    assert call("final_presentation") == "gop_y."
    assert call("standard") == ""
    assert "gop_y" in required[0]
    assert "gop_y" not in required[1]
