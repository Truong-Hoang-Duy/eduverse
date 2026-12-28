from typing import Any

from app.prompts import build_personalize_clarifications_prompt
from app.routes import reviews as reviews_route
from app.schemas import ClarificationQuestionInput, PersonalizeClarificationsRequest


def _questions() -> list[ClarificationQuestionInput]:
    return [
        ClarificationQuestionInput(
            id="self_learning",
            skill_badge="ĐNL 02 · Kiến thức tự học",
            question="Ngoài bài giảng của thầy trên lớp, em có tự tìm hiểu hoặc đọc thêm tài liệu không?",
            status="missing",
            status_reason="Chưa truyền thông tin về việc tự đọc tài liệu.",
            option_labels=["Chủ động tự tìm hiểu", "Có tra cứu tài liệu", "Chủ yếu học trên lớp"],
        ),
        ClarificationQuestionInput(
            id="homework_habit",
            skill_badge="ĐNL 08 · Thái độ luyện tập về nhà",
            question="Em có làm bài tập về nhà và tự ôn bài đều đặn không?",
            status="conflict",
            status_reason="Tham số BTVN đang mâu thuẫn.",
            option_labels=["Làm đầy đủ", "Còn thiếu vài bài", "Chưa làm"],
        ),
    ]


def _request(**overrides: Any) -> PersonalizeClarificationsRequest:
    base: dict[str, Any] = {
        "course_name": "Computer Science Advance",
        "is_final_presentation": True,
        "session_number": 14,
        "academic_level": "Khá",
        "observations": ["Thuyết trình tự tin"],
        "grading_summary": "Em tự dựng website thuyết trình bằng Vercel.",
        "project_name": "Dự đoán doanh thu quán cà phê",
        "prior_highlights": ["Buổi 9: còn thiếu BTVN"],
        "questions": _questions(),
    }
    base.update(overrides)
    return PersonalizeClarificationsRequest(**base)


def test_prompt_should_carry_student_context_options_and_guardrails() -> None:
    req = _request()
    prompt = build_personalize_clarifications_prompt(
        course_name=req.course_name,
        is_final_presentation=req.is_final_presentation,
        session_number=req.session_number,
        academic_level=req.academic_level,
        observations=req.observations,
        grading_summary=req.grading_summary,
        project_name=req.project_name,
        project_description=req.project_description,
        prior_highlights=req.prior_highlights,
        questions=[q.model_dump() for q in req.questions],
    )
    assert "Dự đoán doanh thu quán cà phê" in prompt
    assert "Em tự dựng website thuyết trình bằng Vercel." in prompt
    assert "Buổi 9: còn thiếu BTVN" in prompt
    assert "Còn thiếu vài bài" in prompt
    assert "id: homework_habit" in prompt
    assert "MÂU THUẪN" in prompt
    assert "TUYỆT ĐỐI KHÔNG bịa chi tiết" in prompt
    assert "GIỮ NGUYÊN Ý HỎI" in prompt


def test_should_return_rewritten_wording_in_request_order(monkeypatch) -> None:
    def fake_generate_json(*args: Any, **kwargs: Any) -> dict[str, Any]:
        return {
            "questions": [
                {
                    "id": "homework_habit",
                    "question": "Hôm nay ghi chú không nhắc BTVN, còn buổi 9 em thiếu bài — giai đoạn làm sản phẩm em làm bài về nhà thế nào?",
                    "status_reason": "Buổi 9 từng ghi em thiếu BTVN nhưng các buổi sau chưa có thông tin.",
                },
                {
                    "id": "self_learning",
                    "question": "Em tự dựng website thuyết trình — ngoài việc đó em có chủ động tìm hiểu thêm tài liệu không",
                    "status_reason": "Ghi chú có nhắc website thuyết trình em tự dựng.",
                },
            ]
        }

    monkeypatch.setattr(reviews_route, "generate_json", fake_generate_json)
    resp = reviews_route.personalize_clarification_questions(_request())

    assert [q.id for q in resp.questions] == ["self_learning", "homework_habit"]
    # Missing trailing "?" is added back.
    assert resp.questions[0].question.endswith("tài liệu không?")
    assert resp.questions[1].status_reason == "Buổi 9 từng ghi em thiếu BTVN nhưng các buổi sau chưa có thông tin."


def test_should_fall_back_to_default_wording_when_model_drops_or_blanks_an_id(monkeypatch) -> None:
    def fake_generate_json(*args: Any, **kwargs: Any) -> dict[str, Any]:
        return {
            "questions": [
                {"id": "self_learning", "question": "   ", "status_reason": ""},
                {"id": "unknown_id", "question": "Câu lạ?", "status_reason": "Lạ."},
            ]
        }

    monkeypatch.setattr(reviews_route, "generate_json", fake_generate_json)
    resp = reviews_route.personalize_clarification_questions(_request())
    defaults = {q.id: q for q in _questions()}

    assert [q.id for q in resp.questions] == ["self_learning", "homework_habit"]
    for q in resp.questions:
        assert q.question == defaults[q.id].question
        assert q.status_reason == defaults[q.id].status_reason


def test_should_reject_overlong_rewrites(monkeypatch) -> None:
    def fake_generate_json(*args: Any, **kwargs: Any) -> dict[str, Any]:
        return {
            "questions": [
                {"id": "self_learning", "question": "Dài " * 200 + "?", "status_reason": "ok"},
                {"id": "homework_habit", "question": "Em làm BTVN thế nào?", "status_reason": "x" * 500},
            ]
        }

    monkeypatch.setattr(reviews_route, "generate_json", fake_generate_json)
    resp = reviews_route.personalize_clarification_questions(_request())
    defaults = {q.id: q for q in _questions()}

    assert resp.questions[0].question == defaults["self_learning"].question
    assert resp.questions[1].question == "Em làm BTVN thế nào?"
    assert resp.questions[1].status_reason == defaults["homework_habit"].status_reason
