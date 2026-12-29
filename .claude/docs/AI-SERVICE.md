# AI-SERVICE.md — FastAPI + Gemini

> Nguồn sự thật về endpoint, JSON schema và prompt. Code ở `ai-service/`.

## Cấu hình chung

- **API key theo từng người dùng**: mọi request kế thừa `AiRequest` → có field
  `api_key: str | None`. Có key → dùng key đó (client cache theo key bằng
  `lru_cache`); `None` → dùng `GEMINI_API_KEY` trong env. Phía web,
  `lib/actions/api-key.ts → getMyApiKey()` đọc key của user hiện tại từ bảng
  `user_secrets` và mọi action AI đều truyền vào. Key sai → 400 kèm hướng dẫn;
  hết quota → 503 (message khác nhau tùy dùng key riêng hay key hệ thống).
- Model: **`gemini-flash-latest`** (alias) qua SDK `google-genai` (free tier
  1.500 req/ngày). `gemini-2.5-flash` bị Google khóa với API key mới từ 2026.
- Auth: mọi endpoint yêu cầu header `X-API-Key` khớp env `AI_SERVICE_API_KEY`.
  Sai/thiếu → 401. Chỉ Next.js server-side biết key này.
- Quota Gemini hết (429) → trả 503 `{"detail": "AI đang bận, thử lại sau ít phút"}`.
- Prompt tập trung tại `app/prompts.py`; output có cấu trúc dùng
  `response_mime_type="application/json"` + `response_schema`.
- Env: `GEMINI_API_KEY`, `AI_SERVICE_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`
  (chỉ để tải file Storage khi chấm bài).

## Endpoints

### POST /generate-review — nhận xét học viên theo buổi
Input: `{student_name, session_title, session_content, strengths[], improvements[], session_context?, is_periodic_test?, test_process_notes[], is_project_period?, project_progress_notes[], project_name?, project_description?, project_features[], project_repo_url?, project_demo_url?, project_extra_notes?, project_image_count?, student_note?, previous_comment?, prior_comments[], academic_level?}`
`session_context` = bối cảnh buổi học GV gõ 1 lần cho cả buổi (VD: hôm nay
kiểm tra) — thay cho `advice_hint` per-student cũ (gỡ 2026-08-05).
`is_periodic_test` = buổi có kiểm tra định kỳ (GV tự đánh dấu ở `SessionForm`,
KHÔNG cứng theo số buổi — buổi 14 tùy lớp có thể là thuyết trình thay vì kiểm
tra). Bật thì `comment` tách 2 phần gạch đầu dòng (quá trình học tập / kết quả
kiểm tra) thay vì đoạn văn 3-5 câu. `test_process_notes[]` = quan sát của GV về
quá trình làm bài (chọn từ danh mục `review_options` category `test_process`)
— CHỈ dùng cho phần 2, KHÔNG lưu DB (chọn lại mỗi lần tạo nhận xét). Thêm
2026-08-05.
`is_project_period` = buổi có làm sản phẩm cuối khóa/SPCK, thường buổi 10-13
(GV tự đánh dấu, cùng cơ chế `is_periodic_test`; nâng cấp 2026-12-13). `project_progress_notes[]` = quan sát của GV về quá trình làm SPCK (category `project_progress`). Bật `is_project_period` → `comment` trình bày theo **bố cục khoa học 3 phần gạch đầu dòng** (`Sản phẩm: <tên>` ẩn khi HV chưa nhập → `Những phần em đã thực hiện:` → `Điểm cần lưu ý & cải thiện:` → `Hướng thực hiện tiếp theo:`), áp dụng `SPCK_PLAIN_LANGUAGE_RULE` chuyển hóa thuật ngữ kỹ thuật sang ngôn ngữ phụ huynh và `audit_project_submission()` (`app/project_audit.py`) tự kiểm tra slide thuyết trình (Canva/Google Slides), link GitHub, link demo, số ảnh và nhắc khéo các thiếu sót/đường dẫn dán nhầm.
Output: `{comment: string}` — đoạn nhận xét tiếng Việt 3–5 câu (buổi thường);
2 phần gạch đầu dòng khi `is_periodic_test`; 3 phần gạch đầu dòng khoa học khi `is_project_period`.
`academic_level` là NHÃN tiếng Việt (Giỏi/Khá/Trung bình/Cần cố gắng) — CHỈ để
AI chỉnh độ sâu/giọng cho vừa trình độ, prompt cấm nêu thẳng xếp loại cho phụ
huynh (user chốt 2026-07-27). Web gửi nhãn qua `academicLevelLabel()`, không gửi
mã. **Từ 2026-08-28 nguồn của nhãn này là `enrollments.academic_level`** (GV
tích 1 lần/lớp), không còn `student_reviews.academic_level` (cột đã DROP).

