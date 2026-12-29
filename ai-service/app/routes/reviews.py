import re

from fastapi import APIRouter

from app import prompts
from app.llm import generate_json
from app.schemas import (
    DEFAULT_DEMO_MAX_SCORES,
    FinalPresentationReviewRequest,
    FinalPresentationReviewResponse,
    GenerateGreetingRequest,
    GenerateGreetingResponse,
    GenerateReviewRequest,
    GenerateReviewResponse,
    PersonalizeClarificationsRequest,
    PersonalizeClarificationsResponse,
    PersonalizedClarification,
    RefineSummarySectionRequest,
    RefineSummarySectionResponse,
    SessionReviewItem,
    StudentReviewItem,
    StudentSummaryRequest,
    StudentSummaryResponse,
    SuggestSessionContentRequest,
    SuggestSessionContentResponse,
    ZaloSummaryRequest,
    ZaloSummaryResponse,
)

router = APIRouter()

_AWKWARD_THE_HIEN_RE = re.compile(
    r"\b("
    r"(?:bài làm|bài kiểm tra|bài tập|bài thi|sản phẩm|dự án|kết quả|"
    r"quá trình làm bài|phần trình bày|phần thuyết trình|điều này)"
    r"(?:\s+của\s+(?:em|các em))?"
    r")(\s+đã)?\s+thể hiện(\s+rõ)?(?:\s+rằng)?\s+(em|các em|học viên)\b",
    flags=re.IGNORECASE,
)


# The comment is written in the teacher's own voice, so citing where a fact came
# from ("Theo xác nhận của thầy, em...", "Thầy ghi nhận em...") reads unnatural
# (user request 2026-12-28). The prompt forbids it; these strip what slips through.
_SOURCE_NOUN = r"(?:sự[ \t]+)?(?:xác nhận|ghi nhận|ghi chú|quan sát|thông tin|đánh giá)"
_SOURCE_OWNER = r"[ \t]+(?:của|từ)[ \t]+(?:thầy|giáo viên)"
# Sentence/bullet start, keeping the bullet marker and bold opener.
_SENTENCE_LEAD = r"(?P<lead>(?:^|(?<=[.!?…]))[ \t]*(?:[-*•+][ \t]+)?(?:\*\*)?)"

# "Theo xác nhận của thầy, em..." / "Dựa trên ghi chú, em..." at a sentence start.
_SOURCE_LEAD_IN_RE = re.compile(
    _SENTENCE_LEAD
    + r"(?:theo|dựa[ \t]+(?:trên|vào))[ \t]+"
    + _SOURCE_NOUN
    + r"(?:" + _SOURCE_OWNER + r"[ \t]*,?|[ \t]*,)[ \t]*"
    + r"(?P<next>\w)",
    flags=re.IGNORECASE | re.MULTILINE,
)

# "Thầy ghi nhận em..." / "Giáo viên xác nhận rằng em..." at a sentence start
# or right after a comma ("Trong bài kiểm tra, thầy ghi nhận em...").
_SOURCE_VERB_RE = re.compile(
    r"(?P<lead>(?:^|(?<=[.!?…]))[ \t]*(?:[-*•+][ \t]+)?(?:\*\*)?|,[ \t]+)"
    r"(?:thầy|giáo viên)[ \t]+(?:đã[ \t]+|cũng[ \t]+)?"
    r"(?:xác nhận|ghi nhận|cho biết)(?:[ \t]+(?:rằng|là))?[ \t]+"
    r"(?P<next>em\b)",
    flags=re.IGNORECASE | re.MULTILINE,
)

# Parenthetical mid-sentence: "Em, theo xác nhận của thầy, chưa..." /
# "...bài tập về nhà, theo xác nhận của thầy."
_SOURCE_ASIDE_RE = re.compile(
    r"[ \t]*,[ \t]*(?:theo|như)[ \t]+" + _SOURCE_NOUN + _SOURCE_OWNER
    + r"[ \t]*(?P<after>,[ \t]*|[.;!?]|$)",
    flags=re.IGNORECASE | re.MULTILINE,
)


