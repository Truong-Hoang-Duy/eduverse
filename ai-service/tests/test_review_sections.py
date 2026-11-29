from app.routes.reviews import format_review_sections


def test_should_unbullet_section_headings_and_separate_sections() -> None:
    raw = (
        "- Quá trình học tập các buổi vừa qua:\n"
        "- Em đi học đầy đủ.\n"
        "- Em chủ động hỏi thầy.\n"
        "- Kết quả bài kiểm tra định kỳ:\n"
        "- Phần lý thuyết đạt kết quả khá tốt.\n"
        "- Thầy ghi nhận thái độ nghiêm túc."
    )

    assert format_review_sections(raw) == (
        "Quá trình học tập các buổi vừa qua:\n"
        "- Em đi học đầy đủ.\n"
        "- Em chủ động hỏi thầy.\n"
        "\n"
        "Kết quả bài kiểm tra định kỳ:\n"
        "- Phần lý thuyết đạt kết quả khá tốt.\n"
        "- Thầy ghi nhận thái độ nghiêm túc."
    )


def test_should_handle_bold_numbered_headings_and_inline_content() -> None:
    raw = (
        "1. **Quá trình học tập:** Em đi học đều.\n"
        "- Em tập trung tốt.\n"
        "\n\n"
        "2. **Kết quả kiểm tra định kỳ**: \n"
        "- Em làm bài cẩn thận."
    )

    assert format_review_sections(raw) == (
        "Quá trình học tập:\n"
        "- Em đi học đều.\n"
        "- Em tập trung tốt.\n"
        "\n"
        "Kết quả kiểm tra định kỳ:\n"
        "- Em làm bài cẩn thận."
    )


def test_should_keep_final_exam_and_project_headings_separated() -> None:
    raw = (
        "- Quá trình học tập suốt khóa:\n- Em tiến bộ rõ.\n"
        "- Sản phẩm cuối khóa và buổi thuyết trình:\n- Em demo tự tin."
    )

    result = format_review_sections(raw)

    assert result.startswith("Quá trình học tập suốt khóa:\n- Em tiến bộ rõ.\n\n")
    assert "\nSản phẩm cuối khóa và buổi thuyết trình:\n- Em demo tự tin." in result


def test_should_not_treat_bullet_mentioning_learning_process_as_heading() -> None:
    raw = "- Quá trình học tập của em rất đều: em không vắng buổi nào."

    assert format_review_sections(raw) == raw


def test_should_leave_plain_session_comment_untouched() -> None:
    raw = "Em tiếp thu nhanh và chủ động hỏi bài. Em cần làm bài tập về nhà đầy đủ hơn."

    assert format_review_sections(raw) == raw