### POST /generate-zalo-summary — tin nhắn tóm tắt lớp theo mẫu
Input: `{class_code, session_title, session_content, session_format, reviews: [{student_name, strengths[], improvements[]}]}`
Output: `{tom_tat, loi_nhan, gop_y}` — web ghép vào mẫu GV bằng
`fillZaloTemplate` (`web/src/lib/zalo-template-fill.ts`), placeholder `{ten_lop}`
`{buoi}` `{tom_tat}` `{loi_nhan}` `{gop_y}`. GV copy dán vào nhóm Zalo.
`gop_y` (điểm cần nâng cấp, thêm 2026-12-29) chỉ có khi `narrative_style` +
`session_format = final_presentation`, còn lại rỗng. Mẫu không có `{gop_y}` →
góp ý nối ngay sau `{loi_nhan}` thành dòng riêng; có mà góp ý rỗng → bỏ đoạn đó. `{tom_tat}` có cấu trúc 2 phần cố định — xem AI-SERVICE.md phần "Nguyên
tắc prompt" bên dưới.

Hai field tùy chọn (thêm 2026-11-29):
- `narrative_style: bool = false` — GV tick ô "Văn phong quan sát lớp học
  (mới)" ở `ZaloPanel` (nhớ trong localStorage `eduverse_zalo_narrative_style`).
  Khi bật, `loi_nhan` viết 4-5 câu theo mạch: nề nếp & thái độ → tương tác với
  thầy → "Nhờ vậy" nắm được gì (năng lực + mức độ, không cú pháp vụn) → "Các
  em cũng..." liên hệ kiến thức cũ; KHÔNG bắt buộc câu góp ý, cấm mở "Trong
  buổi học..." và câu dặn "Thời gian tới...". Ví dụ mẫu của user:
  `ZALO_NARRATIVE_STYLE_EXAMPLE` trong `prompts.py`. Tắt = văn phong cũ, giữ nguyên.
- `absent_count: int | None` — số em vắng; `0` mới được khen "đi học đầy
  đủ". Web gửi `null` khi còn em chưa được nhận xét (không rõ có mặt/vắng).
- Căn cứ thêm, CHỈ đưa vào prompt khi `narrative_style` (văn phong cũ giữ
  nguyên prompt): `reviews[].comment` (nhận xét đã lưu, cắt 600 ký tự),
  `session_context` (`sessions.review_context`), `previous_session_content`
  (nội dung buổi `n-1` — không có thì prompt CẤM bịa "nhớ tốt kiến thức cũ").
- Prompt narrative dùng 3 ví dụ (mẫu của user + `ZALO_NARRATIVE_FEW_SHOTS`
  khác môn/bối cảnh, kèm dữ liệu nguồn) để model học mẫu hình chứ không chép
  câu; câu (2) đổi trọng tâm theo `session_format`; quy tắc số đông
  ("các em" chỉ khi ≥ ~½ lớp, ít hơn → "nhiều em"/"một số em").