def strip_source_citations(text: str) -> str:
    """Remove phrases that cite the teacher's confirmation/notes as a source.

    - 'Theo xác nhận của thầy, em chưa làm bài.' -> 'Em chưa làm bài.'
    - 'Thầy ghi nhận em chủ động tra cứu.' -> 'Em chủ động tra cứu.'
    - 'Khi làm bài, thầy ghi nhận em...' -> 'Khi làm bài, em...'
    """
    if not text:
        return text

    def _drop_lead_in(match: re.Match[str]) -> str:
        lead = match.group("lead")
        nxt = match.group("next")
        # After a comma the clause continues the sentence: keep it lowercase.
        if lead.startswith(","):
            return f"{lead}{nxt}"
        return f"{lead}{nxt[0].upper()}{nxt[1:]}"

    def _drop_aside(match: re.Match[str]) -> str:
        after = match.group("after")
        return " " if after.startswith(",") else after

    cleaned = _SOURCE_LEAD_IN_RE.sub(_drop_lead_in, text)
    cleaned = _SOURCE_VERB_RE.sub(_drop_lead_in, cleaned)
    return _SOURCE_ASIDE_RE.sub(_drop_aside, cleaned)


_MID_SENTENCE_COMMON_NOUN_RE = re.compile(
    r"((?<=[\w,;])[ \t]+|(?<=\())"
    r"(Buổi(?:[ \t]+\d+|[ \t]+học)?|"
    r"Bài kiểm tra|Bài thi|Bài tập về nhà|Bài tập|Bài làm|"
    r"Sản phẩm cuối khóa|Sản phẩm|Dự án|Đồ án|Thuyết trình)\b"
)


# Dòng tiêu đề đề tài ở đầu nhận xét giai đoạn làm đồ án (SPCK): "Sản phẩm: <tên>".
# Giữ nguyên trên 1 dòng (không tách thành gạch đầu dòng) và loại bỏ nếu lỡ viết "Chưa có".
_PROJECT_TITLE_LINE_RE = re.compile(
    r"^[ \t]*(?:[-*•+][ \t]+)?(?:\*\*)?[ \t]*"
    r"Sản phẩm(?:[ \t]+(?:cuối khóa|đang thực hiện))?[ \t]*(?:\*\*)?[ \t]*:[ \t]*(?:\*\*)?[ \t]*(?P<name>.*)$",
    flags=re.IGNORECASE,
)

_EMPTY_PROJECT_PLACEHOLDER_RE = re.compile(
    r"^(?:chưa có|chưa cập nhật|chưa nhập(?:\s+sản phẩm)?|không có|trống|none|n/a)\.?$",
    flags=re.IGNORECASE,
)

# Section headings the structured review prompts ask for. The model sometimes
# emits them as bullets ("- Kết quả bài kiểm tra định kỳ:"), which merges the
# headings into the bullet list — normalize them back into standalone lines.
_SECTION_HEADING_RE = re.compile(
    r"^[ \t]*(?:[-*•+][ \t]+|\d+[.)][ \t]*)?(?:\*\*)?[ \t]*"
    r"(?P<heading>"
    r"Quá trình học tập(?: các buổi vừa qua| suốt khóa)?|"
    r"Kết quả (?:bài )?kiểm tra(?: định kỳ| cuối khóa)?|"
    r"Sản phẩm cuối khóa và buổi thuyết trình|"
    r"Những phần em đã thực hiện|"
    r"Điểm cần lưu ý(?:\s*(?:&|và)\s*cải thiện)?|"
    r"Điểm cần cải thiện|"
    r"Hướng thực hiện tiếp theo|"
    r"Bước tiếp theo"
    r")[ \t]*(?:\*\*)?[ \t]*:[ \t]*(?:\*\*)?[ \t]*(?P<rest>.*)$",
    flags=re.IGNORECASE,
)


