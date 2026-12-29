from typing import Literal

from pydantic import BaseModel, Field


class AiRequest(BaseModel):
    """Mọi request AI đều có thể kèm provider + key riêng của người dùng.

    provider mặc định "gemini". api_key None → ai-service dùng key mặc định
    trong biến môi trường — CHỈ áp dụng cho Gemini. OpenAI KHÔNG có key hệ
    thống trong bất kỳ trường hợp nào (xem app/openai_client.py); web đã chặn
    gọi sang đây khi provider="openai" mà chưa có key, route vẫn tự chặn lại
    (app/openai_client.py) phòng khi web có bug.
    """

    api_key: str | None = None
    provider: Literal["gemini", "openai"] = "gemini"


# ---------- /generate-greeting ----------
class GenerateGreetingRequest(AiRequest):
    course_name: str
    class_code: str
    teacher_name: str


class GenerateGreetingResponse(BaseModel):
    greeting: str


# ---------- /generate-review ----------
class GenerateReviewRequest(AiRequest):
    student_name: str
    session_title: str
    session_content: str = ""
    strengths: list[str] = []
    improvements: list[str] = []
    # Bối cảnh buổi học GV gõ 1 lần cho cả buổi (VD: hôm nay kiểm tra) — CHỈ để
    # AI tham khảo, không phải nội dung nhận xét.
    session_context: str | None = None
    # Ghi chú riêng của GV về học viên này trong buổi học khi các ô tích chưa có
    # (VD: em tự làm thêm tính năng, em sốt nhẹ, em quên chuột, phong cách làm bài...)
    student_note: str | None = None
    # Buổi có kiểm tra định kỳ — tách nhận xét thành 2 phần (học tập / kiểm
    # tra) thay vì một đoạn văn. Xem prompts.py.
    is_periodic_test: bool = False
    # Quan sát của GV về quá trình làm bài kiểm tra — CHỈ dùng khi
    # is_periodic_test, KHÔNG lưu ở DB (chọn lại mỗi lần tạo nhận xét).
    test_process_notes: list[str] = []
    # Buổi có làm sản phẩm cuối khóa (SPCK, thường buổi 9-13) — GV tự đánh dấu,
    # giống is_periodic_test. Xem prompts.py.
    is_project_period: bool = False
    # Quan sát của GV về quá trình làm SPCK — CHỈ dùng khi is_project_period,
    # KHÔNG lưu ở DB (giống test_process_notes).
    project_progress_notes: list[str] = []
    previous_comment: str | None = None
    prior_comments: list[str] = []
    # Nhãn tiếng Việt của mức xếp loại học lực (Giỏi/Khá/...) — CHỈ để điều
    # chỉnh độ sâu/giọng nhận xét, KHÔNG nêu thẳng cho phụ huynh. Xem prompts.py.
    academic_level: str | None = None
    # Khóa học (Scratch / Game Maker / App / Web / Computer Science) — định hình thuật ngữ và lứa tuổi <18
    course_name: str | None = None
    session_number: int | None = None
    # Thông tin sản phẩm cuối khóa do học viên nhập ở tab Sản phẩm (dùng khi is_project_period)
    project_name: str | None = None
    project_description: str | None = None
    project_features: list[str] = []
    project_repo_url: str | None = None
    project_demo_url: str | None = None
    project_extra_notes: str | None = None
    project_image_count: int = 0


class GenerateReviewResponse(BaseModel):
    comment: str


# ---------- /generate-zalo-summary ----------
class StudentReviewItem(BaseModel):
    student_name: str
    strengths: list[str] = []
    improvements: list[str] = []
    # Nhận xét chi tiết đã lưu của em — chỉ đưa vào prompt khi narrative_style
    # (dẫn chứng thật cho câu thái độ/tương tác, tránh viết chung chung).
    comment: str | None = None


class ZaloSummaryRequest(AiRequest):
    class_code: str
    session_title: str
    session_content: str = ""
    session_format: str = "standard"
    reviews: list[StudentReviewItem] = []
    # Lớp chỉ có 1 học viên (dạy kèm 1-1) — đổi cách nhận xét, xem prompts.py.
    is_one_on_one: bool = False
    # Văn phong "quan sát lớp học" (thái độ → tương tác → kết quả tiếp thu)
    # cho phần loi_nhan — GV bật bằng checkbox, mặc định giữ văn phong cũ.
    narrative_style: bool = False
    # Số học viên vắng buổi này — để AI chỉ khen "đi học đầy đủ" khi đúng là
    # không ai vắng. None = không rõ (client cũ) → không được nhắc chuyên cần.
    absent_count: int | None = None
    # Hai nguồn căn cứ thêm cho narrative_style: ghi chú bối cảnh buổi của GV
    # và nội dung buổi liền trước (căn cứ cho câu "liên hệ kiến thức cũ").
    session_context: str = ""
    previous_session_content: str = ""