### Chuyên cần & Câu hỏi làm rõ trong `/generate-final-presentation-review` (checkpoint / cuối khóa)
`prior_reviews[].is_makeup_done` (thêm 2026-11-29): vắng nhưng đã học bù.
`summarize_attendance()` ở `routes/reviews.py` tách 2 loại vắng; dòng lịch sử
buổi đó ghi `[NGHỈ CÓ PHÉP — ĐÃ HỌC BÙ]` thay vì `[VẮNG HỌC]`. Prompt viết
"em có xin phép nghỉ học và đã đi học bù đầy đủ", tiêu chí `thai_do_tai_lop`
không trừ như vắng thường (score 4-5).
`teacher_clarifications: string[]` (thêm 2026-12-27): danh sách chỉ dẫn sư phạm từ thẻ hỏi nhanh kiểu Claude trước khi tạo đánh giá (0ms phía client, chỉ hỏi trên các chiều kỹ năng/nề nếp chưa có tham số truyền vào hoặc có tham số mâu thuẫn trong 7 nhóm bao phủ đủ 9 tiêu chí ĐNL; không hỏi sâu chi tiết mã nguồn/bài làm) — được đưa vào prompt với mức ưu tiên cao nhất để không đoán sai `kien_thuc_tu_hoc`, `thai_do_ve_nha`... Route đồng thời ép chuẩn hóa `score` (1..5) ↔ `level` (`1–2: TB`, `3–4: Khá`, `5: Giỏi`).

### POST /personalize-clarification-questions — AI viết lại LỜI câu hỏi làm rõ cho từng em
- Gọi khi popup "Làm rõ thông tin" mở (`review-clarification-dialog.tsx` → action `personalizeClarificationQuestions`). Web gửi các câu đang hỏi (id, tiêu chí, câu/lý do mặc định, nhãn đáp án) + chip, ghi chú chấm bài, tên/mô tả sản phẩm, tóm tắt ≤ 6 buổi gần nhất — KHÔNG gửi tên học viên.
- AI CHỈ đổi `question` + `status_reason`. Câu nào được hỏi, đáp án, mức điểm vẫn do luật trong `web/src/lib/review-clarifications.ts`; `formatClarificationsForAi` dùng câu GỐC nên bản viết lại không ảnh hưởng đáp án gửi sang `/generate-final-presentation-review`.
- Route tự lùi về câu mặc định cho id bị thiếu/rỗng/quá dài (question > 300, reason > 400 ký tự), thêm '?' nếu thiếu. Web: cache theo chữ ký bộ câu (mở lại popup không gọi lại); lỗi → giữ câu mặc định, popup vẫn dùng được trong lúc chờ.

### `demo_rubric` trong `/generate-final-presentation-review` (thêm 2026-12-28)
`{area_name, kind: "criteria"|"hackathon", max_scores: {5 khóa tiêu chí}}` — thang Demo của khóa theo LMS (web tự dựng từ `demo-rubrics.ts`). Prompt in điểm tối đa từng tiêu chí theo thang này; route cắt từng tiêu chí về đúng mức tối đa, tổng < 6.0 thì nâng lên kiến thức 3.0 + demo 3.0 chia theo tỷ lệ thang. Thiếu field → thang CSI.

### POST /generate-student-summary — nhận xét TỔNG HỢP 1 học viên
Input: `{student_name, class_code, course_name, total_sessions?: int, parent_friendly?: bool, reviews: [{session_number, session_title, strengths[], improvements[], comment?, is_absent?, is_makeup_done?}]}`
— toàn bộ nhận xét & điểm danh các buổi đã ghi nhận của em đó trong lớp (kèm `total_sessions` để AI tự chọn cụm từ chỉ thời gian sắp tới khớp tiến độ lớp: `"Trong những buổi học còn lại,"` khi đang học giữa khóa vs `"Trong thời gian tới,"` khi đã hết khóa, cấm dùng cụm `"ở chặng học tới"`). Khi `parent_friendly=true`, áp `PARENT_FRIENDLY_SUMMARY_RULE` chuyển toàn bộ chi tiết chuyên môn/thuật toán/cú pháp code sang ngôn ngữ đời thường phản ánh tình hình học tập thực tế để phụ huynh không chuyên công nghệ dễ nắm bắt.
Output: `{qua_trinh_hoc, diem_manh, diem_yeu, dinh_huong, kho_khan}` — 5 mục,
mỗi mục 2-4 câu; UI cho phép chỉnh sửa trực tiếp, gọi AI viết lại từng mục, copy gửi riêng phụ huynh hoặc xuất báo cáo chuyên nghiệp ra `.docx` / `.pdf`.