def format_review_sections(text: str) -> str:
    """Đưa tiêu đề phần ('Quá trình học tập...', 'Kết quả bài kiểm tra...',
    'Những phần em đã thực hiện:', 'Điểm cần lưu ý & cải thiện:',
    'Hướng thực hiện tiếp theo:') về dòng riêng, không gạch đầu dòng,
    và cách phần trước bằng 1 dòng trống.

    Dòng đầu 'Sản phẩm: <tên>' giữ nguyên trên 1 dòng riêng (bỏ qua nếu giá trị
    rỗng/placeholder kiểu 'Chưa có'). Nội dung lỡ viết chung dòng với tiêu đề
    mục được tách thành gạch đầu dòng mới. Văn bản không có tiêu đề phần nào
    được giữ nguyên.
    """
    if not text:
        return text

    lines = text.splitlines()
    if not any(_SECTION_HEADING_RE.match(line) for line in lines):
        return text

    output: list[str] = []
    for line in lines:
        title_match = _PROJECT_TITLE_LINE_RE.match(line)
        if title_match and not _SECTION_HEADING_RE.match(line):
            raw_name = title_match.group("name").strip().strip("*").strip()
            if raw_name and not _EMPTY_PROJECT_PLACEHOLDER_RE.match(raw_name):
                if output and output[-1].strip():
                    output.append("")
                output.append(f"Sản phẩm: {raw_name}")
            continue

        match = _SECTION_HEADING_RE.match(line)
        if not match:
            if line.strip() or (output and output[-1].strip()):
                output.append(line.rstrip())
            continue
        heading = match.group("heading")
        heading = heading[0].upper() + heading[1:]
        if output and output[-1].strip():
            output.append("")
        output.append(f"{heading}:")
        rest = match.group("rest").strip().strip("*").strip()
        if rest:
            output.append(rest if rest.startswith("- ") else f"- {rest}")

    while output and not output[-1].strip():
        output.pop()
    return "\n".join(output)


def polish_review_phrasing(text: str) -> str:
    """Lớp hậu kiểm nhẹ sửa lỗi diễn đạt dịch máy và lỗi viết hoa giữa câu.

    - 'Bài làm thể hiện em biết...' -> 'Bài làm cho thấy em biết...'
    - 'Em đã vắng 1 buổi ở Buổi 2' -> 'Em đã vắng 1 buổi ở buổi 2'
    Giữ nguyên chữ hoa đầu câu / đầu dòng / sau dấu câu kết thúc và giữ nguyên
    danh từ riêng cũng như cách dùng hợp lệ ('Em thể hiện tốt', 'thể hiện sự cẩn thận').
    """
    if not text:
        return text

    def _replace_the_hien(match: re.Match[str]) -> str:
        subject = match.group(1)
        past = match.group(2) or ""
        clearly = match.group(3) or ""
        pronoun = match.group(4)
        return f"{subject}{past} cho thấy{clearly} {pronoun}"

    def _lowercase_mid_sentence(match: re.Match[str]) -> str:
        prefix = match.group(1)
        phrase = match.group(2)
        return f"{prefix}{phrase[0].lower()}{phrase[1:]}"

    polished = strip_source_citations(text)
    polished = _AWKWARD_THE_HIEN_RE.sub(_replace_the_hien, polished)
    return _MID_SENTENCE_COMMON_NOUN_RE.sub(_lowercase_mid_sentence, polished)


@router.post("/generate-greeting", response_model=GenerateGreetingResponse)
def generate_greeting(body: GenerateGreetingRequest) -> GenerateGreetingResponse:
    prompt = prompts.build_greeting_prompt(
        course_name=body.course_name,
        class_code=body.class_code,
        teacher_name=body.teacher_name,
    )
    data = generate_json(
        prompt,
        response_schema={
            "type": "object",
            "properties": {"greeting": {"type": "string"}},
            "required": ["greeting"],
        },
        api_key=body.api_key,
        provider=body.provider,
    )
    return GenerateGreetingResponse(**data)


@router.post("/generate-review", response_model=GenerateReviewResponse)
def generate_review(body: GenerateReviewRequest) -> GenerateReviewResponse:
    prompt = prompts.build_review_prompt(
        student_name=body.student_name,
        session_title=body.session_title,
        session_content=body.session_content,
        strengths=body.strengths,
        improvements=body.improvements,
        session_context=body.session_context,
        is_periodic_test=body.is_periodic_test,
        test_process_notes=body.test_process_notes,
        is_project_period=body.is_project_period,
        project_progress_notes=body.project_progress_notes,
        previous_comment=body.previous_comment,
        prior_comments=body.prior_comments,
        academic_level=body.academic_level,
        course_name=body.course_name,
        session_number=body.session_number,
        project_name=body.project_name,
        project_description=body.project_description,
        project_features=body.project_features,
        project_repo_url=body.project_repo_url,
        project_demo_url=body.project_demo_url,
        project_extra_notes=body.project_extra_notes,
        project_image_count=body.project_image_count,
        student_note=body.student_note,
    )
    data = generate_json(
        prompt,
        response_schema={
            "type": "object",
            "properties": {"comment": {"type": "string"}},
            "required": ["comment"],
        },
        api_key=body.api_key,
        provider=body.provider,
    )
    if isinstance(data, dict) and isinstance(data.get("comment"), str):
        data["comment"] = format_review_sections(polish_review_phrasing(data["comment"]))
    return GenerateReviewResponse(**data)