class ZaloSummaryResponse(BaseModel):
    # CHỈ các mảnh nội dung ĐỘNG — KHÔNG trả cả tin nhắn hoàn chỉnh. Việc ghép
    # vào mẫu (`{ten_lop}` `{buoi}` `{tom_tat}` `{loi_nhan}`) làm bằng string
    # replace thuần ở web (`lib/actions/zalo.ts`), không qua AI, để mẫu GV đã
    # chọn được giữ NGUYÊN VĂN — không còn rủi ro AI diễn đạt lại cấu trúc/
    # khoảng trắng của mẫu (đổi 2026-09-04, xem DECISIONS.md).
    tom_tat: str
    loi_nhan: str
    # Điểm cần nâng cấp, tách khỏi loi_nhan — chỉ có ở buổi thuyết trình khi
    # bật narrative_style; các trường hợp khác để rỗng.
    gop_y: str = ""


# ---------- /generate-student-summary ----------
class SessionReviewItem(BaseModel):
    session_number: int
    session_title: str = ""
    session_content: str | None = None
    strengths: list[str] = []
    improvements: list[str] = []
    comment: str | None = None
    is_absent: bool = False
    # Vắng nhưng đã học bù (xin phép nghỉ, học bù ngày khác) — chỉ có nghĩa
    # khi is_absent; tổng kết phải ghi "có xin phép nghỉ và đã học bù đầy đủ".
    is_makeup_done: bool = False


class StudentSummaryRequest(AiRequest):
    student_name: str
    class_code: str = ""
    course_name: str = ""
    reviews: list[SessionReviewItem]
    total_sessions: int = 0
    # Khi bật: hạn chế thuật ngữ chuyên môn/code, tập trung phản ánh tình hình học tập
    # đời thường dễ hiểu cho phụ huynh (chuyên cần, thái độ, tiến bộ, thói quen tự học).
    parent_friendly: bool = False


class StudentSummaryResponse(BaseModel):
    qua_trinh_hoc: str
    diem_manh: str
    diem_yeu: str
    dinh_huong: str
    kho_khan: str


SummarySectionKey = Literal[
    "qua_trinh_hoc",
    "diem_manh",
    "diem_yeu",
    "dinh_huong",
    "kho_khan",
]


class RefineSummarySectionRequest(AiRequest):
    section_key: SummarySectionKey
    draft_text: str = Field(min_length=1, max_length=4000)
    student_name: str = "Học viên"
    class_code: str = ""
    course_name: str = ""
    parent_friendly: bool = True
    reviewed_sessions_count: int = 0
    total_sessions: int = 0
    current_summary: dict[str, str] = Field(default_factory=dict)


class RefineSummarySectionResponse(BaseModel):
    refined_text: str


# ---------- /generate-final-presentation-review ----------
class DnlCriterionEvaluation(BaseModel):
    score: int  # 1..5
    level: str  # "TB" | "Khá" | "Giỏi"
    comment: str


class DemoScoreBreakdown(BaseModel):
    knowledge_score: float = 3.5  # Điểm kiến thức (tối đa 5.0)
    computational_thinking: float  # max 2.0
    creative_thinking: float  # max 0.5
    communication: float  # max 1.0
    problem_solving: float  # max 1.0
    computer_skills: float  # max 0.5
    demo_total: float = 3.5  # Tổng điểm 5 tiêu chí demo (tối đa 5.0)
    total: float  # Tổng cả điểm kiến thức + demo sản phẩm (tối đa 10.0, không dưới 6.0)



DemoCriterionKey = Literal[
    "computational_thinking",
    "creative_thinking",
    "communication",
    "problem_solving",
    "computer_skills",
]

# CSI rubric — the app's historic default when the course is unknown.
DEFAULT_DEMO_MAX_SCORES: dict[str, float] = {
    "computational_thinking": 2.0,
    "creative_thinking": 0.5,
    "communication": 1.0,
    "problem_solving": 1.0,
    "computer_skills": 0.5,
}