### POST /refine-student-summary-section — AI viết lại / nâng cấp riêng 1 mục tổng hợp theo ý nháp GV
Input: `{section_key: "qua_trinh_hoc" | "diem_manh" | "diem_yeu" | "dinh_huong" | "kho_khan", draft_text, student_name?, class_code?, course_name?, parent_friendly?: bool, reviewed_sessions_count?: int, total_sessions?: int, current_summary?: dict}`
— nhận ý nháp ngắn gọn hoặc đoạn văn GV vừa sửa ở 1 mục cụ thể, bám sát 100% ý cốt lõi của GV, tự động chuẩn hóa đại từ (`bạn`/`bé`/`con`/tên riêng → `em`, giáo viên → `thầy`), áp `SUMMARY_SMOOTH_NARRATIVE_RULE` (+ `PARENT_FRIENDLY_SUMMARY_RULE` khi `parent_friendly=true`), đối chiếu `current_summary` để không lặp ý với 4 mục còn lại.
Output: `{refined_text}` — đoạn văn xuôi hoàn chỉnh 2-3 câu, điềm đạm, mạch lạc, không kèm tiêu đề mục.

### POST /suggest-session-content — gợi ý nội dung buổi học
Input: `{course_name, class_code, session_number, draft_text, prior_sessions: [{session_number, content}]}`
Output: `{bullets: [string]}` — GẠCH ĐẦU DÒNG (3-6 ý), web tự thêm `"- "` nên
model KHÔNG được tự thêm ký tự đầu dòng (chốt 2026-08-03).
`prior_sessions` = tối đa 5 buổi TRƯỚC gần nhất cùng lớp đã có nội dung, để AI
nối đúng tiến trình (không lặp kiến thức trừ khi ghi chú nói rõ là ôn tập).
`draft_text` có thể RỖNG (chốt 2026-08-28) hoặc mô tả dài/ngắn tùy ý (chốt 2026-10-13):
- **Có draft**: GV có thể gõ ngắn hoặc dán mô tả chi tiết, bài tập, dự án. AI chắt
  lọc và viết thành các gạch đầu dòng 1-2 câu giàu tính sư phạm theo tiến trình
  (Khởi động/Ôn tập -> Kiến thức trọng tâm -> Thực hành/Mini-project -> Mở rộng)
  theo dạng `[Hoạt động / Chủ đề / Dự án]: [Mô tả chi tiết việc học hoặc sản phẩm]`,
  tránh cộc lốc. Tuy nhiên PHẢI BẢO TOÀN KIẾN THỨC: TUYỆT ĐỐI KHÔNG tự thêm kiến
  thức/chủ đề mới ngoài ghi chú GV (vì nội dung này chảy vào nhận xét gửi PHỤ HUYNH).
- **Draft rỗng**: đây là ca DUY NHẤT được phép tự đề xuất chủ đề — dựa HOÀN
  TOÀN vào `prior_sessions` để đề xuất bài tiếp theo hợp lý. Web tự chặn gọi
  endpoint này khi draft rỗng LẪN không có `prior_sessions` nào (`suggestSessionContent`
  trong `lib/actions/sessions.ts`) — AI không có gì để dựa vào thì đừng gọi.
Không áp `TONE_RULE` — đây là mô tả giáo án cho GV, không phải nhận xét gửi
phụ huynh.

### POST /generate-product-comment — bình luận GV cho sản phẩm trên MindX LMS
Input: `{project_name, description, features[], course_name, prior_comments[]}`
Output: `{comment}` — 1 đoạn 3–5 câu, qua `polish_review_phrasing`. Gọi từ
`web/src/app/api/lms/student-product/route.ts` (`part: "comment"`) cho nút
"Điền sản phẩm" của extension. `prior_comments` chỉ là bối cảnh: prompt cấm nhắc
lại việc thiếu slide/link (nhận xét cũ có thể đã lỗi thời) và cấm nhận xét phần
thuyết trình.

