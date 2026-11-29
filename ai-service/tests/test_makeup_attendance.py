from app.routes.reviews import summarize_attendance
from app.schemas import FinalPresentationReviewRequest, SessionReviewItem


def _session(number: int, absent: bool = False, makeup: bool = False) -> SessionReviewItem:
    return SessionReviewItem(
        session_number=number,
        session_title=f"Buổi {number}",
        is_absent=absent,
        is_makeup_done=makeup,
    )


def test_should_report_full_attendance_when_never_absent() -> None:
    summary = summarize_attendance([_session(1), _session(2)])

    assert "Đi học đầy đủ 2/2" in summary


def test_should_describe_made_up_absence_as_excused_with_full_makeup() -> None:
    summary = summarize_attendance([_session(1), _session(2, absent=True, makeup=True)])

    assert "xin phép nghỉ 1/2 buổi (buổi 2)" in summary
    assert "ĐÃ ĐI HỌC BÙ ĐẦY ĐỦ" in summary
    assert "em có xin phép nghỉ học và đã đi học bù đầy đủ" in summary
    # Must not be framed as an ordinary absence.
    assert "CHƯA học bù" not in summary
    assert "Đi học đầy đủ" not in summary


def test_should_separate_made_up_and_missed_absences() -> None:
    summary = summarize_attendance(
        [
            _session(1, absent=True, makeup=True),
            _session(2, absent=True),
            _session(3),
        ]
    )

    assert "xin phép nghỉ 1/3 buổi (buổi 1)" in summary
    assert "Vắng 1/3 buổi CHƯA học bù (buổi 2)" in summary


def test_should_ignore_makeup_flag_when_student_was_not_absent() -> None:
    summary = summarize_attendance([_session(1, makeup=True)])

    assert "Đi học đầy đủ 1/1" in summary


def test_final_review_prompt_labels_made_up_sessions(monkeypatch) -> None:
    from app.routes import reviews as reviews_route

    captured: dict[str, str] = {}

    def fake_generate_json(prompt: str, *args: object, **kwargs: object) -> dict[str, object]:
        captured["prompt"] = prompt
        raise RuntimeError("stop after prompt capture")

    monkeypatch.setattr(reviews_route, "generate_json", fake_generate_json)

    req = FinalPresentationReviewRequest(
        student_name="Lê Minh D",
        class_code="CSI04",
        course_name="Computer Science",
        is_exam=True,
        is_periodic_exam=True,
        session_number=5,
        prior_reviews=[_session(1), _session(2, absent=True, makeup=True), _session(3)],
    )

    try:
        reviews_route.generate_final_presentation_review(req)
    except RuntimeError:
        pass

    prompt = captured["prompt"]
    session_lines = [line for line in prompt.splitlines() if line.startswith("- Buổi ")]
    assert "- Buổi 2 (Buổi 2): [NGHỈ CÓ PHÉP — ĐÃ HỌC BÙ]; " in "\n".join(session_lines)
    assert not any("[VẮNG HỌC]" in line for line in session_lines)
    assert "TẤT CẢ BUỔI NGHỈ ĐỀU ĐÃ HỌC BÙ" in prompt