class DemoRubricInput(BaseModel):
    """Per-course demo rubric as configured on MindX LMS (web: demo-rubrics.ts).

    Every course's 5 criteria add up to 5 points; only the per-criterion maxima
    differ. `hackathon` courses (CSB, PTB) have a single 5-point box on LMS —
    the 5 criteria are still scored internally and their sum fills that box.
    """

    area_name: str = Field(default="Demo2024 | CSI", max_length=80)
    kind: Literal["criteria", "hackathon"] = "criteria"
    max_scores: dict[DemoCriterionKey, float] = Field(
        default_factory=lambda: dict(DEFAULT_DEMO_MAX_SCORES)
    )

    def resolved_max_scores(self) -> dict[str, float]:
        merged = dict(DEFAULT_DEMO_MAX_SCORES)
        for key, value in self.max_scores.items():
            if 0 < value <= 5:
                merged[key] = float(value)
        return merged


class FinalPresentationReviewRequest(AiRequest):
    student_name: str
    class_code: str = ""
    course_name: str = ""
    academic_level: str | None = None
    project_name: str | None = None
    project_description: str | None = None
    project_features: list[str] = []
    project_repo_url: str | None = None
    project_demo_url: str | None = None
    project_extra_notes: str | None = None
    project_image_count: int = 0
    presentation_notes: str | None = None
    grading_summary: str | None = None
    prior_reviews: list[SessionReviewItem] = []
    current_strengths: list[str] = []
    current_improvements: list[str] = []
    is_exam: bool = False
    is_periodic_exam: bool = False
    session_number: int | None = None
    session_title: str | None = None
    session_content: str | None = None
    session_context: str | None = None
    teacher_clarifications: list[str] = Field(default_factory=list, max_length=25)
    demo_rubric: DemoRubricInput | None = None


class MindxLetterEvaluation(BaseModel):
    learned_from_mindx: str = ""
    suggestions_from_mindx: str = ""
    future_direction: str = ""


class FinalPresentationReviewResponse(BaseModel):
    comment: str
    demo_score: DemoScoreBreakdown
    dnl_evaluations: dict[str, DnlCriterionEvaluation]
    mindx_letter: MindxLetterEvaluation | None = None


# ---------- /suggest-session-content ----------
class PriorSessionItem(BaseModel):
    session_number: int
    content: str


class SuggestSessionContentRequest(AiRequest):
    course_name: str = ""
    class_code: str = ""
    session_number: int
    draft_text: str
    prior_sessions: list[PriorSessionItem] = []


class SuggestSessionContentResponse(BaseModel):
    """Gạch đầu dòng thay vì một đoạn văn (user chốt 2026-08-03).

    Trả MẢNG chứ không phải chuỗi đã ghép sẵn: phía web tự thêm ký tự đầu dòng
    nên định dạng thống nhất với các endpoint khác, và model không thể trả về
    một đoạn văn dài chỉ *trông giống* gạch đầu dòng.
    """

    bullets: list[str] = Field(min_length=1)


# ---------- /suggest-features ----------
class SuggestFeaturesRequest(AiRequest):
    project_name: str
    description: str = ""
    existing_features: list[str] = []
    course_code: str = ""
    desired_difficulty: Literal["easy", "medium", "hard"] | None = None


class FeatureSuggestion(BaseModel):
    name: str
    description: str
    difficulty: Literal["easy", "medium", "hard"]


class SuggestFeaturesResponse(BaseModel):
    suggestions: list[FeatureSuggestion]


# ---------- /generate-product-comment ----------
class ProductCommentRequest(AiRequest):
    project_name: str
    description: str = ""
    features: list[str] = []
    course_name: str = ""
    # Nhận xét các buổi làm sản phẩm trước đó — chỉ làm bối cảnh.
    prior_comments: list[str] = []


class ProductCommentResponse(BaseModel):
    comment: str


# ---------- /health ----------
class HealthResponse(BaseModel):
    """Render dùng để health-check; người vận hành dùng để biết bản đang chạy."""

    status: str
    # 7 ký tự đầu của commit đang chạy, hoặc "local" khi chạy ở máy dev.
    commit: str


# ---------- /grade-submission ----------
class InlineFile(BaseModel):
    """File bài làm gửi thẳng nội dung — KHÔNG lưu ở Storage."""

    name: str
    mime_type: str | None = None
    content_b64: str