@router.post("/generate-student-summary", response_model=StudentSummaryResponse)
def generate_student_summary(body: StudentSummaryRequest) -> StudentSummaryResponse:
    attendance_summary = summarize_attendance(body.reviews) if body.reviews else ""

    review_lines: list[str] = []
    for r in body.reviews:
        prefix = f"- Buổi {r.session_number} ({r.session_title or 'chưa có tiêu đề'}): "
        if r.is_absent and r.is_makeup_done:
            line = prefix + "[NGHỈ CÓ PHÉP — ĐÃ HỌC BÙ]"
            if r.strengths or r.improvements:
                line += (
                    f"; mạnh [{', '.join(r.strengths) or 'chưa ghi'}]; "
                    f"cần cải thiện [{', '.join(r.improvements) or 'chưa ghi'}]"
                )
            if r.comment:
                line += f"; nhận xét: {r.comment}"
        elif r.is_absent:
            line = prefix + "[VẮNG HỌC — CHƯA HỌC BÙ]"
        else:
            line = (
                prefix
                + f"mạnh [{', '.join(r.strengths) or 'chưa ghi'}]; "
                + f"cần cải thiện [{', '.join(r.improvements) or 'chưa ghi'}]"
                + (f"; nhận xét: {r.comment}" if r.comment else "")
            )
        review_lines.append(line)

    reviews_text = "\n".join(review_lines) or "(chưa có nhận xét buổi nào)"

    prompt = prompts.build_student_summary_prompt(
        student_name=body.student_name,
        class_code=body.class_code,
        course_name=body.course_name,
        reviews_text=reviews_text,
        parent_friendly=body.parent_friendly,
        attendance_summary=attendance_summary,
        reviewed_sessions_count=len(body.reviews),
        total_sessions=body.total_sessions,
    )
    data = generate_json(
        prompt,
        response_schema={
            "type": "object",
            "properties": {
                "qua_trinh_hoc": {"type": "string"},
                "diem_manh": {"type": "string"},
                "diem_yeu": {"type": "string"},
                "dinh_huong": {"type": "string"},
                "kho_khan": {"type": "string"},
            },
            "required": [
                "qua_trinh_hoc",
                "diem_manh",
                "diem_yeu",
                "dinh_huong",
                "kho_khan",
            ],
        },
        api_key=body.api_key,
        provider=body.provider,
    )
    if isinstance(data, dict):
        for key in ("qua_trinh_hoc", "diem_manh", "diem_yeu", "dinh_huong", "kho_khan"):
            if isinstance(data.get(key), str):
                data[key] = polish_review_phrasing(data[key])
    return StudentSummaryResponse(**data)


@router.post(
    "/refine-student-summary-section",
    response_model=RefineSummarySectionResponse,
)
def refine_student_summary_section(
    body: RefineSummarySectionRequest,
) -> RefineSummarySectionResponse:
    prompt = prompts.build_refine_student_summary_section_prompt(
        section_key=body.section_key,
        draft_text=body.draft_text,
        student_name=body.student_name,
        class_code=body.class_code,
        course_name=body.course_name,
        parent_friendly=body.parent_friendly,
        current_summary=body.current_summary,
        reviewed_sessions_count=body.reviewed_sessions_count,
        total_sessions=body.total_sessions,
    )
    data = generate_json(
        prompt,
        response_schema={
            "type": "object",
            "properties": {
                "refined_text": {"type": "string"},
            },
            "required": ["refined_text"],
        },
        api_key=body.api_key,
        provider=body.provider,
    )
    refined = ""
    if isinstance(data, dict) and isinstance(data.get("refined_text"), str):
        refined = polish_review_phrasing(data["refined_text"]).strip()
    return RefineSummarySectionResponse(refined_text=refined)


_MAX_CLARIFICATION_QUESTION_CHARS = 300
_MAX_CLARIFICATION_REASON_CHARS = 400