### POST /suggest-features — gợi ý tính năng cho sản phẩm học viên
Input: `{project_name, description, existing_features[], course_code}`
Output: `{suggestions: [{name, description, difficulty: easy|medium|hard}]}` —
3–5 tính năng phù hợp trình độ khóa học (JSB = cơ bản, JSI = nâng cao...).

### POST /grade-submission — chấm bài 1 học sinh
Input:
```json
{
  "spec_file_path": "<path trong bucket assignment-specs>",
  "files": [{"name": "bai-lam.js", "mime_type": "text/javascript", "content_b64": "..."}],
  "course_name": "JavaScript Basic",
  "assignment_title": "Tính tổng hai số",
  "instructions": null
}
```
**Đề bài** tải từ Storage (thứ duy nhất được lưu). **Bài làm gửi INLINE base64**
— không qua Storage, không lưu ở đâu. Không có `student_name`.

Thêm `"mode": "practice" | "quiz" | "both"` (mặc định `practice`) — buổi 5/9
(lâu lâu 14) có cả lý thuyết trắc nghiệm lẫn thực hành.

Output:
```json
{
  "score": 85,
  "bullets": ["ý ngắn 1", "ý ngắn 2"],
  "quiz": {
    "tong_so": 3, "so_dung": 2,
    "cau_hoi": [
      {"cau": 1, "dung": true,  "em_chon": "C", "dap_an_dung": "C", "giai_thich": ""},
      {"cau": 2, "dung": false, "em_chon": "A", "dap_an_dung": "B", "giai_thich": "Xem lại phép nối chuỗi."}
    ]
  }
}
```
`score`/`bullets` là phần THỰC HÀNH (`score` null khi `mode=quiz`); `quiz` null
khi `mode=practice`. **Hai phần chấm tách bạch, KHÔNG quy ra một điểm gộp** —
user chốt 2026-07-31: đúng hết trắc nghiệm mà code sai thì điểm gộp che mất vấn đề.

⚠️ **`_keep_requested_parts()` xóa khối không thuộc `mode`** — schema buộc model
trả đủ 3 khóa (bỏ trống khóa hay làm hỏng JSON), nhưng CHẾ ĐỘ do giáo viên chọn
chứ không phải model đoán. Chấm "chỉ thực hành" mà lòi ra bảng trắc nghiệm bịa là
sai nghiêm trọng — GV sẽ gửi thẳng cho em. Hàm này cũng **đếm lại `so_dung` từ
danh sách câu** vì model đếm không phải lúc nào cũng khớp.

⚠️ **Đáp án trắc nghiệm IN SẴN TRONG ĐỀ BÀI** — prompt bắt model tìm bảng đáp án
đó và dùng chính nó, CẤM tự suy ra theo hiểu biết riêng (đề của giáo viên là chuẩn
duy nhất). Bài làm của em có thể nằm ở bất kỳ file nào: Word/text, **ảnh chụp bài
trên giấy**, hoặc lẫn trong thư mục code của phần thực hành. Không tìm thấy thì
trả `tong_so: 0`, `cau_hoi: []` — **thà báo không thấy còn hơn bịa**.

Lỗi: file đề không tồn tại → 404; thiếu `files` → 422; base64 hỏng → 400.

⚠️ **File bị DLP mã hóa**: máy công ty của user có phần mềm mã hóa file, trình
duyệt đọc ra bytes rác ("SECURE FILE : This file is encrypted") và upload lên.
Gemini trả 400 "Unable to process input image" rất khó hiểu. `storage.py` chặn
sớm bằng marker + magic bytes (PNG/JPEG/GIF/PDF) → 400 kèm hướng dẫn tiếng Việt;
`web/src/lib/file-check.ts` chặn thêm ở trình duyệt. Đừng gỡ 2 lớp này.

### POST /help-student — gợi ý cho học viên đang bí (KHÔNG chấm điểm)
Input: giống `/grade-submission` cộng `question`, nhưng **`files` được phép RỖNG**:
```json
{
  "spec_file_path": "<path trong bucket assignment-specs>",
  "files": [],
  "course_name": "JavaScript Basic",
  "assignment_title": "Tính tổng hai số",
  "instructions": null,
  "question": "Em chạy không ra kết quả ạ"
}
```
Output:
```json
{ "dang_o_dau": "", "can_sua": [], "cac_buoc": ["bước 1", "bước 2"] }
```