GradingMode = Literal["quiz", "practice", "both"]


class GradeSubmissionRequest(AiRequest):
    spec_file_path: str  # đề bài (bucket assignment-specs) — thứ duy nhất được lưu
    attachment_file_paths: list[str] = Field(default_factory=list)  # file dữ liệu / đính kèm kèm theo đề
    files: list[InlineFile] = Field(min_length=1)
    course_name: str
    assignment_title: str
    instructions: str | None = None
    # Buổi 5/9/14 có cả lý thuyết lẫn thực hành. Mặc định "practice" để mọi lời
    # gọi cũ giữ nguyên hành vi.
    mode: GradingMode = "practice"
    # Khi file đề PDF gồm nhiều câu/bài tập nhưng hệ thống LMS tách thành từng ô
    # nộp bài riêng ("Practice task 1", "Practice task 2"...), chỉ định rõ số thứ
    # tự câu/bài cần chấm (VD "1", "2") để AI chấm thang 100 trọn vẹn trên câu đó
    # và không báo thiếu các câu còn lại. Mặc định None = chấm toàn bộ đề.
    target_task: str | None = None
    # Đáp án trắc nghiệm chuẩn hóa "1B 2A 3C" (cột assignments.quiz_answer_key).
    # File đề PDF KHÔNG in đáp án → có đáp án thì mọi em chấm cùng một chuẩn;
    # None thì AI tự giải từng câu từ nội dung đề.
    quiz_answer_key: str | None = Field(default=None, max_length=2000)


class QuizAnswer(BaseModel):
    """Một câu trắc nghiệm đã đối chiếu với đáp án in trong ĐỀ BÀI."""

    cau: int
    dung: bool
    # Rỗng khi em bỏ trống câu đó.
    em_chon: str = ""
    dap_an_dung: str = ""
    # Một câu ngắn vì sao sai — chỉ điền cho câu sai.
    giai_thich: str = ""


class QuizResult(BaseModel):
    tong_so: int
    so_dung: int
    cau_hoi: list[QuizAnswer] = Field(default_factory=list)


class GradeSubmissionResponse(BaseModel):
    """Ba khối, khối nào có mặt là do `mode` quyết định (không phải do model).

    `score`/`bullets` cho phần THỰC HÀNH, `quiz` cho phần TRẮC NGHIỆM. Chấm
    trắc nghiệm KHÔNG quy ra thang 100 — user chốt 2026-07-31 là để hai phần
    tách bạch, vì đúng hết trắc nghiệm mà code sai thì điểm gộp sẽ che mất.
    """

    score: int | None = Field(default=None, ge=0, le=100)
    bullets: list[str] = Field(default_factory=list)
    quiz: QuizResult | None = None
    # Chấm cả hai phần mà bài nộp không có phần thực hành → score None (không
    # phải 0) để LMS bỏ trống ô Practice score thay vì điền 0/5.
    practice_missing: bool = False
    # GV có chọn chấm trắc nghiệm nhưng không tìm thấy bài làm trắc nghiệm.
    quiz_missing: bool = False


# ---------- /review-project ----------
class ProjectFile(BaseModel):
    """Một file trong sản phẩm cuối khóa — gửi thẳng CHỮ, không base64.

    Sản phẩm cuối khóa chỉ nhận file văn bản/code (ảnh và nhị phân đã bị lọc từ
    phía web) nên không cần đường nhị phân như `InlineFile` của chấm bài tập.
    """

    path: str  # đường dẫn tương đối trong project: "js/app.js"
    content: str


class ReviewProjectRequest(AiRequest):
    files: list[ProjectFile] = Field(min_length=1)
    course_name: str = ""
    # Ghi chú của GV thay chỗ "đề bài" — sản phẩm cuối khóa KHÔNG có đề.
    notes: str | None = None


class ReviewProjectResponse(BaseModel):
    """CỐ Ý không có điểm số — sản phẩm cuối khóa chỉ nhận xét (chốt 2026-07-30)."""

    diem_manh: list[str] = Field(min_length=1)
    can_cai_thien: list[str] = Field(min_length=1)
    goi_y: list[str] = Field(default_factory=list)