@router.post(
    "/personalize-clarification-questions",
    response_model=PersonalizeClarificationsResponse,
)
def personalize_clarification_questions(
    body: PersonalizeClarificationsRequest,
) -> PersonalizeClarificationsResponse:
    """Rewrite the wording of the pre-evaluation clarification questions for one student.

    Which questions are asked, their options and the score each option maps to
    stay decided by the web's fixed rules — only the question/reason text changes.
    Any id the model drops or returns empty falls back to the default wording.
    """
    prompt = prompts.build_personalize_clarifications_prompt(
        course_name=body.course_name,
        is_final_presentation=body.is_final_presentation,
        session_number=body.session_number,
        academic_level=body.academic_level,
        observations=body.observations,
        grading_summary=body.grading_summary,
        project_name=body.project_name,
        project_description=body.project_description,
        prior_highlights=body.prior_highlights,
        questions=[q.model_dump() for q in body.questions],
    )
    data = generate_json(
        prompt,
        response_schema={
            "type": "object",
            "properties": {
                "questions": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "id": {"type": "string"},
                            "question": {"type": "string"},
                            "status_reason": {"type": "string"},
                        },
                        "required": ["id", "question", "status_reason"],
                    },
                }
            },
            "required": ["questions"],
        },
        api_key=body.api_key,
        provider=body.provider,
    )

    rewritten: dict[str, dict[str, object]] = {}
    raw_items = data.get("questions") if isinstance(data, dict) else None
    if isinstance(raw_items, list):
        for item in raw_items:
            if isinstance(item, dict) and isinstance(item.get("id"), str):
                rewritten.setdefault(item["id"], item)

    result: list[PersonalizedClarification] = []
    for q in body.questions:
        item = rewritten.get(q.id, {})
        question = item.get("question")
        question_text = question.strip() if isinstance(question, str) else ""
        if not question_text or len(question_text) > _MAX_CLARIFICATION_QUESTION_CHARS:
            question_text = q.question
        elif not question_text.endswith("?"):
            question_text = question_text.rstrip(".…!") + "?"

        reason = item.get("status_reason")
        reason_text = reason.strip() if isinstance(reason, str) else ""
        if not reason_text or len(reason_text) > _MAX_CLARIFICATION_REASON_CHARS:
            reason_text = q.status_reason or ""

        result.append(
            PersonalizedClarification(
                id=q.id,
                question=question_text,
                status_reason=reason_text or None,
            )
        )
    return PersonalizeClarificationsResponse(questions=result)


def _join_sessions(numbers: list[int]) -> str:
    return ", ".join(str(n) for n in numbers)


def summarize_attendance(prior_reviews: list[SessionReviewItem]) -> str:
    """Dòng THỐNG KÊ CHUYÊN CẦN cho prompt tổng kết (checkpoint / cuối khóa).

    Tách 2 loại vắng (yêu cầu user 2026-11-29): vắng có học bù được ghi nhận
    là "xin phép nghỉ và đã học bù đầy đủ" — KHÔNG coi như đứt mạch kiến thức.
    """
    total = len(prior_reviews)
    if total == 0:
        return "Chưa có dữ liệu điểm danh các buổi trước."

    made_up = [r.session_number for r in prior_reviews if r.is_absent and r.is_makeup_done]
    missed = [
        r.session_number for r in prior_reviews if r.is_absent and not r.is_makeup_done
    ]

    if not made_up and not missed:
        return (
            f"Đi học đầy đủ {total}/{total} buổi học trước "
            "(100% chuyên cần, không nghỉ buổi nào). "
            "Việc đi học chuyên cần, đúng giờ giúp em tiếp thu bài học liền mạch và đạt kết quả tốt."
        )

    parts: list[str] = []
    if made_up:
        parts.append(
            f"Có xin phép nghỉ {len(made_up)}/{total} buổi (buổi {_join_sessions(made_up)}) "
            "và ĐÃ ĐI HỌC BÙ ĐẦY ĐỦ các buổi đó — mạch kiến thức không bị đứt. "
            "KHI NHẬN XÉT: viết tự nhiên ý 'em có xin phép nghỉ học và đã đi học bù đầy đủ', "
            "ghi nhận tinh thần trách nhiệm; KHÔNG viết như vắng học thông thường, "
            "KHÔNG nói kiến thức bị gián đoạn vì các buổi này."
        )
    if missed:
        parts.append(
            f"Vắng {len(missed)}/{total} buổi CHƯA học bù (buổi {_join_sessions(missed)}). "
            "Việc vắng học này có thể làm gián đoạn kiến thức và ảnh hưởng đến kết quả của em."
        )
    return " ".join(parts)