**Hai chế độ, quyết định bởi ĐẦU VÀO chứ không bởi model:**
- `files` rỗng = em chưa biết bắt đầu → chỉ trả `cac_buoc` (các bước làm bài).
- `files` có = em gửi bài dở → thêm `dang_o_dau` + `can_sua`.

⚠️ `_drop_diagnosis_without_code()` XÓA `dang_o_dau`/`can_sua` khi không có file,
**dù Gemini có trả về hay không**. Đo được 2026-07-31: prompt dặn trả rỗng nhưng
model vẫn viết "Em đang ở bước chuẩn bị và chưa biết bắt đầu". Câu đó vô nghĩa với
em, và web dựa vào `dang_o_dau` rỗng để đặt tiêu đề "CÁC BƯỚC LÀM BÀI" thay vì
"LÀM GÌ TIẾP". Đừng gỡ hàm này để "tin prompt hơn".

**Ảnh chụp màn hình chạy được**: dùng `InlineFile` (base64) như chấm bài, nên
`bytes_to_part` gửi ảnh code / ảnh giao diện dạng nhị phân cho Gemini. Đây là lý
do KHÔNG dùng đường chữ của `/review-project`.

Lỗi: giống `/grade-submission`, trừ việc thiếu `files` KHÔNG phải lỗi.

## Nguyên tắc prompt

- Luôn chỉ định: vai ("giáo viên dạy lập trình cho học sinh"), ngôn ngữ output
  (tiếng Việt), độ dài, và JSON schema.
- **`STUDENT_HELP_RULE` — luật cho prompt DUY NHẤT mà HỌC VIÊN đọc**
  (`/help-student`). Mọi prompt khác viết cho giáo viên hoặc phụ huynh đọc. Luật
  này ghì ĐỘ KHÓ của kiến thức xuống (từ ngữ đơn giản, cấm kỹ thuật nâng cao,
  thuật ngữ bắt buộc thì giải thích ngay), cấm giải hộ cả bài, và chỉ cho phép
  đoạn code minh họa **tối đa 2-3 dòng** để chỉ cú pháp — user chốt 2026-07-31.
  KHÔNG áp `TONE_RULE` ở đây và ngược lại: hai luật giải quyết hai vấn đề khác
  nhau (độ khó vs độ khoa trương), trộn vào nhau là hiểu sai cả hai.
- Xưng hô với học viên: "em" hoặc gọi tên — KHÔNG BAO GIỜ dùng "con" (đã ghi
  trong SYSTEM_ROLE).