# ---------- /help-student ----------
class HelpStudentRequest(AiRequest):
    """Gợi ý cho học viên đang bí, KHÔNG chấm điểm.

    Dùng `InlineFile` (base64) chứ không `ProjectFile` (chữ) như sản phẩm cuối
    khóa: học viên hay chụp MÀN HÌNH code hoặc giao diện gửi qua Zalo, mà ảnh thì
    phải đi đường nhị phân.

    `files` được phép RỖNG — đó là ca "em chưa biết bắt đầu từ đâu", chỉ có đề
    bài. Khác `GradeSubmissionRequest` (đòi `min_length=1`) ở đúng chỗ này.
    """

    spec_file_path: str
    attachment_file_paths: list[str] = Field(default_factory=list)
    files: list[InlineFile] = Field(default_factory=list)
    course_name: str = ""
    assignment_title: str
    instructions: str | None = None
    # Câu hỏi của em, do GV chép lại từ tin nhắn — thường cụ thể hơn nhiều so với
    # những gì đoán được từ code.
    question: str | None = None


class HelpStudentResponse(BaseModel):
    """Ba khối để GV dán thẳng cho học viên.

    `dang_o_dau` và `can_sua` RỖNG khi em chưa gửi code — lúc đó chỉ có
    `cac_buoc` (các bước bắt đầu làm bài). Không tách thành hai response riêng vì
    cùng một câu hỏi của GV, chỉ khác chỗ em đang đứng.
    """

    dang_o_dau: str = ""
    can_sua: list[str] = Field(default_factory=list)
    cac_buoc: list[str] = Field(min_length=1)


# ---------- /suggest-code-snippet ----------
SnippetCategory = Literal[
    "scratch",
    "gamemaker",
    "app",
    "web",
    "cs",
    "csa",
    "csb",
    "python",
    "debug",
    "setup",
    "general",
]


class SuggestCodeSnippetRequest(AiRequest):
    """Yêu cầu AI tự động soạn tiêu đề và phân loại môn học cho đoạn code mẫu."""

    code: str = Field(min_length=1)
    teacher_hint: str | None = None


class SuggestCodeSnippetResponse(BaseModel):
    title: str
    usage_guide: str = ""
    category: SnippetCategory = "cs"


# ---------- /generate-classroom-quiz ----------
class GenerateClassroomQuizRequest(AiRequest):
    """Sinh 5 câu trắc nghiệm 4 đáp án A/B/C/D cho Đấu trường Quiz 3D bám sát buổi học."""

    course_name: str = ""
    course_code: str = ""
    class_code: str = ""
    recent_topics: list[str] = Field(default_factory=list)
    topic_hint: str | None = None
    count: int = Field(default=5, ge=3, le=8)


class ClassroomQuizItem(BaseModel):
    question: str
    options: list[str] = Field(min_length=4, max_length=4)
    correct_index: int = Field(ge=0, le=3)
    explanation: str = ""


class GenerateClassroomQuizResponse(BaseModel):
    questions: list[ClassroomQuizItem] = Field(min_length=1)




# ---------- /personalize-clarification-questions ----------
class ClarificationQuestionInput(BaseModel):
    """Một câu hỏi làm rõ do web dựng sẵn (luật cố định) — AI chỉ viết lại LỜI.

    Đáp án và mức điểm ĐNL gắn với từng đáp án vẫn do web giữ nguyên, nên AI
    không được (và không có cách) đổi chúng.
    """

    id: str = Field(min_length=1, max_length=40)
    skill_badge: str = Field(default="", max_length=80)
    question: str = Field(min_length=1, max_length=300)
    status: Literal["conflict", "missing"]
    status_reason: str | None = Field(default=None, max_length=400)
    option_labels: list[str] = Field(default_factory=list, max_length=6)


class PersonalizeClarificationsRequest(AiRequest):
    course_name: str = ""
    is_final_presentation: bool = False
    session_number: int | None = None
    academic_level: str | None = None
    observations: list[str] = Field(default_factory=list, max_length=60)
    grading_summary: str | None = Field(default=None, max_length=3000)
    project_name: str | None = None
    project_description: str | None = Field(default=None, max_length=1000)
    prior_highlights: list[str] = Field(default_factory=list, max_length=12)
    questions: list[ClarificationQuestionInput] = Field(min_length=1, max_length=7)


class PersonalizedClarification(BaseModel):
    id: str
    question: str
    status_reason: str | None = None


class PersonalizeClarificationsResponse(BaseModel):
    questions: list[PersonalizedClarification]