@router.post(
    "/generate-final-presentation-review",
    response_model=FinalPresentationReviewResponse,
)
def generate_final_presentation_review(
    body: FinalPresentationReviewRequest,
) -> FinalPresentationReviewResponse:
    attendance_summary = summarize_attendance(body.prior_reviews)

    reviews_lines = []
    for r in body.prior_reviews:
        line = f"- Buổi {r.session_number} ({r.session_title or 'chưa có tiêu đề'})"
        if r.session_content and r.session_content.strip():
            compact_content = " ".join(r.session_content.split())[:180]
            line += f" [Nội dung: {compact_content}]"
        line += ": "
        if r.is_absent and r.is_makeup_done:
            line += "[NGHỈ CÓ PHÉP — ĐÃ HỌC BÙ]; "
        elif r.is_absent:
            line += "[VẮNG HỌC]; "
        line += (
            f"mạnh [{', '.join(r.strengths) or 'chưa ghi'}]; "
            f"cần cải thiện [{', '.join(r.improvements) or 'chưa ghi'}]"
        )
        if r.comment:
            line += f"; nhận xét: {r.comment}"
        reviews_lines.append(line)

    prior_reviews_text = (
        f"THỐNG KÊ CHUYÊN CẦN: {attendance_summary}\n\n"
        + "CHI TIẾT LỊCH SỬ TỪNG BUỔI:\n"
        + ("\n".join(reviews_lines) if reviews_lines else "(Chưa có dữ liệu các buổi trước)")
    )

    demo_max = (
        body.demo_rubric.resolved_max_scores()
        if body.demo_rubric
        else dict(DEFAULT_DEMO_MAX_SCORES)
    )

    prompt = prompts.build_final_presentation_review_prompt(
        student_name=body.student_name,
        class_code=body.class_code,
        course_name=body.course_name,
        academic_level=body.academic_level,
        project_name=body.project_name,
        project_description=body.project_description,
        project_features=body.project_features,
        project_repo_url=body.project_repo_url,
        project_demo_url=body.project_demo_url,
        project_extra_notes=body.project_extra_notes,
        project_image_count=body.project_image_count,
        presentation_notes=body.presentation_notes,
        grading_summary=body.grading_summary,
        prior_reviews_text=prior_reviews_text,
        current_strengths=body.current_strengths,
        current_improvements=body.current_improvements,
        is_exam=body.is_exam,
        is_periodic_exam=body.is_periodic_exam,
        session_number=body.session_number,
        session_title=body.session_title,
        session_content=body.session_content,
        session_context=body.session_context,
        teacher_clarifications=body.teacher_clarifications,
        demo_max_scores=demo_max,
        demo_area_name=body.demo_rubric.area_name if body.demo_rubric else None,
    )

    criterion_schema = {
        "type": "object",
        "properties": {
            "score": {"type": "integer"},
            "level": {"type": "string", "enum": ["TB", "Khá", "Giỏi"]},
            "comment": {"type": "string"},
        },
        "required": ["score", "level", "comment"],
    }

    demo_score_schema = {
        "type": "object",
        "properties": {
            "knowledge_score": {"type": "number"},
            "computational_thinking": {"type": "number"},
            "creative_thinking": {"type": "number"},
            "communication": {"type": "number"},
            "problem_solving": {"type": "number"},
            "computer_skills": {"type": "number"},
            "demo_total": {"type": "number"},
            "total": {"type": "number"},
        },
        "required": [
            "knowledge_score",
            "computational_thinking",
            "creative_thinking",
            "communication",
            "problem_solving",
            "computer_skills",
            "demo_total",
            "total",
        ],
    }

    dnl_evaluations_schema = {
        "type": "object",
        "properties": {
            "kien_thuc_tu_hoc": criterion_schema,
            "kien_thuc_tai_lop": criterion_schema,
            "ky_nang_giao_tiep": criterion_schema,
            "ky_nang_may_tinh": criterion_schema,
            "ky_nang_giai_quyet_van_de": criterion_schema,
            "tu_duy_sang_tao": criterion_schema,
            "tu_duy_may_tinh": criterion_schema,
            "thai_do_tai_lop": criterion_schema,
            "thai_do_ve_nha": criterion_schema,
        },
        "required": [
            "kien_thuc_tu_hoc",
            "kien_thuc_tai_lop",
            "ky_nang_giao_tiep",
            "ky_nang_may_tinh",
            "ky_nang_giai_quyet_van_de",
            "tu_duy_sang_tao",
            "tu_duy_may_tinh",
            "thai_do_tai_lop",
            "thai_do_ve_nha",
        ],
    }

    mindx_letter_schema = {
        "type": "object",
        "properties": {
            "learned_from_mindx": {"type": "string"},
            "suggestions_from_mindx": {"type": "string"},
            "future_direction": {"type": "string"},
        },
        "required": [
            "learned_from_mindx",
            "suggestions_from_mindx",
            "future_direction",
        ],
    }

    data = generate_json(
        prompt,
        response_schema={
            "type": "object",
            "properties": {
                "comment": {"type": "string"},
                "demo_score": demo_score_schema,
                "dnl_evaluations": dnl_evaluations_schema,
                "mindx_letter": mindx_letter_schema,
            },
            "required": ["comment", "demo_score", "dnl_evaluations", "mindx_letter"],
        },
        api_key=body.api_key,
        provider=body.provider,
    )

    if isinstance(data, dict):
        if "mindx_letter" not in data or not isinstance(data["mindx_letter"], dict):
            data["mindx_letter"] = {
                "learned_from_mindx": "",
                "suggestions_from_mindx": "",
                "future_direction": "",
            }
        if isinstance(data.get("comment"), str):
            data["comment"] = format_review_sections(polish_review_phrasing(data["comment"]))
        dnl = data.get("dnl_evaluations")
        if isinstance(dnl, dict):
            for item in dnl.values():
                if isinstance(item, dict):
                    raw_score = item.get("score", 4)
                    try:
                        clamped_score = max(1, min(5, int(round(float(raw_score)))))
                    except (TypeError, ValueError):
                        clamped_score = 4
                    item["score"] = clamped_score
                    item["level"] = (
                        "Giỏi"
                        if clamped_score >= 5
                        else ("Khá" if clamped_score >= 3 else "TB")
                    )
                    if isinstance(item.get("comment"), str):
                        item["comment"] = polish_review_phrasing(item["comment"])
        letter = data.get("mindx_letter")
        if isinstance(letter, dict):
            for key in ("learned_from_mindx", "suggestions_from_mindx", "future_direction"):
                if isinstance(letter.get(key), str):
                    letter[key] = polish_review_phrasing(letter[key])

    # Bảo đảm tổng cả điểm kiến thức + demo sản phẩm tự động chia đều không dưới 6.0
    if isinstance(data, dict) and "demo_score" in data:
        ds = data["demo_score"]
        k = min(5.0, max(0.0, float(ds.get("knowledge_score", 3.5))))
        # Clamp each criterion to the course's LMS maximum (e.g. CSA problem
        # solving is 0.75, not 1.0) so the scores fit the LMS boxes as-is.
        for key, max_score in demo_max.items():
            try:
                value = float(ds.get(key, 0))
            except (TypeError, ValueError):
                value = 0.0
            ds[key] = round(min(max_score, max(0.0, value)), 2)
        # 2 decimals: some course rubrics use 0.75 maxima (e.g. CSA, JSI).
        demo_total = round(sum(float(ds[key]) for key in demo_max), 2)
        total = round(k + demo_total, 2)

        if total < 6.0:
            # Raise to the 6.0 floor: knowledge 3.0 + demo 3.0 split by the
            # course rubric's proportions (max / 5).
            total = 6.0
            k = 3.0
            demo_total = 3.0
            for key, max_score in demo_max.items():
                ds[key] = round(3.0 * max_score / 5, 2)

        ds["knowledge_score"] = k
        ds["demo_total"] = demo_total
        ds["total"] = total

    return FinalPresentationReviewResponse(**data)