- **Giọng điệu nhận xét đúng mực** (`TONE_RULE`, áp cho `/generate-review`,
  `/generate-zalo-summary`, `/generate-student-summary`): cấm từ đại ngôn
  ("tuyệt vời", "xuất sắc", "hoàn hảo", "đỉnh", "siêu", "thiên tài", "phi
  thường"); dùng thang vừa phải ("tốt", "khá", "ổn", "chưa tốt", "cần cố gắng
  thêm"). Khen phải kèm căn cứ cụ thể. KHÔNG áp cho `/grade-submission` và
  `/suggest-features` — không phải prompt nhận xét hành vi/thái độ học viên.
- **`/generate-zalo-summary` — `{tom_tat}` CHỈ chứa danh sách kiến thức**
  (chốt lại LẦN 3 cùng ngày 2026-07-18 — xem lịch sử ở dưới, đừng lặp lại 2
  lần sai trước):
  1. `{tom_tat}`: liệt kê kiến thức, **MỖI Ý XUỐNG DÒNG RIÊNG**, KHÔNG ký tự
     đầu dòng nào ('-', '•', số thứ tự), KHÔNG tự thêm tiêu đề ("Kiến thức đã
     học" hay tương tự — GV tự đặt trong `template_text`), và **KHÔNG kèm bất
     kỳ câu nhận xét/đánh giá nào** — chỉ thuần danh sách.
  2. Đoạn nhận xét chung (văn xuôi liền mạch, không xuống dòng, không bullet)
     về tình hình học tập/thái độ **KHÔNG ép vào `{tom_tat}`** — prompt chỉ
     dặn Gemini tự đọc `template_text`, tìm placeholder có câu dẫn kiểu "đánh
     giá/nhận xét/tình hình học tập" đứng trước, rồi điền đúng chỗ đó. KHÔNG
     hardcode tên biến cụ thể (VD `{loi_nhan}`) trong prompt — mẫu tin của mỗi
     GV có thể đặt tên khác nhau, chỉ ngữ cảnh câu chữ mới đáng tin.
  ⚠️ **Lịch sử 3 lần sửa cùng ngày — đừng lặp lại 2 lần đầu**:
  (1) Đợt 14 thử "toàn văn xuôi, không liệt kê gì" → user không thích, muốn
  phần kiến thức tách bạch dạng liệt kê.
  (2) Đợt 15 sửa thành 2-phần-trong-`{tom_tat}` (liệt kê + văn xuôi cùng chỗ)
  → user báo tiêu đề lặp với mẫu tin họ tự soạn; lúc sửa phát hiện thêm bản
  production còn THIẾU HẲN phần văn xuôi so với commit gốc dù `git log` không
  ghi nhận commit nào xóa nó (nghi 1 lần merge phức tạp, không xác định được
  chính xác — bài học: khi file KHÔNG khớp SESSION_NOTES mô tả, tin vào ĐANG
  ĐỌC THẤY TRÊN ĐĨA, đối chiếu `git show <commit> -- <file>`, đừng cho là đọc
  nhầm rồi bỏ qua) → khôi phục lại 2-phần-trong-`{tom_tat}`.
  (3) NGAY SAU ĐÓ user chỉ ra: mẫu tin thật của họ có mục "Đánh giá chung quá
  trình học tập" RIÊNG, gắn với placeholder KHÁC (`{loi_nhan}`) — 2-phần-trong-
  `{tom_tat}` khiến văn xuôi bị lặp lần nữa với mục đó. → tách hẳn: `{tom_tat}`
  chỉ liệt kê, văn xuôi đi vào placeholder khác theo ngữ cảnh (bản hiện hành).
  (4) User tự tay xóa thêm câu ví dụ few-shot cho đoạn NHẬN XÉT CHUNG ("Ví dụ:
  'Nhìn chung cả lớp học tập khá tốt...'") — câu đó KHÔNG có ghi chú "chỉ minh
  họa, không phải thật" (khác ví dụ liệt kê kiến thức phía trên), nên có rủi
  ro Gemini bắt chước gần giống câu mẫu thay vì tự tổng hợp (2 lần test trước
  đều ra câu khá giống mẫu). Instruction mô tả định dạng vẫn đủ rõ mà không
  cần ví dụ — nếu thêm lại ví dụ few-shot cho đoạn văn xuôi này, NHỚ kèm dòng
  "chỉ minh họa, không phải nội dung thật" như ví dụ liệt kê.
  ⚠️ Khác với `/grade-submission` (nơi UI CHỦ ĐỘNG muốn bullet, chỉ cấm Gemini
  tự thêm ký tự đầu dòng vì UI đã tự thêm) — các chỗ "cấm ký tự đầu dòng" trong
  file này có mục đích khác nhau (bullet UI tự vẽ / liệt kê không dấu), đọc kỹ
  context trước khi sửa.
- Tin Zalo gửi phụ huynh: nhận xét CHUNG cả lớp, không nêu tên/định danh học
  viên nào (nhận xét cá nhân dùng /generate-student-summary gửi riêng).
- Chấm điểm: yêu cầu Gemini đọc đề trước, liệt kê yêu cầu, rồi đối chiếu code;
  điểm khắt khe (thang 100) nhưng nhận xét khích lệ, phù hợp học viên nhỏ tuổi.
  Nhận xét NGẮN GỌN dạng gạch đầu dòng, không lời chào, không nhắc tên.
- Không đưa dữ liệu cá nhân vào prompt.