def _deduplicate_bullet_prefixes(bullets: list[str]) -> list[str]:
    """Đảm bảo không bị trùng lặp tiền tố phân loại như 'Thực hành:' xuất hiện 2 lần."""
    seen_prefixes: set[str] = set()
    result: list[str] = []
    fallback_practice_prefixes = ["Ứng dụng:", "Luyện tập:", "Dự án:"]
    practice_count = 0

    for raw_line in bullets:
        line = raw_line.lstrip("-•* \t").strip()
        if not line:
            continue
        if ":" in line:
            prefix, rest = line.split(":", 1)
            prefix_clean = prefix.strip().lower()
            rest = rest.strip()
            if prefix_clean == "thực hành":
                practice_count += 1
                if practice_count > 1:
                    idx = min(practice_count - 2, len(fallback_practice_prefixes) - 1)
                    line = f"{fallback_practice_prefixes[idx]} {rest}"
                else:
                    line = f"Thực hành: {rest}"
            elif prefix_clean in seen_prefixes:
                if prefix_clean == "kỹ thuật":
                    line = f"Tối ưu: {rest}"
                elif prefix_clean == "đánh giá":
                    line = f"Kiểm thử: {rest}"
                elif prefix_clean == "lý thuyết":
                    line = f"Kiến thức: {rest}"
            else:
                seen_prefixes.add(prefix_clean)
        result.append(line)
    return result


@router.post("/suggest-session-content", response_model=SuggestSessionContentResponse)
def suggest_session_content(
    body: SuggestSessionContentRequest,
) -> SuggestSessionContentResponse:
    prompt = prompts.build_session_content_prompt(
        course_name=body.course_name,
        class_code=body.class_code,
        session_number=body.session_number,
        draft_text=body.draft_text,
        prior_sessions=[(p.session_number, p.content) for p in body.prior_sessions],
    )
    data = generate_json(
        prompt,
        response_schema={
            "type": "object",
            "properties": {
                "bullets": {"type": "array", "items": {"type": "string"}},
            },
            "required": ["bullets"],
        },
        api_key=body.api_key,
        provider=body.provider,
    )
    # Model thỉnh thoảng vẫn tự thêm "-"/"•" dù prompt cấm; lọc và xử lý chống trùng tiền tố
    raw_bullets = [
        line.lstrip("-•* \t").strip()
        for line in data.get("bullets", [])
        if line.strip()
    ]
    data["bullets"] = _deduplicate_bullet_prefixes(raw_bullets)
    return SuggestSessionContentResponse(**data)


# Cắt nhận xét từng em khi đưa vào tin Zalo — lớp đông 20+ em vẫn giữ prompt gọn.
_MAX_ZALO_COMMENT_CHARS = 600


@router.post("/generate-zalo-summary", response_model=ZaloSummaryResponse)
def generate_zalo_summary(body: ZaloSummaryRequest) -> ZaloSummaryResponse:
    def _review_line(r: StudentReviewItem) -> str:
        line = (
            f"- {r.student_name}: mạnh [{', '.join(r.strengths) or 'chưa ghi'}], "
            f"cần cải thiện [{', '.join(r.improvements) or 'chưa ghi'}]"
        )
        # Văn phong cũ giữ nguyên dữ liệu đầu vào như trước.
        if body.narrative_style and r.comment and r.comment.strip():
            line += f"; nhận xét đã gửi: {r.comment.strip()[:_MAX_ZALO_COMMENT_CHARS]}"
        return line

    reviews_text = "\n".join(
        _review_line(r) for r in body.reviews
    ) or "(chưa có nhận xét chi tiết)"

    prompt = prompts.build_zalo_summary_prompt(
        class_code=body.class_code,
        session_title=body.session_title,
        session_content=body.session_content,
        reviews_text=reviews_text,
        session_format=body.session_format,
        is_one_on_one=body.is_one_on_one,
        narrative_style=body.narrative_style,
        absent_count=body.absent_count,
        session_context=body.session_context,
        previous_session_content=body.previous_session_content,
    )
    fields = ["tom_tat", "loi_nhan"]
    if body.narrative_style and body.session_format == "final_presentation":
        fields.append("gop_y")
    data = generate_json(
        prompt,
        response_schema={
            "type": "object",
            "properties": {field: {"type": "string"} for field in fields},
            "required": fields,
        },
        api_key=body.api_key,
        provider=body.provider,
    )
    if isinstance(data, dict):
        for field in ("loi_nhan", "gop_y"):
            if isinstance(data.get(field), str):
                data[field] = polish_review_phrasing(data[field])
    return ZaloSummaryResponse(**data)
