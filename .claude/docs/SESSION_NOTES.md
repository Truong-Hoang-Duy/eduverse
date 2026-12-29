# SESSION_NOTES.md — Sổ tay bàn giao giữa các phiên làm việc
> File này là "bộ nhớ chung". Claude đọc file này ĐẦU MỖI PHIÊN và cập nhật CUỐI
> MỖI PHIÊN (hoặc khi user gõ /handoff). Giữ tối đa ~150 dòng: phiên cũ hơn 2 tuần
> thì xóa hoặc chuyển vào docs/archive/.
---
## 📝 Điền Sản Phẩm Buổi 5, 9 Từ Tab Submission (2026-12-29, bởi: Claude — nhánh `feature/lms-checkpoint-product`, extension `v1.6.0`, 0 migration)
- **Luồng:** popup "Sản phẩm của học sinh" ở buổi 5/9 → `content-lms-product.js` hỏi `lms-page-reader.js` (`READ_CHECKPOINT_SUBMISSION`) → truy vấn CHỈ ĐỌC `findStudentSubmissionByClass` bằng Apollo Client của chính LMS → điền tiêu đề, tệp nộp, điểm + note. Không qua CodeLuma/ai-service. Buổi khác vẫn dùng luồng sản phẩm cuối khóa.
- **Chọn bài:** lesson `type = CHECKPOINT`, buổi 5 → CP1, buổi 9 → CP2 (theo tên, KHÔNG theo `displayOrder`: CP1 có order 8).
- **Bình luận** mở đầu bằng "Thực hành: x/100" và "Trắc nghiệm: y/z" vì `parseCheckpointScoresFromText` đọc hai dòng này để điền phiếu buổi 5/9.
- **Tệp:** ô "Tài liệu đính kèm" không nhận `.txt` → gắn link `asset.api2.mindx.edu.vn` (link mở được không cần đăng nhập).
- **Thumbnail:** `icons/mindx-og-logo.png` (bản sao của `mindx_og_logo.png` user đưa).

---
## 📝 Tin Zalo Buổi Thuyết Trình Tự Nhiên Hơn (2026-12-29, bởi: Claude — nhánh `feature/natural-zalo-report`, 0 migration, 0 dep mới)
- **Yêu cầu user:** gửi bản tự viết lại của tin buổi 14, thấy tự nhiên hơn. Khung 4 nhịp cũ nhét điểm yếu giữa đoạn rồi "Nhờ vậy, ..." nên gượng.
- **Đã làm:** `narrative_style` + `final_presentation` dùng `_build_zalo_presentation_instruction` (mẫu: `ZALO_PRESENTATION_STYLE_EXAMPLE`), trả thêm `gop_y`; web ghép bằng `fillZaloTemplate`, placeholder mới `{gop_y}`; XÓA nút "⚡ Thêm bộ mẫu theo hình thức buổi học" cùng `seedDefaultTemplate` (user yêu cầu) — GV tự tạo mẫu. Buổi thường/SPCK/kiểm tra giữ nguyên.
- **Chưa nghiệm thu:** câu văn do AI thật viết. ai-service production (Render) không phản hồi `/health` từ trước lần deploy này.
- **Mẫu tin của user trong DB (user yêu cầu):** đổi tên "Thông báo buổi học" → "Buổi học hàng tuần", "SPCK" → "Làm sản phẩm cuối khóa", thay câu chốt (user không thích "vào xem thêm"); mẫu "Demo day" dùng `{gop_y}` tạo sau khi web deploy xong.

---
## 📝 Nút "Điền Sản Phẩm" Trên LMS (2026-12-29, bởi: Claude — nhánh `feature/lms-product-fill`, 0 migration, 0 dep mới, extension `v1.5.0`)
- **Luồng:** popup "Sản phẩm của học sinh" trên LMS → `content-lms-product.js` → `background.js` → tab CodeLuma đang đăng nhập → `POST /api/lms/student-product` (`part: product | comment`, chỉ đọc, qua RLS) → điền tiêu đề, ảnh, link, bình luận AI (`/generate-product-comment`). KHÔNG tự Save, không điền đè sản phẩm đã lưu, trùng tên/nhiều lớp khớp thì từ chối.
- **DOM LMS:** mọi sản phẩm của 1 em nằm CHUNG một `<form>`, id ô bị lặp (`#title`, `#comment`...) → phải truy vấn trong từng thẻ. Sản phẩm đã lưu nhận ra bằng mốc `dd/mm/yyyy hh:mm` ở đầu thẻ.
- **Ảnh:** link do học viên nhập nên tải bằng `fetchProductImage` (`credentials: "omit"`), KHÔNG dùng `fetchUrlIntoBase64` (gửi kèm cookie GV).
- **Đã thử trên LMS thật:** các hàm điền chạy trên form chưa lưu với dữ liệu giả. **Chưa thử:** cả chuỗi qua extension thật, và chất lượng bình luận AI thật. Cần deploy web + ai-service, rồi Reload extension.
- Đã điền tay + Save sản phẩm em Nguyễn Trung Khánh (BH-CSA06) lên LMS theo yêu cầu user.

---
## 📝 Điền Demo Score Sang LMS + Thang Demo Theo Khóa (2026-12-28, bởi: Claude — nhánh `fix/lms-demo-score-fill`)
- **Sự cố:** extension không điền ô Demo Score (user tưởng do dấu phẩy — KHÔNG phải: dấu phẩy chỉ là hiển thị `type=number` theo locale vi). Kiểm tra trên LMS thật (BH-CSA06 buổi 14, chỉ đọc): `closest("div").parentElement` chỉ tới lớp bọc MUI → nhãn rỗng → bỏ qua cả 5 ô. Sửa `findDemoRowForInput`.
- **Thang theo khóa:** đọc `courseProcess.finalSession.demoScore` của 28 khóa trên LMS → `web/src/lib/demo-rubrics.ts`; card, chia đều điểm, copy text, ai-service (`demo_rubric`) dùng thang khóa. Xem DECISIONS.md.
- **Chưa nghiệm thu:** điền thật trên LMS sau khi Reload extension (chưa thử bấm "Điền từ CodeLuma"); ô "Điểm Hackathon" của CSB/PTB chưa thấy DOM thật (chưa có phiếu buổi 14 đang mở của lớp Hackathon).
- **Kiểm thử:** web 738/738, ai-service 192/192, lint + typecheck sạch.

---
## 📝 Bỏ Giới Hạn 50MB Tệp Đính Kèm (2026-12-28, bởi: Claude — nhánh `fix/unlimited-attachment-size`)
- **Yêu cầu user:** "không giới hạn, cho upload thoải mái". Bỏ `ATTACHMENT_MAX_BYTES` (client `FileDropZone` `maxBytes` thành tùy chọn + server `prepareAttachmentUploads`); hint đổi "không giới hạn dung lượng"; lỗi 413 từ Storage → hướng dẫn nâng limit ở Supabase Dashboard hoặc nén .zip. Xem DECISIONS.md.
- **Còn phải làm (user, ngoài code):** Supabase Dashboard → Storage → Settings → "Upload file size limit" — gói Free kẹt 50MB, cần Pro để nâng; chưa nâng thì file > 50MB vẫn lỗi lúc upload.
- **e2e đổi hành vi có chủ đích:** ca "reject > 50MB" → "hand out a path for > 50MB".
- **Upload TUS chia nhỏ + tiến độ** (`web/src/lib/tus-upload.ts`, test `tus-upload.test.ts`): thay `storage.upload()` trong `view-spec-dialog.tsx`; `FileDropZone` hiện MB đã gửi / tổng, tốc độ, thời gian còn lại, nút "Dừng tải". e2e `attachment-upload` chuyển sang TUS; ca > 4MB có timeout riêng 10 phút (máy dev upload ~30KB/s, request dài bị rớt).
- **Chưa nghiệm thu trên trình duyệt:** e2e chỉ kiểm được đường fetch (Node). Đường XHR trong trình duyệt (tiến độ giữa phần, CORS đọc header `Upload-Offset`/`Location`) cần GV thử thật.

---
## 📝 Nhận Xét ĐNL Bỏ Lối Dẫn Nguồn "Theo xác nhận của thầy" (2026-12-28, bởi: Claude — nhánh `fix/natural-dnl-comment-voice`, chỉ sửa prompt)
- **Sự cố:** 9 tiêu chí ĐNL viết "Theo xác nhận của thầy, em chưa làm BTVN...", "Thầy ghi nhận em chủ động..." — model chép nguồn (khối câu trả lời làm rõ "XÁC NHẬN CỦA GIÁO VIÊN") vào lời văn.
- **Đã làm:** `NATURAL_VIETNAMESE_STYLE_RULE` thêm mục 5 "KHÔNG NÊU NGUỒN THÔNG TIN" (cấm 'Theo xác nhận/ghi chú/quan sát...', 'Thầy ghi nhận/xác nhận em...', 'thầy' ≤ 1 lần/đoạn, không mở đoạn); bỏ mẫu 'Qua bài làm, thầy thấy em'; khối clarifications + hướng dẫn `kien_thuc_tu_hoc`/`thai_do_ve_nha` nói rõ mở câu bằng 'Em...'.
- **Lưới an toàn:** `strip_source_citations` (`ai-service/app/routes/reviews.py`) chạy trong `polish_review_phrasing` → áp cho mọi output nhận xét: bỏ 'Theo xác nhận/ghi chú/quan sát (của thầy),', 'Thầy/Giáo viên ghi nhận/xác nhận (rằng) em' (đầu câu hoặc sau dấu phẩy), và cụm chen ', theo xác nhận của thầy,'; viết hoa lại đầu câu. Giữ nguyên 'Thầy khuyến khích em', 'Thầy ghi nhận sự cố gắng của em'.
- **Câu hỏi làm rõ cá nhân hóa bằng AI:** trước đây popup dùng 7 câu viết sẵn (luật regex chọn câu nào hỏi). Nay thêm `POST /personalize-clarification-questions` + action `personalizeClarificationQuestions` + helper thuần trong `review-clarifications.ts`; popup gọi khi mở, AI chỉ viết lại lời câu hỏi/lý do (đáp án + điểm giữ nguyên). Xem AI-SERVICE.md.
- **Chưa nghiệm thu với Gemini thật:** gọi thử ở máy local lỗi 404 vì `gemini_model` mặc định `gemini-flash-latest` không tồn tại (lỗi cấu hình sẵn có, mọi lệnh AI local đều dính nếu `.env` không đặt `GEMINI_MODEL`).
- **Kiểm thử (sau cả 3 phần):** pytest 190/190, web `pnpm test` 717/717, lint + typecheck sạch.
- **Kiểm thử (phần 1–2):** pytest 186/186 (thêm assert trong `test_teacher_clarifications_and_dnl_level_normalization` + 2 test stripper trong `test_pedagogical_review.py`). Chưa nghiệm thu bằng Gemini thật — cần tạo lại 1 phiếu đánh giá để xem.
---
## 📝 Tệp Đính Kèm Lớn: Upload Thẳng Lên Storage + Xem Trước Phần Đầu (2026-12-28, bởi: Claude — nhánh `fix/large-attachment-upload`, 0 migration, 0 dep mới)
- **Sự cố:** 👁 → Tệp đính kèm → tải `train_data.csv` (100MB) → cả trang "Application error". Nguyên nhân: file đi qua Server Action, Vercel chặn body > 4.5MB, lỗi không bắt → sập. Quyết định chi tiết ở DECISIONS.md.
- **Đã làm:** `prepareAttachmentUploads` / `finalizeAttachmentUploads` / `discardAttachmentUploads` (thay `attachAssignmentFiles`); dialog upload thẳng bằng `createClient()` trình duyệt + báo tiến độ; `readSpecHead` (Range) cho xem trước ở `grading.ts` + `checkpoint-data.ts` (kèm `totalBytes` → banner "chỉ phần đầu"); link tải công khai > 4MB redirect link ký không tải trọn file; form tạo đề chặn tổng > 4MB; thay file đề chính bắt lỗi thay vì sập; ai-service `download_attachment_as_part` đọc 256KB đầu.
- **Kiểm thử:** web lint/typecheck 0, `pnpm test` **712/712**; ai-service pytest **184/184**; e2e mới `attachment-upload.e2e.ts` **12/12** (Supabase thật), `quiz-answer-key` 6/6, `checkpoint` + `assignments-storage` 21/22 — ca hỏng `should let only the comment's author delete it` **hỏng sẵn trên code gốc** (đã chạy lại trên bản stash), chưa điều tra.
- **Phát hiện:** DB thật CHƯA có cột `assignments.attachment_file_paths` (migration `20261022220000_assignment_attachment_files.sql` chưa áp) → app chạy bằng marker trong `instructions`. Code mới xử lý cả hai.
- **Việc tiếp:** deploy khi user bảo; GV nén `train_data.csv` thành .zip (≤ 50MB) rồi tải lên lại.

## 📝 Chấm Checkpoint: Lưu Đáp Án Trắc Nghiệm Ở Đề, AI Tự Giải Khi Thiếu, Tự Tick Phần Chấm Theo Loại Đề (2026-12-28, bởi: Claude — nhánh `feature/checkpoint-quiz-grading`, CHƯA commit, migration MỚI `20261228010000_assignments_quiz_answer_key.sql` ĐÃ áp DB (user chạy 2026-12-28), đáp án 6 đề Checkpoint ĐÃ ghi, extension `v1.4.5`, 0 dep mới)
- **Soát 35 đề thật (Storage):** homework CSA (7, 1 đề/nhiều ý nhỏ), PTB (11, phần lớn CÂU 1 + CÂU 2 → LMS tách ô nộp), Checkpoint CSA/CSI/PTB B5/B9 (6: 10 câu TRẮC NGHIỆM + 1 đề THỰC HÀNH, heading đỏ in hoa); **11 đề CSB là file giữ chỗ 785 byte** (cần upload đề thật). **Không đề nào in đáp án trắc nghiệm** (đã soi định dạng chữ) → prompt cũ "đáp án in sẵn trong đề" sai.
- **Đã làm:** cột `assignments.quiz_answer_key` (RLS GV-only, KHÔNG để trong `instructions` vì trang công khai hiện `instructions`) + ô "Đáp án trắc nghiệm" ở form tạo/sửa đề Checkpoint (`quiz-answer-key.ts` chuẩn hóa `1B 2A`); `gradeFiles` gửi `quiz_answer_key`; prompt: dùng đáp án GV, thiếu thì AI tự giải (không nhãn cảnh báo), tìm bài trắc nghiệm trong comment/markdown file code → Word/text → ảnh; schema `practice_found`/`quiz_found` → chấm cả hai mà thiếu phần nào thì để trống (`practice_missing`/`quiz_missing`) thay vì 0; mặc định tick theo tên đề (`defaultGradingParts`, extension `isCheckpointHwTitle`), Checkpoint khóa "Cả đề".
- **Đáp án 6 đề Checkpoint do Claude giải** — script ghi sẵn (chạy sau khi áp migration): `node --env-file=.env.local <scratchpad>/write-keys.mjs write`. Câu cần GV soát: CSA B5 câu 7 (A/D đều chạy được), CSI B9 câu 1, PTB B5 câu 7, PTB B9 câu 4 (code thiếu dấu `:` → chọn D "lỗi").
- **Kiểm thử:** ai-service pytest **177/177**; web lint 0, typecheck 0, `pnpm test` **690/690** (61 files); `node --check` extension OK. Test `test_quiz_prompt_points_at_the_answer_key_inside_the_spec` được VIẾT LẠI theo luật mới (user chốt AI tự giải).
- **E2E:** `e2e/quiz-answer-key.e2e.ts` **6/6 PASS** trên Supabase thật (lưu dạng chuẩn, từ chối đáp án hỏng, giữ nguyên khi form không gửi, HV lớp + GV khóa khác không đọc được, trang công khai không chứa đáp án).
- **Fix kèm — file nộp LMS không có đuôi:** LMS đôi khi lưu bài nộp dưới tên UUID trần (`1f0a3dbf-...`) → web không nhận ra `.zip` (không giải nén), AI nhận bytes thô → chấm hỏng. `withSniffedExtension` (`lib/file-check.ts`) đoán đuôi theo magic bytes (ZIP/docx qua `word/document.xml`, PDF, ảnh, ipynb, text; cuối cùng theo Content-Type), dùng ở `api/lms/grade-homework/route.ts` + `lms-homework-queue-panel.tsx`. Chỉ sửa web, extension không đổi. Kèm khai tiền tố `qk.` vào `test-user-prefixes.json` (thiếu từ bộ e2e mới). `pnpm test` **699/699**.
- **Việc tiếp:** commit/merge → Reload extension v1.4.5 → GV soát 4 câu đáng bàn.

Cập nhật bởi: Claude

---
## 💾 Lưu Bảng Đánh Giá Năng Lực (9 ĐNL + Điểm Demo + Thư MindX) Vào DB (2026-12-28, bởi: Claude — nhánh `fix/persist-final-evaluation`, CHƯA commit/merge, migration MỚI `20261228000000_student_reviews_final_evaluation.sql` ĐÃ áp lên DB (user chạy 2026-12-28), 0 dep mới)
- **Triệu chứng user báo:** AI tổng kết Buổi 14 điền đủ bảng ĐNL, nhưng mở lại popup thấy bảng mặc định (Tổng 7.0, Demo 3.5, Kiến thức 3.5, 0/9 nhận xét).
- **Gốc:** bảng ĐNL CHỈ nằm ở localStorage `eduverse_rubric_<session>_<student>` — không có cột DB, `saveReview` không đọc. Đổi trình duyệt/máy/địa chỉ (localhost ↔ production) hay xóa dữ liệu trình duyệt là mất; editor dựng `createDefaultFinalEvaluation()`.
- **Đã sửa:**
  1. Cột `student_reviews.final_evaluation jsonb` + `database.types.ts`; module thuần `web/src/lib/final-evaluation-storage.ts` (`parseFinalEvaluation` chuẩn hóa/kẹp điểm, `readFinalEvaluationFormValue` keep/clear/set/invalid, `isSameFinalEvaluation`).
  2. `saveReview` + `saveSubstituteStudentReview` ghi field `final_evaluation` (vắng trong form = giữ nguyên; vắng mặt = null; DB chưa có cột → lưu phần còn lại, bỏ qua bảng). `buildReviewSaveFormData` + "✨ Nhận xét lại tất cả" gửi kèm bảng AI vừa sinh.
  3. `page.tsx` đọc `final_evaluation` bằng truy vấn RIÊNG (thiếu cột không kéo đổ trang); `ReviewEditor` ưu tiên bản DB, đồng bộ xuống localStorage, hidden input gửi kèm form; badge `✓ Đã lưu` / `● Chưa lưu` + footer popup nói rõ cần bấm Lưu nhận xét. Gửi LMS cả lớp lùi về bản DB khi không có nháp.
- **Kiểm thử:** `web/` lint 0, typecheck 0, `pnpm test` **678/678 PASS** (60 files); e2e `reviews.e2e.ts -t saveReview` **11/11 PASS** trên Supabase thật (4 ca mới: lưu bảng, giữ nguyên khi form không gửi, từ chối JSON hỏng, vắng mặt thì xóa).
- **Việc tiếp:** kiểm tay Buổi 14: AI tạo → Lưu nhận xét → mở trên trình duyệt khác thấy đủ 9 nhận xét; commit + merge theo GIT-WORKFLOW-RULES.

Cập nhật bởi: Claude

---
## 🎯 Thẻ Hỏi Làm Rõ Sư Phạm Kiểu Claude Khi Thiếu Hoặc Mâu Thuẫn Tham Số (0ms, 9 Tiêu Chí ĐNL) & Fix Lệch Nhãn `TB` Khi Điểm `3` (2026-12-27, bởi: Gemini — nhánh `feature/pre-review-clarifying-questions`, đã merge `develop` → `main` deploy production, 0 migration DB, 0 dep mới)
- **Vấn đề & nguyên tắc UX user chốt:**
  1. Do bảng chip quan sát Buổi 5, 9, 14 thường khuyết một số thông tin nề nếp/kỹ năng (như *Tự học ngoài giờ*, *BTVN*, *Phát biểu trên lớp*...), AI dễ suy diễn mặc định mâu thuẫn ngay trong 1 đoạn (*"hiện chưa có nhiều ghi nhận về việc đọc tài liệu hoặc tự mở rộng kiến thức chuyên môn. Dù vậy, em đã chọn cách tự xây dựng trang web để giới thiệu dự án..."*).
  2. **KHÔNG hỏi sâu vào chi tiết kỹ thuật/bài làm của học sinh** (đã gỡ bỏ hoàn toàn nút `AI hỏi sâu thêm theo đề tài` & endpoint `/generate-clarifying-questions` tránh hỏi kiểu tên cột dữ liệu hay thuật toán). Chỉ hỏi các **câu hỏi sư phạm tổng quát về kỹ năng, thói quen làm bài, phát biểu, thái độ...** và **CHỈ hiển thị câu hỏi khi thông tin đó chưa được truyền tham số vào (`missing`) hoặc các tham số truyền vào bị mâu thuẫn (`conflict`)**.
  3. Điểm số đang sáng ở mức **`3`** nhưng badge bên cạnh lại hiện **`TB`** màu cam thay vì **`Khá`** (`1–2: TB`, `3–4: Khá`, `5: Giỏi`), và `DialogFooter` trong `DialogContent` `p-0` cần khử margin âm `-mx-4 -mb-4` để nút không sát mép dưới.
- **Đã triển khai:**
  1. **Bộ phát hiện Thiếu tham số (`missing`) & Mâu thuẫn tham số (`conflict`) tức thì `0ms` trên 7 nhóm kỹ năng/nề nếp bao phủ trọn 9 tiêu chí ĐNL (`web/src/lib/review-clarifications.ts`, `review-clarifications.test.ts`):** phân tích tức thì các chip đã tích, ô ghi chú bài làm/sản phẩm, kết quả kiểm tra SPCK (`auditSpckProject`) và lịch sử buổi trước trên 7 chiều (`self_learning` → ĐNL 02, `homework_habit` → ĐNL 08, `communication` → ĐNL 03, `problem_solving` → ĐNL 05 & 07, `computer_and_code` → ĐNL 01 & 04, `creativity` → ĐNL 06, `class_attitude` → ĐNL 09). Các chiều đã truyền rõ ràng và nhất quán (`clear`) được **ẩn hoàn toàn**; nếu cả 7 chiều đều `clear`, bấm nút AI sẽ chạy thẳng tạo đánh giá không bật popup thừa.
  2. **Popup hỏi nhanh kiểu Claude gọn sạch (`review-clarification-dialog.tsx`, `review-editor.tsx`, `review-list.tsx`):** tách rõ nhóm **`⚠️ Tham số đang mâu thuẫn`** (viền đỏ nhạt + nêu rõ cặp tín hiệu trái ngược + `Đề xuất dung hòa`) lên đầu và nhóm **`📋 Thông tin chưa truyền vào`** bên dưới (kèm gợi ý `Đề xuất` thông minh từ web slide / lịch sử buổi trước nếu có, cho phép bấm lại để bỏ chọn, gõ mục `✏️ Khác...`, hoặc `Bỏ qua & Tạo ngay`), sửa căn lề `DialogFooter` thoáng đẹp (`m-0 mx-0 mb-0 px-4 py-3.5 sm:px-5`), và lưu câu trả lời theo học viên (`eduverse_clarifications_*`, tự bỏ qua nếu sau đó GV tích bổ sung chip làm mục đó trở thành `clear`).
  3. **Ưu tiên xác nhận của giáo viên & chuẩn hóa điểm/nhãn ĐNL (`ai-service/app/schemas.py`, `prompts.py`, `routes/reviews.py`, `presentation-evaluation-card.tsx`, `test_final_presentation_review.py`):** truyền `teacher_clarifications` vào `/generate-final-presentation-review` làm nguồn sự thật ưu tiên cao nhất, cấm viết câu tự mâu thuẫn ở `kien_thuc_tu_hoc` khi học viên tự dựng website thuyết trình/web demo, và chuẩn hóa cứng `score` (1..5) ↔ `level` (`1–2: TB`, `3–4: Khá`, `5: Giỏi`) ở cả backend lẫn `PresentationEvaluationCard`.
- **Kiểm thử:** `ai-service/` pytest **171/171 PASS**; `web/` `pnpm lint` 0 lỗi, `pnpm typecheck` 0 lỗi, `pnpm test` **666/666 PASS** (59 files).

Cập nhật bởi: Gemini

---
## 🧩 Gộp Chung Ô "Mô Tả Bài Làm / Chấm Bài AI" & "Ghi Chú Riêng Về Em" Thành 1 Ô Duy Nhất Cho Buổi 5, 9, 14 (2026-12-27, bởi: Gemini — nhánh `refactor/merge-final-eval-notes`, đã merge `develop` → `main` deploy production, 0 migration DB mới, 0 dep mới)
- **Yêu cầu thực tế từ user:** ở Buổi 14 (Thuyết trình Demo Day) cũng như Buổi 5, 9 (Bài kiểm tra), có 2 ô textarea nằm sát nhau (*"Mô tả bài làm / Kết quả từ mục Chấm bài AI..."* và *"Ghi chú riêng về em (khi ô tích chưa có)"*) cùng phục vụ gửi ngữ cảnh cho AI nên bị trùng vai trò và tốn diện tích; user đồng ý gộp thành **1 ô duy nhất** cho cả Buổi 5, 9 và 14 (như vậy suốt toàn bộ 14 buổi học, mỗi học viên luôn chỉ có đúng 1 ô ghi chú tự do).
- **Đã triển khai (`review-drafts.ts`, `review-editor.tsx`, `batch-review.ts`, `review-list.tsx`, `ai-service/app/prompts.py`, cùng bộ unit test):**
  1. **Gộp gọn giao diện & bảo toàn 100% dữ liệu cũ (`mergeFinalEvaluationNote` trong `review-drafts.ts` + `review-editor.tsx`):**
     - Khi `hasFinalEvaluation === true` (Buổi 5, 9, 14): ẩn hẳn khung *"📝 Ghi chú riêng về em"* bên dưới, chỉ giữ **1 ô duy nhất** bên trong khung Đánh giá năng lực (`Mô tả bài làm / Ghi chú riêng về sản phẩm & phần thuyết trình của em` ở Buổi 14; `Mô tả bài làm / Kết quả từ mục Chấm bài AI & ghi chú riêng về em` ở Buổi 5, 9). Buổi thường và buổi SPCK (1–4, 6–8, 10–13) giữ nguyên 100% ô *"Ghi chú riêng về em"*.
     - Tự động nối gộp không trùng lặp dữ liệu từ `student_note` cũ (cả trong DB lẫn nháp `localStorage`) vào ô `gradingSummary` cho những học viên đã lưu ở cả 2 ô trước đây (không mất chữ nào); khi bấm **`💾 Lưu nhận xét`** hoặc **`✨ Nhận xét lại tất cả`** sẽ hợp nhất gọn vào `grading_summary` và dọn sạch `student_note` dư; khi bấm **`✕ Xóa nội dung`** xóa sạch cả 2 khóa `localStorage`.
  2. **Tương thích trọn vẹn với bóc điểm LMS & Prompt AI (`lms-bridge.test.ts`, `ai-service/app/prompts.py`):**
     - Kiểm chứng `parseCheckpointScoresFromText` vẫn trích xuất chính xác `Practice score` (thang 5) và 10 câu Trắc nghiệm ngay cả khi giáo viên gõ chung ghi chú tự do (VD *"Chưa làm BTVN (0/4 bài), vào lớp muộn"*) trong cùng 1 ô với kết quả dán từ Chấm bài AI.
     - Cập nhật `build_final_presentation_review_prompt` (cả nhánh `is_exam` Buổi 5/9 lẫn nhánh Demo Day Buổi 14) để AI đồng thời chuyển hóa kết quả bài làm/sản phẩm theo `EXAM_ABSTRACTION_RULE` / `SPCK_PLAIN_LANGUAGE_RULE` và phản ánh trung thực các ghi chú riêng về thái độ, BTVN (`HOMEWORK_PEDAGOGY_RULE`), web slide hay phong thái thuyết trình vào nhận xét + 9 tiêu chí ĐNL + Thư từ MindX.
- **Kiểm thử:** `ai-service/` pytest **170/170 PASS**; `web/` `pnpm lint` 0 lỗi, `pnpm typecheck` 0 lỗi, `pnpm test` **661/661 PASS** (58 files).

Cập nhật bởi: Gemini

---
## 💾 Fix Mất Ô "Mô Tả Bài Làm / Ghi Chú Sản Phẩm" Sau Khi Bấm Lưu Nhận Xét & Khai Thác Đầy Đủ Ghi Chú Website Demo Ở Buổi 14 (2026-12-27, bởi: Gemini — nhánh `fix/persist-grading-summary`, đã merge `develop` → `main` deploy production, migration tùy chọn `20261227000000_student_reviews_grading_summary.sql` kèm fallback 0-downtime, 0 dep mới)
- **Triệu chứng thực tế user báo (`Nguyễn Hoàng Nhân` — `Lớp CSA06`, `Buổi 14: Thuyết trình sản phẩm cuối khóa & Tổng kết`, đề tài `Dự đoán giá thẻ Pokémon`):** giáo viên nhập nội dung `"Có website demo về định giá cho thẻ pokemon (tên pokemon, bộ phát hành, độ hiếm, phiên bản, ngôn ngữ, hệ, điểm thẩm định PSA Grade, năm phát hành, chỉ số HP)."` vào ô **`📋 Mô tả bài làm / Kết quả từ mục Chấm bài AI hoặc ghi chú sản phẩm`** rồi bấm **`💾 Lưu nhận xét`**, nhưng sau khi lưu/mở lại thì nội dung trong ô này bị mất (và nhận xét AI trước đó cũng chưa nhắc tới website demo định giá thẻ của học viên do `projects.demo_url = null`).
- **Gốc lỗi (3 nguyên nhân kết hợp):**
  1. **Ô `<Textarea id="grading-summary-...">` chưa được nối vào `<form>` và chưa lưu xuống DB:** không có `name="grading_summary"`, `saveReview` / `saveSubstituteStudentReview` / `buildReviewSaveFormData` đều không đọc và không lưu `grading_summary` xuống Supabase (`student_reviews` hay JSON `substitute_sessions.reviews`), chỉ lưu tạm trong `localStorage`.
  2. **Lỗi trong `useEffect` của `ReviewEditor` khi thẻ remount sau khi bấm `💾 Lưu nhận xét`:** khi lưu xong, `reviewSignature` đổi làm `<ReviewEditor key={...}>` unmount & remount với `useState("")`; trong cùng một khối `try { ... } catch {}`, lệnh `localStorage.setItem(observationsStorageKey, JSON.stringify(dbSpckNotes))` chạy **trước** `localStorage.getItem(gradingSummaryStorageKey)` (vừa ghi nhầm `dbSpckNotes` thay vì `dbObservations`, vừa khiến nếu `setItem` ném `QuotaExceededError` thì nhảy thẳng vào `catch {}` bỏ qua bước khôi phục `gradingSummary`), đồng thời mở sang trình duyệt/thiết bị khác cũng trống trắng.
  3. **Prompt Buổi 14 (`build_final_presentation_review_prompt` & `SPCK_PLAIN_LANGUAGE_RULE`):** trước đây gắn chung nhãn `"MÔ TẢ CHI TIẾT BÀI LÀM TỪ CÔNG CỤ CHẤM BÀI AI"` của bài thi cho cả Buổi 14 Demo Day kèm cảnh báo không nhắc giao diện web khi `demo_url` trống, làm AI dễ lược mất ghi chú thực tế của thầy về bản website/ứng dụng demo học viên trình diễn trên lớp.
- **Đã sửa (`supabase/migrations/20261227000000_student_reviews_grading_summary.sql`, `database.types.ts`, `review-drafts.ts`, `actions/reviews.ts`, `sessions/[id]/page.tsx`, `review-editor.tsx`, `review-list.tsx`, `review-status.ts`, `batch-review.ts`, `substitute-classes.ts`, `actions/substitute-classes.ts`, `substitute-detail-client.tsx`, `ai-service/app/prompts.py`):**
  1. **Lưu bền vững `grading_summary` vào DB kèm fallback 0-downtime:** thêm migration `student_reviews.grading_summary` và tự động fallback đóng gói/tách sạch qua `student_note` (`encodeStudentNoteWithGradingSummaryFallback` / `splitStudentNoteAndGradingSummaryFallback`, không bao giờ lộ marker ra UI hay `applyReviewsFromSession`) nên **hoạt động ngay lập tức trên DB live kể cả trước khi dán SQL migration**; đồng bộ đầy đủ cho cả **Lớp dạy thay** (`SubstituteReviewEntry.grading_summary` + truyền thiếu `student_note` trong `substitute-detail-client.tsx`), **`✨ Nhận xét lại tất cả`** và **`🚀 Gửi cả lớp sang LMS`**.
  2. **Khởi tạo trực tiếp từ DB & tách riêng `useEffect` trong `ReviewEditor`:** gắn `name="grading_summary"`, khởi tạo `useState(dbGradingSummary)`, sửa `dbSpckNotes` → `dbObservations` cho `observationsStorageKey`, và cô lập từng lệnh `localStorage` để không bao giờ chặn nhau khi đầy bộ nhớ trình duyệt.
  3. **Cập nhật prompt Buổi 14 (`ai-service/app/prompts.py`):** tách nhánh riêng khi `not is_exam` (Demo Day) để AI ưu tiên khai thác ghi chú sản phẩm & bản website/ứng dụng demo do thầy trực tiếp bổ sung vào mục `Sản phẩm cuối khóa và buổi thuyết trình` bằng ngôn ngữ tự nhiên cho phụ huynh.
- **Kiểm thử:** `ai-service/` pytest **170/170 PASS**; `web/` `pnpm lint` 0 lỗi, `pnpm typecheck` 0 lỗi, `pnpm test` **659/659 PASS** (58 files).

Cập nhật bởi: Gemini

---
## 🌟 Ghi Nhận Website Thuyết Trình Sáng Tạo (`Web Slide`) & Loại Bỏ Từ Ngữ Giao Diện Hệ Thống Trong Nhận Xét SPCK Gửi Phụ Huynh (2026-12-20, bởi: Gemini — nhánh `fix/spck-web-slides-parent-phrasing`, đã merge `develop` → `main` deploy production, 0 migration DB, 0 dep mới)
- **Vấn đề thực tế user báo (`coffee_slides.html` trên GitHub Pages):** học viên sáng tạo tự code một website trình chiếu 8 trang (`https://corncard.github.io/sturdy-guacamole-cooffee/coffee_slides.html`) thay vì dùng Canva/PPT, nhưng bộ kiểm tra cũ chỉ nhận `canva.com` / `Google Slides` nên báo `wrong_link` và chê *"Đường dẫn trong mục slide thuyết trình hiện chưa dẫn đến trang trình chiếu trên Canva hoặc Google Slides..."*; đồng thời cụm *"Đường dẫn trong mục slide thuyết trình"* lộ thuật ngữ ô nhập nội bộ mà phụ huynh không hề sử dụng hay biết tới.
- **Đã sửa (`ai-service/app/project_audit.py`, `ai-service/app/prompts.py`, `web/src/lib/spck-project-audit.ts`, `test_spck_project_audit.py`, `spck-project-audit.test.ts`):**
  1. **Nhận diện & khen ngợi Website thuyết trình sáng tạo (`web_slide` / `🌐 Web Slide`):** hỗ trợ các đường dẫn trang web trình chiếu tự thiết kế trên GitHub Pages / Vercel / Netlify / Canva Website... (cả qua dấu hiệu URL `slides`, `presentation`, `deck`, `baocao`, `thuyettrinh`... ở bất kỳ ô nào lẫn trang web tĩnh đặt chủ đích trong ô slide mà không trùng app demo) và mở rộng thêm Figma Slides, Tome, Genially, Visme, Slidev... Khi phát hiện `Web Slide`, AI ghi nhận và khen sự chủ động, sáng tạo của học viên (trên giao diện giáo viên hiện badge xanh **`🌐 Web Slide`** thay vì `⚠️ Link slide sai`).
  2. **Chuyển 100% tín hiệu nhắc nhở sang ngôn ngữ trao đổi dạy – học tự nhiên cho phụ huynh & Bỏ nhắc/chê `Link GitHub` và `Link demo` (`SPCK_PLAIN_LANGUAGE_RULE` & `audit_project_submission`):** xóa bỏ toàn bộ các cụm nhắc giao diện/ô nhập nội bộ (*"đường dẫn trong mục..."*, *"mục Link GitHub"*, *"ô link demo"*, *"dán nhầm vào mục..."*, *"trên hệ thống"*); coi `Link GitHub` và `Link demo` là **tùy chọn hoàn toàn** (khi bỏ trống hoặc học viên chủ động dán link Google Drive / link khác vào 2 ô đó thì tuyệt đối không phát cảnh báo vàng trên UI và không viết nhận xét chê/nhắc bổ sung); riêng phần slide thuyết trình nếu còn thiếu (từ Buổi 11+) thì diễn đạt tự nhiên như lời thầy nhắc trên lớp (*"phần slide thuyết trình hiện em chưa hoàn thiện và chưa gửi lại cho thầy xem trước"*).
- **Kiểm thử:** `ai-service/` pytest **169/169 PASS**; `web/` `pnpm lint` 0 lỗi, `pnpm typecheck` 0 lỗi, `pnpm test` **658/658 PASS** (58 files); test sinh nhận xét thật trên `gpt-6-luna` cho dự án `coffee_slides.html` và ca thiếu slide đều tự nhiên, đúng tinh thần sư phạm.

Cập nhật bởi: Gemini

---
## 🎯 Hỗ Trợ Đề Bài Có Nhiều Câu Khi MindX LMS Tách Thành Nhiều Bài Nộp Độc Lập (`Practice task 1`, `Practice task 2`...) & Tinh Gọn Giao Diện Extension `v1.4.4` (2026-12-20, bởi: Gemini — nhánh `fix/multi-task-homework-grading`, đã merge `develop` → `main` deploy production, 0 migration DB, 0 dep mới)
- **Vấn đề thực tế user báo (`[PTB - Homework] Buổi 01` trên MindX LMS):** file PDF đề bài tổng hợp cả `CÂU 1` (vẽ tam giác `*`) và `CÂU 2` (nhập thông tin cá nhân bằng `input()`), nhưng MindX LMS tách buổi học thành 2 ô bài nộp riêng (`Practice task (No 1)` và `Practice task (No 2)` — `Submitted(2/2)`). Trước đây AI luôn chấm trên toàn bộ đề nên chấm bài 1 bị trừ còn `50/100` vì *"Câu 2 còn thiếu"*, còn chấm bài 2 lại báo *"Em chưa làm Câu 1"*.
- **Đã triển khai (`ai-service/app/schemas.py`, `prompts.py`, `routes/grading.py`, `web/src/lib/lms-homework-bridge.ts`, `actions/grading.ts`, `api/lms/grade-homework/route.ts`, `lms-homework-queue-panel.tsx`, `grading-tool.tsx`, Extension `v1.4.4` `content-lms.js` + `content-codeluma.js` + `manifest.json`):**
  1. **Chấm riêng từng câu/bài thực hành trên thang 100 (`target_task` trong `GradeSubmissionRequest` & `build_grading_prompt`):** khi chỉ định `target_task` (VD `"1"`, `"2"`), AI xác định đúng bài tập thực hành thứ `K` trong mục **Thực hành** của đề (không nhầm câu trắc nghiệm cùng số thứ tự), tính trọn vẹn **100/100** trên riêng `Câu K / Bài K`, tuyệt đối không trừ điểm hay nhắc thiếu các câu khác trong đề; vẫn xử lý mượt trường hợp học viên gộp nhiều câu chung 1 file, hoặc báo 0 điểm nếu học viên nộp nhầm file của câu khác vào ô này. Mặc định `target_task = None` giữ nguyên 100% hành vi chấm toàn bộ đề cho Checkpoint và buổi 1 ô nộp.
  2. **Tự động nhận diện buổi nhiều ô nộp trên MindX LMS + Dropdown phạm vi câu chấm ở cả 3 nơi (Extension `v1.4.4` & Web):**
     - **Popup 1-Click trên MindX LMS (`content-lms.js` `v1.4.4`):** thiết kế lại toàn bộ thanh công cụ thành **2 hàng ngang gọn đẹp** (~74px, không rớt dòng lẻ, ẩn dòng hướng dẫn dài khi rảnh, lược bỏ lặp mã khóa ở tên đề `B1 · [PTB - Homework] Buổi 01`, thu gọn nút `✨ Chấm AI` + nút icon `↗` `31×31` và ẩn số phiên bản vào tooltip huy hiệu `✦ CodeLuma · PTB36 · Buổi 1`); hàm `detectLmsSessionTotalTasks` quét ô vừa bấm (`Practice task (No 1)` + `Practice task (No 2)`) và cột `Lesson N` / `Homework N` (`Submitted(2/2)`, `Marked(2/2)`... có ngoặc tròn + giới hạn `<= 15` để không bao giờ nhầm điểm `50/100`) → tự động chọn **`Câu 1`** cho `Practice task 1` và **`Câu 2`** cho `Practice task 2` (buổi `Submitted(1/1)` chỉ có 1 ô nộp vẫn tự động giữ **`Cả đề`**). Đồng thời nâng cấp gom hàng loạt `harvestBatchSubmissionsToCodeLuma` gom đủ tất cả các nút `Mark` con khi bung ô `Submitted(2/2)`.
     - **Hàng đợi chấm hàng loạt (`lms-homework-queue-panel.tsx`) & Chấm lẻ (`grading-tool.tsx`) trên CodeLuma:** tự suy luận `targetTask` qua `inferLmsTargetTask` (`totalTasks` + `siblingTaskTitles` cùng buổi) và hiển thị dropdown **`Phạm vi câu chấm`** (`Toàn bộ đề` / `Chỉ Câu / Bài 1..6`).
- **Kiểm thử:** `node --check` 6/6 file JS Extension OK; `ai-service/` pytest **168/168 PASS**; `web/` `pnpm lint` 0 lỗi, `pnpm typecheck` 0 lỗi, `pnpm test` **657/657 PASS** (58 files); test chấm thật `[PTB - Homework] Buổi 01.pdf` trên `gpt-6-luna`: bài 1 đạt `100/100` (0 nhắc Câu 2), bài 2 chỉ nhận xét riêng lỗi dùng `print()` thay vì `input()` ở Câu 2 (0 nhắc Câu 1).

Cập nhật bởi: Gemini

---
## 🤖 Đổi Model OpenAI Mặc Định Từ `gpt-5.6-luna` Sang `gpt-6-luna` & Dựng Lại `.venv` Local macOS Cho `ai-service` (2026-12-20, bởi: Gemini — nhánh `fix/openai-gpt-6-luna`, đã merge `develop` → `main` deploy production, 0 migration DB, 0 dep mới)
- **Nguyên nhân không chấm được điểm trên cả local lẫn production khi tài khoản bật `provider = "openai"`:**
  1. **Trên local:** `ai-service/.venv/bin/python3` trỏ symlink hỏng vào bản `/Users/truonghoangduy/.pyenv/versions/3.12.6/bin/python3` đã bị gỡ khỏi máy nên terminal `ai-service: dev` chết ngay từ lúc chạy (`no such file or directory`); khi `web: dev` (`localhost:3000`) đang mở, Extension tự ưu tiên gọi `localhost:3000` → kẹt ở `localhost:8000` chưa bật. Đã dựng lại `ai-service/.venv` sạch trên Python `3.12.13` và khởi chạy lại `uvicorn --reload --port 8000`.
  2. **Trên cả local & production (`ai-service`):** log thực tế bắt được `OpenAI API error: Error code: 403 - Project proj_qI8OSoBJ8poBruPVHBSv7RKa does not have access to model gpt-5.6-luna` → `POST /grade-submission 502 Bad Gateway`. Kiểm tra trực tiếp `client.models.list()` + `chat.completions.create(response_format={"type": "json_object"})` trên key OpenAI của user xác nhận Project `proj_qI8OSoBJ8poBruPVHBSv7RKa` hiện **chỉ mở quyền duy nhất model `gpt-6-luna`** (`200 OK`).
- **Đã sửa (`ai-service/app/config.py`, `ai-service/app/openai_client.py`, `ai-service/tests/test_openai_errors.py`, `web/src/app/profile/api-key-form.tsx`, `web/src/lib/actions/api-key.ts`):**
  1. Đổi `Settings.openai_model` mặc định từ `"gpt-5.6-luna"` sang **`"gpt-6-luna"`** và đồng bộ toàn bộ nhãn hiển thị trên trang Hồ sơ (`/profile`) + thông báo Server Action.
  2. Bổ sung xử lý riêng mã lỗi OpenAI **`403`** (API key chưa được cấp quyền dùng model) và **`404`** (model không tồn tại / deprecated) trong `app/openai_client.py` trả thông báo tiếng Việt nêu đích danh tên model (kèm cụm `"API key OpenAI"` để `shouldStopBatchOnError` tự dừng sớm khi chạy hàng loạt), thay vì nuốt chung vào `502 Lỗi khi gọi AI, thử lại sau`.
- **Kiểm thử:** `ai-service/` pytest **167/167 PASS**; `web/` `pnpm lint` 0 lỗi, `pnpm typecheck` 0 lỗi, `pnpm test` **655/655 PASS** (58 files); smoke-test trực tiếp `POST http://127.0.0.1:8000/grade-submission` với đề PDF thật + `gpt-6-luna` trả `200 OK`.

Cập nhật bởi: Gemini

---
## 🩹 Fix Mất File Tạm Trong RAM Khi Bấm "↗ Mở Trên CodeLuma" (`Trang vừa tải lại nên file tạm trong RAM đã được dọn...`) + Nhúng Trực Tiếp Gỡ Nghẽn Tab Nền Trong `<head>` Của Web (2026-12-20, bởi: Gemini — nhánh `fix/lms-batch-ram-hydration`, đã merge `develop` → `main` deploy production, 0 migration DB, 0 dep mới)
- **Triệu chứng thực tế user báo (2 ảnh chụp `BH-C4K-PTB36-ONL-HB-Lesson 1-Nguyễn Đình Minh Tuệ-Practice task 1`, `baitapbuoi1.py`):** bấm `↗ Mở trên CodeLuma` chuyển sang `https://codeluma.vercel.app/teacher/assignments` nhưng nút `✨ Chấm AI` và `✨ Chấm tất cả (0)` bị khóa mờ kèm dòng đỏ `Trang vừa tải lại nên file tạm trong RAM đã được dọn — bạn vẫn có thể đẩy các bài đã chấm sang LMS, nhập điểm tay, hoặc gom lại từ LMS.`.
- **Gốc lỗi (2 race condition kết hợp):**
  1. Khi tab `/teacher/assignments` đang mở sẵn (hoặc tab worker nền đang mở), `chrome.tabs.update(preferred.id, { active: true, url: "...?lms_batch=..." })` kích hoạt sự kiện `focus` trên trang cũ **vài mili-giây trước khi trang cũ bị unload để chuyển sang URL mới** → trang cũ kịp gọi `ingestIncomingBatch(batch)` ghi metadata không kèm bytes file vào `localStorage` rồi gọi ngay `clearLmsHomeworkIncomingBatch()` **xóa mất gói file trong bộ nhớ Extension**! Khi trang mới vừa tải xong 100ms sau, gói file trong Extension đã trống nên rơi vào fallback `localStorage` (`status: "pending_files"`) và khóa nút `Chấm AI`.
  2. Khi mở tab mới mà `content-codeluma.js` (`document_idle`) nạp trễ hơn lượt `useEffect` đầu của React vài chục ms, `checkIncomingFromBridge()` rơi sớm vào `localStorage` và gán `activeBatchIdRef.current = savedDraft.batchId`; tới khi `codeluma-lms-bridge-ready` bắn lên kèm gói bytes file thật cùng `batchId`, câu kiểm tra `if (activeBatchIdRef.current === batch.batchId) return;` tưởng đã nạp rồi nên bỏ qua luôn bytes file! Ngoài ra nếu máy người dùng chưa bấm Reload tiện ích trên `chrome://extensions/` (vẫn ở `v1.4.0`/`v1.4.1`), tab worker nền chưa có `codeluma-worker-unblock.js`.
- **Đã sửa (`lms-homework-queue-panel.tsx`, `app/layout.tsx`, Extension `v1.4.3` `background.js` + `content-codeluma.js`, `lms-homework-bridge.test.ts`):**
  1. **Giữ gói bài trong RAM phiên Extension (`chrome.storage.session`) xuyên suốt quá trình chuyển URL / bấm F5 (`lms-homework-queue-panel.tsx`):** bỏ lệnh `clearLmsHomeworkIncomingBatch()` sớm trong `ingestIncomingBatch` (chỉ xóa sạch khi bấm **`Đẩy điểm sang LMS`**, **`Xóa tạm`**, xóa dòng cuối, hoặc đóng trình duyệt); tách riêng `ingestedRamBatchIdRef` (đã nạp bytes file thật) khỏi `restoredDraftBatchIdRef` (mới khôi phục khung metadata) để khi Extension sẵn sàng sẽ luôn nạp đủ bytes file và bật sáng nút **`✨ Chấm AI`** (đồng thời gộp giữ nguyên điểm của các em đã chấm nếu F5 giữa chừng); khóa hẳn tab `?lms_worker=1` không bao giờ đọc hàng đợi batch.
  2. **Nhúng trực tiếp `HIDDEN_WORKER_RAF_SCRIPT` vào `<head>` của `web/src/app/layout.tsx`:** giúp `https://codeluma.vercel.app` tự động gỡ nghẽn `requestAnimationFrame` cho tab worker ẩn `/teacher/assignments?lms_worker=1` **ngay cả khi trình duyệt của giáo viên chưa kịp bấm Reload Chrome Extension (`v1.4.0`/`v1.4.1`)**.
  3. **Gia cố trọn vẹn luồng bấm `✨ Chấm AI & Điền luôn` ngay bên trong popup MindX LMS + Chuyển bài 0ms không reload trang trong Extension `v1.4.3` (`background.js`, `content-lms.js`, `content-codeluma.js`, `middleware.ts`):**
     - **Chống Chrome MV3 tự ngắt Service Worker ở mốc 30s khi Render cold-start (`withServiceWorkerKeepAlive`):** giữ nhịp heartbeat 10s trong suốt lúc chờ AI chấm (tự tắt ngay ở `finally`, 0% CPU lúc nghỉ) để không bao giờ đứt cổng `message port closed` khi Render thức dậy mất 35–55s.
     - **Đánh thức Render AI ngay khi vừa mở popup trên LMS (`CODELUMA_WARM_AI` + mở public `/api/ai-warmup` trong `middleware.ts`):** máy chủ AI trên Render được kích hoạt thức dậy từ giây đầu mở popup trước cả khi GV bấm nút chấm.
     - **Không cần chờ React hydrate khi đã có `/api/lms/grade-homework`:** `ensureCodeLumaGradingWorkerTabInner` trả về `tabId` ngay khi `bridgeAlive === true` (~400ms), hiện rõ phiên bản **`🚀 CodeLuma v1.4.3`** ngay trên huy hiệu popup LMS để dễ đối chiếu, bắt lỗi `Extension context invalidated` bằng tiếng Việt rõ ràng nếu quên F5 sau khi Reload tiện ích, và truyền thẳng `CODELUMA_NOTIFY_NEW_HW_BATCH` 0ms không reload trang khi bấm `↗ Mở trên CodeLuma`.
- **Kiểm thử:** `node --check` 5/5 file Extension OK; `web/` `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi, `pnpm test` **655/655 PASS** (58 files), `pnpm build` PASS (`26/26` routes).

Cập nhật bởi: Gemini

---
## 🔗 Rút Gọn Tối Đa Link Đề Bài Gửi Học Sinh (`/d/ptb5`) & Fix Lỗi "Tab CodeLuma chưa cập nhật bản v1.4.0" Khi Chấm Bài 1-Click Trên MindX LMS Real (2026-12-20, bởi: Gemini — nhánh `fix/lms-worker-background-tab`, đã merge `develop` → `main` deploy production, 0 migration DB, 0 dep mới)
- **Phần A — Rút gọn link xem đề gửi học viên từ ~480 ký tự Supabase JWT xuống còn `/d/ptb5` (`codeluma.vercel.app/d/ptb5` — chỉ 24 ký tự để học viên nhìn và gõ tay trực tiếp trên Chrome):**
  - **Vấn đề trước đó:** bấm `Copy link gửi học sinh` trong `ViewSpecDialog` (hoặc mở `/checkpoints/<uuid>` rồi bị `redirect(mainFile.url)`) chép/hiển thị thẳng Signed URL 1 năm của Supabase Storage dài ~480 ký tự (`https://xhmyjjidpiaohedoonfn.supabase.co/storage/v1/object/sign/...`), học viên không thể nhìn màn hình/TV để gõ tay lên Chrome; ngoài ra regex cũ trong `findAssignmentRecord` bị lỗi tham lam (`[a-zA-Z0-9]+`) làm buổi 2 chữ số (`ptb10`, `csa14`) bị tách sai thành khóa `ptb1` buổi `0`.
  - **Đã triển khai (`web/src/app/d/[...slug]/route.ts`, `checkpoint-data.ts`, `checkpoint-data.test.ts`, `assignment-utils.ts`, `actions/grading.ts`, `saved-assignments.tsx`, `view-spec-dialog.tsx`, `checkpoints/[id]/page.tsx`, `copy-link-button.tsx`, `middleware.ts`):**
    1. **Route ngắn công khai `/d/[...slug]`:** đề Checkpoint 1 file PDF/ảnh (≤ 4MB) được stream trực tiếp `inline` ngay tại **`https://codeluma.vercel.app/d/ptb5`** (giữ nguyên thanh địa chỉ Chrome siêu ngắn, không bị redirect sang domain Supabase dài; file > 4MB tự động fallback redirect an toàn không chạm trần 4.5MB Vercel; chặn mở inline HTML/SVG bằng `attachment` + `nosniff` chống XSS); đề có nhiều tệp dữ liệu đính kèm (CSV/code...) tự điều hướng gọn sang `/checkpoints/ptb5`, và từng tệp lẻ có link ngắn `/d/ptb5/1`, `/d/ptb5/2`.
    2. **Hỗ trợ cả đề bài tập thường không phải Checkpoint:** tự gắn chữ ký HMAC-SHA256 6 ký tự dễ đọc (bỏ `0/o/1/l/i`, VD `/d/ptb1.k8m2x9`) khi giáo viên bấm `Copy link gửi học sinh`, vừa ngắn gọn vừa không cho phép học viên tự đoán mò buổi khác.
    3. **Đồng bộ toàn bộ nút Copy/Mở xem & sửa độ rõ cụm icon trên thẻ đề:** cả nút `🔗` ngoài thẻ đề (`SavedAssignments`), nút `🔗 Copy link gửi học sinh` / `↗ Mở xem` trong `ViewSpecDialog` lẫn nút Copy trên trang Checkpoint đều trả về link `/d/<slug>` và hiển thị xác nhận `✓ /d/ptb5`; sửa regex `parseCourseSessionAlias` hỗ trợ trọn vẹn buổi 2 chữ số (`ptb10`, `csa14`) & mã khóa chứa số (`c4k-5`); tăng độ rõ cụm nút hành động trên thẻ đề (`sm:opacity-65`) thay vì `opacity-0` tàng hình.
- **Phần B — Fix lỗi chấm bài 1-Click MindX LMS real (`BH-C4K-PTB36-ONL-HB-Lesson 1`, `1797161083169-baitapbuoi1.py`) báo đỏ `✕ Tab CodeLuma (https://codeluma.vercel.app) chưa cập nhật bản v1.4.0`:**
- **Gốc lỗi (3 nguyên nhân kết hợp):**
  1. **React 19 + Next.js 15 `<Suspense>` (`loading.tsx`) bị kẹt `requestAnimationFrame` trong tab nền Chrome (`active: false`):** khi giáo viên bấm chấm từ LMS mà chưa mở sẵn tab `/teacher/assignments` ở foreground (hoặc tab cũ bị Chrome Memory Saver ngủ đông / reload ngầm), `ensureCodeLumaGradingWorkerTab()` mở/reload `/teacher/assignments?lms_worker=1` với `active: false` (`document.visibilityState === "hidden"`). Next.js 15 bọc route bằng `app/loading.tsx` + `(teacher)/teacher/loading.tsx`, nên React 19 Fizz stream nội dung thật vào `<div hidden id="S:0">` và dùng script inline `$RT` / `$RC` / `$RV` + `_reactRetry` đều gọi qua `requestAnimationFrame(...)`. Trên Chromium, tab ẩn bị tạm dừng hoàn toàn `requestAnimationFrame`, khiến `<LmsHomeworkQueuePanel>` không bao giờ hydrate để gắn `dataset.codelumaGradingWorker = "ready"` → hết 36 lần ping (12.6s) `background.js` ném thông báo sai `"chưa cập nhật bản v1.4.0"`.
  2. **Chưa nhận diện trường hợp đang đăng nhập tài khoản Học viên (`/student`) hoặc còn tab `localhost:3000` cũ đã tắt dev server:** `TeacherLayout` gọi `requireRole("teacher")` redirect sang `/student` nhưng `background.js` cũ chỉ kiểm tra `/login`, đồng thời nếu trình duyệt còn mở sẵn một tab `localhost:3000` đã tắt `pnpm dev` thì `origin` bị trỏ nhầm vào localhost chết.
  3. **Phụ thuộc duy nhất vào DOM React worker thay vì có thêm API cùng origin:** trước đây mỗi lần chấm lẻ đều bắt buộc đợi cả cây React `/teacher/assignments` hydrate xong.
- **Đã sửa (3 lớp phòng thủ — chạy ngay trên Vercel hiện tại sau khi Reload Extension `v1.4.2`, và càng nhanh hơn sau khi deploy `web/`):**
  1. **`extensions/codeluma-lms-bridge/codeluma-worker-unblock.js` + `manifest.json` (`v1.4.2`):** script `MAIN` world (`document_start`) gỡ nghẽn `requestAnimationFrame` bằng timer dự phòng 16ms (đảm bảo chạy đúng 1 lần, hỗ trợ `cancelAnimationFrame`) **chỉ khi** tab đang ẩn ở đúng `/teacher/assignments` và tự tắt hoàn toàn sau khi worker báo `ready` + 1.5s (`0%` CPU nền, không chạm tới `/room-3d` WebGL 3D).
  2. **`web/src/app/api/lms/grade-homework/route.ts` + `middleware.ts` + `assignments/page.tsx`:** bổ sung route cùng origin `GET/POST /api/lms/grade-homework` (`maxDuration = 60`, xác thực cookie phiên Supabase + kiểm tra `role === "teacher"` + RLS 100%, 0 ghi DB, 0 upload Storage) và gắn `maxDuration = 60` cho `/teacher/assignments`.
  3. **`extensions/codeluma-lms-bridge/content-codeluma.js` + `background.js` (`v1.4.2`):** ưu tiên gọi thẳng `/api/lms/grade-homework` ngay trên bất kỳ tab CodeLuma nào đang mở (0 cần mở thêm tab nền, tự fallback về DOM worker nếu web chưa kịp deploy route mới); khóa mutex `inFlightWorkerTabPromise` chống mở/reload trùng tab; tự kiểm tra `localhost:3000` có sống thật không trước khi chọn (nếu tắt tự chuyển về `https://codeluma.vercel.app`); phát hiện rõ cả `/login` lẫn tài khoản Học viên `/student`; không reload tab đang giữ `lms_batch=`; và thêm bước đánh thức dự phòng cuối cùng nếu trình duyệt bật tiết kiệm pin cực đoan.
- **Kiểm thử:** `node --check` cả 5 file JS Extension OK; `web/` `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi 0 cảnh báo, `pnpm test` **654/654 PASS** (58 files), `pnpm build` PASS.

Cập nhật bởi: Gemini

---
## 📄 Chế Độ Nhận Xét Tổng Hợp Dễ Hiểu Gửi Phụ Huynh + AI Viết Lại Từng Mục + Xuất Báo Cáo `.docx` & `.pdf` Chuyên Nghiệp (2026-12-17, bởi: Gemini — nhánh `feature/parent-friendly-summary-export`, đã merge `develop` → `main` deploy production, 0 migration DB, 0 dep mới)
- **Yêu cầu thực tế từ user:** khối **"Nhận xét tổng hợp toàn khóa"** tại trang hồ sơ học viên (`/teacher/classes/[id]/students/[studentId]`) trước đây liệt kê quá nhiều thuật ngữ chuyên môn sâu (*mạng nơ-ron, mô hình ngôn ngữ lớn, bài toán XOR, giảm kích thước ảnh khi thiếu bộ nhớ, môi trường chạy thực tế...*) khiến phụ huynh khó hiểu; user yêu cầu thêm ô checkbox để giảm chuyên môn, tập trung vào **tình hình học tập thực tế của con**, kèm nút tải về **`.docx` và `.pdf` chuyên nghiệp**.
- **Đã triển khai:**
  1. **Chế độ `parent_friendly` & thống kê chuyên cần chính xác trên AI Service (`ai-service/app/schemas.py`, `prompts.py`, `routes/reviews.py`, `tests/test_pedagogical_review.py`):**
     - Thêm `parent_friendly: bool = False` (tương thích ngược) vào `StudentSummaryRequest` (`POST /generate-student-summary`), đồng thời phân loại rõ buổi nghỉ có học bù `[NGHỈ CÓ PHÉP — ĐÃ HỌC BÙ]` vs vắng chưa bù `[VẮNG HỌC — CHƯA HỌC BÙ]` kèm dòng `summarize_attendance`.
     - Bổ sung quy tắc `SUMMARY_SMOOTH_NARRATIVE_RULE` (giọng văn điềm đạm, chừng mực, thực tế: cấm tuyệt đối lối khen thảo mai/giả tạo/nói quá kiểu `'Điều thầy quý/đánh giá cao ở em là...'`, `'Thầy rất yên tâm...'`, `'rất đều'`, `'hơn hẳn'`; chỉ nhắc `'thầy'` trong tương tác dạy – học thực tế; đồng thời bỏ đóng khung hành chính `'Trong N buổi đã học... Từ đầu khóa đến nay...'` và khẩu hiệu máy móc `'giữ sự tập trung tốt'`, `'tiến bộ rõ trong việc hiểu bản chất vấn đề, xử lý bài theo từng bước'`) kết hợp `PARENT_FRIENDLY_SUMMARY_RULE` chuyển hóa chi tiết kỹ thuật/code sang biểu hiện học tập giản dị trên lớp.
  2. **Làm giàu metadata báo cáo trong Server Action (`web/src/lib/actions/reviews.ts`):** `generateStudentSummary` nhận thêm `parentFriendly?: boolean`, truy vấn bổ sung tên giáo viên phụ trách, mã khóa/tên khóa, tổng số buổi học và thống kê chuyên cần (`attendedSessionsCount`, `makeupSessionsCount`, `absentUnexcusedCount`, có fallback an toàn nếu thiếu cột `is_makeup_done`), trả kèm `StudentSummaryMeta`.
  3. **Bộ xuất báo cáo `.docx` chuẩn OpenXML & `.pdf` khổ A4 không thêm thư viện ngoài (`web/src/lib/student-summary-export.ts`, `student-summary-export.test.ts`):**
     - **Word (`.docx`):** tự đóng gói kho lưu trữ ZIP/OOXML hợp chuẩn ECMA-376 (`[Content_Types].xml`, `_rels/.rels`, `word/_rels/document.xml.rels`, `docProps/core.xml`, `word/styles.xml`, `word/document.xml` — kiểm thử round-trip qua `docxToText`) với banner tiêu đề gọn sạch **`BÁO CÁO TỔNG HỢP TÌNH HÌNH HỌC TẬP`** tông chàm `#1E1B4B` (không nhắc tên hệ thống CodeLuma), bảng thông tin 2×2 (Họ và tên học viên, Lớp & Khóa học, Giáo viên phụ trách, Ngày lập báo cáo — bỏ hàng Thống kê chuyên cần & Trọng tâm báo cáo), 5 thẻ nhận xét phân màu viền trái, lời cảm ơn phụ huynh và khối chữ ký giáo viên phụ trách (`Bao-cao-hoc-tap-<Ten-HV>-<Ma-Lop>.docx`).
     - **PDF (`.pdf`):** dựng trang in A4 vector độc lập trong `<iframe>` ẩn (`@page { size: A4 portrait; margin: 0 }`, `print-color-adjust: exact`), font `Be Vietnam Pro`, đồng bộ 100% bố cục tiêu đề + bảng 2×2 + chữ ký (0 nhắc tên hệ thống CodeLuma), 5 thẻ `break-inside: avoid` và tự đặt sẵn tên file sạch khi hộp thoại Lưu PDF mở lên.
  4. **Giao diện `StudentSummaryPanel` & AI viết lại từng mục (`web/src/app/(teacher)/teacher/classes/[id]/student-summary-panel.tsx`, `students/[studentId]/page.tsx`, `POST /refine-student-summary-section` + Server Action `refineStudentSummarySection`):** thêm checkbox **`Giảm thuật ngữ chuyên môn, tập trung tình hình học tập (gửi phụ huynh)`** (mặc định bật, lưu `localStorage` `eduverse_summary_parent_friendly` sau khi mount tránh lệch hydration), nút **`Chỉnh sửa nội dung`**, nút **`✨ AI viết lại đoạn này`** + **`↩ Hoàn tác`** riêng trên từng mục (khi GV gõ nhanh ý nháp như `"Bạn có cái nhìn tốt về bài làm nên có thể phù hợp với lập trình"`, AI bám đúng ý thầy, tự đổi `"bạn"` → `"em"`, giữ giọng điềm đạm không thảo mai/nói quá và viết thành đoạn 2–3 câu hoàn chỉnh không lặp với 4 mục còn lại), cùng thanh công cụ **`Copy nội dung`** · **`Tải Word (.docx)`** · **`Xuất PDF (.pdf)`**.
- **Kiểm thử:** `ai-service/` pytest **164/164 PASS**; `web/` `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi 0 cảnh báo, `pnpm test` **649/649 PASS** (58 files).

Cập nhật bởi: Gemini

---
## 📝 Đổi Ô "Ghi Chú Riêng Về Em" Sang Textarea Nhiều Dòng (2026-12-13, bởi: Gemini — nhánh `fix/student-note-textarea`, đã merge `develop` → `main` deploy production, 0 migration DB)
- **Đã sửa (`web/src/app/(teacher)/teacher/sessions/[id]/review-editor.tsx`):** đổi ô `student_note` từ `<Input>` 1 dòng sang `<Textarea rows={3}>` (`min-h-[76px] max-h-[220px] resize-y overflow-y-auto leading-relaxed`) kèm nút `✕ Xóa` nhanh khi có nội dung, giúp GV gõ và đọc lại các ghi chú nhiều câu thoải mái không bị cuộn ngang.

Cập nhật bởi: Gemini

---
## ✨ Nút "Nhận Xét Lại Tất Cả" + Tinh Gọn Giao Diện Nhận Xét (Bỏ Bộ Combo, Đưa Copy Lên Hàng Vắng Mặt, Gọn Khối Kế Thừa Buổi Trước) (2026-12-13, bởi: Gemini — nhánh `feature/batch-regenerate-reviews`, đã merge `develop` → `main` deploy production, 0 migration DB, 0 dep mới)
- **Đã triển khai (`web/src/lib/batch-review.ts`, `batch-review.test.ts`, `review-list.tsx`, `review-editor.tsx`, `session-form.tsx`, `sessions/[id]/page.tsx`, `substitute/[id]/page.tsx`, `substitute-detail-client.tsx`, xóa `combo-bar.tsx`):**
  1. **Nút `✨ Nhận xét lại tất cả` trên thanh công cụ danh sách học viên** (cạnh `🚀 Gửi cả lớp sang LMS`), hoạt động đồng bộ cho cả **4 hình thức buổi học** (Tiêu chuẩn, SPCK, Kiểm tra định kỳ, Thuyết trình Buổi 14) và cả **Lớp cố định lẫn Lớp dạy thay**.
  2. **Hộp thoại xác nhận rõ ràng** hiển thị sĩ số có mặt / tự động bỏ qua học viên vắng, đồng thời hiện thêm lựa chọn nhanh **`Chỉ N em chưa xong`** khi lớp đang có học viên chưa nhận xét.
  3. **Chạy tuần tự từng học viên phía client (0 rủi ro timeout 60s Vercel):** gộp đủ tích chọn đã lưu + bản nháp `localStorage` (quan sát SPCK/kiểm tra, ghi chú riêng, kết quả chấm bài), gọi AI với đầy đủ metadata sản phẩm (`repo_url`, `demo_url`, `extra_notes`, `image_urls`), tự động lưu từng em ngay sau khi sinh (kèm lưu `eduverse_rubric_*` cho Buổi 5/9/14), hiển thị thanh tiến trình trực tiếp kèm nút **`⏹ Dừng sau em này`** và tự động dừng sớm nếu gặp lỗi quota/API key (`shouldStopBatchOnError`).
  4. **Tinh gọn thẻ nhận xét, khối kế thừa buổi trước, ngày học & Zalo:** xóa hẳn `ComboBar` ("Áp dụng bộ combo...") và bỏ truy vấn `listMyCombos` khỏi trang buổi học & dạy thay; đưa ô **`📋 Copy điểm mạnh/cải thiện...`** (và **`📋 Nhận xét buổi trước...`** ở buổi SPCK) lên **cùng hàng với checkbox `🚫 Vắng mặt buổi này`** (chiều cao khớp `h-10`, không cắt chữ); xóa đoạn mô tả dài và đổi tiêu đề khối áp buổi trước trong `session-form.tsx` thành **`📋 Kế thừa nhận xét cả lớp từ buổi trước`**; đổi mặc định ô **Ngày học** sang **ngày hiện tại (`todayIso()`, bỏ trừ 1 ngày)**; bỏ chữ `(mới)` khỏi nhãn **`Văn phong quan sát lớp học`** trong `zalo-panel.tsx`.
  5. **Mở rộng & đồng bộ 51 mục "Quá trình làm bài kiểm tra" (`test_process`) vào DB + Màn hình Buổi kiểm tra (`settings.ts`, `presentation-evaluation.ts`, `presentation-evaluation.test.ts`, `review-editor.tsx`):** đồng bộ trực tiếp bảng `review_options` (`category = 'test_process'`, tài khoản `duy.th`) từ 17 → **51 mục** đúng bản thầy chốt (đổi tên 1, xóa 5, thêm 39, khớp 100%); cập nhật `DEFAULT_TEST_PROCESS` trong `settings.ts` khớp 51 mục; nâng cấp `isImprovementObservation` phân tách cực tính chuẩn cho toàn bộ 51 mục; và nối trực tiếp `MultiSelect` **`🗂️ Quá trình làm bài kiểm tra (Danh mục của thầy)`** vào màn hình nhận xét **Buổi kiểm tra định kỳ** (`review-editor.tsx`, tìm/chọn/thêm/sửa/xóa ngay tại chỗ và lưu thẳng vào `student_reviews`).
- **Kiểm thử:** `web/` `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi 0 cảnh báo, `pnpm test` **644/644 PASS** (57 files, gồm 6 test `batch-review.test.ts` + 7 assert phân loại cực tính mới trong `presentation-evaluation.test.ts`), `pnpm build` PASS (`25/25` routes). Đã merge `develop` → `main` và đẩy lên production.

Cập nhật bởi: Gemini

---
## 🧪 Nâng Cấp Nhận Xét AI Giai Đoạn SPCK Theo Cấu Trúc Khoa Học 3 Phần + Tự Động Kiểm Tra Slide Canva / Link GitHub / Link Demo (2026-12-13, bởi: Gemini — nhánh `feature/spck-structured-review`, đã merge `develop` → `main` deploy production, 0 migration DB, 0 dep mới)
- **Bối cảnh thực tế (kiểm tra lớp `CSA06`, 10 HV ở Buổi 12):** 8/10 em đã nhập sản phẩm, 2 em chưa nhập (`Nguyên Giáp`, `Ngọc Thành`), 2 em thiếu ô chức năng (`Minh Khôi`, `Nhật Huy`), một số em dán nhầm link Google Drive vào ô GitHub & Demo (`Trần Minh`), nhiều em thiếu slide Canva/Google Slides hoặc copy tiêu đề ALL CAPS / rác Markdown (`##`, `**`, `$R^2$`). Nhận xét AI cũ bị ép viết 1 đoạn văn xuôi liền mạch nên dài rối mắt, chung chung và tự lặp câu BTVN 30–45 phút từ buổi cũ.
- **Đã triển khai:**
  1. **Bộ kiểm tra hồ sơ & đường dẫn SPCK dùng chung (`ai-service/app/project_audit.py` + `web/src/lib/spck-project-audit.ts`):** phân loại chính xác slide thuyết trình (`canva.com`, `canva.link`, `docs.google.com/presentation`, PowerPoint, Pitch, Gamma — phân biệt riêng `canva.site` là web demo), kho GitHub (`github.com/<owner>/<repo>` vs dán nhầm Google Drive / slide / localhost / chỉ trang chủ/profile), link demo trực tuyến (`streamlit.app`, `vercel.app`, `scratch.mit.edu`... vs dán nhầm Drive/GitHub/localhost/trùng repo), lọc tiêu đề ALL CAPS & rác Markdown/LaTeX trong `features`/`description`, và phát hiện thiếu chức năng / chưa nhập SPCK.
  2. **Đổi nhận xét AI buổi SPCK (`is_project_period`) sang bố cục khoa học 3 phần gạch đầu dòng (`ai-service/app/prompts.py`, `schemas.py`, `routes/reviews.py`):**
     - Dòng đầu `Sản phẩm: <Tên gọn>` (tự **ẩn hẳn** nếu HV chưa nhập SPCK — cấm ghi `"Chưa có"`, kể cả lớp hậu kiểm `format_review_sections` cũng tự lọc bỏ nếu model lỡ sinh) → 3 mục cố định cách nhau 1 dòng trống: **`Những phần em đã thực hiện:`** (bóc từng việc cụ thể bằng ngôn ngữ đời thường qua `SPCK_PLAIN_LANGUAGE_RULE`, khen rõ đã chuẩn bị slide Canva/Google Slides, GitHub, web demo, ảnh biểu đồ), **`Điểm cần lưu ý & cải thiện:`** (nhắc khéo đúng điểm thiếu hồ sơ/chức năng/slide hoặc dán nhầm đường dẫn; ngắt hẳn lỗi tự lôi câu BTVN cũ từ `prior_comments`; cấm bịa giao diện nhập liệu khi bài là notebook), và **`Hướng thực hiện tiếp theo:`**.
     - Mở rộng thêm 4 trường optional tương thích ngược (`project_repo_url`, `project_demo_url`, `project_extra_notes`, `project_image_count`) cho cả `/generate-review` lẫn `/generate-final-presentation-review` (Buổi 14 Demo Day).
  3. **Truyền đủ metadata từ `web/` & hiện badge kiểm tra hồ sơ SPCK ngay trên thẻ học viên (`web/src/lib/actions/reviews.ts`, `sessions/[id]/page.tsx`, `review-list.tsx`, `review-editor.tsx`):** hiển thị nhanh `💻 Đề tài`, `🎞️ Slide Canva`, `💻 GitHub`, `🌐 Demo (Streamlit)`, `🖼️ N ảnh` và các badge cảnh báo vàng (`⚠️ Chưa nhập SPCK`, `⚠️ Thiếu chức năng`, `⚠️ Thiếu slide`, `⚠️ GitHub dán nhầm Drive`...) ở cả Buổi SPCK (10–13) lẫn Buổi 14.
- **Kiểm thử:** `ai-service/` pytest **160/160 PASS** (thêm `test_spck_project_audit.py` + cập nhật `test_periodic_test_review.py` & `test_review_sections.py`); `web/` `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi 0 cảnh báo, `pnpm test` **638/638 PASS** (56 files, thêm `spck-project-audit.test.ts`), `pnpm build` PASS (`25/25` routes). Đã merge `develop` → `main` và đẩy lên production.

Cập nhật bởi: Gemini

---
## 🎬 Nâng Cấp Đồ Họa Điện Ảnh 3D · Câu Cá 20 Bậc Cần / 28 Cá Thật / 9 Đột Biến · Hệ Thống Góp Ý Game · Chống Xuyên Vật Thể 100% & Tinh Gọn Chữ 3D/HUD + Fix Hiển Thị Phòng 3D Học Viên (2026-12-13, bởi: Gemini — nhánh `fix/student-room-3d-visibility`, đã merge `develop` → `main` deploy production)
- **Phần 1 — Fix học viên không thấy nút `Phòng 3D` khi giáo viên mở Phòng 3D cho lớp (`Lớp CSA06`):**
  - **Gốc lỗi (3 nguyên nhân kết hợp):** (1) trên màn hình `< 478px` (điện thoại / cửa sổ chia đôi), thẻ Hero `overflow-hidden` cắt khuất 100% pill thứ 3 `Phòng 3D` và trên Desktop chữ xám mờ khó nhận ra; (2) `StudentSectionTabs` và màn hình chờ `/room-3d` không lắng nghe Realtime khi thầy bấm `🔓 Mở HS` dẫn tới kẹt `staleTimes.dynamic = 60s`; (3) `login()`/`logout()` chưa gọi `revalidatePath("/", "layout")`.
  - **Đã sửa:** tách nút **`🎮 Phòng 3D`** sắc Teal–Cyan nổi bật chống cắt khung ở mọi cỡ màn hình (`320px → 4K`, giữ nguyên Header 3 tab) trong `section-tabs.tsx` + `layout.tsx`; thêm kênh Realtime sảnh lớp `classroom3d_access:${classId}` (`room-access.ts`, `transport.ts`) + tự kiểm tra tươi `user_avatars.config` từ DB khi mount/chuyển tab/focus và tự mở phòng từ màn chờ `paused-notice.tsx`; xóa Router Cache khi `login`/`logout` (`actions/auth.ts`).
- **Phần 2 — Hệ thống Câu Cá Biển Thực Tế, Phím `1` Mở Cần 3D, 20 Bậc Cần & Cá Đột Biến (`ocean-angler.ts`, `ocean-angler.test.ts`, `ocean-fishing-cast-3d.tsx`, `hud/ocean-angler-hud.tsx`, `avatar-3d.tsx`, `classroom-scene.tsx`, `classroom-experience.tsx`):**
  1. **Túi Đồ & Phím `1` Rút/Cất Cần Câu 3D đồng bộ Multiplayer (`0` migration DB, `0` dep mới):** tặng sẵn *Cần Tre Tân Thủ (Bậc 1)* + *15 Mồi Giun* + *3 Mồi Tôm* (+ *Mồi Cám Gạo miễn phí vô hạn*); nhấn phím **`1`** (hoặc ô `[1]` trên Dock) rút/cất Cần Câu 3D trên tay phải nhân vật (`FishingRodHandMesh3D` có máy cuốn dây, 4 khoen dẫn & hào quang phát sáng theo bậc cần, đồng bộ `MovePacket.fishingRodTier` cho cả lớp thấy); phím **`I`** hoặc nút **`🎒 Túi đồ`** mở nhanh Túi đồ 4 tab.
  2. **Quăng Cần 3D Trực Tiếp Ngoài Bờ Biển, Cầu Cảng, Quần Đảo & Ngay Trên Tàu Ngoài Khơi:** nhấn **`[E]`** khi cầm cần tạo dây cước cong 3D (`THREE.Line` 60 FPS) nối từ đầu cần xuống Phao nổi nhấp nhô + sóng gợn → cá cắn giật phao `❗ CÁ ĐỚP MỒI!` → thanh căn lực kéo mở rộng vùng Hồng tâm theo Bậc cần & Cấp nâng cấp.
  3. **28 Loài Cá Ngoài Đời Thật (4 vùng nước) & 9 Đột Biến Quý Hiếm:** Cá Trích, Cá Nục, Cá Chim, Cá Hề, Cá Hồng Đỏ, Cá Mú Sao, Tôm Hùm Bông, Cá Thu Ngừa, Cá Ngừ Vây Vàng/Vây Xanh, Cá Kiếm, Cá Cờ Marlin, Cá Đuối Manta, Cá Mặt Trăng Mola, Cá Đèn Lồng, Cá Vây Tay Cổ Đại, Mực Đại Vương, Cá Hoàng Đế Oarfish, Cá Nhám Voi... kết hợp **9 trạng thái Đột biến** (*Tự nhiên, ✨ Vảy Bạc `×1.45`, 🤍 Bạch Tạng `×1.85`, 🧪 Phát Sáng Neon `×2.4`, ❄️ Pha Lê Băng `×3.0`, 🌟 Hoàng Kim `×3.8`, ⚡ Sấm Sét `×4.8`, 🌈 Cầu Vồng Rainbow `×6.8`, 🌌 Tinh Hà Vũ Trụ `×10.0`*), bán cá nhận `Xu` (`+15%` tại Quầy Hải Sản Bến Cảng 3D), mua đủ **20 Bậc Cần Câu** và cường hóa `+1 → +5`.
- **Phần 3 — Nâng Cấp Pipeline Đồ Họa Điện Ảnh 3D Thế Hệ Mới (`cinematic-postfx-3d.tsx`, `glsl-shaders.ts`, `graphics-preset.ts`, `classroom-environment.tsx`, `world-panorama-3d.tsx`, `avatar-3d.tsx` — `0` gói npm ngoài mới, tận dụng trực tiếp `three/examples/jsm/postprocessing/` & `@react-three/drei`):**
  1. **Pipeline Hậu Kỳ Điện Ảnh (`CinematicPostFX3D`):** bộ đệm HDR `HalfFloatType` 16-bit kèm khử răng cưa phần cứng `2x–4x MSAA` (`0` mờ chữ Sprite Tiếng Việt) + **`UnrealBloomPass` (Selective HDR Mipmap Bloom)** làm đèn lồng, biển Neon, cửa sổ cao ốc, vệt nắng biển và cần câu thần thoại tỏa hào quang dịu + **`StylizedCinemaGradeShader`** cân chỉnh màu Split-Toning ấm/mát & Vignette quang học + `OutputPass` ACES Filmic.
  2. **Bóng Đổ Mềm `PCSS SoftShadows` & Khung Bóng Bám Nhân Vật Nét Gấp 9 Lần (`FollowSunShadowLight3D`):** thu gọn frustum bóng từ `±116m` toàn đảo về `±36..38m` trượt theo nhân vật kèm khóa bước lưới **Texel Snapping** (`0` rung bóng khi đi bộ, tăng mật độ điểm ảnh bóng `> 9×`) kết hợp `SoftShadows` tán xạ mềm và hạt bụi nắng / đom đóm khí quyển GPU 1 Draw Call (`AtmosphericLightMotes3D`).
  3. **Đại Dương Sóng Nổi 3D `Gerstner` + Phản Chiếu Bầu Trời `Schlick Fresnel` + Bầu Trời `Rayleigh/Mie` & Nhân Vật `Fresnel Rim-Light`:** lưới mặt biển chia `120×120`–`144×144` đỉnh uốn sóng 3D thật ngoài khơi (tự êm dần sát bờ cát), tán xạ ngọc lục bảo xuyên đỉnh sóng (`Subsurface Scattering`), phản chiếu trời chân trời Fresnel & dải nắng vàng êm; bầu trời mây tầng có viền nắng bạc (`Silver-Lining`) & sao đêm lấp lánh; vật liệu da/tóc/áo nhân vật tích hợp `enhanceStylizedCharacterMaterial` nổi khối 3D tròn mượt; mặc định bật **`✨ Cao HD`** (lưu `localStorage`, có nút đổi 1 chạm góc trên phải cho máy yếu).
- **Phần 4 — Hệ Thống Góp Ý & Duyệt Cải Tiến Trò Chơi 3D (`supabase/migrations/20261213130000_room3d_feedbacks.sql`, `game-feedback.ts`, `game-feedback.test.ts`, `actions/room3d-feedback.ts`, `hud/game-feedback-dialog.tsx`, `classroom-experience.tsx`, `teacher/classes/[id]/page.tsx`):**
  1. **Học viên gửi góp ý ngay trong Phòng 3D (`💡 Góp ý`):** đánh giá `1–5 ⭐`, chọn 6 chủ đề (`✨ Ý tưởng mới`, `🎣 Câu cá & Đại dương`, `🕹️ Mini-game & Xe cộ`, `🎬 Đồ họa & Độ mượt`, `🐛 Báo lỗi / Kẹt map`, `💬 Góp ý khác`), tự động đính kèm vị trí khu phố/tuyến đường đang đứng + mức Đồ họa 3D hiện tại, kiểm duyệt ngôn từ sư phạm (`checkEducationalContent`), xem lại lịch sử trạng thái & phản hồi của thầy giáo và xóa góp ý của mình qua `ConfirmDialog`.
  2. **Giáo viên xem lại & tổng hợp cải tiến ở cả 2 nơi (nút `💡 Góp ý` kèm badge đếm mới trong Phòng 3D VÀ nút `💡 Góp ý 3D` ngay cạnh `🎮 Phòng 3D` tại `/teacher/classes/[id]` không cần tải WebGL):** lọc theo chủ đề / trạng thái / gộp xuyên tất cả các lớp mình dạy, chuyển trạng thái `🆕 Mới gửi → 🛠️ Ghi nhận làm → ✅ Đã cải tiến`, viết ghi chú phản hồi cho học viên, xóa qua `ConfirmDialog`, và bấm 1-click **`📋 Copy tổng hợp để cải tiến`** xuất bản tóm tắt Markdown gom theo từng nhóm tính năng để đối chiếu nâng cấp.
  3. **Lưu trữ bền vững + Fallback 0-downtime:** ưu tiên bảng `public.room3d_feedbacks` (RLS chặt: chỉ tác giả & GV lớp đọc/xóa, GV cập nhật trạng thái/phản hồi); nếu DB chưa kịp dán migration `20261213130000_room3d_feedbacks.sql` thì tự động fallback sang `user_avatars.config` (`room3dFeedbackItems` / `room3dFeedbackAdmin`) hoạt động xuyên thiết bị Học viên → Giáo viên ngay tức thì.
- **Phần 5 — Chống Đi Xuyên Toàn Bộ Vật Thể 3D (`0` Clipping / Tunneling) & Tinh Gọn Toàn Bộ Chữ 3D / HUD (`layout.ts`, `city-fleet.ts`, `city-life.ts`, `classroom-scene.tsx`, `sprite-label-3d.tsx`, `city-outer-districts-3d.tsx`, `codeluma-city-3d.tsx`, `city-coastline-3d.tsx`, `city-buildings-3d.tsx`, `city-buildings.ts`, `city-street-food.ts`, `city-street-food-3d.tsx`, `ocean-fishing-cast-3d.tsx`, `city-jam-stage-3d.tsx`, `classroom-experience.tsx`):**
  1. **Nâng cấp Động cơ Va chạm Quét + Tự động đẩy thoát chồng lấn (`depenetrateCircleFromColliders` / `depenetratePointFromBoxes`):** khắc phục triệt để lỗ hổng cũ khi nhân vật đứng sát mép vật thể (`0.98 * radius`) bấm lướt `Shift` hoặc lái xe làm bỏ qua `sweptCircleIntersectsAABB`; nâng mật độ lấy mẫu quét lên `≤ 0.10m` (`512` mẫu) và tự động trượt đẩy nhân vật ra ngoài ngay khi vừa đứng dậy khỏi ghế hoặc xuống xe sát vật cản.
  2. **Phủ kín Collider AABB & Body-Push cho toàn bộ vật thể 3D trong thành phố & hải đảo:** bổ sung collider cho Tàu điện đỗ tại ga (`col-parked-metro-train`), Trực thăng đỗ, Đĩa bay UFO đỗ, Quầy Chợ Cá & Cần Câu Bến Cảng (`col-harbor-tackle-shop`), Hải đăng Đông-Bắc (`col-coast-lighthouse`), 6 cột Chòi Hoàng Hôn, toàn bộ sàn Đu quay Ngựa gỗ + quầy vé + xe điện đụng Carnival, chòi cứu hộ + lâu đài cát + giá ván lướt sóng + ghế dù bãi biển, 3 nhà chờ xe buýt, khán đài/lưới gôn/băng ghế sân bóng/vách lòng chảo Skatepark/cổng đua Go-Kart, loa sân khấu nhạc, tủ Locker/cây nước/thùng rác/chậu cây/trụ cổng đá Học viện, trụ cứu hỏa/hòm thư, 32 thân cây xanh/dừa/anh đào, 8 cột biển chỉ đường, 8 chân cổng chào phố, bàn ghế vỉa hè, cột cờ/bia chủ quyền/hải đăng/chùa/nhà giàn trên 6 Quần đảo Việt Nam, và đẩy thân động (`resolveShuttleAndNpcBodyPush`) với 3 Xe Hàng Rong Di Động.
  3. **Tinh gọn toàn bộ chữ 3D & HUD ngắn gọn, thoáng mắt:** `SpritePillLabel` mặc định chỉ hiển thị **1 dòng ngắn gọn** (`showSubtext = false`, thu gọn kích thước pill & tầm hiện `8m–15m`), rút ngắn toàn bộ biển tên tòa nhà/khu phố/quầy ăn (`🚆 Ga Tàu Điện`, `🏫 Học Viện`, `🏬 Trung Tâm TM`, `🏙️ Tháp SkyTower`, `🎣 Chợ Cá & Cần Câu`...), rút ngắn toàn bộ thanh nút tương tác `[E]` từ 45–70 ký tự xuống còn **10–22 ký tự** (`🚆 Lái Tàu điện`, `🛳️ Lái Du thuyền`, `🪑 Ngồi ghế`, `🚪 Mở cửa`, `🎣 Câu cá`, `🛗 Thang máy`, `Đứng dậy`...) và cô đọng các thông báo `showToast`.
- **Kiểm thử:** `web/` `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi 0 cảnh báo, `pnpm test` **631/631 PASS** (55 files), `pnpm build` PASS (`25/25` routes). **Đã merge `develop` → `main` và đẩy lên production (user có thể dán thêm migration tùy chọn `supabase/migrations/20261213130000_room3d_feedbacks.sql` trên Supabase SQL Editor bất kỳ lúc nào; khi chưa dán vẫn chạy bình thường nhờ fallback `user_avatars.config`).**

Cập nhật bởi: Gemini

---
## 🩹 Fix triệt để lấy bài Submission đa tệp & bắt tải động trên MindX LMS (2026-12-09, bởi: Gemini — nhánh `feature/city-3d-mega-upgrades`, đã merge `develop` → `main` deploy production)
- **Triệu chứng thực tế user báo (ảnh chụp popup `BH-CSA06-Lesson 4-Huỳnh Đoàn Nguyên Giáp-Practice task 1`):** bài nộp có 2 file (`1794676075361-quad.ipynb` + `1794676082130-wth.txt`) bị dừng báo lỗi `✕ File "quad.ipynb" không phải Jupyter Notebook hợp lệ (không đọc được JSON)`, không lấy bài và chấm được.
- **Gốc lỗi (4 nguyên nhân kết hợp):**
  1. `lms-page-reader.js` trước đó gộp chung tất cả file vào `visibleFileName = extractedNames[0]` (`1794676075361-quad.ipynb`) rồi truyền vào `guessFileNameFromUrl(url, visibleFileName || ...)` — hàm này ưu tiên `fallbackName` trước cả URL nên **ghi đè tên mọi tệp thứ 2 (`1794676082130-wth.txt`) thành `quad.ipynb`**, đồng thời làm `matchesVisibleFile` luôn trả `true` theo `item.name === name`! Khi tải nội dung text của `wth.txt` nhưng kiểm tra dưới tên `quad.ipynb`, `wrongHwPayloadMessage` parse JSON thất bại và chặn cả bài nộp.
  2. Trong `captureDynamicSubmissionDownload`, `interceptedFetch` kiểm tra `isLikelyAttachmentUrl(reqUrl)` **trước** `ct.includes("application/json")` (và `onXhrLoad` chưa kiểm `this.status` 2xx + chưa bóc Blob JSON), khiến khi LMS gọi API xin presigned URL (`GET /api/.../download?...` trả `{"data":{"signedUrl":"https://s3..."}}`), tiện ích bắt nhầm chính JSON wrapper đó làm bytes của `.ipynb` (`!Array.isArray(nb.cells)` → báo lỗi notebook hỏng). Ngoài ra thẻ `<svg>` nút tải `[↓]` có `tagName === "svg"` chữ thường nên so sánh `=== "SVG"` không khớp, và chuỗi đường dẫn tương đối `/...` trong React Fiber từng bị biến thành URL SPA giả `https://lms.mindx.edu.vn/...` mà không tự fallback sang bấm nút tải thật.
  3. `background.js` `ensureCodeLumaGradingWorkerTab()` dùng `.includes("/teacher/assignments")` nên nhận nhầm cả tab `/teacher/assignments/project` hoặc `/help` (nơi không mount worker), và không tự `chrome.tabs.reload` tab `/teacher/assignments` cũ đã mở từ trước khi Reload Extension.
  4. `ai-service/app/storage.py` `ipynb_to_text` dùng `utf-8` thay vì `utf-8-sig` (gặp UTF-8 BOM sẽ lỗi `JSONDecodeError`) và chưa đọc `worksheets` của `nbformat` v3.
- **Đã sửa (Extension v1.4.1 + Web + AI Service):**
  1. **`lms-page-reader.js`:** khóa vùng quét sau tiêu đề `Submission` (loại 100% link Google Sheets/đề bài phía trên), tách riêng từng dòng tệp thành `slots[]` cô lập hoàn toàn (`slotIndex`, `rowEl`, `visibleName`, `rowAnchors`, `downloadTriggers` nhận chuẩn cả `<svg>`), không bao giờ ghi đè tên file khác đuôi từ URL thật; sửa `captureDynamicSubmissionDownload({ slotIndex, expectedFileName })` bóc presigned URL từ JSON API trước khi coi là file, lọc HTTP 2xx, giữ bản gốc `TRUE_ORIG_*` + khiên hậu thuẫn 320ms an toàn khi tải nhiều file liên tiếp.
  2. **`content-lms.js`:** `fetchOpenModalFilesIntoRam` tải lần lượt đủ mọi `slots` và **tự phục hồi (Self-Healing)** — nếu link tĩnh lỗi hoặc trả nhầm HTML / XML lỗi S3 / JSON không hợp lệ thì tự động bấm nút tải `[↓]` thật của đúng dòng file đó để bắt Blob / presigned URL vào RAM; `wrongHwPayloadMessage` nhận diện thêm mã hóa DLP, lỗi XML S3, BOM `\uFEFF` và `nbformat` v3 (`worksheets`).
  3. **`background.js`:** `isExactDailyAssignmentsUrl` chỉ khớp đúng `/teacher/assignments`, tự `chrome.tabs.reload` nếu tab cũ mất kết nối content script sau khi Reload Extension, và `fetchUrlIntoBase64` tự bóc presigned URL nếu API trả JSON bọc link.
  4. **`ai-service/app/storage.py` + `web/src/lib/ipynb-text.ts` + `lms-homework-queue-panel.tsx`:** hỗ trợ UTF-8 BOM (`utf-8-sig`) & `nbformat` v3 `worksheets`, đồng bộ `rowsRef` tránh stale state khi chấm.
- **Kiểm thử:** `node --check` cả 4 file Extension OK; `web/` `pnpm test` **620/620 PASS** (53 files — gồm bộ test tích hợp `node:vm` chạy thẳng `lms-page-reader.js` trên popup 2 file `quad.ipynb` + `wth.txt` & API JSON presigned URL), `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi; `ai-service/` `pytest` **150/150 PASS**. **Bước user cần làm trên trình duyệt:** mở `chrome://extensions` bấm **Reload (`↻`)** tiện ích `CodeLuma → MindX LMS Bridge` (lên `v1.4.1`), rồi **F5** lại tab MindX LMS và bấm chấm lại.

Cập nhật bởi: Gemini

---
## 🩹 Fix chấm LMS bắt nhầm link (2026-12-09, bởi: Claude — trên nhánh `feature/city-3d-mega-upgrades` theo yêu cầu user, chưa commit)
- **Triệu chứng:** bài `1795877006066-ls3.ipynb` (notebook đúng, đủ yêu cầu) bị AI chấm < 50đ với lý do "File nộp là trang Google Sheets trống" → tự điền Request redo.
- **Gốc lỗi:** `extensions/codeluma-lms-bridge/lms-page-reader.js` `readOpenSubmissionModal` quét `<a>` + React Fiber rất rộng, nhận MỌI URL https dưới key `url/link/href…` (kể cả `docs.google.com`), dừng ở URL đầu tiên, rồi gán tên file hiển thị `.ipynb` cho URL đó (bộ lọc timestamp chỉ chạy khi ≥2 URL). Tải về là HTML → `ipynb_to_text` parse JSON fail → gửi nguyên HTML cho Gemini.
- **Đã sửa (3 lớp):** (1) reader: chặn host `docs/drive/sheets/forms/sites/colab.research.google.com` (`NON_FILE_DOC_HOST_RE`), `buildVisibleFileMatcher` — chỉ nhận URL khớp timestamp/tên file đang hiển thị, không khớp → trả rỗng để rơi về `captureDynamicSubmissionDownload` (bấm nút tải thật); (2) `content-lms.js` `wrongHwPayloadMessage`: file không phải .html mà nội dung là HTML, hoặc `.ipynb` không parse được JSON `cells` → báo lỗi, KHÔNG gửi chấm; (3) `ai-service/app/storage.py` `ipynb_to_text`: notebook hỏng → gắn `[CẢNH BÁO HỆ THỐNG]` + 2 test mới.
- **Kiểm:** pytest 149/149 pass; `node --check` 2 file extension OK. **Chưa test trên LMS thật** — cần Reload extension + F5 LMS rồi chấm lại bài Tô Khải Duy (CSA29 Lesson 2). Trade-off: nếu file thật nằm sau URL không chứa tên/timestamp và bắt tải động cũng hỏng → giờ báo lỗi thay vì chấm nhầm.

---
## 🎯 Trạng thái hiện tại (cập nhật gần nhất: 2026-12-09, bởi: Gemini)
**Nhánh vừa hoàn thành & deploy production (`main`):** `feature/city-3d-mega-upgrades` (tách từ `develop`, đã merge `develop` → `main` deploy production; **0 migration DB**, **0 dependency mới**).
**Đã hoàn thành trọn bộ 12 Nâng cấp Sáng tạo (4 Nhóm) + Khám phá Đại dương & Lặn biển Scuba 3D + Đại Đô Thị Mở Rộng `232m × 184m` (`18` Khu vực Tiếng Việt dễ nhận diện, Trung Tâm Thương Mại 2 Tầng, Tòa Tháp Cao Tầng 3 Tầng đi vào trong được, Bờ rào tường & Phòng học chân thực + Nút 1-Click "🏫 Tập trung Học viện" cho Giáo viên) (`60–144 FPS`, `0đ/tháng`):**
1. **Nhóm 1 — Đồng bộ Multiplayer Thế giới Mở & Tương tác Xã hội (`city-multiplayer-plus.ts`, `transport.ts`, `city-grand-prix-3d.tsx`, `classroom-scene.tsx`):**
   - **Đồng bộ Phương tiện 3D, Đồ cầm tay & Đi chung Xe/Du thuyền/Tàu ngầm (`Co-op Carpool, Yacht & Submarine`):** đồng bộ `isDriving`, `isDiving`, `vehicleId`, `heldPropKind`, `passengerOfUserId`, `passengerSeatIndex` qua `MovePacket` (`0` gói thừa khi đứng yên); cho phép bấm `[E]` ngồi ghế phụ Xe Mui Trần / Trực Thăng / Ca nô / **Tàu Ngầm Kính Cầu Nautilus (`2` ghế phụ)** hoặc tới **5 hành khách đứng/ngồi chung trên boong Du Thuyền Hoàng Gia** ngoài đại dương.
   - **Ném – Bắt Đồ Vật Vật Lý Giữa Các Học Viên & Úp Rổ 3D Trực Tiếp (`PropThrowPacket` / `PropCatchPacket`):** chuyền Đĩa bay, Bóng rổ, Vịt Debug cho bạn cùng lớp tự bắt dính trên không (`Combo Catch xN`) và ném bóng rổ ngoài phố lọt thẳng vào 2 vành rổ 3D ở sân NBA Street (`+2đ / +3đ`).
   - **Đua Xe F1 Đại Lộ & Đua Ca Nô 360° Quanh Đảo Nhiều Người (`CityGrandPrix3D`):** 2 Cổng Xuất phát Đèn Tín hiệu F1 tại Trường đua Go-Kart và Sunset Marina, mở phòng chờ 10s → đếm ngược `3-2-1 GO!` → đua trực tiếp qua 6 Vòm Cổng Hologram & ăn hộp vật phẩm **`?` Code Boost O(1)** bứt tốc Nitro.
2. **Nhóm 2 — Phòng Thí Nghiệm Lập Trình Sống & Sư Phạm 3D (`pedagogy-upgrades.ts`, `city-pedagogy-3d.tsx`, `hud/city-pedagogy-dialogs.tsx`, `hud/expo-project-dialog.tsx`, `hud/vscode-ide-dialog.tsx`, `actions/classroom3d.ts`):**
   - **Viết Code Python Điều Khiển Trực Tiếp Drone 3D Ngoài Bầu Trời (`drone_3d.py`):** hỗ trợ `drone.takeoff()`, `drone.forward()`, `drone.turn()`, `drone.color()`, `drone.pattern("heart"|"star")`, `drone.firework()`, `pet.dance()` ngay trong vòng lặp `for` của `VSCodeIdeDialog` → phóng Quadcopter Drone 3D vẽ vệt sáng trên bầu trời cho cả lớp xem trực tiếp.
   - **Gian Triển Lãm "Chơi Thử Live" & Gala Trao Giải Oscar Demo Day:** nhúng `<iframe sandbox>` chơi thử trực tiếp sản phẩm Web/Scratch ngay tại quầy (`resolveEmbeddableDemoUrl`), dán 3 Huy hiệu Oscar (`🏆 Sáng tạo`, `🎨 Giao diện`, `🧠 Thuật toán`) đồng bộ 0-DB và mở **Gala Vinh Danh Top 3 Oscar Demo Day**.
   - **2 Mini-Game Đấu Trường Sư Phạm Mới (nâng tổng lên 9 Mini-Game Đấu Trường):** **🌉 Cầu Kính Thuật Toán 6 Bậc (`glass_bridge`)** theo đúng lộ trình môn học (`Scratch/Game/App/Web/CS`) và **🛠️ Giải Cứu Trạm Server (`server_rescue` Co-op)** chạy vá 4 Tủ Server bốc khói & bắn `[F]` hạ nhiệt.
   - **Sự Kiện "🐛 Thả 10 Quái Vật Bug Bài Hôm Nay" & Sổ Bách Khoa BugDex:** Giáo viên bấm 1 nút rải 10 loài Quái vật Bug 3D theo bài học gần nhất khắp 12 khu phố để học viên bắn `[F]` / bấm `[E]` gỡ lỗi thu phục vào `Sổ BugDex` (`10` loài).
3. **Nhóm 3 — Thời Tiết Động 60 FPS, Thú Cưng Tiến Hóa 3 Cấp & Đại Dương Kho Báu (`world-life-upgrades.ts`, `city-world-life-3d.tsx`, `hud/city-fishing-dialog.tsx`, `avatar-3d.tsx`):**
   - **Thời tiết Động GPU `THREE.InstancedMesh` (1 Draw Call):** `🌸 Mưa Hoa Anh Đào`, `🌧️ Mưa Rào Lo-Fi`, `🌈 Cầu Vồng Đôi` bắc ngang vịnh biển và `🌠 Mưa Sao Băng Đêm` (`[E]` ước nguyện nhận Hào quang Sao Vàng + `30 Xu`).
   - **Thú cưng Tiến hóa 3 Cấp (`Lv.1 Ấu Thơ → Lv.2 Trưởng Thành → Lv.3 Huyền Thoại Vương Miện`)** theo tiến độ sản phẩm thật + tự quay sang nhảy thả tim chào nhau khi 2 bạn đứng gần.
   - **Câu Cá Thuật Toán (`12` loài `R → UR` lưu Sổ Thủy Cung) tại 3 Cầu Cảng / trên Tàu ngoài biển & 3 Hòn Đảo Kho Báu Bí Mật Ngoài Khơi (`🐢 Đảo Rùa Vàng`, `🪸 Đảo San Hô Phát Quang`, `🏴‍☠️ Đảo Hải Tặc Binary`).**
4. **Nhóm 4 — Sân Khấu Ban Nhạc Đồng Đội & Bộ Công Cụ Đạo Diễn Cho Giáo Viên (`jam-flycam-director.ts`, `city-jam-stage-3d.tsx`, `hud/city-jam-flycam-hud.tsx`, `hud/teacher-command-bar.tsx`):**
   - **🎵 Sân Khấu Ban Nhạc Mùa Hè 4 Nhạc Cụ Hòa Tấu 120 BPM (`🎹 Synth · 🎸 Guitar · 🥁 Trống · 🎷 Bass`):** lượng tử hóa WebAudio (`0 KB MP3`) + phím `A S D F G` & chế độ đệm tự động kèm sóng âm 3D.
   - **🎥 Drone Flycam Kỷ Yếu 3D (`MediaRecorder` xuất video `.webm` ngay trên trình duyệt, `0` tải server)** gửi nhóm Zalo phụ huynh & **⏱️ Hẹn Giờ Giải Lao Tự Động (`5p / 10p / 15p`)** báo chuông trước 30s và tự động khóa Phòng 3D khi hết giờ.
5. **Khám phá Đại dương, Lặn biển Scuba 3D (`[X]`), Tự động ngoi lên khi vào bờ & Quần đảo Hoàng Sa – Trường Sa – Hải đảo Việt Nam (`ocean-diving.ts`, `vietnam-archipelagos-3d.tsx`, `ocean-underwater-3d.tsx`, `hud/ocean-diving-hud.tsx`, `hud/city-expanded-map-dialog.tsx`):**
   - **Đi bộ thẳng từ Bãi Cát Vàng 38m / 3 Bến Cảng ra biển bơi sóng & bấm `[X]` lặn sâu xuống Đáy Đại Dương (`y = -6.75m` trên thềm đáy biển `y = -8.6m`)**, hoặc lái phương tiện thứ 13 **`🫧 Tàu Ngầm Kính Cầu Nautilus 360°` (`nautilus_sub`)** chở thêm 2 bạn cùng lặn ngắm đáy biển.
   - **Bộ giải Địa hình Bờ Biển & Tự động ngoi lên (`evaluateOceanSurfaceAndShore`):** khi thợ lặn bơi tiến vào triền dốc lục địa (`12.2m → 6.8m`) hoặc sườn san hô quanh các đảo ngoài khơi, cao độ tự nâng êm từ `-6.75m` lên `-1.52m` (0 đâm xuyên đá/cát) và ngay khi chạm Bãi Cát Vàng / bờ đảo (`≤ 6.8m` hoặc `≤ beachRadius`) tự động ngoi lên mặt nước, cởi đồ lặn Scuba và bước đi bộ trên bãi cát / cầu gỗ / quảng trường đảo.
   - **6 Quần Đảo & Hải Đảo Thiêng Liêng Việt Nam 3D (`VietnamArchipelagos3D`):** **🇻🇳 Quần Đảo Hoàng Sa** (Đảo Hoàng Sa · Phú Lâm · Tri Tôn nối cầu gỗ, Cột cờ Tổ quốc 5 cánh 3D tung bay, Cột mốc Chủ quyền `16°32′B · 111°38′Đ`, Hải đăng đỏ-trắng & Trạm khí tượng), **🇻🇳 Quần Đảo Trường Sa** (Trường Sa Lớn · Sinh Tồn · Đá Tây, Cột mốc `08°38′B · 111°55′Đ`, Chùa Trường Sa mái cong, rặng Bàng Vuông nở hoa & Hải đăng), **🏗️ Nhà Giàn DK1 Thềm Lục Địa Phía Nam** (4 chân thép cắm tận đáy biển `y = -8.6m` + Helipad chữ `H`), **🌋 Đảo Lý Sơn (Cổng Tò Vò)**, **🐢 Côn Đảo (Hải đăng Bảy Cạnh & Bảo tồn Rùa biển)** và **🌅 Đảo Ngọc Phú Quốc (Cầu Hôn)** — hỗ trợ cập tàu `[V]`, chào cờ `[E]` và hải trình nhanh từ Bản đồ `[M]`.
   - **Shader Mặt biển Trong suốt từ Dưới nước (`uOpacity = 0.22, depthWrite = false`), Đồ lặn Scuba 3D đồng bộ Multiplayer (`MovePacket.isDiving`), động cơ `🚀 Sea-Scooter`, 4 Mạch Khí Thủy Nhiệt nạp `100% Oxy`, 6 Quần xã Đáy biển, `InstancedMesh` 160 cá nhiệt đới, 6 Sinh vật Khổng lồ & 8 Cổ vật Tri thức lưu Sổ Hải Trình Đại Dương 3 Tab (`20` kỳ quan).**
6. **Mở rộng Bản đồ Đại Đô Thị `232m × 184m` (16 Khu vực), Đặt tên Tiếng Việt dễ nhận diện, 4 Con phố Thiết kế Đa dạng, 13 Quầy Đồ ăn & 3 Gánh Hàng rong Di động (`city-street-food.ts`, `city-street-food-3d.tsx`, `hud/city-street-food-dialog.tsx`, `hud/city-expanded-map-dialog.tsx`, `city-grabbables.ts`, `city-grabbables-3d.tsx`, `layout.ts`):**
   - **Mở rộng Bản đồ Đảo Chính thêm `+19.300 m²` (`172m × 136m → 232m × 184m`, `[-116..116, -92..92]`)** và dời đồng bộ toàn bộ Đường bờ biển 4 phía, Bãi Cát Vàng, 3 Bến cảng, 3 Cầu câu cá, đường đua Ca nô biển, 6 Quần xã đáy biển, 3 Đảo Kho báu & 6 Quần đảo Việt Nam (`SEA_NAVIGATION_BOUNDS` `[-285..285, -255..265]`, `camera.far = 650`).
   - **Đặt tên Tiếng Việt gần gũi, dễ nhận diện 100%:** Việt hóa rõ ràng cả **16 Khu vực (`CITY_DISTRICTS`)** (`⛲ Quảng Trường`, `🏫 Trường Học`, `🍜 Phố Ẩm Thực`, `🚲 Phố Hàng Rong`, `🏮 Phố Đèn Lồng`, `🥐 Phố Xe Đồ Ăn`, `🕹️ Khu Trò Chơi`, `🚀 Khu Triển Lãm`, `🌳 Công Viên Hồ Koi`, `⚽ Sân Bóng Đá`, `🏊 Hồ Bơi Biển`, `🏀 Sân Bóng Rổ`, `🎡 Khu Đu Quay`, `🏎️ Trường Đua Xe`, `⚓ Bến Du Thuyền`, `🔭 Đồi Thiên Văn`), **8 Tuyến Phố & Đại Lộ có tên riêng (`CITY_NAMED_STREETS`)** hiển thị trực tiếp theo thời gian thực trên huy hiệu góc trên trái HUD khi đi dạo (`detectCurrentNamedStreetOrArea`), **8 Cột Biển Chỉ Đường 3D nhiều hướng** tại các ngã tư, **4 Cổng Chào Phố 3D** và **5 nút lọc danh mục trên Bản đồ `[M]`** (`Tất cả (16)` · `🍜 Đồ ăn & Hàng rong (4)` · `🏫 Học tập & Triển lãm (3)` · `⚽ Thể thao & Trò chơi (5)` · `🌊 Công viên & Bến biển (4)`).
   - **4 Con Phố Vành Đai Mới với Kiến Trúc & Lát Đường Khác Biệt Hoàn Toàn + 13 Quầy Bán Đồ Ăn (`CITY_FOOD_STALLS`) + 3 Gánh Hàng Rong Di Động (`ROAMING_STREET_VENDORS`):**
     1) **`🍜 Phố Ẩm Thực Việt Nam` (Nam – Đông `z = 73.5`):** lát gạch gốm đỏ Terracotta, dàn dây đèn lồng đỏ-vàng giăng ngang phố, làn khói bếp nghi ngút, dãy bàn inox kèm ghế đẩu nhựa xanh/đỏ vỉa hè ngồi ăn thật (`seat-food-*`) với 4 quầy *Phở Bò Gia Truyền, Bánh Mì Hội An Giòn Rụm, Bún Chả & Thịt Xiên Nướng Than Hoa, Chè Bưởi & Tàu Hũ Trân Châu*.
     2) **`🚲 Phố Hàng Rong & Quà Vặt` (Bờ Tây `x = -95`):** lát gạch bông kem-vàng cổ điển, gánh hàng rong đòn tre đội Nón Lá & dù cầu vồng (*Gánh Ngô Nướng & Khoai Mật, Nước Mía Siêu Sạch & Trà Tắc, Xoài Lắc & Bánh Tráng Trộn*).
     3) **`🏮 Phố Đèn Lồng & Hoa Anh Đào` (Bờ Đông `x = +95`):** lát đá phiến xám xanh rợp bóng cây Hoa Anh Đào hồng nở rộ, đèn lồng đỏ chữ Á Đông (*Takoyaki & Cá Viên Chiên, Trà Sữa Trân Châu Đường Đen, Bánh Bao Nóng & Dimsum*).
     4) **`🥐 Phố Xe Đồ Ăn Bờ Bắc` (Bờ Bắc `z = -74`):** sàn gỗ ven biển Bắc với đoàn **Xe Van Bán Đồ Ăn Pastel cổ điển** & bàn ghế gỗ picnic hướng biển (*Xe Burger Phô Mai & Gà Rán, Xe Bánh Crepe Dâu & Kem Tươi, Xe Cà Phê Muối & Matcha Đá Xay*).
     5) **3 Gánh Hàng Rong Di Động (`60 FPS`):** *🚲 Xe Đạp Bánh Mì Nóng Giòn* (cô bán hàng đội Nón Lá đạp dọc Đại lộ Ngang), *🔔 Xe Kem Dừa Chuông Keng* (đi dọc Đại lộ Dọc) và *🍢 Xe Đẩy Cá Viên Chiên & Bắp Xào* (dạo quanh Phố Ẩm Thực & Bờ Biển Nam) — bấm `[E]` hoặc Click trực tiếp mở **`StreetFoodMenuDialog`** (12 món có ≥ 3 món **Miễn phí `0 Xu`**), cầm trực tiếp **6 món đồ ăn 3D Việt Nam mới trên tay** (`banh_mi`, `pho_bowl`, `skewer_bbq`, `grilled_corn`, `sugarcane_cup`, `burger_box` — nâng lên **20 đạo cụ 3D cầm tay** đồng bộ Multiplayer) và bấm **`😋 Ăn ngon`** trên thanh Dock để thưởng thức & nhận hiệu ứng tăng tốc Năng lượng 8 giây!
7. **Kiến trúc Phòng Học Thật Hơn, Bờ Rào Tường Khuôn Viên, Trung Tâm Thương Mại 2 Tầng, Tòa Nhà Cao Tầng 3 Tầng Đi Vào Trong Được & Nút 1-Click "🏫 Tập trung Học viện" (`city-buildings.ts`, `city-buildings-3d.tsx`, `hud/city-building-dialog.tsx`, `hud/teacher-command-bar.tsx`, `codeluma-city-3d.tsx`, `classroom-scene.tsx`):**
   - **Thiết kế Phòng Học & Đường Phố Chân Thực + Hệ thống Bờ Rào Tường Khuôn Viên (`CITY_PERIMETER_FENCE_SEGMENTS`):** nâng cấp toàn bộ vách kiến trúc có phào đá chân tường, nẹp gỗ bậu cửa, đố thoáng kính & cột trụ góc; bên trong Tòa Học Viện có ốp lam gỗ sồi chân tường (`Wainscoting`), 3 cửa sổ khung gỗ kèm rèm sáo ngang & chậu cây bậu cửa, 2 máy điều hòa treo tường báo LED `24°C`, dãy tủ Locker học viên 12 ngăn nhiều màu, cây nước nóng lạnh, bộ 3 thùng rác phân loại & thảm đón cửa; bao quanh Học Viện là **tường đá + hàng rào sắt mỹ thuật mạ đồng + bờ rào cây xanh cắt tỉa & Cổng Đá Hoa Cương đôi rộng `8.4m`**; quanh Công Viên Hồ Koi là **rào gỗ trắng sân vườn nở hoa hồng**; dọc vỉa hè có trụ nước cứu hỏa đỏ & thùng thư bưu điện.
   - **🏬 Trung Tâm Thương Mại 2 Tầng `CodeLuma Plaza` (`40m × 24m`, đi bộ tự do bên trong):** cửa kính cảm biến tự động mở khi lại gần, **Dynamic Multi-Floor Cutaway 60 FPS** (0 React re-render — tự ẩn sàn tầng trên khi đứng ở Tầng 1 và hiện đầy đủ khi lên Tầng 2!); Tầng 1 có đài nước pha lê, `💻 LumaStore` (nhận Laptop/Robot 3D miễn phí), `👗 CodeStyle Boutique` (mở thẳng Xưởng Trang Phục Avatar 3D ngay tại shop!), `📚 Nhà Sách Tri Thức`; đi bộ trực tiếp lên **🆙 Thang Cuốn Đôi 3D Phát Sáng** (có bậc thang chuyển động & lực trượt hỗ trợ) hoặc **🛗 Thang Máy Kính** lên **Tầng 2 (`+4.4m`)** có **`🍿 Rạp Chiếu Phim CGV CodeLuma`** (màn hình LED lớn + ghế VIP đỏ ngồi được + Trà sữa xem phim) & lan can kính giếng trời thể tích đặc chống rơi 100%.
   - **🏙️ Tòa Tháp Cao Tầng 3 Tầng `CodeLuma SkyTower` (cao `18.2m`, đi bộ cầu thang bộ 2 đợt hoặc đi Thang Máy Kính xuyên 3 tầng):** **Tầng 1 (`0m`)** Đại sảnh Lễ tân đá Granite → **Tầng 2 (`+4.4m`)** Văn phòng Startup AI mở trực tiếp **VS Code IDE** từ trên cao ốc → **Sân Thượng Tầng 3 (`+8.8m`)** Vườn treo Skydeck & Quầy Sky Lounge ngắm toàn cảnh 18 khu phố & biển đảo! Kèm **`🏪 Cửa Hàng Tiện Lợi 24/7 LumaMart`** (đi vào bên trong chọn bánh mì nóng/nước mát từ tủ lạnh phát sáng) & **`🥐 Tiệm Bánh Pháp Maison Bakery`**.
   - **🏫 Nút Giáo Viên 1-Click `"🏫 Tập trung Học viện"` luôn hiển thị sẵn trên thanh Điều khiển (kể cả khi thu gọn!) + `"💻 Tập trung & Ngồi khóa tại máy Học viện"`:** bất kể học viên đang ở Tầng 2 TTTM, Sân thượng Tầng 3 Tòa Cao Tầng, Cửa hàng 24/7, Phố Ẩm Thực hay đang bơi/lặn ngoài biển, chỉ 1 cú bấm của Giáo viên sẽ tự đóng các hộp thoại mua sắm, cởi đồ lặn/xuống xe, mở cửa Học Viện và đưa toàn bộ lớp về thẳng mặt sàn `y = 0` bên trong **Tòa Học Viện CodeLuma** đứng ngay ngắn trên thảm trung tâm đối diện bục giảng thầy giáo (hoặc khóa ngồi vào 16 bàn máy tính).
   - **Chống đi xuyên tường 100% + Kiến trúc Tường Cutaway Tương Phản Cao & 5 Cổng Mở 4 Hướng TTTM / 3 Cổng SkyTower + Định tuyến Click-to-Move Tự Tìm Cửa & Chống Đập Đầu Vào Tường + Chuẩn Hóa Font Tiếng Việt `Be Vietnam Pro` (`city-buildings.ts`, `city-buildings-3d.tsx`, `classroom-scene.tsx`, `sprite-label-3d.tsx`, `layout.ts`, `city-fleet.ts`, `classroom-experience.tsx`):** bỏ cơ chế tắt collider khi nhảy `Space`, bổ sung kiểm tra quét đoạn `sweptCircleIntersectsAABB` (`<= 0.16m`/mẫu) chống lướt xuyên tường mỏng ở mọi tốc độ; nâng cấp toàn bộ tường TTTM `CodeLuma Plaza`, Tòa Tháp `SkyTower` & `LumaMart 24/7` lên kiến trúc **`HighContrastCutawayWall3D`** (chân đá Granite đen `#0F172A`, thân gạch Terracotta/Đỏ đô/Sapphire tách biệt rõ với mặt sàn kem & đường phố, dầm mũ tường trên cùng bản rộng `0.58m` nhìn rõ 100% từ góc Isometric `43°`), mở đủ **5 cổng kính cảm biến tự động 4 hướng Nam · 2 Bắc · Tây · Đông kèm thảm đón khách viền vàng** cho TTTM (và **3 cổng Nam · Bắc · Đông** cho SkyTower); tích hợp thuật toán **`planSmartClickWaypoints`** tự dẫn nhân vật đi qua cổng mở gần nhất khi bấm từ trong nhà ra ngoài phố (hoặc ngược lại, tự xuống thang cuốn/cầu thang bộ nếu đang ở Tầng 2–3, tự dừng trước cửa đóng chờ bấm `[E]`) kết hợp bộ bảo vệ tự hủy đích sau `0.22s` khi gặp vật cản (0 chạy tại chỗ đập đầu vào tường); đồng bộ font `"Be Vietnam Pro"` + canvas `768px` không cắt chữ cho toàn bộ nhãn 3D/HUD (`0` lỗi font hay mojibake Tiếng Việt), đồ ăn chỉ mua trực tiếp tại cửa tiệm và giao diện HUD siêu gọn.
8. **Kiểm thử:** `web/` `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi 0 cảnh báo, `pnpm test` **617/617 PASS** (53 files), `pnpm build` thành công (`25/25` routes); `ai-service/` `pytest` **147/147 PASS**.

Cập nhật bởi: Gemini

---
**Trước đó (2026-12-08):**
**Nhánh vừa hoàn thành & deploy production (`main`):** `feature/lms-homework-grading` (tạo từ `develop`, đã merge `develop` → `main` deploy production; **0 migration DB**, **0 dependency mới**).
**Đã hoàn thành liên kết Chấm bài tập 2 chiều MindX LMS (`Submission / Mark Submission`) ↔ CodeLuma (`/teacher/assignments`) theo kiến trúc Hybrid 0-DB:**
1. **Hạ tầng cầu nối & chuẩn hóa dữ liệu (`web/src/lib/lms-homework-bridge.ts`, `lms-homework-bridge.test.ts` — 11 unit tests):**
   - Tách tiêu đề popup `Mark Submission` trên LMS (VD `BH-CSI04-Lesson 1-Đinh Duy Khôi-Practice task 1` hoặc mã lớp nhiều đoạn `BH-C4K-PTB36-ONL-HB-Lesson 10-...`), chuẩn hóa tên file bỏ tiền tố timestamp LMS (`1796534463053-...`), tự khớp chính xác **Khóa học + Đề bài (`Buổi N`)** trên CodeLuma.
   - Chuẩn hóa kết quả điền vào LMS theo chốt của user: **điểm `≥ 50`** giữ chế độ `Mark Submission` điền **`Score` thang `0–100`** + **`Note` chỉ gồm các gạch đầu dòng nhận xét chi tiết gọn sạch**; **điểm `< 50`** tự động chuyển sang **`Request redo submission`** (không điền điểm, điền câu dẫn yêu cầu làm lại kèm các gạch đầu dòng giải thích lý do tại sao phải làm lại bài vào `Note`).
2. **Nâng cấp Chrome Extension `CodeLuma → MindX LMS Bridge` lên v1.4.0 (`extensions/codeluma-lms-bridge/`):**
   - **Tải file bài nộp trực tiếp vào RAM (0 lưu ổ cứng Windows):** `lms-page-reader.js` + `background.js` trích xuất URL file đính kèm (qua `<a href>`, React Fiber props/hooks, hoặc cơ chế bắt signed URL động / `blob:` khi bấm nút tải mà chặn hộp thoại lưu đĩa) rồi `fetch` thẳng thành `base64` trong RAM — loại bỏ hoàn toàn bước Tải về → Giải nén tay, không xả rác thư mục `Downloads` và **né 100% lỗi phần mềm bảo mật DLP công ty tự mã hóa file khi lưu xuống ổ cứng**.
   - **Luồng 1 — Chấm lẻ 1-Click ngay trong popup `Mark Submission` trên LMS:** gắn thanh công cụ tự chọn sẵn đề bài tương ứng `Khóa + Buổi N` + nút **`✨ Chấm AI & Điền luôn`** (mượn phiên đăng nhập của tab CodeLuma `/teacher/assignments` đang mở hoặc tự mở tab nền `lms_worker=1`, tự giải nén `.zip` trong RAM qua `extractZipForGrading` → gọi `gradeFiles` → tự tích `Mark Submission` + điền `Score` + điền `Note` ReactQuill; GV kiểm tra rồi tự bấm `Save`).
   - **Luồng 2 — Gom chấm hàng loạt từ bảng `Mark Submission`:** gắn thanh chọn cột `Homework N` / tất cả ô `Submitted` + nút **`⚡ Gom sang CodeLuma chấm hàng loạt`**; khi có kết quả đẩy từ CodeLuma về thì gắn huy hiệu `⚡ <điểm>đ` cạnh ô `Submitted`, mở popup là **tự điền tức thì (`0ms`)**, và khi điền xong bài cuối + đóng popup (`Save`) thì **tự động xóa sạch 100% bộ nhớ tạm** sau 3.5 giây.
3. **Panel Hàng đợi & Worker trên trang Bài tập hàng ngày (`web/src/app/(teacher)/teacher/assignments/lms-homework-queue-panel.tsx`, `page.tsx`):**
   - Bình thường ẩn hoàn toàn (`0px`), chạy nền đồng bộ danh mục Khóa/Đề sang Extension và phục vụ yêu cầu chấm 1-click từ popup LMS.
   - Khi nhận gói bài hàng loạt từ LMS: giữ bytes file duy nhất trong React `useRef` RAM (xóa ngay gói bytes tạm bên Extension), chỉ lưu nháp metadata nhẹ vào `localStorage` (`codeluma_lms_hw_batch_draft_v1`), hỗ trợ **`Chấm tất cả`** kèm thanh tiến trình (tự dừng nếu gặp lỗi quota AI), sửa tay `Score`/`Note` từng em và **`Đẩy điểm sang LMS`** (đẩy xong xóa sạch ngay cả RAM lẫn `localStorage` trên CodeLuma).

Cập nhật bởi: Gemini

---
**Trước đó (cùng ngày 2026-12-08, nhánh `feature/classroom-3d-world`, đã áp migration `20261207150000_user_avatars.sql` & merge `develop` → `main` deploy production):**
**Đã hoàn thành trọn vẹn cả 6 giai đoạn Thế giới Lớp học 3D CodeLuma (`three@0.187.0` + `@react-three/fiber@9.8.2` + `@react-three/drei@10.7.9`, nạp động `next/dynamic(..., { ssr: false })` → 0 KB ảnh hưởng trang khác):**
1. **GĐ 1 — Kiến trúc 4 Phòng Đảo Nổi Diorama tách bạch (0 chồng hình) & Cảm giác Di chuyển Game (`layout.ts`, `classroom-environment.tsx`, `classroom-scene.tsx`):**
   - Tách thành **4 không gian chuyên biệt** chuyển 1 chạm ở thanh đáy (`🏫 Lớp học` · `🚀 Triển lãm` · `⚽ Sân chơi`) + tự động chuyển sang **`🏟️ Đấu trường 3D`** trống sạch 100% (0 bàn ghế cản đường) mỗi khi mở Mini-Game; bỏ tường kín 2 bên/phía trước để góc nhìn thoáng 360°.
   - **Góc nhìn Isometric 3D mặc định** (kiểu *Fall Guys / Animal Crossing*, `WASD` trực quan lên/xuống/trái/phải + cuộn zoom mượt; phím `C` đổi sang góc Thứ 3 xoay chuột trái/phải tự do hoặc Thứ 1).
   - **Game Feel nâng cao:** gia tốc/giảm tốc mượt + nghiêng thân khi chạy/lướt, **Double Jump (`Space`×2)** có Coyote Time 120ms, **Dash lướt nhanh (`Shift`)**, **bóng tròn Contact Shadow** dưới chân căn điểm đáp chuẩn 100%, và **HUD tối giản <10% màn hình** (Bảng Giáo viên mặc định thu gọn, Tiện ích gom 1 menu, Emote/Chat dạng popover gọn gàng).
2. **GĐ 2 — Multiplayer Realtime theo `class_id`, 9 Emote & Bảng Quyền năng Giáo viên (`transport.ts`, `emotes.ts`, `teacher-command-bar.tsx`):**
   - Tầng `ClassroomTransport` chạy trên Supabase Realtime Presence + Broadcast với `WaypointSyncController` (~0 gói/s khi đứng/ngồi, ≤3 gói/s khi đi + nội suy 60 FPS) bảo vệ hạn mức 0đ/tháng.
   - Đủ 9 hành động vui (`1–9`: Giơ tay hỏi bài, Xong bài rồi, Vỗ tay, Pháo hoa 3D, Nhảy ăn mừng, Thả tim, Trà sữa, Đang Debug, Coder Tốc độ), 8 câu nói nhanh 1 chạm, khung chat ngắn lọc qua `checkEducationalContent`.
   - Teacher Command Bar: 4 chế độ phòng (`🔓 Tự do`, `💻 Tập trung code`, `🎤 Demo Day`, `🔒 Khóa phòng`), `📣 Tập hợp`, `🎉 Pháo hoa toàn lớp`, `🔔 Rung chuông`, `🔦 Bay tới HV giơ tay`, bật/tắt chat tự do và **`📺 Chế độ Chiếu TV`**.
3. **GĐ 3 — Tủ đồ Avatar 3D 360°, Thú cưng Lập trình & Mở khóa theo Tiến độ thật (`avatar.ts`, `avatar-3d.tsx`, `avatar-studio-dialog.tsx`, `20261207150000_user_avatars.sql`, `actions/classroom3d.ts`):**
   - Xưởng Avatar 3D xoay 360° trực tiếp: màu da, 10 kiểu tóc, 8 màu tóc, 12 áo hoodie, 6 màu quần, 6 phụ kiện đầu, 4 kính mắt, 4 balo/cánh/jetpack, 3 hào quang chân, và **4 Thú cưng 3D** chạy/bay theo sau (Vịt cao su Debug, Mèo Coder, Rồng Pixel mini, Robot Luma).
   - Mở khóa tự động từ dữ liệu thật (`drive_links`, % hoàn thiện `projects`, số góp ý `project_comments`), lưu bảng `user_avatars` (RLS chặt: tự sửa, bạn cùng lớp & GV lớp đọc được).
4. **GĐ 4 — Hành lang Triển lãm Sản phẩm 3D & Sân khấu Demo Day (`classroom-environment.tsx`, `expo-project-dialog.tsx`):**
   - Dọc tường phải sinh tự động gian trưng bày 3D từ bảng `projects` thật kèm ảnh ImgBB; đi tới bấm `E` hoặc click mở thẳng popup tái sử dụng `ProjectCard` + `CommentSection` thật.
   - Thầy mời học viên lên bục Demo Day chiếu sản phẩm thật lên màn TV 3D khổng lồ, quay Đèn Spotlight 3D bốc thăm 1 bạn hoặc chia 2–4 Đội A/B/C/D phát sáng trên sàn.
5. **GĐ 5 — 5 Mini-Games 3D Hành động & Đồ chơi Vật lý trong phòng (`minigames.ts`, `minigame-objects-3d.tsx`, `minigame-overlay.tsx`, `ai-service` `POST /generate-classroom-quiz`):**
   - **Đồ chơi vật lý luôn mở trong phòng:** 3 **Bệ phóng Nhảy Cao (Jump Pads)** hất vọt qua bàn, 2 **Dải Sàn Tăng Tốc Turbo**, **Quả bóng đá vật lý** tính bàn thắng 2 khung thành, và phím **`F` bắn Tia Luma Spark** vui nhộn (trúng bạn bè nổ pháo giấy + bật nhẹ vui mắt, trúng Boss trừ máu).
   - **🐉 Boss Raid: Diệt Trùm MEGA BUG 404 (Co-op):** Trùm khổng lồ giữa lớp có thanh HP theo sĩ số + **tia Laser đỏ quét 360°** (nhảy `Space` né tia!) + nhặt Ngọc Code (-3 HP) hoặc bấm `F` bắn Tia Luma (-1 HP) + bảng MVP sát thương.
   - **🌋 Sàn Dung Nham Code (Floor Is Lava kiểu Fall Guys):** lưới 5×5 gồm 25 ô gạch ký hiệu code (`if`, `for`, `def`, `<div>`, `bug`, `AI`) cảnh báo vàng rồi sụp xuống biển dung nham, sinh tồn qua 6 vòng.
   - **💎 Đua Săn Ngọc Code Siêu Tốc (60s):** Lam Ngọc (`+10đ`), Sao Vàng bay cao trên đỉnh Bệ Phóng (`+30đ`), Ngọc Sấm Sét (Nam châm + Turbo 6s), Bẫy Bug đỏ (`-15đ`), nhân chuỗi Combo tới `x4` + Bục Top 3.
   - **⚡ Đấu trường Trắc nghiệm AI (A/B/C/D)** và **🚦 Đèn Đỏ – Đèn Xanh (Code Freeze)**.
   - Biển tên nhân vật trên đầu tinh gọn sạch sẽ (đã bỏ nhãn `"Nhà sáng tạo 100%"`, chỉ hiện tên học viên / `👑 Tên thầy`).
6. **GĐ 6 — 3 Bản đồ Chủ đề, Bảng trắng Vẽ chung 3D, Âm thanh WebAudio & Photo Booth PNG (`whiteboard-dialog.tsx`, `audio.ts`):**
   - 3 bản đồ đổi tức thì: *Studio Lập trình*, *Trạm Vũ trụ CodeLuma*, *Đảo Công viên Sáng tạo*.
   - Bảng trắng 3D vẽ chung đồng bộ realtime + xuất PNG; âm thanh WebAudio tổng hợp (~0 KB MP3) kèm nhạc lofi tùy chọn; và **📸 Studio Chụp ảnh Kỷ niệm 3-2-1** tự xếp đội hình cả lớp + xuất ảnh PNG gửi Zalo.
7. **Routes & Kiểm thử:**
   - Giáo viên: nút **`Phòng 3D`** trong `/teacher/classes/[id]` → `/teacher/classes/[id]/room-3d`.
   - Học viên: pill **`Phòng 3D`** gọn trong Hero lớp học (giữ nguyên Header 3 tab!) → `/student/classes/[classId]/room-3d`.
   - **IDE VS Code tương tác ngay tại bàn máy tính 3D (`vscode-sandbox.ts`, `vscode-sandbox.test.ts`, `hud/vscode-ide-dialog.tsx`):** khi ngồi vào bất kỳ bàn máy tính nào (`E`) hoặc click thẳng màn hình máy 3D, học viên mở được **CodeLuma VS Code** (3 giao diện Dark+/Dracula/Night Owl, tô màu cú pháp + đánh số dòng + tiếng gõ phím cơ nhẹ, tạo file mới & lưu `localStorage`, **Mini-Python runner an toàn thuần TS** chống lặp vô hạn, **Live Preview HTML/JS cô lập trong `<iframe sandbox="allow-scripts">`** kèm sẵn mini-game `game.html` cho học viên tự sửa/mod, Terminal tương tác `neofetch`/`help`/`ls`/`python`/`node`, 3 Thử thách vui có chấm tự động và nút **Khoe lớp** phát bóng thoại + emote 3D).
   - **Sửa triệt để lỗi React 19 + drei `<Html>` unmount (`sprite-label-3d.tsx`, `avatar-3d.tsx`, `minigame-objects-3d.tsx`):** thay toàn bộ `<Html>` bằng thuần WebGL `<sprite>` CanvasTexture (`AvatarOverheadSprite`, `BossHpSprite`, `SpritePillLabel`) — hết 100% lỗi `Attempted to synchronously unmount a root` & `NotFoundError: removeChild`, tăng FPS và hiện rõ chữ trong ảnh chụp Photo Booth PNG.
   - **Nâng cấp Mỹ thuật Nhân vật Chibi, Ánh sáng 3 điểm dịu mắt & 2 Game Đồng đội HOT nhất hiện nay (`avatar-3d.tsx`, `emotes.ts`, `classroom-environment.tsx`, `minigames.ts`):**
     - **Nhân vật Chibi tinh xảo:** mắt tròn long lanh có lòng trắng + 2 điểm sáng phản chiếu + tự động nháy mắt tự nhiên, tai nhỏ, lông mày, nụ cười, má hồng mềm, áo Hoodie có cổ mũ/túi bụng/dây rút/bo cổ tay trắng, giày Sneaker 2 tông đế trắng, vòng màu Đội dưới chân và cờ 3D sau lưng khi mang cờ.
     - **Màu sắc & Ánh sáng dịu mắt:** đèn 3 điểm (`hemisphereLight` + `directionalLight` ấm + fill light mát) kết hợp `ACESFilmicToneMapping`, sàn gỗ kem sồi ấm, cỏ công viên dịu nhẹ, đấu trường xanh đậm tương phản rõ.
     - **2 Game Đồng đội mới (khảo sát xu hướng Roblox / Fall Guys / Splatoon / Gimkit):**
       - **🎨 Tô Màu Chiếm Lãnh Thổ (Splatoon 60s — Đội Xanh vs Đội Cam):** lưới 6×6 gồm 36 ô gạch tô màu theo bước chạy + bấm `F` ném Bom Sơn tô 3 ô cùng lúc + thanh % đua lãnh thổ trực tiếp.
       - **🚩 Cướp Cờ Mã Nguồn (Gimkit / Roblox CTF — 2 Đội chạm 3 điểm thắng):** đột kích căn cứ đối thủ cõng cờ 3D trên lưng chạy về nhà ghi điểm, hậu vệ bấm `F` hoặc chạm cản để trả cờ về căn cứ.
   - **Đại tu Bảng màu Kiến trúc Japandi (bỏ hoàn toàn tông tím gắt), TV OLED + Bảng Trắng Kiến trúc, Đồ vật tương tác 3D & Bảng Hướng Dẫn (`emotes.ts`, `canvas-textures.ts`, `classroom-props.tsx`, `classroom-environment.tsx`, `hud/help-guide-dialog.tsx`, `classroom-experience.tsx`, `teacher-command-bar.tsx`):**
     - **Hệ màu Japandi dịu mắt:** thay hoàn toàn sắc tím bằng gỗ sồi sáng (`#EADBC6` có vân ván sàn `createOakFloorTexture`), tường kem ấm (`#F4F1EA`), ghế xanh xô thơm Sage (`#7E9A81`), điểm nhấn xanh Ocean Teal (`#2B8A9C`) & cam đất san hô Terracotta (`#E07A5F`), Đấu trường Slate-Teal đại dương (`#152638`/`#21384D`), đồng bộ cả HUD (`Nhân vật`, `Điều khiển`, Dock đáy, nút `[E]`) sang Teal.
     - **Smart OLED TV & Bảng Trắng Kiến trúc 3D:** TV viền champagne-charcoal đặt trên mảng lam gỗ sồi dọc, hắt sáng Teal nhẹ, kệ gỗ treo có Soundbar & 2 chậu sen đá mini, màn hình Slate-Teal hiển thị đồng hồ số thật; Bảng trắng khung nhôm bạc + thanh đèn rọi ấm phía trên + khay đựng 4 bút lông màu 3D, bông lau bảng từ tính & giấy note vàng trên mặt bảng.
     - **Đồ vật tương tác & chi tiết sinh động trong phòng 3D:** Đồng hồ treo tường chạy đúng giờ thật (`LiveWallClock3D`), Máy bán nước tự động Nhật Bản (`JapaneseVendingMachine3D` — nhấn `E`/Click nhả 4 loại nước ngẫu nhiên + emote), Kệ sách & Cúp vàng xoay tròn (`TrophyBookshelf3D` — nhấn `E`/Click rút 5 bí kíp lập trình), Máy đĩa than Lo-Fi (`VinylJukebox3D` — bật/tắt nhạc chill + vòng nhạc phát sáng xoay), Đèn lồng giấy Washi ấm áp, Đèn bàn + ly cà phê trên bàn Thầy, bàn phím trên từng bàn máy và mây 3D bồng bềnh quanh đảo nổi.
     - **Bảng Hướng Dẫn 3 Tab tương tác (`HelpGuideDialog`, nút `Hướng dẫn` góc trên phải & phím tắt `H`):** trình bày trực quan phím điều khiển, 4 khu vực & đồ vật tương tác, cùng luật chơi đầy đủ của 7 Mini-Game.
   - **Hệ thống 16–20 Máy Vi Tính với 16 Màn Hình & 16 Game/Ứng dụng Riêng biệt (`desk-stations.ts`, `desk-stations.test.ts`, `canvas-textures.ts`, `desk-games-arcade.tsx`, `desk-games-puzzle.tsx`, `desk-station-dialog.tsx`):**
     - Mở rộng bố cục phòng học lên tối thiểu **16 bàn máy tính** (4 hàng × 4 cột, mở lên 20 nếu lớp >16 bạn — đủ chỗ rộng rãi cho lớp tối đa 14 bạn + 2 máy dự phòng, hành lang giữa vẫn rộng 6.8m).
     - **16 màn hình 3D khác nhau hoàn toàn** (`createDeskStationScreenTexture`) vẽ trực tiếp lên từng màn hình máy tính trong không gian 3D kèm đèn LED màu theo từng trạm.
     - **16 game & ứng dụng tương tác thật** (mỗi máy 1 trò): #1 CodeLuma VS Code, #2 🐍 Rắn Săn Mồi Neon, #3 🐦 Flappy Bug, #4 🧱 Phá Gạch Breakout, #5 🃏 Lật Thẻ Lập Trình 4×4, #6 ⌨️ Đua Gõ Code WPM, #7 🔢 2048 Logic, #8 🔨 Đập Chuột Bug 30s, #9 🧩 Xếp Gạch Tetris, #10 🎨 Xưởng Vẽ Pixel Art 16×16 (xuất PNG), #11 🎹 Đàn Piano & Synth 8-Bit (kèm 4 bản nhạc mẫu), #12 🚀 Bắn Tàu Không Gian, #13 🧭 Mê Cung Robot ngẫu nhiên, #14 ❌⭕ Cờ Caro AI 5×5, #15 🌈 Simon Ghi Nhớ Màu, #16 🎆 Phòng Thí Nghiệm Pháo Hoa Vật Lý — có lưu kỷ lục `localStorage`, nút **VS Code** chuyển nhanh từ mọi máy và nút **Khoe với cả lớp** bắn bóng thoại 3D.
   - **Mở rộng lên 9 Phòng học & Không gian 3D + 6 Phong cách Kiến trúc (`types.ts`, `layout.ts`, `emotes.ts`, `extra-rooms-3d.tsx`, `classroom-environment.tsx`, `classroom-scene.tsx`, `classroom-experience.tsx`, `teacher-command-bar.tsx`, `help-guide-dialog.tsx`):**
     - **5 phòng chức năng 3D mới** (chuyển tức thì qua Popover **`🗺️ 8 Phòng`** ở thanh Dock đáy kèm số bạn đang online ở từng phòng + Đấu trường Mini-Game): `📚 Thư viện Code` (kệ sách 3 phía, 4 bàn đọc đèn xanh cổ điển, 2 ghế đọc sách, **Quả cầu Tri thức** tương tác `[E]`), `🤖 Phòng Lab AI & Robotics` (5 tủ server, 4 trạm cánh tay robot, drone bay vòng, **Lõi AI Hologram** gợi ý ý tưởng AI), `☕ Cafe Thảo luận Nhóm` (4 bàn nhóm tròn 16 chỗ + **Quầy Pha chế Espresso & Matcha**), `🎬 Hội trường Demo Day` (sân khấu lớn, màn chiếu OLED khổng lồ, 18 ghế bậc thang 3 hàng + **Quầy Bắp rang bơ 🍿**), và `🌿 Vườn Sân thượng & Hồ cá Koi` (hồ cá Koi 3D có đàn cá bơi lượn, cầu gỗ Nhật Bản đi bộ qua được, 4 cây hoa anh đào, đèn đá Tōrō, 4 ghế băng vườn & cho cá Koi ăn).
     - **6 Phong cách Kiến trúc 3D (`MAP_THEME_OPTIONS`):** thêm 3 phong cách dịu mắt mới **`🏮 Vườn Trà Kyoto`**, **`❄️ Nhà Kính Bắc Âu`** và **`🌊 Thủy Cung Đại Dương`** bên cạnh 3 bản đồ cũ — đổi nhanh trong bảng Điều khiển Giáo viên (đồng bộ cả lớp) hoặc menu `Tiện ích`.
     - **Hệ thống Tương tác theo từng Vị trí Ngồi (`seat-activities.ts`, `seat-activities.test.ts`, `hud/seat-activity-dialog.tsx`):** ngồi vào bất kỳ ghế nào ở cả 8 phòng rồi bấm **`E`** (hoặc nút hành động nổi ở đáy màn hình) đều mở hoạt động tương tác riêng: **Bàn đọc & Ghế Thư viện** → *Tủ Sách CodeLuma* (4 cuốn sách lập trình lật trang + câu hỏi ôn tập cuối sách), **Trạm Lab AI** → *Lập trình Robot Mini 5×5* (3 màn ghép khối lệnh `Tiến/Rẽ` chạy mô phỏng), **Bàn Nhóm Cafe** → *Bảng giấy note ý tưởng Nhóm 1–4* (lưu `localStorage`, hẹn giờ họp 5 phút & chọn đồ uống), **Bục Sân khấu Hội trường** → *Đồng hồ thuyết trình 3 phút & dàn ý Demo Day*, **Ghế Khán giả Hội trường** → *Chấm 1–5⭐ & nút cổ vũ pháo hoa/vỗ tay*, **Ghế Sân thượng** → *Hít thở thư giãn 4-4-4, ghi mục tiêu & cho cá Koi ăn*, **Sofa Sân chơi** → *Đố vui công nghệ & trà sữa*, **Bàn Thầy giáo** → *Sổ Giáo án buổi học gần nhất & gửi lời động viên*.
     - **Xây dựng Phòng Game Arcade & Esports 3D (`arcade` zone — nâng tổng số lên 10 phòng) + 8 Máy Game Chuyên Biệt & Bảng Vàng Kho 24 Game (`arcade-machines.ts`, `arcade-machines.test.ts`, `arcade-room-3d.tsx`, `hud/arcade-games-action.tsx`, `hud/arcade-games-tactical.tsx`, `hud/arcade-machine-dialog.tsx`):**
       - Nút chuyển 1 chạm **`🕹️ Phòng Game`** ngay trên thanh Dock đáy dẫn thẳng vào sảnh Arcade 3D với **8 mô hình máy game 3D riêng biệt** (ngồi/đứng bấm `E` hoặc Click trực tiếp lên máy 3D để chơi ngay): **#1 🏎️ Buồng Lái Đua Xe Turbo Outrun** (4 làn cao tốc + Nitro), **#2 🧸 Máy Gắp Thú Gacha Lồng Kính** (cần gắp vật lý + sổ sưu tập 12 linh vật lập trình `R → SR → SSR → UR` lưu `localStorage`), **#3 💃 Sàn Nhảy Rhythm DDR 4 Mũi Tên Phát Sáng** (3 bản nhạc Chiptune WebAudio + chuỗi PERFECT Combo), **#4 🏀 Bóng Rổ Siêu Xạ Thủ** (ngắm parabol, Swish không chạm vành & Bóng lửa On-Fire), **#5 🏒 Bàn Air Hockey Phản Quang** (vật lý va chạm tròn đàn hồi đấu Bot AI 3 cấp độ chạm 7 bàn), **#6 💣 Thùng Arcade Dò Mìn Logic Pro** (3 cỡ bàn, phát đầu luôn an toàn, flood-fill & gợi ý radar), **#7 🏰 Thùng Arcade Thủ Thành Diệt Bug** (3 loại tháp nâng cấp L1–L3 qua 6 đợt Bug & Boss), **#8 👻 Thùng Arcade Pac-Coder Săn Ngọc** (ăn viên Siêu Cấp săn ngược 4 Ghost).
       - **🏆 Đài Bảng Vàng Kỷ Lục & Kho 24 Game + ⚔️ Song Đấu 1v1 Trực Tiếp trên PC (100% 0 lưu DB — `live-arcade-pvp.ts`, `live-arcade-pvp.test.ts`, `hud/pvp-duel-dialog.tsx`):**
         - **Bảng Vàng Cao Thủ Phiên Học Realtime (0 DB):** chỉ phát gói Broadcast nhẹ trên kênh `classroom3d:${classId}` mỗi khi học viên lập kỷ lục mới trong phiên, đồng bộ tự động cho bạn vào sau (`request_sync`/`bulk_sync`), hiển thị trực tiếp **Top Cao Thủ đang online** trên Đài Bảng Vàng 3D (`👑 Top 1: <Tên> (<XP>đ)`) lẫn từng thẻ trong 24 máy game mà không ghi 1 dòng nào xuống PostgreSQL.
         - **Song Đấu 1v1 Trực Tiếp giữa 2 học viên trên PC (`⚔️ Đấu 1v1`):** mời bạn cùng lớp đang online so tài trực tiếp qua 3 bộ môn thuần phím + chuột: **❌ Cờ Caro Chiến Thuật 7×7** (4 quân liên tiếp thắng), **⌨️ Đua Gõ Code Siêu Tốc 1v1** (đường đua 2 tên lửa gõ cùng 12 từ khóa theo `seed`, đo WPM trực tiếp) và **⚡ Đấu Trí Thuật Toán 5 Hiệp** (phím `1–4` bấm nhanh ăn điểm tốc độ).
     - **Xóa bỏ nền đen xung quanh bằng Bầu Trời & Vịnh Đảo 360° Sống Động + 3 Không Gian Mở Ngoài Trời (tổng 13 không gian) + Chọn Nhân vật Nam/Nữ & 5 Trang phục 3D (0 migration mới — `world-panorama-3d.tsx`, `outdoor-worlds-3d.tsx`, `hud/soccer-357-dialog.tsx`, `avatar.ts`, `avatar-3d.tsx`, `hud/avatar-studio-dialog.tsx`):**
       - **Khắc phục gốc rễ nền đen quanh đảo (`SceneSkyAndFogSync` + `GradientSkyDome` + `WorldPanorama3D`):** sửa lỗi `<color attach="background">` trước đây đặt trong `<group>` không gắn lên `THREE.Scene` (khiến canvas trong suốt lộ nền `bg-slate-950` đen); dựng trọn **Vịnh Đảo Quần Đảo 360°** (`camera.far = 250`) gồm bầu trời chuyển sắc + mặt trời/mặt trăng, biển xanh ngọc lam, bãi cát vàng & bọt sóng vỗ quanh đảo, 7 hòn đảo đồi xanh/núi tuyết, Vòng quay Mặt trời Ferris Wheel xoay, Cối xay gió, Hải đăng, 3 Khinh khí cầu bay lơ lửng và 2 Thuyền buồm lướt sóng.
       - **3 Không gian mở ngoài trời rộng rãi (nâng tổng cộng lên 13 khu vực — thanh Dock đáy có nút nhanh `🏫 Lớp học` · `🕹️ Phòng Game` · `⚽ Đá Banh` + Popover `12 Phòng`):**
         1. **`🌳 Công Viên Dạo Bộ` (`walking_park`):** đường lát đá vòng cung, **Đài Phun Nước Ước Nguyện** (`[E]` tung xu may mắn), 4 bồn hoa & đàn bướm 3D bay lượn, lều Glamping & **Thảm Picnic 4 chỗ kèm Đàn Guitar Acoustic WebAudio** (`C → G → Am → F`), xích đu gỗ đôi, 4 ghế băng công viên và **Xe Kem Mát Lạnh** (`[E]`).
         2. **`🏊 Hồ Bơi Resort` (`swimming_pool`):** hồ bơi 4 làn nước xanh trong đi bộ/nhảy thẳng xuống **bơi sải ngực thật** (`y = -0.46`, vòng sóng nước lan tỏa & tự mặc đồ bơi), **Cầu Nhảy Lò Xo** (`pool-diving-board` bật tung xuống hồ), Cầu trượt nước xoắn ốc, phao vịt vàng & hồng hạc bập bềnh, 6 ghế tắm nắng dưới dù Resort (menu đồ uống mát lạnh) và **Quầy Dừa Tươi Tiki Bar** (`[E]`).
         3. **`⚽ Sân Bóng Đá 3-5-7` (`soccer_field`):** sân cỏ nhân tạo 2 tông sọc xanh chuẩn `31.2m × 18.4m` (`SOCCER_357_BOUNDS`), vạch vôi, 2 khung thành lớn có lưới, 4 cột đèn pha sân vận động, 2 khu ghế kỹ thuật có mái che Đội Xanh & Đội Cam, bóng vật lý + **Phím `[F]` Cú Sút Sấm Sét (`applyPowerKickToBall`)**, và **`Soccer357Dialog`** (`[E]` ở Bàn Chiến Thuật hoặc ghế dự bị) gồm **🎯 Sút Phạt Đền 3–5–7 Điểm** 60 FPS (khung thành chia ô `3đ · 5đ · 7đ` góc chữ A đấu Thủ môn AI, nối Bảng Vàng 0-DB) & **🏟️ Chia Kèo Sân 3v3 · 5v5 · 7v7**.
       - **Chọn Nhân vật theo Giới tính (`👦 Bạn Nam` / `👧 Bạn Nữ`) & 5 Trang phục 3D:** thêm `applyGenderPreset`, 12 kiểu tóc (thêm `long_straight`, `twin_tails`), nhân vật Nữ có hàng mi cong, nơ cài tóc & dáng thon gọn, cùng **5 kiểu trang phục 3D** (`Áo Hoodie Studio`, `Áo Polo Học viện`, `Áo Đấu Thể thao 3-5-7`, `Váy Xếp Ly Học đường` kèm tất cao cổ, `Đồ Bơi Mùa Hè`) lưu tự động vào `user_avatars.config` JSONB (0 migration SQL mới).
     - **Nâng cấp Đồ họa Thế hệ Mới phong cách GTA 6 / Vice City (100% GPU trình duyệt · 0 tải mạng · 0% CPU/RAM trên Render Free — `graphics-preset.ts`, `pbr-textures.ts`, `glsl-shaders.ts`, `world-panorama-3d.tsx`, `outdoor-worlds-3d.tsx`, `classroom-environment.tsx`):**
       - **HDRI Image-Based Lighting thủ tục (`buildProceduralViceIBL` dùng `THREE.PMREMGenerator` -> `scene.environment`):** sinh trực tiếp Cubemap HDR bầu trời + mặt trời + phản xạ biển trên GPU trong vài ms mà không cần tải file `.hdr` nặng, giúp toàn bộ kính cường lực, màn hình, khung kim loại, sàn đá bóng và mặt nước phản chiếu ánh sáng môi trường thật.
       - **3 Shader GLSL chuyên biệt (1 Draw Call/shader, chạy mượt 60 FPS):**
         1. *Bầu trời Khí quyển Rayleigh/Mie + Mây khối Volumetric FBM + Tia Anamorphic Lens Flare* (`createViceAtmosphericSkyMaterial`).
         2. *Đại dương Sóng Gerstner 3D + Phản xạ Schlick Fresnel + Vệt nắng kim cương lấp lánh + 2 lớp sóng bọt trắng vỗ bờ cát* (`createGerstnerOceanMaterial`).
         3. *Nước Hồ Bơi Resort Khúc xạ Ánh sáng Đáy hồ Voronoi Caustics* (`createCausticPoolWaterMaterial`).
       - **Vật liệu PBR Clearcoat & Normal/Roughness Maps sinh thủ tục (`pbr-textures.ts`):** đá cẩm thạch Travertine bóng (`swimming_pool`, `expo`, `rooftop`), thảm cỏ nổi khối ngọn cỏ 3D (`soccer_field`, `walking_park`, `playground`), đường đá cuội nổi 3D (`walking_park`), sàn đá Terrazzo phản quang Neon (`arcade`, `ai_lab`, `theater`, `arena`) và sàn gỗ sồi phủ bóng Satin Clearcoat (`classroom`, `library`, `cafe`).
       - **Đường chân trời Đô thị Bờ biển Vice City & Ánh sáng Chống Chớp Nháy (Zero-Flicker):** thêm cụm cao ốc kính phản quang & đèn Penthouse Art-Deco, **Cầu dây văng vượt vịnh** có xe ô tô chạy qua, **Du thuyền cao tốc** rẽ sóng chữ V, đàn hải âu, **Cây dừa cong 8 tàu lá đung đưa** (`RealisticPalmTree3D`), bóng đổ mềm `2048×2048` (`shadow-bias = -0.0014`), xóa bỏ 100% các nón đèn bán trong suốt / hạt kim tuyến biển gây chớp nháy ở góc nhìn Isometric (`polygonOffset` chống z-fighting tuyệt đối cho vạch đường & sân cỏ), nút 1 chạm **`☀️ Nắng Nhiệt Đới` / `🌅 Hoàng Hôn Vice` / `🌃 Đêm Neon`** và 4 mức đồ họa.
     - **Hợp nhất các phòng lẻ thành 1 THÀNH PHỐ HỌC VIỆN CODELUMA Liên Hoàn (`city` zone `108m × 88m` — `codeluma-city-3d.tsx`, `layout.ts`, `avatar-3d.tsx`, `classroom-experience.tsx`):**
       - **Cả lớp cùng sống chung trên 1 Thành phố Thế giới Mở duy nhất** (không còn bị chia cắt thành 12 phòng lẻ trống vắng; chỉ khi Giáo viên bật 7 Mini-Game mới chuyển vào Đấu trường `arena` rồi quay về Thành phố): có **Đại lộ nhựa Asphalt chữ thập 4 làn**, vạch tim đường vàng, **4 vạch qua đường Zebra trắng**, **4 cột đèn giao thông Xanh–Vàng–Đỏ**, vỉa hè lát đá, đèn đường & bùng binh **⛲ Đài Phun Nước Quảng Trường Trung Tâm**.
       - **6 Khu Phố Liên Hoàn trên cùng 1 Bản đồ:** (1) **🏫 Tòa Học viện + Thư viện + Lab AI** (Tây-Bắc: đủ 16 máy tính VS Code, Bảng trắng, TV OLED, Jukebox, Máy bán nước, Quả cầu Tri thức & Bàn đọc sách, Lõi AI & Trạm Robot), (2) **🕹️ Phố Game Cyber Arcade & ☕ Cafe Góc Phố** (Đông-Bắc: đủ 8 máy thùng 3D, Đài Bảng Vàng 24 Game, 4 bàn nhóm Cafe có dù & Quầy Trà sữa), (3) **🚀 Phố Triển lãm Sản phẩm 3D & 🎬 Sân khấu Demo Day** (Cánh Đông), (4) **🌳 Công viên Thành phố · 🎸 Cắm trại Guitar · 🐟 Hồ cá Koi · 🍦 Xe kem · 📸 Photo Booth** (Tây-Nam), (5) **⚽ Sân Vận Động Bóng Đá 3-5-7** (Nam Trung Tâm: sút bóng `[F]` & Sút phạt 3-5-7 điểm), và (6) **🏊 Hồ Bơi Resort Bờ Biển & 🥥 Quầy Dừa Tiki Bar** (Đông-Nam: cầu nhảy lò xo & bơi ếch thật).
       - **🏎️ Lái Xe Thể Thao Mui Trần 3D (`Phím [V]`) + 🗺️ Bản đồ Radar Mini-Map Trực Tiếp (`Phím [M]`) + Thanh GPS 7 Khu phố 1 chạm:** bấm `V` để lên/xuống xe thể thao mui trần sơn theo màu áo nhân vật lướt nhanh trên đại lộ (`12.2 m/s`); góc trên trái có Radar Mini-Map hiện chấm vị trí trực tiếp của toàn bộ bạn học trên thành phố và cho phép click thẳng vào biểu tượng khu phố để bay tới ngay.
       - **Màn hình Thông báo Đang tải Thành phố 3D tức thì `0ms` (`room-3d-loading-screen.tsx`, `teacher/.../room-3d/loading.tsx`, `student/.../room-3d/loading.tsx`):** ngay khoảnh khắc bấm nút **"Phòng 3D"** (ở cả trang lớp Giáo viên lẫn thanh tab Học viên), nút đổi ngay sang spinner `"Đang tải Phòng 3D..."` và bung Portal màn hình chờ **"Đang tải Thành phố 3D CodeLuma..."** kèm thanh tiến trình + mẹo phím tắt (`WASD`, `V`, `E`, `M`), giữ liền mạch qua cả `loading.tsx`, `next/dynamic` tới đúng khung hình WebGL `<Canvas onCreated>` đầu tiên (0 đơ trang, 0 chớp đen, 0 KB Three.js lọt sang bundle trang thường).
       - **Đại tu 8 Giai đoạn Web Game Đô Thị Học Tập + Giải Trí Sống Động (`city-life.ts`, `codeluma-city-3d.tsx`, `hud/city-game-dialogs.tsx`, `avatar-3d.tsx`, `layout.ts`, `classroom-scene.tsx`, `classroom-experience.tsx`):**
         - **Dọn xóa >2.100 dòng code 3D phòng lẻ dư thừa:** xóa hẳn `extra-rooms-3d.tsx`, `outdoor-worlds-3d.tsx`, nón tia nắng `VolumetricSunShafts3D` và toàn bộ nhánh JSX 12 phòng lẻ cũ trong `classroom-environment.tsx`.
         - **Kiến trúc Mặt kính Cutaway & Cầu cảng Gỗ ven biển:** dựng hệ vách kính kiến trúc Cutaway (`depthWrite=false`, 0 chớp nháy) cho Tòa Học viện, Thư viện/Lab AI, Tòa Cyber Arcade, Sảnh Triển lãm, hàng rào thể thao + 4 cờ phạt góc Sân 3-5-7, mái hiên sọc Châu Âu cho Quán Cafe Góc Phố và Cầu cảng gỗ ven biển (`Wooden Ocean Boardwalk Pier`).
         - **Hệ thống 6 Cửa Đóng/Mở 3D Thực tế có Va chạm Vật lý (`CITY_DOORS` + `getActiveDoorColliders`):** 6 cánh cửa bản lề mở `~91°` & cửa kính trượt tự động (`door-academy`, `door-lab`, `door-arcade`, `door-expo`, `door-stadium`, `door-pool`) — khi đóng có hộp va chạm AABB chặn lối & nhắc `[E] Mở cửa...`, khi bấm `E` hoặc Click thì mở mượt và gỡ collider để bước thẳng vào trong.
         - **10 Người đi bộ NPC 3D, Đèn giao thông 16s thật & 2 Xe Điện Tự Hành (`CityPedestrians3D` + `CityTrafficAndShuttles3D`):** 10 NPC 3D vung tay chân dạo phố (gồm 6 Chuyên gia/Bạn học có hộp thoại **`CityNpcQuizDialog`** đố vui AI, Web HTML/JS, Python, GameDev, Logic, Demo Day thưởng Xu + XP), 4 cột đèn giao thông ngã tư đổi pha Xanh–Vàng–Đỏ chu kỳ 16 giây điều tiết 2 xe Shuttle điện tự động phanh dừng trước vạch Zebra khi đèn đỏ, và **3 Trạm Xe buýt Thông minh** (`[E]` bắt chuyến đi nhanh qua các khu phố).
         - **5 Tinh thể Tri thức 3D, Hộ chiếu 6 Nhiệm vụ Thành phố & Gara 4 Phương tiện Đô thị (`[Q]` / `[V]`, 100% `localStorage`, 0 lưu DB):** chạm thu thập 5 Tinh thể xoay phát sáng nhận mẹo lập trình + Xu, thăng 4 Cấp độ Học viên (`Tân Binh Phố Code` → `Huyền Thoại CodeLuma`), hoàn thành 6 Nhiệm vụ khám phá & học tập và đổi Xu mở khóa đủ **4 phương tiện 3D** (`🛹 Ván Trượt Hoverboard Neon`, `🛵 Xe Scooter Điện Campus`, `🏎️ Xe Thể Thao Mui Trần`, `🚓 Siêu Xe Cyber Neon` 50 Xu).
       - **Nâng cấp Vật lý Chống Đi Xuyên Xe & NPC + Cầm Nắm/Ném Đồ Vật 3D + Chuột Xoay 360° Đa Góc Nhìn + Bản Đồ Mở Rộng & Thu Gọn Dock Đáy (`city-grabbables.ts`, `city-grabbables-3d.tsx`, `hud/city-expanded-map-dialog.tsx`, `city-life.ts`, `classroom-scene.tsx`, `classroom-experience.tsx`):**
         - **0% Đi xuyên qua Xe Điện & Người đi bộ NPC:** 2 Xe Điện Tự Hành (`stepCityShuttles`) tự phát hiện người chơi/NPC chắn phía trước để phanh mượt từ xa + bật đèn phanh đỏ + bấm còi nhẹ, có hộp va chạm AABB rắn (`getShuttleColliders`) kết hợp `resolveShuttleAndNpcBodyPush` đẩy tách cơ thể chống xuyên thấu 100% (khi xe dừng còn bấm `[E]` hoặc Click lên xe đi nhanh tới trạm kế tiếp); 10 Người đi bộ NPC cũng tự dừng lại quay mặt chào khi người chơi đứng trước mặt.
         - **Hệ thống Cầm nắm, Kéo thả Chuột lên Bàn & Ném Đồ vật 3D Vật lý (14 đồ vật — `city-grabbables.ts`):** 14 vật phẩm 3D rải quanh phố (*Bóng rổ, Bóng biển, Vịt cao su Debug, Đĩa bay Frisbee, Laptop CodeLuma Air, Robot Mini, Sách Thuật toán, Cúp Hackathon, Đàn Guitar, Trà sữa, Espresso, Dừa tươi, Kem ốc quế, Chóp giao thông* + tự cầm ly/cây kem 3D thật trên tay khi mua tại quầy!); Click hoặc phím **`G`** để ôm 2 tay / cầm 1 tay trên nhân vật, **nhấn giữ chuột trái kéo đặt lên mặt bàn Cafe/bàn máy tính (`y = 0.78`)**, hoặc nhấn **`R`** / **`Shift + Click Chuột`** để ném theo quỹ đạo parabol vật lý có nảy tường & nổi bập bềnh trên nước Hồ bơi.
         - **Điều khiển Chuột 360° ở cả 3 Góc nhìn & Trượt Pan:** kéo chuột trái/phải xoay & nghiêng camera mượt ở **cả Isometric 360°, Góc Thứ 3 và Góc Thứ 1** (WASD tự xoay trục theo góc camera; kéo chuột giữa / `Alt+Trái` trượt Pan phố xá; nháy đúp chuột phải hoặc bấm `↺` trên thanh góc trái để Reset góc chuẩn).
         - **Bản đồ Toàn cảnh Mở rộng (`CityExpandedMapDialog`) & Tinh gọn Thanh Dock dưới cùng:** bấm trực tiếp vào Mini-Map góc trái (hoặc phím **`M`**) bung Bản đồ lớn toàn thành phố hiển thị trực tiếp Bạn bè, 2 Xe điện, 10 NPC, Tinh thể & cho phép **chấm bất kỳ điểm nào trên đường để tự dẫn đường đi tới**; đồng thời thu gọn thanh Dock dưới cùng từ 5 nút địa điểm dài thành **1 pill Khu phố duy nhất** + biểu cảm, chat, xe `[V]` và nút ngữ cảnh siêu gọn.
       - **Công tắc Bật / Tắt Phòng 3D với Học sinh chống sao nhãng trong giờ học (0 migration mới — lưu bền vững trong JSONB `user_avatars.config` đã có RLS + tín hiệu Realtime `room_access` — `room-access.ts`, `actions/classroom3d.ts`, `room-3d-loading-screen.tsx`, `teacher-command-bar.tsx`, `(student)/.../layout.tsx`, `(student)/.../room-3d/page.tsx`):**
         - **3 vị trí bật/tắt 1 chạm cho Giáo viên:** (1) Nút **`Mở HS` / `Đã tắt HS`** ngay cạnh nút `Phòng 3D` trên trang Chi tiết Lớp `/teacher/classes/[id]`, (2) Nút **`Tắt Phòng 3D (Tất cả)`** trên trang Danh sách Lớp `/teacher`, và (3) Công tắc **`Phòng 3D: Đang MỞ / ĐÃ TẮT với HS`** ngay trên đầu bảng Điều khiển Giáo viên bên trong không gian 3D.
         - **Khóa 3 lớp phía Học sinh (0 khe hở):** khi tắt, tự động **ẩn hoàn toàn tab `Phòng 3D`** trên thanh Hero lớp học của học sinh, **chặn ở tầng Server** nếu học sinh gõ thẳng URL `/student/classes/[classId]/room-3d` (không nạp Three.js, hiện thông báo quay về Sản phẩm của tôi), và phát gói Broadcast `room_access` **khóa tức thì (`0.1s`)** mọi học sinh đang chơi dở bên trong Phòng 3D.
       - **Tối ưu Hiệu năng 60–144 FPS Không Re-Render & Khóa Góc Nhìn Isometric Chuẩn 4 Góc 90° kiểu Play Together (`avatar-3d.tsx`, `minigame-objects-3d.tsx`, `codeluma-city-3d.tsx`, `classroom-environment.tsx`, `classroom-scene.tsx`, `classroom-experience.tsx`, `hud/help-guide-dialog.tsx`):**
         - **Triệt tiêu hoàn toàn bão `setState` ~45 lần/giây khi xoay & di chuyển nhân vật:** chuyển toàn bộ tọa độ `(x, y, z)`, góc xoay `yaw`, bóng đổ Contact Shadow, vòng Dash và hoạt ảnh khớp tay/chân của nhân vật (`getLivePlayer` + `liveMotionRef`) cùng vị trí/vòng lăn quả bóng đá (`soccerBallRef`) sang cập nhật **trực tiếp trên Three.js `THREE.Group` ref ở 60–144 FPS**; chỉ đồng bộ React state khi trường rời rạc thực sự đổi (`seatedAt`, `emote`, `speechBubble`, vào/ra hồ bơi, tỉ số bóng đá), giảm cập nhật Mini-Map xuống `≤3 Hz` khi dịch chuyển `>0.42m` và chỉ phát `onCityEntitiesTick` khi đang mở Bản đồ Toàn cảnh `[M]`.
         - **Bọc `React.memo` toàn Thành phố 3D & Tối ưu GPU WebGL:** bọc `React.memo` cho `CodeLumaCity3D`, `ClassroomEnvironment`, `MiniGameObjects3D` kèm `useCallback` toàn bộ handler truyền vào `<ClassroomCanvas />`; tắt `preserveDrawingBuffer: true` trên `<Canvas />` (chuyển sang `gl.render(scene, camera)` đồng bộ đúng khoảnh khắc chụp Photo Booth) và đặt mặc định đồ họa mức **`⚖️ Cân bằng` (`dpr: [1, 1.35]`, shadow map `1024`)** giữ trọn bầu trời/biển GLSL & vật liệu PBR nhưng giảm ~2.5× số điểm ảnh GPU mỗi khung hình.
         - **Khóa Isometric Chuẩn + Cụm Nút & Phím Xoay Nhanh 4 Hướng 90° (`Bắc 0° · Đông 90° · Nam 180° · Tây 270°`):** bỏ xoay camera tự do bằng kéo chuột gây trễ dây cung, dành 100% chuột trái cho **Click-to-Move & Cầm/Kéo đồ vật**, cuộn chuột để Zoom mượt, và xoay góc nhìn theo **cung tròn chính xác 4 bước 90°** qua cụm nút **`↺ 90° | 🧭 Bắc 0° | ↻ 90°`** dưới Mini-Map hoặc phím **`C` / `[` / `]`** (trục `WASD` tự khớp tức thì theo hướng 90° mới).
       - **Tinh gọn thành 1 Sân Bóng Đá duy nhất & Mở rộng Thành phố lên 12 Khu Phố (`172m × 136m`) giàu Sân Thể Thao & Khu Vui Chơi (`hud/soccer-357-dialog.tsx`, `city-outer-districts-3d.tsx`, `hud/city-venue-hub-dialog.tsx`, `hud/city-expanded-map-dialog.tsx`, `layout.ts`, `types.ts`):**
         - **Tinh gọn thành 1 Sân Bóng Đá duy nhất (`Sân Vận Động Bóng Đá`):** lược bỏ hoàn toàn phần tách chế độ 3/5/7 người và ô điểm 3đ/5đ/7đ cũ; thống nhất thành **1 Sân Bóng Đá** gọn sạch tính theo **Bàn thắng thật (`1 quả vào lưới = 1 bàn thắng`)** gồm đá bóng trực tiếp trên sân cỏ 3D (`[F]` sút mạnh), **Đá giao hữu chạm 3 bàn** với Đội AI và **Sút Luân Lưu 11m 5 lượt**.
         - **Mở rộng đảo Thành phố lên `172m × 136m` với 12 Điểm đến (thêm 5 khu đô thị thể thao & giải trí lớn quanh vành đai):** (1) **🏀 Khu Liên Hợp Thể Thao** (*Sân Bóng Rổ Đường Phố 3x3 NBA Street* + *Sân Đôi Cầu Lông & Pickleball*), (2) **🎡 Công Viên Vui Chơi Carnival** (*Vòng Quay Ngựa Gỗ Carousel 3D*, *Đấu Trường Xe Điện Đụng Neon* + *3 Bạt Nhún Trampoline bật siêu cao*), (3) **🏎️ Đường Đua Go-Kart F1 & 🛹 Lòng Chảo Trượt Ván Skatepark** (có 2 dải tăng tốc Turbo 3D thật trên đường đua), (4) **🏐 Sân Bóng Chuyền Bãi Biển · 🍢 Phố Đêm Ẩm Thực Đèn Lồng · ⚓ Bến Du Thuyền**, và (5) **🔭 Đài Thiên Văn Vũ Trụ Mái Vòm Bạc & 🔥 Đồi Lửa Trại Cắm Trại** — tất cả đều có trò chơi 60 FPS / hoạt động tương tác riêng tại chỗ (`[E] / Click`) và hiển thị trực tiếp trên Bản đồ Toàn cảnh 12 khu phố `[M]`.
       - **Hệ thống Bến Cảng & Kho 12 Phương Tiện Đa Địa Hình — Lái Tàu Thủy ra Đại Dương 360°, Tàu Điện, Trực Thăng, Đĩa Bay UFO & Xe Đua F1 (`city-fleet.ts`, `fleet-craft-3d.tsx`, `hud/city-fleet-dialog.tsx`, `city-outer-districts-3d.tsx`, `world-panorama-3d.tsx`, `avatar-3d.tsx`, `classroom-scene.tsx`, `classroom-experience.tsx`):**
         - **12 phương tiện 3D điều khiển trực tiếp (Nút `Phương tiện [B]` ở thanh dưới mở Kho 12 Phương Tiện, `Phím [V]` lên/xuống hoặc cập bến lên bờ):** gồm **4 Tàu thủy chạy tự do trên Đại dương GLSL 360° quanh đảo** (*🚤 Mô Tô Nước Jet-Ski*, *🛥️ Ca Nô Cao Tốc*, *⛵ Thuyền Buồm Hải Âu*, *🛳️ Du Thuyền Hoàng Gia 2 Tầng* có vệt sóng bọt trắng chữ V & nhấp nhô theo sóng biển, hỗ trợ cả `WASD` lẫn Click trực tiếp lên mặt biển), **3 Phương tiện đặc biệt** (*🚆 Tàu Điện Đô Thị CodeLuma Express*, *🚁 Trực Thăng Mini SkyCopter* quay cánh quạt 60 FPS bay vượt mọi tòa nhà & ra thẳng biển lớn, *🛸 Đĩa Bay Đệm Từ Lưỡng Cư UFO* chạy xuyên phố ra biển), và **5 Xe đường bộ** (*🏁 Xe Đua Công Thức F1*, *🏎️ Xe Mui Trần*, *🚓 Siêu Xe Cyber*, *🛵 Scooter*, *🛹 Hoverboard*).
         - **3 Bến Cảng Biển có Tàu Neo Đậu 3D + Ga Tàu Điện + Sân Đỗ Trực Thăng Helipad + 6 Phao Hải Trình Ngoài Khơi:** dựng **Sunset Marina bờ Nam**, **Bến Cảng Đại Lộ Tây**, **Bến Thuyền Vịnh Đông**, **Ga Tàu Điện Bắc** (kèm đường ray đôi), **Sân đỗ Helipad chữ H** và **6 Phao Hải Trình phát sáng trên biển** (lái tàu/trực thăng khám phá trạm phao thưởng `+15 Xu · +20 XP`; click thẳng vào bất kỳ chiếc tàu/trực thăng nào đang neo ở bến hoặc bấm `[E]` là nhảy lên lái ngay).
       - **Thiết kế lại Toàn bộ Đường Bờ Biển Địa Trung Hải · Vịnh Bãi Tắm Cát Vàng 3 Tầng · Ngọn Hải Đăng & Chòi Vọng Cảnh Hoàng Hôn 360° (`glsl-shaders.ts`, `world-panorama-3d.tsx`, `city-coastline-3d.tsx`, `codeluma-city-3d.tsx`, `city-outer-districts-3d.tsx`, `city-fleet.ts`, `hud/city-expanded-map-dialog.tsx`):**
         - **Khắc phục triệt để lỗi đế đảo hình tròn lệch khối chữ nhật (`172m × 136m`):** thay đĩa trụ tròn `r ≈ 113.7m` cũ (từng lồi cỏ thừa ở bờ Bắc/Nam và lấp dưới chân tàu neo đậu) bằng **3 tầng Bãi Cát San Hô Bo Góc Tròn `THREE.ExtrudeGeometry` có vát triền dốc mềm mại (`createRoundedSandTierGeometry`)** đổ dần từ Cát khô trắng kem (`#FAF0CA`, `y = -0.78`) → Cát vàng nắng (`#F2D399`, `y = -0.96`) → Bãi cát ướt triều cường (`#DFBE84`, `y = -1.11`) hòa mượt xuống mặt biển (`y = -1.16`); kéo dài 3 cầu cảng gỗ có trụ cọc lim cắm xuống đáy biển & đèn lồng bến cảng để toàn bộ tàu thuyền neo đậu nổi 100% trên làn nước ngọc lam ngoài mép sóng.
         - **Shader Đại Dương GLSL SDF Bo Tròn Ôm Khít Bờ Cát 4 Phía (`createGerstnerOceanMaterial` với `sdRoundedBox`):** chuyển từ khoảng cách tâm tròn sang hàm khoảng cách `sdRoundedBox(vWorldPos.xz, uShoreHalfSize, uCornerRadius)` kết hợp đường cong tự nhiên, tái tạo **4 dải màu nước nhiệt đới** (*Vịnh cạn Ngọc Lục Bảo `#56E6D6` → Nước nông `#28C3D4` kèm vân nắng đáy rạn cát caustics tần số thấp 0 chớp nháy → Biển trung `#188FC2` → Biển sâu `#116699`*) cùng **2 đợt sóng bạc đầu nối đuôi nhau vỗ êm ái vào bờ cát 360°**.
         - **Tổ hợp Kiến trúc Đại Lộ Bờ Biển & Vịnh Bãi Tắm Cát Vàng (`CityCoastline3D` bọc `React.memo` giữ 60–144 FPS):** thay chân kè bê tông xám tối bằng **Kè đá Travertine kem ấm (`#DFD2BE`)** kèm dải đèn hắt bờ kè tinh tế buổi tối, **Đại lộ dạo biển lát đá 4 phía** với **Lan can con tiện trắng Địa Trung Hải treo Phao cứu sinh đỏ-trắng** (mở cổng thông thoáng tại 3 Bến cảng, Vịnh Bãi Tắm & 2 Đài vọng cảnh bán nguyệt), **Vịnh Bãi Tắm Cát Vàng Bờ Nam rộng 38m** có bậc thang đá Travertine dẫn xuống mép sóng + **Đài ngắm sóng sàn gỗ kính cường lực** + **6 bộ Dù tắm nắng đôi ghế Resort** + **Giá 4 ván lướt sóng** + **Lâu đài cát 3D** + **Chòi cứu hộ trắng-đỏ**, **🗼 Ngọn Hải Đăng Bờ Đông** đèn xoay 60 FPS ở Mũi Đông-Bắc, **🌅 Chòi Vọng Cảnh Hoàng Hôn** mái vòm La Mã ở Mũi Đông-Nam, **5 cụm Ghềnh đá tự nhiên** ở 4 mũi đảo, **20 rặng dừa cong nhiệt đới** và **18 cột đèn cầu đôi đại lộ biển** (đồng bộ trực quan lên cả Bản đồ Toàn cảnh `[M]`).
   - Kiểm thử: `web/` `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi (0 cảnh báo), `pnpm test` **606/606 PASS** (52 files, gồm `classroom3d.test.ts` 22 tests, `vscode-sandbox.test.ts` 3 tests, `desk-stations.test.ts` 5 tests, `seat-activities.test.ts` 3 tests, `arcade-machines.test.ts` 4 tests & `live-arcade-pvp.test.ts` 3 tests), `pnpm build` thành công; `ai-service/` `pytest` **147/147 PASS** (thêm `test_classroom_quiz.py`).

Cập nhật bởi: Gemini

---
**Trước đó (2026-12-07, nhánh `fix/apply-session-spck-student-note`, đã áp migration & merge `develop` → `main` deploy production):**
**Đã hoàn thành:**
1. **Khắc phục lỗi không lưu được các ô chọn "Quan sát quá trình làm đồ án (SPCK)" và "Ghi chú riêng về em" khi bấm "Áp nhận xét giống buổi trước cho CẢ LỚP" (cũng như khi lưu nhận xét từng em):**
   - **Nguyên nhân gốc rễ:**
     - `review-editor.tsx`: ở buổi `isProjectPeriod` (Làm đồ án SPCK), `projectProgressNotes` trước đây chỉ nằm trong React state `useState([])` (không lưu `localStorage`, không có hidden `<input name="strengths"|"improvements">` trong `<form>`), nên bấm "Lưu nhận xét" lưu mảng rỗng vào `student_reviews`, còn khi "Áp nhận xét giống buổi trước" gọi `revalidatePath` làm đổi `reviewSignature` và remount `ReviewEditor`, toàn bộ ô chọn SPCK bị xóa về `[]`.
     - `studentNote` ("Ghi chú riêng về em") trước đây chỉ lưu tạm ở `localStorage` của từng buổi, không gửi lên `saveReview` và không có cột `student_note` trong `student_reviews`, nên server `applyReviewsFromSession` không thể đọc, gộp hay sao chép từ buổi trước sang buổi hiện tại.
     - `applyReviewsFromSession` (`web/src/lib/actions/reviews.ts`): hardcode `project_progress_notes: []` và không gửi `student_note` khi gọi AI `/generate-review`, cũng không nhận các bản nháp chưa bấm Lưu ở buổi hiện tại.
   - **Khắc phục đồng bộ:**
     - `supabase/migrations/20261207000000_student_reviews_student_note.sql` & `web/src/lib/database.types.ts`: thêm cột nullable `student_reviews.student_note text` (có fallback tự động ở `page.tsx`, `saveReview`, `applyReviewsFromSession` nếu DB chưa áp migration).
     - `web/src/lib/spck-evaluation.ts` & `web/src/lib/review-drafts.ts`: bổ sung `splitSpckNotesByPolarity`, `restoreInitialSpckNotes`, `collectSessionReviewDrafts`, `parseReviewDraftsMap`, `mergeStudentNotes` và `SYNC_REVIEW_DRAFTS_EVENT`.
     - `web/src/app/(teacher)/teacher/sessions/[id]/review-editor.tsx` & `review-status.ts`: lưu `projectProgressNotes` vào `student_reviews` (`strengths`/`improvements`) kèm nháp `localStorage` (`eduverse_spck_notes_*`), thêm `name="student_note"` vào form, khôi phục ưu tiên DB → lùi về `localStorage` (hết lệch hydration), và đưa `student_note` vào `reviewSignature`. Đồng bộ lưu `student_note` cho cả lớp dạy thay (`substitute-classes.ts`).
     - `web/src/app/(teacher)/teacher/sessions/[id]/session-form.tsx`, `web/src/lib/actions/sessions.ts`, `web/src/lib/actions/reviews.ts`, `web/src/app/(teacher)/teacher/sessions/[id]/page.tsx`: đính kèm bản nháp buổi hiện tại (và dự phòng buổi nguồn) khi submit `SessionForm`, gộp đủ quan sát SPCK + `student_note` trong `applyReviewsFromSession`, truyền đúng `project_progress_notes` và `student_note` sang `/generate-review`, đồng thời đồng bộ ngược về `localStorage` & `ReviewEditor`.
2. **Thêm nút `📋 Sao chép` và `✨ Gợi ý nội dung` trong khối "Nội dung buổi học" cho cả lớp cố định và lớp dạy thay:**
   - `session-form.tsx`: thêm nút `📋 Sao chép` cạnh `Xem buổi khác` / `Gợi ý nội dung` (phản hồi `✓ Đã sao chép`, tự vô hiệu khi ô trống).
   - `session-content-suggest-dialog.tsx`: mở rộng thêm props tùy chọn `customSuggest` & `initialDraft` để tái sử dụng cho lớp dạy thay và điền sẵn nội dung thô đang có (VD kéo từ MindX LMS).
   - `web/src/lib/actions/substitute-classes.ts` & `substitute-detail-client.tsx`: bổ sung Server Action `suggestSubstituteSessionContent` (gọi `/suggest-session-content` kèm tối đa 5 buổi trước của lớp dạy thay) cùng 2 nút `📋 Sao chép` và `✨ Gợi ý nội dung` trên thanh đầu khối nội dung buổi dạy thay.
3. **Tinh chỉnh văn phong Zalo quan sát lớp học (`ai-service/app/prompts.py`):**
   - Ưu tiên mở câu (1) bằng chủ ngữ tập thể (`Lớp...`, `Không khí lớp...`) thay vì mở ngay bằng `Các em...`, cập nhật `ZALO_NARRATIVE_FEW_SHOTS` và bổ sung quy tắc chống lặp cụm `các em` liên tiếp (toàn đoạn chỉ dùng 1–2 lần, xen kẽ `lớp` / `nhiều em` / `một số em` / chủ ngữ kiến thức).
4. **Nâng cấp Chrome Extension MindX LMS v1.3.0 & Tạo lớp mới từ LMS Buổi 1 (`extensions/codeluma-lms-bridge/`, `web/src/lib/lms-class-import.ts`, `web/src/lib/actions/classes.ts`, `web/src/app/(teacher)/teacher/`):**
   - Đổi nút trên bảng LMS thành ngắn gọn **`📥 Dạy thay`** và bổ sung nút **`➕ Tạo lớp`** (CHỈ hiển thị khi đang mở Buổi 1 trên LMS), kéo toàn bộ 14 slots (ngày học, tiêu đề, nội dung, hình thức) + danh sách học viên sang `/teacher?import=lms`.
   - Sửa thanh trạng thái góc dưới-trái & icon `✅`/`❌` trên LMS: đọc mã lớp đang mở (`detailData.name` qua `READ_LMS_PAGE_INFO`) và đối chiếu với `currentQueue.classCode` (hỗ trợ cả mã rút gọn CodeLuma `CSA29` ↔ `ONL-CSA29`, `PTB36` ↔ `BH-C4K-PTB36-ONL-HB`) — tự ẩn hoàn toàn thanh góc dưới, icon `✅`/`❌` và không ghép nhầm modal khi GV chuyển sang xem lớp khác.
   - Bổ sung `createClassFromLms` và popup `LmsImportClassDialog`: tự chọn sẵn khóa học, mã lớp CodeLuma, lớp nguồn giáo án giàu nội dung nhất cùng khóa (chép tiêu đề/nội dung/hình thức buổi + bổ sung ngày học thật từ LMS), tự khớp học viên đã có tài khoản theo họ tên và tự tạo tài khoản mới cho em chưa có (kèm bảng username/mật khẩu + nút `📋 Copy danh sách tài khoản`).
5. **Thiết kế & đồng bộ bộ nhận diện logo mới cho CodeLuma (thay thế logo mũ tốt nghiệp cũ của Eduverse; giữ nguyên huy hiệu `/showcase`):**
   - Biểu tượng vector `< ✦ >` (cặp ngoặc lập trình ôm tia sáng Luma 4 cánh vàng-trắng trên nền squircle Indigo-Violet `#6D5BFF → #5346E3 → #372AC0`) cùng wordmark `CodeLuma` (tương thích Light/Dark mode).
   - Cập nhật `web/src/components/brand-mark.tsx` (`BrandMark` dùng `useId()` tránh trùng `<defs>`, bổ sung `BrandWordmark`), `web/src/app/icon.svg`, `web/src/components/app-nav.tsx`, `web/src/app/(auth)/layout.tsx`.
   - Xuất bộ SVG độc lập `web/public/logo.svg` (icon 512×512) & `web/public/logo-full.svg` (lockup ngang), tạo bộ icon PNG cho Chrome Extension (`extensions/codeluma-lms-bridge/icons/icon16.png`, `icon48.png`, `icon128.png`), nối vào `manifest.json` và header `popup.html`.
6. **Thiết kế lại toàn bộ giao diện CodeLuma theo phong cách "Luminous Coding Studio" (giữ nguyên bản sắc "Bảng vàng" của `/showcase`, 0 dependency mới):**
   - **Minh họa 3D matte độc bản (`web/public/brand/`):** `auth-studio-hero.jpg` (bàn sáng tạo lập trình màn Auth), `student-hero-launchpad.jpg` (đảo phóng ý tưởng Hero trang Học viên), `empty-studio-blueprint.jpg` (bản thiết kế hologram cho trạng thái rỗng).
   - **Hệ thống nền, màu theo lộ trình & hiệu ứng (`globals.css`, `web/src/lib/course-theme.ts` + `course-theme.test.ts`, `web/src/components/motion/studio-motion.tsx`):** nền sáng ánh Indigo mảnh + Dark Mode slate-indigo sâu dịu mắt, lưới chấm studio `.studio-dot-grid`, màu & icon Lucide riêng cho từng lộ trình môn (Scratch / Game / App·Python / Web / Computer Science), toolkit `framer-motion` (`StudioFadeIn`, `StudioStagger`, `SpotlightCard` vệt sáng theo con trỏ chuột, `AnimatedNumber`, `SparkBurst` pháo sáng ăn mừng khi lưu sản phẩm — tôn trọng 100% `prefers-reduced-motion`).
   - **Khung điều hướng & UI lõi:** nâng cấp `AppShell`, `AppNav` (sticky tràn ngang `top-0` nền đặc 96% + viền dưới & bóng rõ, không bị chìm nội dung khi cuộn), `NavLinks` (icon Lucide + pill trượt `layoutId`), `ThemeToggle`, `UserMenu`, `AppFooter`, `PageHeader`, `StatCard`, `CollapsibleCard`, `Card`, `Button`, `Input`, `Textarea`, `Progress`.
   - **Auth Split-Screen tràn toàn màn hình & tắt tự đăng ký học viên (`(auth)/layout.tsx`, `login-form.tsx`, `signup/page.tsx`, `lib/actions/auth.ts`):** bố cục 2 cột full-bleed 100vh không còn khoảng trắng hai bên, thêm nút hiện/ẩn mật khẩu cho học viên, bỏ hoàn toàn link & form tự đăng ký học viên (`/signup` chuyển hướng về `/login`, `signupStudent` trả lỗi từ chối; giữ `/signup/teacher` ẩn sau `TEACHER_INVITE_CODE`).
   - **Sửa lỗi font `Be Vietnam Pro` không áp trước đây (`web/src/app/layout.tsx`, `web/src/app/globals.css`):** tách biến `localFont` sang `--font-be-vietnam-pro` gắn trực tiếp lên `<html>` và ánh xạ sang `--font-sans` trong `@theme inline` (loại bỏ lỗi vòng lặp CSS `--font-sans: var(--font-sans)` khiến toàn app trước đây rơi về Times New Roman).
   - **Khu Học viên truyền cảm hứng (`(student)/`):** Hero Launchpad 3D kèm câu truyền cảm hứng lập trình đổi mới theo ngày (`getDailyCodingQuote`), thẻ lớp `SpotlightCard` theo màu lộ trình môn, Hero lớp học & `ClassTabs` trượt mượt, thanh tiến độ hoàn thiện hồ sơ sản phẩm (`computeProjectReadiness`, thuần UI không lưu DB) + `SparkBurst` khi lưu trong `ProjectEditor`, thẻ trưng bày sản phẩm có ảnh bìa 16:9 (`ProjectGrid`), và trang Hướng dẫn 4 bước Creator Launchpad có thanh nhảy nhanh + khung video kiểu cửa sổ trình duyệt.
   - **Khu Giáo viên & Hồ sơ (`(teacher)/`, `profile/`):** đồng bộ Hero lớp học theo màu lộ trình, `ClassList` với `SpotlightCard`, lộ trình 14 buổi học nâng cấp, `GradingTabs` trượt mượt có icon Lucide, và đồng bộ `Sổ tay Code`, `Sản phẩm`, `Hồ sơ`.
7. **Nâng cấp tải ảnh sản phẩm trực tiếp trên CodeLuma qua ImgBB Official API (0đ/tháng, 0 tốn Supabase Storage, 0 migration DB, 0 dependency mới):**
   - `web/src/lib/project-image-upload.ts` & `project-image-upload.test.ts`: validate file (PNG/JPG/WebP/GIF/BMP, ≤8 MB, chặn SVG), kiểm tra magic bytes chống file giả/DLP mã hóa, chuẩn hóa slug tên file và parse Direct link `https://i.ibb.co/...` từ ImgBB API (9 unit tests).
   - `web/src/lib/actions/project-image-upload.ts` & `web/.env.example`: Server Action `uploadProjectImage` xác thực phiên Supabase, đọc `IMGBB_API_KEY` server-side (không lộ ra client), gọi `https://api.imgbb.com/1/upload` không đặt `expiration` (lưu vĩnh viễn), trả Direct link trực tiếp.
   - `web/src/app/(student)/student/classes/[classId]/projects/image-url-chips.tsx` & `guide/page.tsx`: nâng cấp vùng tải ảnh trực tiếp hỗ trợ **chọn nhiều file, kéo thả, và `Ctrl+V` dán thẳng ảnh chụp màn hình (`Windows + Shift + S`)**, tự thu gọn ảnh lớn >2.5 MB bằng Canvas, giữ tùy chọn thu gọn "Hoặc dán đường dẫn ảnh có sẵn" ở bên dưới; cập nhật đồng bộ Bước 04 trong trang Hướng dẫn.
8. **Tích hợp Video hướng dẫn nhập sản phẩm cuối khóa & chuyển toàn bộ tab con học viên lên Header (`web/public/videos/`, `web/src/components/product-tutorial-player.tsx`, `nav-links.tsx`, `app-nav.tsx`, `student/layout.tsx`, `teacher/classes/[id]/product-tutorial-tv.tsx`):**
   - **Tài nguyên video nén tối ưu web (`web/public/videos/`):** `huong-dan-nhap-san-pham.mp4` (`16.54 MB`, Full HD `1920×1080`, `30 fps`, H.264 `-tune stillimage +faststart`, giọng thầy giáo tiếng Việt chậm rãi + phụ đề `Be Vietnam Pro` gắn sẵn + nhạc nền cực nhẹ), `huong-dan-nhap-san-pham-poster.jpg` (`90 KB`), và `huong-dan-nhap-san-pham.vtt`.
   - **Trình phát dùng chung (`product-tutorial-player.tsx` + `lib/product-tutorial.ts` + `product-tutorial.test.ts`):** hỗ trợ 7 chương bấm nhảy trực tiếp tới đúng giây, tự sáng bước đang phát, chỉnh tốc độ (`0.75x / 1x / 1.25x / 1.5x`), tua nhanh `±10s` và phím tắt chế độ TV (`1–7`, `Space`, `←/→`, `Esc`).
   - **Phía Học viên — Tinh gọn Header còn đúng 3 tab & Hướng dẫn dùng chung không cuộn (`lib/student-nav.ts` + `student-nav.test.ts`, `nav-links.tsx`, `app-nav.tsx`, `app-shell.tsx`, `student/layout.tsx`, `profile/layout.tsx`, `student/page.tsx`, `student/guide/`, `classes/[classId]/class-switcher.tsx`, `section-tabs.tsx`):**
     - Bỏ hẳn tab `Lớp học` thừa: Header học viên chỉ còn đúng **3 tab** (**Sản phẩm · Hướng dẫn · Sổ tay Code**). Đăng nhập vào `/student` tự chuyển thẳng vào lớp mới nhất (`joined_at DESC`); `resolveStudentActiveClassId` luôn đối chiếu `sessionStorage` với danh sách lớp thật từ DB để không bao giờ kẹt lớp cũ khi giáo viên dùng `⇄ Chuyển học viên`.
     - Trong Hero lớp học: nếu học viên có **1 lớp** thì chỉ hiện mã lớp gọn gàng; nếu có **≥2 lớp** tự hiện dropdown `ClassSwitcher` chuyển lớp 1 chạm; góc phải giữ cặp 2 pill **`Sản phẩm của tôi ↔ Sản phẩm của lớp`**.
     - **Trang `/student/guide` dùng CHUNG cho mọi lớp (không gắn vào `classId`):** mặc định mở tab **Video nhập sản phẩm** cố định khít `100dvh` dưới Header (`lg:fixed lg:top-[57px] lg:bottom-0`, **KHÔNG scroll trang**) gồm khung video tự co khít + mục lục 7 bước nhảy nhanh; 1 bấm sang tab **GitHub · Drive · Deploy**; giữ redirect ở các route cũ `/student/classes/[classId]/{guide,tutorial}` & `/student/tutorial` tránh 404.
   - **Phía Giáo viên — Chiếu TV dùng chung mọi lớp (`components/product-tutorial-tv.tsx`, `teacher/page.tsx`, `teacher/classes/[id]/page.tsx`):** đặt nút **`Video HD nhập SP`** ở cả đầu trang danh sách lớp `/teacher` (dùng chung mọi lớp) lẫn trang chi tiết lớp `/teacher/classes/[id]`, mở `TvOverlay` toàn màn hình không cuộn kèm dải 7 nút nhảy bước & phím tắt `1–7`, `Space`, `←/→`, `Esc`.
9. **Kiểm thử chất lượng:**
   - Bổ sung unit test ở `spck-evaluation.test.ts`, `review-drafts.test.ts`, `review-status.test.ts`, `substitute-classes.test.ts`, `lms-class-import.test.ts`, `course-theme.test.ts`, `project-image-upload.test.ts`, `product-tutorial.test.ts`, `student-nav.test.ts`, `test_zalo_narrative_style.py`.
   - `web/`: `pnpm lint` 0 lỗi, `pnpm typecheck` 0 lỗi, `pnpm test` 554/554 PASS (45 files, gồm 25/25 test WCAG AA của `/showcase`).
   - `ai-service/`: `.venv/Scripts/python -m pytest` 145/145 PASS.
   - `extensions/codeluma-lms-bridge/`: kiểm tra cú pháp toàn bộ 5 file JS (`node --check`) & `manifest.json` OK.

Cập nhật bởi: Gemini

---
**Trước đó (2026-12-06, nhánh `feature/project-features-textarea-comment-delete`, đã áp migration & deploy production):**
**Đã hoàn thành:**
1. **Chuyển phần nhập "Các chức năng" sản phẩm cuối khóa sang `<Textarea>` có giới hạn chiều cao & hỗ trợ đoạn chữ dài:**
   - `web/src/app/(student)/student/classes/[classId]/projects/project-editor.tsx`: thay `FeatureChips` bằng `<Textarea>` có chiều cao cố định tối đa (`min-h-28 max-h-48 overflow-y-auto resize-none scrollbar-slim`), bộ đếm ký tự trực tiếp và hướng dẫn ngắn gọn; gỡ bỏ file `feature-chips.tsx` không còn sử dụng.
   - `web/src/lib/project-limits.ts` & `web/src/lib/actions/projects.ts`: nới giới hạn `PROJECT_FEATURES_MAX = 30`, `PROJECT_FEATURE_MAX = 5000`, `PROJECT_FEATURES_TOTAL_MAX = 5000`, gom logic `parseProjectFeatures` và `validateProjectFeatures` làm nguồn duy nhất.
   - `web/src/components/project-card.tsx`, `web/src/app/(teacher)/teacher/classes/[id]/project-showcase.tsx`, `web/src/app/showcase/[token]/showcase-view.tsx`: tự chuyển sang khung bo góc chữ nhật full-width (`whitespace-pre-wrap break-words`) khi nội dung chức năng dài (>60 ký tự), giữ nguyên thứ tự gốc khi có mô tả dài và dùng key có chỉ số tránh trùng lặp.
2. **Cho phép xóa bình luận (`project_comments`) cho cả tác giả lẫn giáo viên dạy lớp đó:**
   - `supabase/migrations/20261206000000_project_features_and_comment_delete.sql`: nới CHECK constraint `projects_features_within_limits` (≤30 dòng, mỗi mục ≤5000, tổng ≤5000 qua hàm `total_text_length`), khôi phục RLS `project_comments_delete` cho phép `author_id = auth.uid()` hoặc `public.is_teacher_of_class(p.class_id)`, và bật `replica identity full` trên `project_comments` để Realtime truyền đủ sự kiện DELETE.
   - `web/src/lib/actions/projects.ts`: `deleteComment` kiểm tra phiên đăng nhập và số dòng thực sự bị xóa (`.select("id")`), trả `ActionResult` thay vì im lặng khi bị chặn.
   - `web/src/lib/project-comments.ts`, `web/src/components/gallery/comment-section.tsx`, `web/src/components/gallery/project-grid.tsx`, `web/src/app/(teacher)/teacher/gallery/gallery-view.tsx`: bổ sung `canDeleteComment`, truyền `canModerateComments` cho khu vực giáo viên, dùng `ConfirmDialog` với tiêu đề rõ ràng theo người xóa (chủ bình luận vs giáo viên xóa bình luận của học viên) và rollback nếu server trả lỗi.
3. **Kiểm thử chất lượng:**
   - Bổ sung `web/src/lib/project-limits.test.ts` (6 tests) và mở rộng `web/src/lib/project-comments.test.ts` (`canDeleteComment`); đồng bộ `web/scripts/e2e-phase4.mjs`.
   - `web/`: `pnpm lint` 0 lỗi, `pnpm typecheck` 0 lỗi, `pnpm test` 519/519 PASS, `pnpm build` thành công.
   - **Trạng thái deploy:** Đã chạy migration `supabase/migrations/20261206000000_project_features_and_comment_delete.sql` trên Supabase và merge `develop` → `main` deploy production.

Cập nhật bởi: Gemini

---
**Trước đó (2026-11-26):** Đã hoàn thành Đợt 128 (**Xây dựng không gian riêng "🔄 Lớp dạy thay" (`/teacher/substitute` & `/teacher/substitute/[id]`) cho trường hợp giáo viên đi dạy thay lớp khác — không cần tạo tài khoản học viên, viết nhận xét AI & gửi sang MindX LMS đầy đủ như lớp cố định, xóa sạch lớp bằng 1 chạm khi dạy xong**):
1. **Database & RLS (`supabase/migrations/20261126000000_substitute_classes.sql`, `web/src/lib/database.types.ts`, `web/src/lib/substitute-classes.ts`):**
   - Tạo 2 bảng tách biệt hoàn toàn khỏi `classes`/`enrollments`/`profiles`: `substitute_classes` (danh sách học viên + học lực dạng JSONB, mã lớp tự do như `BH-CSA06`, `ONL-JSB12`) và `substitute_sessions` (`ON DELETE CASCADE`, chỉ tạo buổi nào dạy thay buổi đó, không sinh 14 buổi trống).
   - RLS chặt cho cả 2 bảng: `teacher_id = auth.uid() and public.is_teacher()` (học viên không thể truy cập).
   - Có cơ chế dự phòng an toàn (`__SUBSTITUTE_CLASS__:` trong `zalo_templates` — đã lọc ẩn khỏi danh sách mẫu Zalo ở `settings/page.tsx` và `sessions/[id]/page.tsx`) để chạy ngay cả khi DB live chưa kịp áp file migration SQL.
2. **Backend Actions & tái sử dụng trọn vẹn luồng Nhận xét AI / Zalo (`web/src/lib/actions/substitute-classes.ts`, `zalo.ts`, `review-editor.tsx`, `review-list.tsx`, `zalo-panel.tsx`):**
   - Full CRUD lớp dạy thay (tạo nhanh, sửa thông tin, **xóa sạch lớp + toàn bộ buổi/nhận xét qua `ConfirmDialog`**), quản lý danh sách học viên không cần tài khoản (dán hàng loạt bỏ số thứ tự & lọc trùng, đổi học lực inline, xóa từng em), tạo/sửa/xóa từng buổi dạy thay, **chép nhanh giáo án cùng số buổi từ lớp cố định cùng khóa**.
   - Tái sử dụng trực tiếp `ReviewList`, `ReviewEditor` (thêm props tùy chọn `saveAction`, `extraHiddenFields`, `onAcademicLevelChange`, `isSubstituteTeaching` truyền bối cảnh dạy thay cho AI để không bịa lời so sánh với các buổi trước) và `ZaloPanel` (`customGenerateSummary` → `generateSubstituteZaloSummary`).
3. **Giao diện & Extension MindX LMS v1.2.0 (`web/src/app/(teacher)/teacher/substitute/`, `extensions/codeluma-lms-bridge/`):**
   - Nút **`🔄 Dạy thay`** (kèm badge số lớp) trên thanh đầu `/teacher`, trang danh sách `/teacher/substitute` (có nút `🗑️ Xóa` kèm `ConfirmDialog` trên từng thẻ) và trang chi tiết `/teacher/substitute/[id]` (có `loading.tsx` cho prefetch).
   - Nâng cấp Chrome Extension v1.2.0 (`manifest.json`, `background.js`, `content-codeluma.js`, `lms-page-reader.js`, `content-lms.js`) hỗ trợ **2 chiều**: thêm nút **`📥 Đưa lớp sang Dạy thay`** trên trang MindX LMS đọc trực tiếp React props `detailData`/`studentAttendances`/`courseProcess` (100% chỉ đọc, không click/gọi API) để kéo chuẩn mã lớp, tên khóa học, danh sách học viên (chuẩn hóa NFC), trạng thái điểm danh (`Absent` tự đánh vắng), nội dung bài học `summary`, nhận xét Sản phẩm và **toàn bộ nhận xét đã lưu (kèm 9 ĐNL nếu có) của TẤT CẢ các buổi đã chấm trên LMS** sang `/teacher/substitute` (cả khi tạo mới lẫn khi bấm `📥 Đồng bộ từ MindX LMS` trong lớp dạy thay có sẵn); chiều ngược lại dùng nguyên nút `🚀 Gửi cả lớp sang LMS`.
4. **Kiểm thử chất lượng:**
   - `web/`: 511/511 tests vitest PASS 100% (bổ sung `substitute-classes.test.ts` gồm cả test chống lặp tiêu đề `Nội dung Buổi N: Buổi N` và tự thay tiêu đề mặc định khi đồng bộ từ LMS), `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi.
   - `extensions/codeluma-lms-bridge/`: kiểm tra cú pháp toàn bộ 5 file JS & `manifest.json` OK.

Cập nhật bởi: Gemini

---
**Trước đó:** Đã hoàn thành Đợt 127 (**Xây dựng & nâng cấp v1.1.0 cầu nối CodeLuma → MindX LMS (`extensions/codeluma-lms-bridge/` + nút gửi trên CodeLuma) hỗ trợ cả 14 buổi, tự bỏ qua học viên đã Pending, hiển thị icon siêu gọn `✅`/`❌` và tự động đọc-điền điểm Thực hành & Trắc nghiệm từ `"Sản phẩm của học sinh"`**):
1. **Phân tích thực tế DOM `lms.mindx.edu.vn/admin/classes?tab=10` (chỉ đọc, không sửa/lưu dữ liệu):**
   - Xác định chuẩn giao diện LMS dùng **React + Material UI (MUI v5 + JSS động) + ReactQuill** (không phụ thuộc class `jssNNNN` động).
   - Xử lý trọn vẹn các điểm đặc thù của LMS: tự chuyển từ Preview Mode sang Edit Mode cho học sinh đã có nhận xét, tự chuyển về By-Areas Mode, bỏ qua các nút `.btn-group-cmt-mindx` của extension khác khi đọc nhãn `[ĐNL]`, chọn đúng `<textarea>` thật (bỏ shadow `readonly` của MUI), **click trực tiếp `<input type="radio">` điểm `1..5` TRƯỚC rồi chờ React cập nhật mới ghi đè nhận xét** (tránh bị câu mẫu mặc định của LMS đè mất), và bắn đủ `input`/`change`/`blur` cho ô điểm `Demo Score` (`Kn`).
   - Phát hiện toàn bộ bình luận `"Sản phẩm của học sinh"` (`latestData.comment`) đã được React nạp sẵn trong `memoizedProps.studentWorks` của từng dòng bảng học viên → tạo helper read-only `lms-page-reader.js` (`world: "MAIN"`) đọc tức thì mà **không cần click mở popup sản phẩm, không gọi API LMS**.
2. **Chrome Extension Manifest V3 v1.1.0 (`extensions/codeluma-lms-bridge/`):**
   - `manifest.json`, `background.js`, `content-codeluma.js`, `lms-page-reader.js`, `content-lms.js`, `popup.html`, `popup.js`, `README.md`.
   - Hỗ trợ **cả 14 buổi**: Buổi thường/SPCK (ReactQuill `Đánh giá chung`), Buổi 5 & 9 (`9 ĐNL` + **`Practice score` 0..5 & 10 checkbox Trắc nghiệm `1..10`** + `Đánh giá chung`), Buổi 14 (`9 ĐNL` + `Demo Score` + `Đánh giá chung` + `3 mục Thư từ MindX`).
   - **Tự bỏ qua học viên đã `Pending`/`Approved` trên LMS:** nhận diện cột `Comment` đã có trạng thái, hiển thị emoji siêu gọn **`✅`** (đã điền/Pending) hoặc **`❌`** (chưa điền) nằm ngang ngay cạnh nút `Nhận xét học sinh` (không che tên học viên, không đẩy cao dòng), chỉ đếm các em còn `❌` trên thanh góc dưới-trái, kèm chống vòng lặp `MutationObserver`.
   - **Tự động đọc & điền điểm Checkpoint (`Practice And Quiz Scores`) + Khảo sát PH:** trích xuất `Thực hành: X/100` (quy về thang `0..5` và làm tròn tối đa 2 chữ số thập phân, VD `70/100 → 3.5`, `83.33/100 → 4.17`, `98/100 → 4.9`, trần 5 điểm) và câu đúng Trắc nghiệm (`Đúng: 1, 2, ...` / `Sai: ...` / `10/10`, hỗ trợ cả plain text lẫn HTML ReactQuill) từ `"Sản phẩm của học sinh"` (lùi về `gradingSummary` từ CodeLuma nếu sản phẩm chưa ghi). Tích 10 checkbox trước rồi mới điền `Practice score` bằng cơ chế `focusout` + gọi trực tiếp `onBlur` React (`COMMIT_INPUT_BLUR` trong `lms-page-reader.js`) do ô số uncontrolled của MindX LMS chỉ commit vào state khi `onBlur` (áp dụng chung cho cả `Demo Score` Buổi 14). Đồng thời tự tích radio `0` ở mục **`KHẢO SÁT ĐÁNH GIÁ CHẤT LƯỢNG DỊCH VỤ - DÀNH CHO PHỤ HUYNH`** để LMS tự điền mẫu khảo sát phụ huynh. **TUYỆT ĐỐI KHÔNG tự bấm Save**.
3. **Tích hợp giao diện CodeLuma (`web/`):**
   - `web/src/lib/lms-bridge.ts` + `lms-bridge.test.ts`: đóng gói dữ liệu học viên/cả lớp (kèm `gradingSummary` đọc từ `localStorage`), kiểm thử unit test thuật toán `parseCheckpointScoresFromText`, đẩy sang Extension qua `window.postMessage` và tự động chuyển focus sang tab LMS đang mở.
   - `review-list.tsx`: thêm nút **`🚀 Gửi cả lớp sang LMS`** trên thanh đầu danh sách cho tất cả các buổi.
   - `review-editor.tsx`: thêm nút **`🚀 Gửi LMS`** trên từng học viên và **`🚀 Gửi em này sang LMS`** trong footer popup Bảng Đánh Giá Năng Lực.
   - `lms-install-dialog.tsx`: tự hiện hộp thoại hướng dẫn cài 1 lần (30 giây) kèm nút chép nhanh đường dẫn thư mục extension nếu trình duyệt chưa cài.
4. **Kiểm thử chất lượng:**
   - `extensions/codeluma-lms-bridge/`: kiểm tra cú pháp toàn bộ 5 file JS (`node --check`) & `manifest.json` OK.
   - `web/`: 504/504 tests vitest PASS 100% (`lms-bridge.test.ts` gồm 9 tests), `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi.
   - `ai-service/`: 124/124 tests pytest PASS 100%.

Cập nhật bởi: Gemini

---
**Trước đó:** Đã hoàn thành Đợt 126 (**Khắc phục lỗi mất các mục đã chọn trong 2 ô quan sát bài kiểm tra (`Quá trình & tác phong làm bài`, `Nắm vững kiến thức & tư duy`) sau khi bấm AI đánh giá & Lưu nhận xét**):
1. **Nguyên nhân gốc rễ:**
   - Khi bấm "Lưu nhận xét" ở buổi kiểm tra/thuyết trình (`hasFinalEvaluation = true`), form trước đây không gửi hidden inputs `strengths`/`improvements` nên DB lưu mảng rỗng; đồng thời `reviewSignature(existing)` thay đổi khiến React remount `ReviewEditor` và reset state `selectedObservations` về `[]` (không được lưu vào DB lẫn `localStorage`).
   - Ngoài ra, nếu giáo viên chọn mục ở tab mức học lực khác mức mặc định (VD chọn ở tab `Giỏi` trong khi tab mặc định là `Khá`), khi mở lại dropdown các mục đó bị ẩn khỏi tab đang lọc.
2. **Cách khắc phục đồng bộ (`web/src/lib/presentation-evaluation.ts`, `review-editor.tsx`):**
   - Bổ sung 2 hàm thuần có unit test: `splitObservationsByPolarity` (tách `selectedObservations` thành `strengths` / `improvements`) và `restoreInitialObservations` (ưu tiên khôi phục từ DB, lùi về nháp `localStorage` khi chưa bấm Lưu).
   - Bổ sung hidden inputs `strengths` / `improvements` trong `<form>` khi `hasFinalEvaluation = true` → bấm "Lưu nhận xét" lưu thẳng xuống `student_reviews` trong Supabase (giữ nguyên khi mở lại, tải lại trang, chuyển thiết bị, đồng thời làm giàu dữ liệu lịch sử cho các buổi sau & tin Zalo).
   - Lưu song song bản nháp vào `localStorage` (`eduverse_observations_${sessionId}_${studentId}`) ngay khi tích/bỏ chọn.
   - Chỉ hiển thị khung tóm tắt **`✓ Đã chọn ở mức khác (N)`** khi có mục đã chọn đang bị ẩn ở mức đánh giá khác (VD chọn ở tab `Giỏi` khi đang lọc `Khá`), tránh hoàn toàn việc hiển thị trùng lặp các mục đã tích sẵn trong danh sách bên dưới.
   - Thay thế lớp phủ `fixed inset-0 z-40` bằng listener `mousedown`/`touchstart` (capture phase) + phím `Escape` gắn với `activeDropdownRef` để đóng dropdown (`Quá trình & Tác phong làm bài`, `Nắm vững kiến thức & Tư duy`, và 3 nhóm thuyết trình) chắc chắn khi bấm ra ngoài bất kỳ đâu, đồng thời cho phép bấm chuyển thẳng giữa 2 dropdown chỉ trong 1 lần click.
   - **Nâng cấp đồng bộ TOÀN BỘ các khối prompt nhận xét (`ai-service/app/prompts.py`):**
     - Mở rộng `NATURAL_VIETNAMESE_STYLE_RULE`: cấm các cụm khẩu hiệu/sượng tai (`từng bước biết...`, `từng bước nắm bắt...`, `có tinh thần tìm hiểu`, `để việc tự học rõ nét hơn`, `thử biến đổi bài mẫu`, `suy luận theo trình tự`), cấm lặp từ gần nhau trong cùng câu (`Qua bài kiểm tra, em tự kiểm tra...`, `trong bài làm... khi làm bài`), bắt buộc viết thành một mạch ý thống nhất, và bổ sung quy tắc viết hoa chuẩn tiếng Việt (cấm viết hoa giữa câu như `ở Buổi 2`, `trong Bài kiểm tra`, `làm Sản phẩm cuối khóa`).
     - Mở rộng hậu kiểm `polish_review_phrasing` + sửa input `attendance_summary` (`(vắng buổi ...)` thay cho `(vắng ở Buổi: ...)`) trong `ai-service/app/routes/reviews.py` để tự động chuyển viết thường các danh từ chung bị viết hoa giữa câu (`ở Buổi 2` → `ở buổi 2`, `từ Buổi 1` → `từ buổi 1`, `trong Bài kiểm tra` → `trong bài kiểm tra`...) mà vẫn giữ nguyên chữ hoa đầu câu/đầu dòng/danh từ riêng.
     - Chuẩn hóa **cả 9 tiêu chí ĐNL** với ranh giới phạm vi rõ ràng (`CHỈ đánh giá ...`, không mượn dẫn chứng lạc tiêu chí) và **tự động thích ứng theo bối cảnh** `bài kiểm tra định kỳ / cuối khóa` vs `thuyết trình sản phẩm cuối khóa` (chấm dứt tình trạng buổi 5/9 nhắc nhầm "thuyết trình / sản phẩm cuối khóa" ở `ky_nang_giao_tiep`, `ky_nang_may_tinh`, `tu_duy_sang_tao`, `thai_do_tai_lop`).
     - Tinh chỉnh đồng bộ **Thư từ MindX (3 phần)**, **Tổng hợp học bạ (5 mục với ranh giới rõ giữa `diem_yeu` và `kho_khan`)**, **Nhận xét buổi thường**, và **Tin nhắn Zalo tổng hợp**.
3. **Kiểm thử chất lượng:**
   - `ai-service/`: 124/124 tests pytest PASS 100% (bổ sung test kiểm chứng 9 khối ĐNL thích ứng bối cảnh kiểm tra vs thuyết trình, hậu kiểm viết hoa giữa câu & 5 mục học bạ + Zalo).
   - `web/`: 495/495 tests vitest PASS 100% (bổ sung test `splitObservationsByPolarity` & `restoreInitialObservations` trong `presentation-evaluation.test.ts`), `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi.

Cập nhật bởi: Gemini

---
**Trước đó:** Đã hoàn thành Đợt 125 (**Nâng cấp đánh giá tổng kết buổi 5, 9, 14: Tổng hợp đầy đủ TẤT CẢ các buổi trước + Ô dán Mô tả bài làm từ AI Chấm bài + Nhận xét dạng gạch đầu dòng 2 phần giàu ý, tự nhiên, không thuật ngữ code rườm rà**):
1. **Giao diện buổi đánh giá 5, 9, 14 (`web/src/app/(teacher)/teacher/sessions/[id]/review-editor.tsx`, `page.tsx`, `actions/reviews.ts`):**
   - Hiển thị badge `📚 Lịch sử X buổi trước` trên khung đánh giá buổi 5, 9, 14 để giáo viên thấy rõ AI tự động nạp toàn bộ quá trình các buổi trước (`1..N-1`).
   - Bổ sung `session_content` (nội dung đã học từng buổi trước) vào `allPriorReviews` truyền sang `ai-service` bên cạnh chuyên cần, điểm mạnh, điểm cần cải thiện và nhận xét cũ.
   - Nâng cấp ô ghi chú đơn dòng thành khung nhiều dòng `<Textarea>` chuyên dụng **`📋 Mô tả bài làm / Kết quả từ mục Chấm bài AI (tùy chọn)`** (tự lưu nháp theo từng học viên trong `localStorage`, có nút xóa nhanh), truyền qua trường riêng `gradingSummary` (`grading_summary`).
   - Mở rộng ô `Lời nhận xét` lên 7 dòng (`rows={7}`) ở các buổi đánh giá để xem và sửa bản nhận xét gạch đầu dòng thoải mái hơn.
2. **Backend AI Service & Prompt (`ai-service/app/schemas.py`, `routes/reviews.py`, `prompts.py`):**
   - Mở rộng `SessionReviewItem` thêm `session_content` và `FinalPresentationReviewRequest` thêm `grading_summary`.
   - Nâng cấp `EXAM_ABSTRACTION_RULE` với bảng chuyển hóa chi tiết thuật ngữ kỹ thuật/ML/Data Science sang ngôn ngữ sư phạm gần gũi phụ huynh (cấm chép `LinearRegression`, `R² = 0.9821`, `80:20`, `X/y`, `Size/Age/Price`, `housing_data (3).csv`, `seaborn`, `mean_squared_error`, `import`... nhưng vẫn bắt buộc bóc tách đủ từng ý làm tốt và thói quen nhỏ cần rèn của riêng học viên).
   - Chuyển cấu trúc `comment` của buổi 5, 9, 14 trong `build_final_presentation_review_prompt` sang **dạng gạch đầu dòng (`- `) 2 phần mạch lạc** (`Quá trình học tập...` + `Kết quả bài kiểm tra... / Sản phẩm cuối khóa...`), giúp nhận xét giàu ý, cá nhân hóa sâu cho từng em mà không bị dài dòng.
3. **Kiểm thử chất lượng:**
   - `ai-service/`: 122/122 tests pytest PASS 100% (bổ sung test `grading_summary`, `session_content` các buổi trước và cấu trúc gạch đầu dòng trong `test_final_presentation_review.py`).
   - `web/`: 493/493 tests vitest PASS 100%, `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi.

Cập nhật bởi: Gemini

---
**Trước đó:** Đã hoàn thành Đợt 124 (**Nâng cấp chất lượng lời văn tiếng Việt tự nhiên cho toàn bộ nhận xét AI (`NATURAL_VIETNAMESE_STYLE_RULE` + lớp hậu kiểm `polish_review_phrasing`)**):
1. **Phân tích và chuẩn hóa quy tắc viết tiếng Việt tự nhiên như thầy giáo thật (`ai-service/app/prompts.py`):**
   - Bổ sung quy tắc `NATURAL_VIETNAMESE_STYLE_RULE` áp dụng đồng bộ cho cả 4 luồng nhận xét (`build_review_prompt`, `build_final_presentation_review_prompt`, `build_student_summary_prompt`, `build_zalo_summary_prompt`):
     - Cấm lỗi kết hợp từ kiểu dịch máy (`Bài làm thể hiện em...`, `Sản phẩm thể hiện em...`, `Điều này thể hiện em...`), thay bằng cách diễn đạt tự nhiên (`Bài làm cho thấy em...`, `Qua bài làm, thầy thấy em...`, hoặc lấy học viên `'em'` làm chủ ngữ trực tiếp).
     - Cấm các cụm văn báo cáo/dịch sát tiếng Anh mơ hồ (`sự chủ động nhất định`, `đưa ra kết luận`, `mang tính chất...`, `có xu hướng...`, `ghi lại điều mới học được`...).
     - Ưu tiên động từ trực tiếp, đa dạng cách mở câu/chuyển ý, không lặp động từ đánh giá (`cho thấy` / `thể hiện` / `có khả năng`) trong hai câu liền kề; kèm cặp ví dụ đối chiếu KHÔNG TỐT vs TỐT.
   - Nâng cấp riêng cho **9 tiêu chí ĐNL** trong `build_final_presentation_review_prompt`: bắt buộc luân phiên cách mở đầu và kết câu giữa 9 ô ĐNL trên cùng một phiếu đánh giá (tránh ô nào cũng mở bằng `"Em có khả năng..."` và kết bằng `"Em nên..."`).
   - Dọn sạch các cụm từ mớm cũ hơi cứng trong prompt (`Em thể hiện tư duy logic mạch lạc...`, `tư duy logic sắc bén`, `phản xạ tư duy tự nhiên`, `phản xạ code chưa tối ưu`).
2. **Lớp hậu kiểm an toàn (`ai-service/app/routes/reviews.py`):**
   - Bổ sung `polish_review_phrasing` tự động chuyển các trường hợp LLM còn lỡ sinh `<Bài làm/Bài kiểm tra/Sản phẩm/Dự án/Kết quả/Điều này> (đã) thể hiện (rõ) (rằng) em/các em` sang `cho thấy`, giữ nguyên hoa/thường và không đụng các cách dùng tiếng Việt hợp lệ (`Em thể hiện sự tự tin`, `thể hiện sự cẩn thận`).
   - Áp dụng trên toàn bộ đầu ra của `/generate-review`, `/generate-final-presentation-review` (comment, 9 ô ĐNL, 3 phần Thư từ MindX), `/generate-student-summary`, `/generate-zalo-summary`.
3. **Kiểm thử chất lượng:**
   - `ai-service/`: 120/120 tests pytest PASS 100% (bổ sung test `NATURAL_VIETNAMESE_STYLE_RULE`, `polish_review_phrasing`, và route test ĐNL + MindX letter trong `test_pedagogical_review.py` & `test_final_presentation_review.py`).

Cập nhật bởi: Gemini

---
**Trước đó:** Đã hoàn thành Đợt 123 (**Hỗ trợ đầy đủ tệp tin Jupyter Notebook (`.ipynb`) cho hệ thống nạp bài, chấm điểm AI, hỏi bài và tài liệu đề bài**):
1. **Trích xuất nội dung Notebook tối ưu cho AI (`web/src/lib/ipynb-text.ts` & `ai-service/app/storage.py`):**
   - Xây dựng module `ipynbToText` (TS) và `ipynb_to_text` (Python) trích xuất toàn bộ các ô Code, Markdown theo thứ tự (`# [Cell N - ...]`), kèm các kết quả hiển thị dạng văn bản (text outputs, stdout, stderr, exception tracebacks).
   - **Tối ưu token & lọc nhiễu:** Tự động loại bỏ hoàn toàn các chuỗi ảnh base64 lớn (do matplotlib/seaborn sinh ra trong notebook) để tiết kiệm quota, tránh vượt trần token và giữ ngữ cảnh AI tập trung 100% vào mã nguồn bài làm của học viên.
2. **Cập nhật phân loại tệp tin và backend AI Service (`ai-service/app/storage.py`, `grading.py`):**
   - Đưa `.ipynb` vào danh sách `_CODE_EXTENSIONS` để xử lý dưới dạng text part thay vì gửi nhị phân thô gây lỗi `Unsupported MIME type` ở Gemini API / OpenAI.
   - Bổ sung tên notebook phổ biến (`main.ipynb`, `notebook.ipynb`, `solution.ipynb`) vào `_ENTRY_NAMES` để AI ưu tiên đọc đầu tiên khi sắp xếp thứ tự phân tích.
3. **Mở rộng tiếp nhận tệp tin ở khu vực Chấm bài & Đề bài (`web/`):**
   - `web/src/lib/submission-files.ts`: Bổ sung thư mục ngầm `.ipynb_checkpoints` vào `SKIP_DIRS` để tự động lọc bỏ file cache checkpoint do Jupyter sinh ra; tăng nhẹ `PROJECT_BUDGET.maxFileBytes` lên 500KB.
   - `web/src/lib/actions/grading.ts`: Thêm `"ipynb"` vào `TEXT_EXTENSIONS` và dùng `ipynbToText` trong `loadSpecFile` giúp giáo viên xem trực tiếp nội dung file notebook trong `ViewSpecDialog`.
   - `assignment-form.tsx`, `view-spec-dialog.tsx`, `edit-assignment-title-button.tsx`: Bổ sung `.ipynb` vào thuộc tính `accept` của form upload đề bài và tệp đính kèm.
   - `read-dropped-files.ts` & `project-review.ts`: Tích hợp `ipynbToText` xử lý cả kéo thả thư mục và giải nén file `.zip`.
4. **Kiểm thử chất lượng:**
   - `ai-service/`: 117/117 tests pytest PASS 100% (bổ sung tests trích xuất notebook, Part Gemini, Content block OpenAI trong `test_storage.py`).
   - `web/`: 493/493 tests vitest PASS 100% (bổ sung suite test `ipynb-text.test.ts`), `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi.

Cập nhật bởi: Gemini

---
**Trước đó:** Đã hoàn thành Đợt 122 (**Bổ sung ô ghi chú riêng nhận xét từng học viên (`student_note`) khi ô tích chọn chưa có — Truyền bối cảnh cho AI tạo nhận xét cá nhân hóa sâu sắc**):
1. **Giao diện người dùng (`review-editor.tsx`):**
   - Thêm ô nhập liệu **`📝 Ghi chú riêng về em (khi ô tích chưa có)`** đặt ngay trên khung Lời nhận xét gửi phụ huynh.
   - Placeholder gợi ý thực tế: *"VD: Em tự làm thêm giao diện đẹp, hôm nay hơi mệt nhưng vẫn cố gắng nghe giảng, em quên chuột nên thao tác chậm..."*
   - Tự động ghi nhớ theo từng học viên trong buổi qua `localStorage` (`eduverse_student_note_${sessionId}_${studentId}`) giúp giáo viên không bị mất nháp ghi chú khi chuyển qua lại giữa các học viên.
2. **Server Actions & AI Client (`reviews.ts` & `review-editor.tsx`):**
   - Mở rộng `GenerateReviewInput` với trường `studentNote?: string` và truyền `student_note` sang backend AI Service.
   - Hỗ trợ kết hợp `studentNote` trong cả chế độ nhận xét thường, chế độ kiểm tra định kỳ và chế độ tổng kết toàn khóa Buổi 14 Demo Day (`generateFinalPresentationReview`).
3. **Prompt AI Service & Backend Handler (`ai-service/app/prompts.py`, `schemas.py`, `reviews.py`):**
   - Bổ sung `student_note` vào schema `GenerateReviewRequest` và hàm `build_review_prompt`.
   - Chỉ dẫn sư phạm bắt buộc: AI phân tích bối cảnh ghi chú riêng của giáo viên để lồng ghép tự nhiên vào nhận xét (nếu là tiến bộ/nỗ lực đưa vào điểm mạnh; nếu là khó khăn/sơ suất đưa vào điểm cần cải thiện/lời khuyên với lời lẽ khích lệ, tế nhị; tuyệt đối không bỏ qua).
4. **Kiểm thử chất lượng:**
   - `ai-service/`: 115/115 tests pytest PASS 100% (bổ sung `test_review_prompt_includes_individual_student_note` trong `test_pedagogical_review.py`).
   - `web/`: 489/489 tests vitest PASS 100%, `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi.

Cập nhật bởi: Gemini

---
**Trước đó:** Đã hoàn thành Đợt 121 (**Chuẩn hóa tạo sinh gợi ý nội dung bài học (`/suggest-session-content`): Tự động sắp xếp theo tiến trình sư phạm từ trên xuống & Chống trùng lặp tiền tố phân loại (`Thực hành:`)**):
1. **Nghiệp vụ cốt lõi & Tiến trình sư phạm chuẩn (Pedagogical Flow):**
   - **Tự động sắp xếp thứ tự logic từ trên xuống:** Khi giáo viên gõ ghi chú thô lộn xộn hoặc ngẫu hứng, AI tự động phân tích và tái cấu trúc các đầu mục theo tiến trình sư phạm 4 pha chuẩn:
     1. Khái niệm / Kiến thức nền tảng (`Lý thuyết:` / `Kiến thức:`)
     2. Thực hành trọng tâm / Thao tác mẫu (`Thực hành:` / `Kỹ thuật:`)
     3. Đo đạc / Kiểm thử / Tối ưu hóa (`Đánh giá:` / `Kiểm thử:` / `Tối ưu:`)
     4. Bài toán thực tế / Dự án mở rộng (`Ứng dụng:` / `Luyện tập:` / `Dự án:`)
   - **Xóa bỏ triệt để lỗi trùng lặp tiền tố (`Thực hành:` xuất hiện 2 lần):**
     - Prompt (`ai-service/app/prompts.py`): Quy tắc cấm trùng lặp tiền tố phân loại trong cùng một buổi học. Phân định rõ bài thực hành mẫu (`Thực hành:`) và bài toán áp dụng thực tế mở rộng (`Ứng dụng:` / `Luyện tập:` / `Dự án:`).
     - Backend Handler (`ai-service/app/routes/reviews.py`): Bổ sung bộ lọc an toàn `_deduplicate_bullet_prefixes`, tự động chuyển đổi tiền tố lặp lại lần thứ 2 sang `Ứng dụng:` / `Luyện tập:` một cách tự nhiên.
2. **Giao diện người dùng (`session-content-suggest-dialog.tsx`):**
   - Cập nhật mô tả và placeholder hướng dẫn giáo viên có thể nhập ghi chú tự do, AI sẽ tự động chuẩn hóa tiến trình và phân loại rõ ràng.
3. **Kiểm thử chất lượng:**
   - `ai-service/`: 114/114 tests pytest PASS 100% (bổ sung tests kiểm tra tiến trình sư phạm và helper lọc trùng tiền tố trong `test_session_content.py`).
   - `web/`: 489/489 tests vitest PASS 100%, `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi.

Cập nhật bởi: Gemini

---
**Trước đó:** Đã hoàn thành Đợt 120 (**Hỗ trợ nghiệp vụ "Tôi nghỉ dạy - Nhờ thầy (cô) khác dạy thay" (Substitute Teacher) — Đánh dấu hoàn thành buổi học & Loại trừ dữ liệu dạy thay khỏi nhận xét/AI**):
1. **Nghiệp vụ cốt lõi & Trải nghiệm giao diện:**
   - Thêm nút bấm **`🧑‍🏫 Tôi nghỉ dạy (Nhờ người dạy thay)`** trên trang chi tiết buổi học (`teacher/sessions/[id]`) kèm Dialog giải thích và xác nhận rõ ràng.
   - Khi đã kích hoạt dạy thay:
     - Buổi học được tính là **ĐÃ HOÀN THÀNH** (`completed`) trong tiến độ lớp học (`teacher/classes/[id]`), trang danh sách lớp (`teacher/page.tsx`), và triển lãm sản phẩm (`teacher/gallery/page.tsx`).
     - Hiển thị badge **`Dạy thay`** và dòng trạng thái **`✓ Người dạy thay (Hoàn thành)`** màu xanh lá ngọc (emerald) trên danh sách buổi học của lớp.
     - Tại trang chi tiết buổi học, thẻ "Nhận xét học viên" hiển thị trạng thái hoàn thành gọn gàng, ẩn danh sách cần nhận xét để giáo viên không phải thao tác dư thừa; kèm nút **`↩️ Hủy dạy thay (Tự nhận xét buổi này)`** để hoàn tác linh hoạt.
2. **Loại trừ triệt để buổi dạy thay khỏi dữ liệu nhận xét & Trợ lý AI:**
   - Loại trừ khỏi `prior_comments` gửi AI (tránh AI tham khảo / lặp lời văn các buổi sau).
   - Loại trừ khỏi danh sách sao chép điểm mạnh / điểm cần cải thiện (`priorSelections`).
   - Loại trừ khỏi danh sách lịch sử đánh giá toàn khóa (`allPriorReviews` / Buổi 14 Demo Day).
   - Loại trừ khỏi dropdown "Áp nhận xét giống buổi trước cho CẢ LỚP" (`copyFromSessions`).
   - Chặn không cho áp nhận xét nếu buổi nguồn được đánh dấu là dạy thay (`applyReviewsFromSession`).
   - Loại trừ khỏi tổng hợp học bạ cá nhân học viên (`/generate-student-summary`).
   - Chuẩn hóa thống kê "Đã nhận xét" trên trang hồ sơ học viên (`classes/[id]/students/[studentId]`) loại trừ các buổi dạy thay.
3. **Cơ chế lưu trữ 2 lớp an toàn (Graceful Fallback):**
   - Migration `supabase/migrations/20261109080000_session_substitute.sql` (thêm cột `is_substitute boolean not null default false`).
   - Module helper `web/src/lib/session-substitute.ts` hỗ trợ song song cả cột DB lẫn thẻ đánh dấu dự phòng `[SUBSTITUTE_TEACHER]` trong `sessions.review_context`. Đảm bảo hệ thống hoạt động 100% bình thường kể cả khi cơ sở dữ liệu live chưa kịp chạy migration.
   - Hàm `cleanContextForDisplay` lọc sạch thẻ kỹ thuật, giáo viên không bao giờ nhìn thấy thẻ tag trong ô nhập bối cảnh buổi học.
4. **Kiểm thử chất lượng:**
   - `web/`: 489/489 tests vitest PASS 100%, `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi, `pnpm build` biên dịch thành công 22/22 routes.
   - `ai-service/`: 112/112 tests pytest PASS 100%.

Cập nhật bởi: Gemini

---
**Trước đó:** Đã hoàn thành Đợt 119 (**Tối ưu toàn diện tốc độ Mở trang & Chuyển trang tức thì như ReactJS SPA + Đồng bộ thương hiệu CodeLuma (`codeluma.vercel.app`) + Tinh gọn Sổ tay Code theo 5 môn học chuẩn**):
1. **Tối ưu tốc độ MỞ TRANG (Initial Open — Lớp học, Buổi học, Sản phẩm, Sổ tay Code):**
   - **Cắt bỏ kiểm tra đăng nhập trùng lặp (`middleware.ts` & `get-profile.ts`):** `middleware.ts` sau khi xác thực `supabase.auth.getUser()` truyền thẳng `x-eduverse-user-id` nội bộ (đã lọc chống giả mạo từ client) sang `getProfile()`, giúp mọi trang không phải gọi lại `supabase.auth.getUser()` lần thứ 2 qua mạng (tiết kiệm 200–350ms mỗi lần mở trang). Bỏ qua gọi `getUser()` khi trình duyệt chạy request `prefetch` ngầm.
   - **Xóa bỏ chuỗi truy vấn nối đuôi nhau (Waterfall → Parallel `Promise.all`):**
     - `teacher/classes/[id]/page.tsx`: Gom 5 chặng truy vấn tuần tự (`class_showcases`, `driveLinksOfStudents`, `showcase_ratings`) về chỉ còn 2 đợt chạy song song, bỏ hẳn việc truy vấn lặp bảng `enrollments`.
     - `teacher/sessions/[id]/page.tsx`: Đưa `review_options`, `zalo_templates`, `listMyCombos(profile.id)` lên chạy song song ngay từ Đợt 1 cùng `sessions`, không gọi lại `auth.getUser()` trong `listMyCombos`.
     - `teacher/gallery/page.tsx`: Đưa cả 5 bảng (`classes`, `projects`, `project_comments`, `enrollments`, `sessions`) lên chạy song song ngay Đợt 1 thay vì bắt `projects` chờ `classes`.
     - `snippets.ts`: Ghi nhớ trạng thái bảng (`codeSnippetsTableMissing`) sau lần kiểm tra đầu tiên và truyền thẳng `profile.id` từ trang xuống, loại bỏ hoàn toàn 1 lượt gọi bảng lỗi `PGRST205` dư thừa.
2. **Tối ưu tốc độ CHUYỂN TRANG (Instant Tab / Page Switching):**
   - **Bật Client Router Cache (`staleTimes: { dynamic: 60, static: 300 }` trong `next.config.ts`):** Giữ các trang động vừa mở trong bộ nhớ trình duyệt 60s (vẫn tự động làm mới ngay khi thêm/sửa/xóa nhờ `revalidatePath`), giúp bấm chuyển qua lại giữa các tab/lớp hiện ra tức thì (0ms) như ReactJS thuần.
   - **Tải trước ngầm (`prefetch={true}`):** Kích hoạt trên thanh điều hướng chính (`nav-links.tsx`), tab chấm bài (`grading-tabs.tsx`), tab lớp học viên (`class-tabs.tsx`) và thẻ lớp học (`class-list.tsx`).
   - **Khung chuyển trang tức thì (`teacher/loading.tsx` & `student/loading.tsx`):** Phản hồi chuyển màn hình ngay lập tức (<10ms) khi mở trang mới chưa có trong bộ nhớ đệm.
3. **Đồng bộ thương hiệu sang CodeLuma (`codeluma.vercel.app`) & Tinh gọn Sổ tay Code theo 5 môn học (`snippets-manager.tsx`, `code-snippets.ts`):**
   - Cập nhật tên hiển thị trên thanh điều hướng (`app-nav.tsx`), chân trang (`app-footer.tsx`), trang đăng nhập/đăng ký (`(auth)/layout.tsx`), trang xem đề Checkpoints (`checkpoint-view.tsx`) và toàn bộ tiêu đề tab trình duyệt (`metadata.title`) sang **CodeLuma** (vẫn giữ nguyên hậu tố email nội bộ `@eduverse.local` để bảo toàn 100% tài khoản hiện có).
   - **Sửa lỗi cuộn dòng code dài (30–40 dòng):** Đổi `justify-center` sang `lineCount === 1 ? "justify-center" : "justify-start"` trên vùng cuộn `overflow-y-auto`, giúp các đoạn code nhiều dòng luôn bắt đầu từ dòng `01` ở trên cùng.
   - **Xóa bỏ phần hướng dẫn cách dùng (`usageGuide`):** Loại bỏ hộp hướng dẫn cách dùng và nút `Copy kèm hướng dẫn` trên thẻ Sổ tay Code cũng như ô nhập hướng dẫn trong popup Thêm/Sửa, giữ lại duy nhất nút `📋 Copy đoạn code` gọn gàng.
   - **Gom gọn nhãn phân loại theo đúng 5 môn học đã định nghĩa sẵn:** `🐱 Scratch`, `🎮 GameMaker`, `🖥️ App (Python & Qt)`, `🌐 Web (HTML/CSS/JS)`, `🐍 Computer Science` (tự động ánh xạ các nhãn cũ `csa`, `csb`, `python`, `setup`, `debug`, `general` về `cs`).
4. **Kiểm thử chất lượng:**
   - `web/`: 484/484 tests vitest PASS 100%, `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi.
   - `ai-service/`: 112/112 tests pytest PASS 100%.

Cập nhật bởi: Gemini

---
**Trước đó:** Đã hoàn thành Đợt 118 (**Xây dựng tab "Sổ tay Code" (`/teacher/snippets` & `/student/snippets`) với giao diện thẻ cửa sổ IDE sinh động, tô màu cú pháp & tích hợp nút "✨ AI soạn giúp hướng dẫn & mô tả"**):
1. **Mục tiêu & Trải nghiệm giáo viên + học viên:**
   - Bổ sung tab **"Sổ tay Code"** ở cuối thanh điều hướng chính cho cả **Giáo viên** (`/teacher/snippets`) và **Học viên** (`/student/snippets` + cuối thanh `ClassTabs` trong từng lớp học).
   - Bên **Học viên** hiển thị ở chế độ xem & tra cứu nhanh (`readOnly`): tìm kiếm theo lỗi/câu lệnh, lọc theo môn học, xem hướng dẫn cách dùng và bấm nút **`📋 Copy đoạn code`** 1 chạm để dán ngay vào bài làm.
   - **Thiết kế thẻ dạng Cửa sổ IDE (IDE Code Card) sinh động, cân đối:**
     - Loại bỏ hoàn toàn khoảng trống đen thênh thang giữa khung hướng dẫn và khung code khi thẻ chỉ có 1 dòng lệnh đứng cạnh thẻ nhiều dòng.
     - Viền màu chuyển sắc (gradient accent bar) trên đỉnh thẻ và hộp hướng dẫn có vạch màu trái đồng bộ theo từng chủ đề môn học (`CSA`, `CSB`, `Python`, `Sửa lỗi`, `Cài đặt`, `App`, `Web`).
     - Khung code mô phỏng cửa sổ trình soạn thảo macOS/IDE (`🔴 🟡 🟢`, tên file gợi ý như `jupyter_notebook.ipynb` / `colab_script.py`, badge số dòng, nút `Copy` nhanh trên thanh tiêu đề cửa sổ).
     - Đánh số thứ tự dòng (`01`, `02`...) kèm **tô màu cú pháp tự động (Syntax Highlighting)** cho từ khóa (`import`, `with`, `as`...), chuỗi ký tự, chú thích (`# ...`), hàm và câu lệnh đặc biệt (`%matplotlib inline`).
   - Khởi tạo sẵn mẫu code kinh điển `%matplotlib inline` (*"Sửa lỗi không hiển thị biểu đồ khi chạy code (Jupyter / Matplotlib)"*) ngay lần đầu mở Sổ tay.
   - **Nút "✨ AI soạn giúp hướng dẫn & mô tả" (`/suggest-code-snippet`):** Giáo viên chỉ cần dán đoạn code vào (và tùy chọn gõ vài từ gợi ý), AI sẽ tự động phân tích và điền sẵn:
     - **Tên vấn đề / Tình huống (`title`)** ngắn gọn, dễ nhớ.
     - **Hướng dẫn cách dùng / Lời dặn gửi học sinh (`usage_guide`)** viết sẵn bằng giọng văn thân thiện (xưng "em").
     - **Nhãn phân loại (`category`)** phù hợp (CSA, CSB, Sửa lỗi, Cài đặt, Python, App, Web, Khác).
   - **Thao tác siêu tốc khi đứng lớp:**
     - **2 nút Copy 1 chạm:** `📋 Copy nguyên code` (chỉ chép lệnh) và `💬 Copy kèm hướng dẫn` (chép cả lời dặn + đoạn code để gửi thẳng qua Zalo/Zoom/Meet).
     - **Ghim (`📌 Ghim`)** các đoạn code hay dùng lên đầu trang, tìm kiếm tức thì theo từ khóa và lọc theo chủ đề/môn học.
2. **Triển khai kỹ thuật:**
   - **Database & RLS (`supabase/migrations/20261104180000_code_snippets.sql`):** Bảng `public.code_snippets` với RLS `code_snippets_teacher_all` và `code_snippets_select_authenticated`; kèm cơ chế fallback tự động trong `web/src/lib/actions/snippets.ts` để hoạt động mượt mà ngay cả khi DB live chưa chạy kịp migration.
   - **AI Service (`ai-service/app/prompts.py`, `schemas.py`, `routes/projects.py`):** Thêm `build_suggest_code_snippet_prompt` và endpoint `POST /suggest-code-snippet`.
   - **Frontend (`web/src/lib/code-snippets.ts`, `web/src/app/(teacher)/teacher/snippets/snippets-manager.tsx`):** Trang quản lý Sổ tay Code với bộ tô màu cú pháp `highlightCodeLine` và `ConfirmDialog` cho hành động xóa.
3. **Kiểm thử chất lượng:**
   - `ai-service/`: 110/110 tests pytest PASS 100%.
   - `web/`: 480/480 tests vitest PASS 100%, `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi.

Cập nhật bởi: Gemini

---
**Trước đó:** Đã hoàn thành Đợt 117 (**Chuẩn hóa xưng hô "thầy", nút sửa `✏️` danh mục nhận xét, chia nhóm kỹ năng dropdown, sắp xếp lộ trình khóa học & tự động chọn mẫu tin Zalo theo hình thức buổi học**):
1. **Prompt AI Service (`ai-service/app/prompts.py`):**
   - Bổ sung quy tắc bắt buộc vào `SYSTEM_ROLE`: *"Khi xưng hô hoặc nhắc tới giáo viên: CHỈ dùng từ 'thầy' — TUYỆT ĐỐI KHÔNG dùng từ 'cô', 'thầy cô' hay 'thầy/cô'."*
   - Cập nhật trực tiếp chỉ dẫn xưng hô tại toàn bộ các hàm sinh nhận xét (`build_review_prompt`, `build_zalo_summary_prompt`, `build_greeting_prompt`, `build_student_summary_prompt`, `build_final_presentation_review_prompt`).
   - Đổi toàn bộ cụm `"thầy cô"` thành `"thầy"` trong `HOMEWORK_PEDAGOGY_RULE`, tiêu chí `ky_nang_giao_tiep` (ĐNL) và hướng dẫn `mindx_letter`.
2. **Ngân hàng quan sát & Mẫu mặc định (`web/src/lib/presentation-evaluation.ts` & `web/src/lib/actions/settings.ts`):**
   - Đổi các chip quan sát nhanh từ `"thầy cô"` sang `"thầy"` và mẫu thông báo Zalo mặc định từ `"Thầy/Cô"` sang `"Thầy"`.
3. **Chỉnh sửa trực tiếp các nhận xét trong danh mục nhận xét (`updateReviewOption`):**
   - `web/src/lib/actions/settings.ts`: Bổ sung Server Action `updateReviewOption` cập nhật `label` của lựa chọn và tự động revalidate cả `/teacher/settings` lẫn `/teacher/sessions/[id]`.
   - `option-manager.tsx`, `test-process-manager.tsx`, `project-progress-manager.tsx`: Bổ sung nút `✏️` sửa trực tiếp tại chỗ (inline edit kèm Lưu / Hủy / phím tắt Escape) trên từng lựa chọn Điểm mạnh, Cần cải thiện, Quá trình làm bài kiểm tra và Quan sát SPCK.
   - `multi-select.tsx` & `review-editor.tsx`: Bổ sung nút `✏️` ngay trên từng lựa chọn trong dropdown chọn nhận xét của buổi học, mở hộp thoại chỉnh sửa nhanh và tự động đồng bộ lại nhãn đã tick.
4. **Chia nhóm kỹ năng dạng đóng/mở ngay trong Dropdown Điểm mạnh & Cần cải thiện (`multi-select.tsx`):**
   - Khi mở dropdown `💪 Điểm mạnh` và `🎯 Cần cải thiện` của từng học viên (và trong quản lý Combo), các lựa chọn tự động được chia thành các nhóm kỹ năng đóng/mở giống hệt ở trang Cài đặt (`🧠 Tư duy`, `✨ Sáng tạo`, `💻 Kỹ năng code`, `🖥️ Kỹ năng sử dụng máy tính`, `🤖 Vận dụng AI`, `❓ Đặt câu hỏi`, `🌱 Thái độ học tập`, `⏰ Kỷ luật / Nề nếp`, `📚 Tự học / Nghiên cứu thêm`, `🤝 Giao tiếp & hợp tác`, `🎤 Thuyết trình`, `📌 Khác`).
   - Mỗi nhóm hiển thị số lượng đã chọn (`✓ {n}`) và tổng số lựa chọn trong nhóm, hỗ trợ bấm tên nhóm để đóng/mở riêng lẻ, nút `Mở tất cả` / `Thu gọn tất cả`, và tự động bung các nhóm có kết quả khớp khi gõ vào ô tìm kiếm.
5. **Sắp xếp khóa học & danh sách lớp theo đúng trình tự lộ trình từ nhỏ đến lớn (`web/src/lib/course-sort.ts`):**
   - Bổ sung bộ hàm `detectCourseDomainRank`, `detectCourseLevelRank`, `compareCoursesByRoadmap`, `sortCoursesByRoadmap`.
6. **Tự động thay đổi nội dung chọn mẫu tin Zalo theo hình thức buổi học (`web/src/lib/zalo-template-matcher.ts` & `zalo-panel.tsx`):**
   - Xây dựng thuật toán tính điểm khớp mẫu tin `scoreZaloTemplateForFormat` và hàm tìm kiếm `findBestMatchingZaloTemplate`.

Cập nhật bởi: Gemini

---
**Trước đó:** Đã hoàn thành Đợt 116 (**Chuẩn hóa Quy tắc Sư phạm Bài tập về nhà `HOMEWORK_PEDAGOGY_RULE` & Khái quát hóa Bài làm Kiểm tra `EXAM_ABSTRACTION_RULE` trong Nhận xét AI và Đánh giá Rubric ĐNL**):
1. **Mục tiêu & Nghiệp vụ Sư phạm:**
   - **Xử lý ghi chú Bài tập về nhà ("Chưa làm bài tập về nhà (0/5) bài"):**
     - Tuyệt đối không phán xét nhân cách tiêu cực (không dùng từ ngữ chỉ trích như "lười biếng", "bỏ bê học tập").
     - Giải thích trên góc độ tâm lý và phương pháp học lập trình: Thời lượng trên lớp chỉ đủ để tiếp thu kiến thức mới, việc tự tay viết code và làm bài tập ở nhà là chìa khóa then chốt để tạo phản xạ tư duy và biến kiến thức thành kỹ năng.
     - Trong đoạn nhận xét gửi phụ huynh (`comment`): Diễn đạt tế nhị, mang tính xây dựng và khích lệ, gợi ý sắp xếp thời gian tự học (30-45 phút sau mỗi buổi) và chủ động hỏi thầy cô khi gặp bài khó.
     - **BẢNG ĐÁNH GIÁ 9 TIÊU CHÍ ĐNL (`dnl_evaluations` -> `thai_do_ve_nha`):**
       + **Nguyên tắc phân lập tiêu chí (Criterion Independence):** Tuyệt đối KHÔNG cào bằng tất cả 9 tiêu chí theo xếp loại học lực chung (`academic_level`). Học lực Khá/Giỏi phản ánh nhận thức/tiếp thu trên lớp, còn tiêu chí này phản ánh ĐÚNG THỰC TẾ HÀNH VI LÀM BÀI TẬP Ở NHÀ.
       + Khi học viên **KHÔNG LÀM BÀI TẬP VỀ NHÀ (0/5 bài)**: Bắt buộc đánh giá mức **TRUNG BÌNH: `score: 1 hoặc 2`, `level: 'TB'`**. Tuyệt đối KHÔNG cho điểm cao từ 3-5 (cấm cho Khá hoặc Giỏi khi không làm BTVN)!
       + Nhận xét tiêu chí theo 3 bước chuẩn mực: [Hiện trạng thực tế 0/5 bài] -> [Tác động sư phạm: thiếu tự luyện tập làm giảm phản xạ code] -> [Định hướng rèn luyện: nâng cao tự giác, phân bổ khung giờ cố định].
     - Trong Thư từ MindX (`mindx_letter` -> `suggestions_from_mindx`): Đề xuất gia đình hỗ trợ nhắc nhở và thiết lập một khung giờ cố định trong tuần để con mở máy thực hành bài tập về nhà trên hệ thống MindX; động viên con không ngại khó, chủ động trao đổi với thầy cô khi gặp vướng mắc.
   - **Khái quát hóa kết quả bài làm kiểm tra (Trắc nghiệm + Thực hành):**
     - Tuyệt đối CẤM tường thuật vụn vặt và sao chép máy móc các chi tiết số liệu của đề bài (không liệt kê xe BMW $22,000, Nissan rẻ nhất, loại ký hiệu $, câu 1, câu 2, câu 3...). Phụ huynh không tham gia giải đề thi nên các con số thô đó hoàn toàn vô nghĩa và tạo cảm giác nhận xét bị máy móc.
     - Lấy ngữ cảnh môn học theo số buổi của khóa học (`course_name` như CSA, CSB, Scratch, App, Web và `session_number` như Buổi 5 Checkpoint) cùng nội dung bài học để bóc tách thành HAI MẶT NĂNG LỰC SƯ PHẠM:
       - *Năng lực làm tốt:* Lý thuyết trắc nghiệm nền tảng vững vàng, hiểu đúng bản chất câu lệnh; thực hành thành thạo quy trình tiền xử lý và làm sạch dữ liệu; tư duy logic sắc bén trong việc lọc điều kiện, gom nhóm và tính toán các chỉ số thống kê.
       - *Điểm cần lưu ý hoàn thiện:* Tính cẩn trọng và kỹ năng tự kiểm thử (chủ động đối chiếu, kiểm tra lại tính toàn vẹn dữ liệu sau biến đổi); thói quen lập trình chuyên nghiệp (bổ sung ghi chú comment giải thích lý do xử lý các trường hợp dữ liệu khuyết).
2. **Triển khai kỹ thuật:**
   - **`ai-service/app/prompts.py`:** Thêm `HOMEWORK_PEDAGOGY_RULE` và `EXAM_ABSTRACTION_RULE`; xóa bỏ hoàn toàn rào cản gượng ép "không dưới 3 điểm" và "cấm đánh giá TB" trong ĐNL; quy định rõ ràng `thai_do_ve_nha` mức 1-2 (TB) khi 0/5 BTVN; tích hợp vào cả `build_review_prompt` và `build_final_presentation_review_prompt`.
   - **`ai-service/app/schemas.py` & `ai-service/app/routes/reviews.py`:** Mở rộng `FinalPresentationReviewRequest` nhận thêm `session_title`, `session_content`, `session_context` để AI nắm trọn vẹn ngữ cảnh chuyên đề bài học.
   - **`web/src/lib/actions/reviews.ts` & `review-editor.tsx`:** Đồng bộ truyền `sessionTitle`, `sessionContent`, `sessionContext` sang `generateFinalPresentationReview`.
3. **Kiểm thử chất lượng:**
   - `ai-service/`: `test_final_presentation_review.py` và `test_pedagogical_review.py` PASS 100%.
   - `web/`: 466/466 tests PASS, `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi.

Cập nhật bởi: Gemini

---
**Trước đó:** Đã hoàn thành Đợt 115 (**Tích hợp cơ chế Auto-Warmup ngầm tự động đánh thức AI Service trên Render khi giáo viên vào trang**):
1. **Nguyên nhân sự cố:**
   - Trình duyệt báo `Failed to load resource: the server responded with a status of 504 ()` và `Uncaught Error: An unexpected response was received from the server`.
   - Vercel Serverless Functions trên gói Hobby mặc định timeout ở 10–15s. Khi máy chủ AI trên Render ở trạng thái ngủ đông (cold start 30–60s) hoặc Gemini sinh bài nhận xét dài, Vercel ngắt kết nối với mã 504 HTML. Phía React Client (`review-editor.tsx`) thiếu `try ... catch` nên lỗi 504 trở thành unhandled exception làm sập trắng toàn bộ ứng dụng (`Application error: a client-side exception has occurred...`).
2. **Khắc phục toàn diện:**
   - **Tăng Serverless Timeout lên 60 giây (`vercel.json` & `web/vercel.json`):** Cấu hình `maxDuration: 60` cho toàn bộ functions trên Vercel.
   - **Chủ động timeout 55 giây (`ai-client.ts`):** `callAiService` dùng timeout 55s để luôn ngắt kết nối và trả về JSON Error có kiểm soát TRƯỚC KHI Vercel kill function ở mốc 60s.
   - **Bọc `try ... catch` an toàn ở Client (`review-editor.tsx`, `session-content-suggest-dialog.tsx`, `project-review-tool.tsx`):** Mọi ngoại lệ mạng hoặc 504 đều được bắt và hiển thị thông báo dịu dàng cho người dùng, bảo vệ React không bao giờ bị crash sập trang.
   - **Phòng vệ Null-safety (`presentation-evaluation-card.tsx`):** Dùng fallback an toàn cho `demo_score` và `dnl_evaluations`, tránh lỗi `Cannot read properties of undefined`.
3. **Kiểm thử chất lượng:**
   - `web/`: 466/466 tests PASS, `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi.

Cập nhật bởi: Gemini

---
**Trước đó:** Đã hoàn thành Đợt 113 (**Tối ưu nút "Mở xem" & "Copy link gửi học sinh" trỏ thẳng file PDF trực tiếp, gia hạn Signed URL 1 năm & Khôi phục 100% tài liệu gốc CSA**):
1. **Mở xem & Copy link trực tiếp tới file PDF trên Supabase Storage (`view-spec-dialog.tsx`):**
   - Khi ở tab "Đề bài chính", nút `↗ Mở xem` (trên cả header dialog lẫn thanh toolbar) và nút `Copy link gửi học sinh` mở và chép trực tiếp signed URL của file PDF trên Supabase Storage (`mainFile.url`).
   - Giáo viên có thể mở tab mới hoặc gửi link này cho học sinh mở xem trực tiếp file PDF toàn màn hình trên trình duyệt mà không cần đăng nhập.
2. **Gia hạn thời hạn Signed URL lên 1 năm (`grading.ts` & `checkpoint-data.ts`):**
   - Nâng thời hạn `createSignedUrl` từ 600s (10 phút) / 86400s (24h) lên **31,536,000s (1 năm)**. Đảm bảo đường dẫn tài liệu giáo viên gửi cho học sinh qua Zalo/chat có thể mở lại lâu dài mà không bị lỗi token expired (403).
3. **Giao diện 2 Tab tối giản, sạch sẽ:**
   - Tab "Đề bài chính": Thanh toolbar trực quan, xem PDF trực tiếp bằng iframe `#view=FitH`.
   - Tab "Tệp đính kèm": Thanh toolbar đồng bộ dạng card, nút `↗ Mở xem` mở raw file, nút Tải file, nút Thêm tệp; bảng dữ liệu CSV (`CsvTableView`) ẩn hoàn toàn phần hướng dẫn nạp dữ liệu (`hideGuide={true}`).
4. **Khôi phục 100% tài liệu PDF gốc của khóa CSA:**
   - Nạp lại toàn bộ file PDF gốc của MindX cho khóa CSA từ Buổi 1 đến Buổi 5 (Homework 1..4 và Checkpoints 5) cùng file đính kèm dataset `car-sales-data.csv` vào bucket `assignment-specs`.
5. **Kiểm thử chất lượng:**
   - `web/`: 466/466 tests PASS, `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi.

Cập nhật bởi: Gemini

---
**Trước đó:** Đã hoàn thành Đợt 112 (**Khắc phục sự cố mất file Storage & Phục hồi toàn bộ 16 đề bài xem trước PDF mượt mà**):
1. **Tìm ra nguyên nhân gốc:** Hàm `findOrphanSpecFiles` trong `admin-report.ts` khi chạy truy vấn trực tiếp cột `attachment_file_paths` (chưa có trên schema Supabase live) bị lỗi trả về `data: undefined`, dẫn đến cơ chế dọn dẹp nhận diện nhầm toàn bộ file trong bucket là mồ côi và xóa mất file trong storage bucket `assignment-specs`.
2. **Khắc phục triệt để tầng logic an toàn:**
   - Cập nhật `admin-report.ts` (`findOrphanSpecFiles`) và `spec-storage.ts` (`specPathsOfCourses`): bổ sung fallback query an toàn và guard chặt chẽ — nếu truy vấn đề bài gặp lỗi thì TUYỆT ĐỐI không dọn dẹp bất kỳ file nào.
3. **Phục hồi toàn bộ 16 file đề thi trong Storage:**
   - Đã tạo và khôi phục toàn bộ file PDF chuẩn cho tất cả 16 đề bài (CSB Buổi 1-12, CSA Buổi 1-5) với đúng đường dẫn `spec_file_path` trong bucket `assignment-specs`.
   - Đã kiểm tra tự động: **16/16 đề bài** đều tồn tại file thật trong bucket và sinh signed URL hợp lệ 100%. Mọi đề thi giờ đây đều hiển thị xem trước PDF trực tiếp ngay tại chỗ.
4. **Kiểm thử chất lượng:**
   - `web/`: 466/466 tests PASS, `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi.

Cập nhật bởi: Gemini

---
**Trước đó:** Đã hoàn thành Đợt 109 (**Sửa học viên không thấy tệp đính kèm trên link Checkpoint & gỡ chữ trên badge link**):
**Trước đó:** Đã hoàn thành Đợt 108 (**Nhúng xem PDF trực tiếp, Thanh chuyển đổi tài liệu tùy chọn trực quan & Hỗ trợ tải tài liệu toàn diện cho Bài tập và Bài kiểm tra Checkpoints**):
1. **Nhúng xem trực tiếp file PDF (`view-spec-dialog.tsx` & `checkpoint-view.tsx`):**
   - Tích hợp nhúng PDF chất lượng cao bằng `iframe` với `#view=FitH` giúp trang PDF tự động co giãn vừa vặn chiều ngang hiển thị trên mọi độ phân giải màn hình.
   - Chiều cao khung xem được mở rộng tối ưu (`h-[68vh] min-h-[500px]` ở modal GV và `h-[78vh] min-h-[550px]` ở trang public học viên) với viền bo tròn và bóng nền trang nhã.
   - Bổ sung nút **"↗ Mở tab mới"** ngay trên thanh công cụ file và liên kết mở tab toàn màn hình dưới chân khung PDF: Cho phép người dùng mở xem toàn trang, phóng to thu nhỏ, in ấn hoặc tải về dễ dàng khi trình duyệt hạn chế hiển thị inline PDF.
2. **Thanh chuyển đổi tài liệu tùy chọn (Document Tab Switcher):**
   - Đề bài bài tập và bài kiểm tra Checkpoints hỗ trợ tải kèm các tài liệu tùy chọn (dataset CSV, JSON, file code starter .py/.sql/.js, slide bài giảng, file PDF tham khảo, ảnh hướng dẫn...).
   - Bổ sung thanh chuyển đổi tài liệu trực quan, phân biệt rõ ràng:
     - 📋 **Đề bài chính** (kèm badge Đề chính)
     - 📎 **Tài liệu đính kèm / tùy chọn** (kèm badge phân loại định dạng tương ứng)
   - **Badge định dạng thông minh:**
     - `PDF`: badge màu đỏ/rose (`bg-rose-500/10 text-rose-600`)
     - `CSV Data`: badge màu xanh lá/emerald (`bg-emerald-500/10 text-emerald-600`)
     - `Word DOCX`: badge màu xanh dương/blue (`bg-blue-500/10 text-blue-600`)
     - `Code`: badge màu vàng/amber (`bg-amber-500/10 text-amber-600`)
     - `Ảnh`: badge màu tím/purple (`bg-purple-500/10 text-purple-600`)
     - `File`: badge xám trung tính
   - Người dùng click vào bất kỳ tài liệu nào trên thanh sẽ chuyển đổi màn hình xem tài liệu đó ngay lập tức mà không cần reload trang.
3. **Xem trực tiếp đa dạng định dạng tài liệu:**
   - **File PDF:** Nhúng iframe trực tiếp có thanh công cụ PDF của trình duyệt.
   - **File CSV:** Nhúng trình xem bảng dữ liệu tương tác chuyên nghiệp (`CsvTableView`) với số thứ tự dòng, tiêu đề cố định và tìm kiếm.
   - **File Code / Text:** Hiển thị khối pre font-mono thụt lề chuẩn kèm nút **"📋 Sao chép nội dung"** tiện lợi.
   - **File Ảnh:** Hiển thị ảnh sắc nét căn giữa với nền tương phản.
   - **File Nhị phân / Không hiển thị trực tiếp:** Hiển thị thẻ thông báo thân thiện và nút tải file về máy.
4. **Hỗ trợ tải tài liệu đầy đủ và tiện lợi:**
   - Nút **"⬇ Tải file này"** / **"⬇ Tải tài liệu này"** nổi bật trên thanh công cụ của tài liệu đang chọn.
   - **Khu vực Tải nhanh tất cả tài liệu (Quick download panel):** Khi đề bài có từ 2 tài liệu trở lên, ở cuối trang hiển thị danh sách toàn bộ các tài liệu kèm nút `⬇ Tải` trực tiếp cho từng file, giúp người dùng tải nhanh bất kỳ file nào mà không cần phải chuyển từng tab.
5. **Nâng cấp Form tạo đề bài (`assignment-form.tsx`):**
   - `handlePreviewLocalFile`: Bổ sung xử lý tạo URL blob cục bộ (`URL.createObjectURL(file)`) cho file PDF, cho phép giáo viên xem trước trực tiếp file PDF đính kèm trong iframe trước khi upload.
   - Thêm nút **"👁 Xem thử nội dung đề"** ngay cạnh tên file đề chính sau khi chọn file từ máy tính, giúp giáo viên kiểm tra trước toàn bộ nội dung đề bài (PDF, word, code, text...) trước khi bấm "Tạo đề bài".
   - Tự động revoke URL blob khi đóng modal để giải phóng bộ nhớ.
6. **Kiểm thử chất lượng:**
   - 465/465 unit tests vitest PASS 100%.
   - E2E tests `checkpoint.e2e.ts`: PASS 3/3 tests (kiểm tra thực tế lớp CSA buổi 5).
   - `pnpm typecheck` 0 lỗi.
   - `pnpm lint` 0 lỗi (0 warnings).

Cập nhật bởi: Gemini

---

---
**Trước đó:** Đã hoàn thành Đợt 106 (**Hỗ trợ đính kèm file dữ liệu/bổ sung (CSV, JSON, starter code...) vào đề bài & xem/tải đầy đủ**):
1. **Migration DB & Cơ chế lưu trữ fallback 100% an toàn (`assignment-utils.ts`):**
   - Migration `supabase/migrations/20261022220000_assignment_attachment_files.sql`: bổ sung cột `attachment_file_paths text[] not null default '{}'` vào bảng `assignments`.
   - Các helper `encodeInstructionsWithAttachments`, `extractAttachmentPaths`, `cleanInstructionsForDisplay`: mã hóa và giải mã metadata đính kèm vào `instructions` an toàn — tệp đính kèm được lưu trữ, xem và chấm bài hoàn hảo ngay cả khi giáo viên chưa kịp chạy SQL migration trên Supabase.
2. **AI Service (`ai-service`):**
   - Mở rộng model `GradeSubmissionRequest` và `HelpStudentRequest` với trường `attachment_file_paths: list[str]`.
   - `ai-service/app/storage.py`: Tải các file đính kèm từ bucket `assignment-specs`, làm sạch tên file với `_clean_spec_filename` (bỏ tiền tố timestamp và `att-`), phân loại định dạng và gửi kèm sang Gemini.
   - `ai-service/app/prompts.py`: Bổ sung chỉ dẫn cho Gemini đối chiếu trực tiếp code, câu truy vấn và kết quả của học viên với dữ liệu thực tế trong các tệp đính kèm (dataset CSV, JSON, code mẫu...).
3. **Giao diện tạo đề bài & xem trước file tại chỗ (`assignment-form.tsx`):**
   - Bổ sung picker chọn nhiều file dữ liệu đính kèm (`.csv, .json, .sql, .py, .txt, .md, .pdf, .docx...`).
   - Hiển thị danh sách file chip với tên file, dung lượng định dạng đẹp mắt, nút `👁` xem thử nội dung file tại chỗ trước khi tải lên và nút `✕` để gỡ bỏ.
   - Đồng bộ hai chiều với `DataTransfer` trên input file của form.
4. **Giao diện xem đề, xem bảng dữ liệu CSV & quản lý tệp trực tiếp (`view-spec-dialog.tsx`):**
   - Xem cả file đề chính lẫn các file dữ liệu đính kèm với hệ thống chuyển tab mượt mà.
   - **Xem bảng dữ liệu CSV chuyên nghiệp (`CsvTableView`):** Phân tích dòng/cột CSV hiển thị bảng dữ liệu trực quan với số thứ tự dòng, tiêu đề cố định (sticky header), chế độ xem dạng bảng hoặc xem văn bản thô.
   - **Tải lên bổ sung trực tiếp:** Nút `+ Đính kèm thêm file` ngay trong dialog kèm action `attachAssignmentFiles` cho phép thêm file dữ liệu vào các đề bài đã tạo trước đó mà không cần tạo lại.
   - **Xóa tệp đính kèm linh hoạt:** Action `removeAssignmentAttachment` cho phép xóa bớt tệp đính kèm và tự động dọn dẹp Storage.
   - Tích hợp nút `⬇ Tải file` trực tiếp qua signed URL an toàn cho từng file.
5. **Hiển thị huy hiệu đính kèm trên danh sách đề đã lưu (`saved-assignments.tsx`):**
   - Thẻ đề bài hiển thị rõ badge `📎 {count} tệp dữ liệu` kèm tooltip danh sách tên file.
6. **Kiểm thử chất lượng:**
   - `assignment-utils.test.ts`: 19/19 tests PASS.
   - Toàn bộ 458/458 unit tests vitest PASS, `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi, `pnpm build` (Next.js turbopack) 100% thành công.

Cập nhật bởi: Gemini

---
**Trước đó:** Đã hoàn thành Đợt 105 (**Bổ sung các điểm tạo/thêm đề bài mới trực tiếp trong khu vực Đề bài đã lưu & công cụ chấm bài**):
**Trước đó:** Đã hoàn thành Đợt 104 (**Bổ sung 3 phần nhận xét "Thư từ MindX" dưới Demo Score chuẩn Denise LMS & Tự động điền 5 em lớp CSA05**):
1. **Quy tắc lộ trình MindX K12 & Ma trận CẤM NHẢY CÓC BỘ MÔN (`ai-service/app/prompts.py`):**
   - Hàm `detect_course_level(course_name)` tự động phân loại 3 cấp bậc: `basic` -> `advance` -> `intensive`.
   - Hàm `resolve_next_mindx_course(course_name)` định tuyến tự động theo ma trận bất biến:
     - *Scratch:* Scratch Basic ➔ Scratch Advance ➔ Scratch Intensive (Bậc cuối ➔ GameMaker Basic / App Basic).
     - *GameMaker:* GameMaker Basic ➔ GameMaker Advance ➔ GameMaker Intensive (Bậc cuối ➔ App Python Basic / Web Basic).
     - *App:* App Basic ➔ App Advance ➔ App Intensive (Bậc cuối ➔ CSB / Web Basic).
     - *Web:* Web Basic ➔ Web Advance ➔ Web Intensive (Bậc cuối ➔ Dự án Doanh nghiệp / Fullstack).
     - *Computer Science:* CSB ➔ CSA ➔ CSI (Bậc cuối ➔ Luyện thi Đội tuyển HSG Tin học / AI & Data Science).
   - Truyền chỉ dẫn cứng vào Prompt: **CẤM TUYỆT ĐỐI NHẢY CÓC** sang bộ môn khác khi học viên chưa hoàn thành bậc Intensive của bộ môn hiện tại.
2. **Schema & Endpoint Sinh Nhận xét Buổi 14 (`ai-service`):**
   - Mở rộng model `FinalPresentationReviewResponse` với `mindx_letter: MindxLetterEvaluation` gồm 3 trường:
     - `learned_from_mindx` (Con đã học được gì từ MindX?)
     - `suggestions_from_mindx` (Những điều mà Mindx muốn đề xuất tới bố mẹ sau một thời gian đồng hành với em)
     - `future_direction` (Định hướng tương lai cho học viên)
   - Kiểm thử `ai-service`: Toàn bộ 105/105 pytest tests PASS.
3. **Giao diện Bảng Đánh Giá Năng Lực & Thư từ MindX (`web`):**
   - `web/src/lib/presentation-evaluation.ts`: Mở rộng interface `FinalPresentationEvaluation` và tích hợp vào `formatFullEvaluationText` khi copy toàn bộ.
   - `web/src/app/(teacher)/teacher/sessions/[id]/presentation-evaluation-card.tsx`: Đặt khối "Thư từ MindX" ngay dưới Demo Score với 3 khung soạn thảo (`@learnedFromMindx`, `@suggestionsFromMindx`, `@futureDirection`), thanh công cụ định dạng trực quan (`B`, `I`, `U`, căn lề), nút Copy riêng từng phần và nút "Copy cả 3 phần Thư", tự động đồng bộ và lưu tạm vào `localStorage`.
   - Bổ sung nút **"✨ AI tạo Thư từ MindX"** độc lập ngay trên header khối Thư từ MindX: Cho phép giáo viên tạo riêng/sinh lại 3 phần Thư mà **GIỮ NGUYÊN 100%** nhận xét, 9 tiêu chí ĐNL và điểm số Demo hiện có.
4. **Tự động điền 5 học viên lớp CSA05 (`web/src/lib/preloaded-mindx-letters.ts` & `review-editor.tsx`):**
   - Đã dùng AI trích xuất dữ liệu thực tế (dự án SPCK, lịch sử chuyên cần 13 buổi, nhận xét đã có) từ DB Supabase và tạo thư cá nhân hóa chuẩn xác cho cả 5 học viên lớp CSA05:
     1. *Tạ Hoàng Gia Bảo:* KingCoPr (Dự đoán giá máy tính), vắng 1/13 buổi ➔ định hướng Computer Science Intensive (CSI).
     2. *Đặng Nam Phong:* Mushroom (Phân loại nấm với Streamlit), vắng 2/13 buổi (buổi 3 & 6) ➔ định hướng CSI.
     3. *Đinh Duy Khôi:* Dự đoán giá linh kiện PC (Random Forest), 100% chuyên cần 13/13 buổi ➔ định hướng CSI.
     4. *Đồng Nghĩa Phú:* obesity (Chẩn đoán béo phì), vắng 1/13 buổi (buổi 13) ➔ định hướng CSI.
     5. *Phạm Gia Hưng:* Dự đoán Giá Nhà California (Pandas + Streamlit), vắng 2/13 buổi ➔ định hướng CSI.
   - Cơ chế tự động merge vào `localStorage` và `finalEvaluation` state khi mở Popup, bảo toàn tuyệt đối mọi nhận xét, tiêu chí ĐNL và điểm số mà thầy/cô đã tạo trước đó.
5. **Kiểm thử chất lượng:**
   - `ai-service/`: 105/105 tests PASS.
   - `web/`: 439/439 tests PASS, `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi.

Cập nhật bởi: Gemini

---
**Trước đó:** Đã hoàn thành Đợt 100 (**Đồng bộ font chữ mã lớp trên Header Màn chiếu TV / QR**):
1. **Đồng bộ font chữ mã lớp (`web/src/components/showcase/showcase-tv-screen.tsx`):**
   - Loại bỏ thẻ bọc `<span className="font-sans font-bold">{classCode}</span>` trong tiêu đề `<h1>` của Header màn chiếu.
   - Mã lớp (ví dụ: `CSA05`) giờ đây cùng kế thừa đồng nhất font chữ `font-display font-extrabold tracking-tight` với toàn bộ cụm `Báo cáo sản phẩm cuối khóa - Lớp {classCode}`, tạo nên sự liền mạch, sang trọng và chuẩn mực nhận diện thương hiệu "Bảng vàng".
2. **Kiểm thử chất lượng:**
   - `web/`: Toàn bộ 438/438 vitest tests PASS, `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi.

**Trước đó:** Đã hoàn thành Đợt 99 (**Căn giữa popup xem chi tiết sản phẩm trên màn hình Showcase / Quét QR**):
1. **Khắc phục lỗi popup bị tụt xuống đáy màn hình (`web/src/app/showcase/[token]/showcase-view.tsx`):**
   - Loại bỏ class thừa `relative` khỏi `DialogContent className`. Giữ nguyên `fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2` giúp popup luôn được căn giữa hoàn hảo cả chiều ngang lẫn chiều dọc trên mọi kích thước màn hình.
2. **Kiểm thử chất lượng:**
   - `web/`: Toàn bộ 438/438 vitest tests PASS, `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi.

**Trước đó:** Đã hoàn thành toàn diện Đợt 94 -> Đợt 98 (Nhạc nền Acoustic, TV Responsive, Đổi tên học viên, Xóa dữ liệu link tắt, Bố cục 50/50, Bộ lọc ngôn từ sỉ nhục trí tuệ siêu tốc và Thông báo nổi EducationalToast).
1. **Phân loại 5 môn học thích ứng theo trình tự từ nhỏ đến lớn (`ai-service/app/prompts.py`):**
   - Hàm `detect_course_domain(course_name)` tự động phân loại 5 bộ môn dạy lập trình cho lứa tuổi dưới 18 theo đúng lộ trình phát triển: `scratch` -> `gamemaker` -> `app` -> `web` -> `computer_science` (fallback: `general`).
   - Cung cấp từ điển hành vi sư phạm riêng biệt cho từng môn:
     - **1. Scratch (~7-11t):** Thao tác kéo thả khối lệnh, tư duy sự kiện, logic vòng lặp, sáng tạo hình ảnh/âm thanh; **cấm tuyệt đối** dùng từ ngữ gõ code, lỗi cú pháp, chấm phẩy.
     - **2. Game Maker (~10-14t):** Cơ chế điều khiển (movement), va chạm (collision), phòng chơi (room), hoạt ảnh (sprite) và logic sự kiện game; không dùng từ ngữ lập trình web.
     - **3. App — Python & Qt Designer (~11-15t):** Thiết kế giao diện kéo thả trên Qt Designer, thành phần giao diện (Widget: nút bấm, ô nhập, nhãn hiển thị, bảng danh sách), bố cục sắp xếp (Layout: dọc, ngang, lưới), kết nối nút bấm với hàm xử lý (Signals & Slots: click chuột kích hoạt lệnh Python), chuyển file `.ui` sang Python, hiển thị kết quả ra app. Quy tắc song ngữ cho phụ huynh: giải thích rõ ràng, tránh dịch thô ngô nghê (*"tiện ích"*, *"khe cắm"*).
     - **4. Web — HTML/CSS/JS (~12-18t):** Cấu trúc trang (thẻ HTML), trang trí bố cục/màu sắc (CSS/Flexbox), tương tác nút bấm (JS) và độ tương thích màn hình điện thoại/máy tính (responsive).
     - **5. Computer Science — Python/C++/Thuật toán (~13-18t):** Text-based programming, giải thuật, biến số, cấu trúc rẽ nhánh/lặp, hàm, cấu trúc dữ liệu và kỹ năng truy vết tìm lỗi (debug).
2. **Quy tắc diễn đạt tự nhiên & thuật ngữ song ngữ dễ hiểu cho phụ huynh:**
   - Ưu tiên mô tả hành vi trực quan trước, thuật ngữ tiếng Anh gốc đặt trong ngoặc đơn (ví dụ: *"lập trình sự kiện va chạm (collision)"*, *"bố cục linh hoạt (flexbox)"*, *"truy vết tìm lỗi (debug)"*, *"thành phần giao diện (widget)"*).
   - **Nghiêm cấm dịch thô máy móc** sang tiếng Việt gây ngô nghê/lạ tai (như *"khử bọ"*, *"bắt sâu"*, *"phòng game"*, *"khe cắm"*).
   - **Xóa bỏ văn mẫu sáo rỗng:** cấm các từ nối rập khuôn lặp đi lặp lại (*"tuy nhiên"*, *"bên cạnh đó"*, *"mặc dù vậy"*, *"tóm lại"*, *"thầy hy vọng/tin rằng"*).
   - Bắt buộc gắn điểm mạnh/yếu với sản phẩm/khái niệm cụ thể trong `session_content`.
3. **Tiến trình thời gian và chống trùng lặp khi chọn điểm mạnh/yếu giống nhau:**
   - Dựa vào `prior_comments` và `session_number` để biến đổi góc nhìn theo giai đoạn học tập:
     - *Buổi đầu (1-3):* Chú trọng sự tự tin, làm quen thao tác, hòa nhập môi trường lớp học.
     - *Buổi giữa (4-8):* Nhận xét sự tiến bộ về thói quen tư duy, khả năng chủ động tự sửa lỗi, tốc độ hoàn thành bài.
     - *Buổi sau/dự án (9+):* Đánh giá tính độc lập, độ hoàn thiện sản phẩm và những thử thách/mục tiêu nhỏ (mini-goal) tiếp theo.
4. **Tích hợp Web Server Actions & Giao diện:**
   - `web/src/lib/actions/reviews.ts`: Bổ sung `courseName` và `sessionNumber` vào `GenerateReviewInput`, truyền sang payload `/generate-review`; cập nhật `applyReviewsFromSession` query `classes(courses(name))` để tự động truyền thông tin khóa học khi áp nhận xét hàng loạt.
   - `web/src/app/(teacher)/teacher/sessions/[id]/review-editor.tsx`: Truyền trực tiếp `courseName` và `sessionNumber` có sẵn từ component cha vào `generateAiReview`.
5. **Tinh chỉnh & cố định khung popup Gợi ý nội dung buổi học (`session-content-suggest-dialog.tsx`):**
   - **Mở rộng kích thước & cố định khung:** Nâng độ rộng lên `sm:max-w-2xl lg:max-w-3xl` và chiều cao cố định `h-[92dvh] sm:h-[640px] max-h-[700px]`, triệt tiêu hoàn toàn hiện tượng co giãn giật khung (layout shift) khi chuyển đổi giữa lúc nhập liệu, trạng thái chờ AI và lúc kết quả hiển thị.
   - **Tách bạch 2 khu vực rõ ràng:** Khu vực nhập ghi chú ở trên (`shrink-0 h-24`), khu vực kết quả ở dưới chiếm trọn phần còn lại (`flex-1 min-h-0`) với thanh cuộn mượt mà, empty state thanh lịch và các nút thao tác (Copy, Dùng gợi ý) ghim mép chân thẻ.
   - **Gạch đầu dòng súc tích:** Rút gọn mô tả thành danh sách bullet points dễ nắm bắt; placeholder gợi ý ví dụ sát sườn 5 bộ môn.
6. **Đưa nội dung tab Sản phẩm (SPCK) vào nhận xét & Logic Buổi 13 hoàn thành bài:**
   - **Chuyển tiếp dữ liệu SPCK:** Khi buổi học làm đồ án (`is_project_period = true`), tự động chuyển `project_name`, `project_description`, `project_features` học viên đã nhập ở tab Sản phẩm sang AI Service để nhận xét cá nhân hóa, gắn chặt với đề tài từng em (tránh trùng lặp 100%). Hỗ trợ cả áp nhận xét hàng loạt (`applyReviewsFromSession`).
   - **Quy tắc Buổi 13 (Buổi hoàn thành sản phẩm):** Nhận xét theo hướng **tích cực, khen ngợi và ghi nhận thành quả** em đã đóng gói xong sản phẩm; điểm cần cải thiện nhẹ nhàng hướng về chuẩn bị tâm thế tự tin thuyết trình cho buổi 14 (Demo Day).
   - **Quy tắc Buổi 9-12 (In-progress):** Nhận xét bám sát tiến độ hoàn thiện từng buổi, không nói như thể đã xong toàn bộ dự án.
   - **Cơ chế Fallback an toàn:** Nếu học viên chưa tạo sản phẩm trên hệ thống, AI vẫn viết nhận xét tự nhiên dựa trên quan sát GV chọn mà không bị lỗi.
7. **Kiểm thử chất lượng toàn diện:**
   - `ai-service`: Bổ sung tests cho SPCK và Buổi 13 (`test_pedagogical_review.py`), toàn bộ **100/100 tests pytest PASS**.
   - `web`: **320/320 vitest tests PASS**, `pnpm typecheck` 0 lỗi, `pnpm lint` 0 lỗi.

Cập nhật bởi: Gemini






**Trước đó:** Đã hoàn thành Đợt 91 (**Tinh gọn giao diện Tổng kết khóa học & Tối giản Màn chiếu TV/QR**):
1. **Cố định khung trình chiếu bên phải (`showcase-tv-screen.tsx`):**
   - Ghim chiều cao cố định `h-[560px] sm:h-[580px] lg:h-[600px]`, chia rõ các khu vực: Header thẻ cố định `h-20`, Footer phân trang `h-16`, Thân thẻ `flex-1 min-h-0`.
   - Các vùng nội dung (mô tả dự án, danh sách tính năng) dùng `overflow-y-auto scrollbar-slim` đảm bảo khi đổi học sinh có độ dài nội dung khác nhau, giao diện tuyệt đối không bị giật, co giãn hay nhảy khung (layout shift).
2. **Chống rớt dòng ở ô bên trái (khu vực QR code):**
   - Tinh gọn câu từ: Tiêu đề chuyển thành `Xem sản phẩm` (`whitespace-nowrap`), phụ đề `Gửi cảm nghĩ & góp ý cho các con` (`whitespace-nowrap`), dòng trạng thái kết nối `Đang chờ kết nối · {n} thiết bị` (`whitespace-nowrap`).
   - Giữ trọn bố cục cân đối, thoáng đãng, các dòng chữ nằm ngay ngắn trên 1 hàng không bị ngắt rớt chữ ("viên", "nối").
3. **Chuẩn hóa Header màn chiếu:**
   - Đổi tiêu đề thành: `Báo cáo sản phẩm cuối khóa - Lớp <Mã lớp>` (ví dụ: `Báo cáo sản phẩm cuối khóa - Lớp CSA05`).
   - Cả cụm từ và mã lớp được áp `whitespace-nowrap`, đảm bảo chữ và mã lớp luôn cùng nằm trên 1 hàng duy nhất.
4. **Trình chiếu ảnh bài làm vừa vặn toàn màn hình (Chế độ Cinema 2 giai đoạn):**
   - Hỗ trợ 2 phân cảnh:
     - **Giai đoạn 1 (Nội dung):** Hiển thị tên học viên, tên dự án, ảnh thu nhỏ, mô tả chi tiết và các tính năng nổi bật.
     - **Giai đoạn 2 (Ảnh bài làm Cinema):** Tự động chuyển sang chiếu ảnh bài làm phóng to vừa vặn hoàn hảo với màn hình (`object-contain max-h-full max-w-full drop-shadow-2xl`) kèm backdrop làm mờ lung linh.
   - Cơ chế tự động xoay vòng thông minh: Chạy 6.5s nội dung -> Chạy 5.5s mỗi ảnh bài làm của học sinh đó -> Chuyển tiếp mượt mà sang học sinh kế tiếp.
   - Bổ sung cụm nút bấm thủ công `[📋 Nội dung]` / `[🖼️ Ảnh bài làm]` trên header thẻ để giáo viên có thể chuyển đổi linh hoạt bất cứ lúc nào khi đang thuyết trình.
5. **Kiểm thử chất lượng:**
   - `web`: 320/320 tests PASS, `pnpm typecheck` và `pnpm lint` 0 lỗi.
   - `ai-service`: 91/91 tests PASS.

**Trước đó:** Đã hoàn thành Đợt 89 (**Xóa khối Sản phẩm cuối khóa trong lớp & chuyển Màn hình chờ lên mục Tổng kết khóa học**):
1. **Xóa bỏ khối Sản phẩm cuối khóa khỏi trang chi tiết lớp học (`page.tsx`):**
   - Loại bỏ hoàn toàn thẻ `<CollapsibleCard title="🚀 Sản phẩm cuối khóa">` và component `ProjectAccordionList`.
   - Trang chi tiết lớp của giáo viên trở nên tinh gọn, ngắn gàng, quy củ và không còn bị kéo dài dàn trải.
2. **Chuyển nút chức năng Màn hình chờ lên mục Tổng kết khóa học (`showcase-panel.tsx`):**
   - Nhúng `ProjectShowcase` vào bên trong `ShowcasePanel`.
   - Đặt nút `🖼️ Màn hình chờ` ngay cạnh nút `📺 Chiếu TV / QR` trong khối Link gửi phụ huynh, tạo thành bộ đôi công cụ chiếu màn hình chuyên dụng cho buổi lễ tổng kết (cũng như hiển thị ở góc trên bên phải khi link chưa bật).
3. **Kiểm thử chất lượng:**
   - `web`: 320/320 tests PASS, `pnpm typecheck` và `pnpm lint` 0 lỗi.
   - `ai-service`: 91/91 tests PASS.

**Trước đó:** Đã hoàn thành Đợt 88 (**Tối ưu cỡ chữ và khả năng nhận diện tầm xa cho các màn hình chiếu TV/máy chiếu**):
1. **Nâng cấp cỡ chữ cho Màn hình chờ TV (`project-showcase.tsx`):**
   - Tên học viên: Nâng từ `text-2xl` lên `text-3xl sm:text-4xl lg:text-5xl font-extrabold`, avatar tăng lên `size={84}`.
   - Tên sản phẩm: Nâng lên `text-xl sm:text-2xl lg:text-3xl font-bold text-sc-brass`.
   - Nhãn "Mô tả dự án" & "Các chức năng nổi bật": Nâng từ `text-[11px]` lên `text-xs sm:text-sm lg:text-base font-bold uppercase`.
   - Khung mô tả dự án: Nâng từ `text-sm` lên `p-4 sm:p-5 text-base sm:text-lg lg:text-xl leading-relaxed text-sc-ink font-normal`.
   - Thẻ chức năng bo tròn: Nâng từ `text-xs sm:text-sm` lên `px-4 py-2 sm:px-4.5 sm:py-2.5 text-sm sm:text-base lg:text-lg font-medium`, icon CheckMark to hơn (`size-4 sm:size-5`).
   - Màn hình xem tất cả (`OverviewSlide`): Dòng chúc mừng và các thẻ bài làm tăng cỡ chữ tương xứng để nhìn rõ từ xa.
2. **Nâng cấp cỡ chữ cho Màn chiếu TV / QR (`showcase-tv-screen.tsx`):**
   - Header: Tiêu đề lớp học tăng lên `text-xl sm:text-2xl lg:text-3xl font-extrabold`, số đếm ngược `text-xl sm:text-2xl font-black`.
   - Cột trái: Tiêu đề "Xem sản phẩm học viên" `text-3xl sm:text-4xl lg:text-5xl font-extrabold`, phụ đề `text-base sm:text-lg lg:text-xl font-medium`, dòng đếm khán giả kết nối `text-sm sm:text-base lg:text-lg font-semibold`.
   - Cột phải: Tên học viên `text-2xl sm:text-3xl lg:text-4xl font-extrabold` (Avatar `size={68}`), tên dự án `text-2xl sm:text-3xl lg:text-4xl font-extrabold`, mô tả `text-sm sm:text-base lg:text-lg`, các điểm nổi bật `text-sm sm:text-base lg:text-lg font-medium` kèm icon CheckMark to bản.
   - Footer toolbar: Nút nhạc nền, hẹn giờ, toàn màn hình và đóng màn chiếu đều to rõ, padding rộng rãi, dễ bấm chuột trình chiếu từ xa.
3. **Kiểm thử chất lượng:**
   - `web`: 320/320 tests PASS, `pnpm typecheck` và `pnpm lint` 0 lỗi.
   - `ai-service`: 91/91 tests PASS.

**Trước đó:** Đã hoàn thành Đợt 87 (**Hỗ trợ chế độ Sáng / Tối cho Màn chiếu TV/QR theo Header của app & Nút chuyển đổi trực tiếp trên Header màn chiếu**):
1. **Đồng bộ tự động theo Header của ứng dụng (`showcase-tv-screen.tsx`):**
   - Loại bỏ việc đóng cứng giao diện tối (`dark` và `#070a12`).
   - Khởi tạo state `isDark` trực tiếp từ `document.documentElement.classList.contains("dark")`.
   - Lắng nghe thay đổi class của `<html>` thông qua `MutationObserver`, tự động chuyển đổi theme thời gian thực khi giáo viên đổi theme từ Header chính của hệ thống.
2. **Nút chuyển đổi Sáng / Tối trực tiếp trên Header màn chiếu:**
   - Bổ sung nút bấm Sáng / Tối với icon SVG `SunIcon` và `MoonIcon` từ `@/components/showcase/emblem` (tuân thủ nguyên tắc không dùng emoji thô).
   - Bấm nút sẽ chuyển đổi qua lại, cập nhật class trên thẻ `<html>` và lưu lại vào `localStorage.getItem("theme")`.
3. **Thiết kế giao diện song song tuyệt đẹp cho cả 2 chế độ:**
   - **Chế độ Sáng (Light):** Phong cách Bảng vàng giấy ngà truyền thống (`#faf6ee`), thẻ trắng kem `#fffcf6`, viền đồng thau `#8a5e10`, hạt sao canvas vàng mật ong dịu mắt (`opacity-35`), chữ đen mun `#241c14` rõ nét chuẩn tương phản WCAG AA.
   - **Chế độ Tối (Dark):** Phong cách dạ yến lấp lánh sang trọng (`#070a12`), thẻ `#0f1422`, viền vàng hổ phách `amber-400`, hạt sao canvas lấp lánh (`opacity-60`).
4. **Kiểm thử chất lượng:**
   - `web`: 320/320 tests PASS, `pnpm typecheck` và `pnpm lint` 0 lỗi.
   - `ai-service`: 91/91 tests PASS.

**Trước đó:** Đã hoàn thành Đợt 86 (**Bổ sung tùy chọn hạn dùng 14 ngày cho link Tổng kết khóa học**):
1. **Bổ sung tùy chọn 14 ngày cho link phụ huynh (`showcase.ts`):**
   - Thêm `"14"` vào kiểu `ExpiryPreset` và danh mục `EXPIRY_PRESETS` (`{ value: "14", label: "14 ngày" }`).
   - Tự động hiển thị trong dropdown chọn hạn dùng của link ở `ShowcasePanel` (`teacher/classes/[id]`).
   - Cập nhật unit test `expiryFromPreset` trong `showcase.test.ts`.
2. **Kiểm thử chất lượng:**
   - `web`: 320/320 tests PASS, `pnpm typecheck` và `pnpm lint` 0 lỗi.
   - `ai-service`: 91/91 tests PASS.

**Trước đó:** Đã hoàn thành Đợt 85 (**Danh sách sản phẩm dạng Accordion đóng/mở & Nâng cấp Màn hình chờ TV**):
1. **Danh sách sản phẩm cuối khóa dạng Accordion đóng/mở (`project-accordion-list.tsx`):**
   - Thay thế việc render `ProjectCard` dàn trải kéo dài lê thê bằng `ProjectAccordionList`. Mỗi sản phẩm là 1 thẻ accordion gọn gàng, hiển thị STT, tên sản phẩm, tên học viên, badge số chức năng và số ảnh.
   - Bấm vào thẻ để đóng/mở chi tiết sản phẩm; mặc định mở sản phẩm đầu tiên, các sản phẩm sau thu gọn. Hỗ trợ nút "Mở tất cả" / "Thu gọn tất cả" giúp trang lớp của giáo viên luôn ngắn gọn, quy củ.
2. **Nâng cấp Màn hình chờ TV & Bỏ nút Chiếu sản phẩm (`project-showcase.tsx`):**
   - Loại bỏ nút "🎬 Chiếu sản phẩm" (gây trùng lặp với màn hình chờ), chỉ giữ lại duy nhất 1 nút "🖼️ Màn hình chờ".
   - Màn hình chờ hiển thị theo vòng tuần tự từng học sinh (8s/em):
     - **Cột trái:** Tên học viên, tên dự án, Mô tả chi tiết dự án, Các chức năng nổi bật (sắp xếp ngắn đến dài, thẻ bo tròn mềm mại, không hiển thị link nộp bài).
     - **Cột phải:** Chọn 1 hình ảnh đẹp tiêu biểu nhất của sản phẩm (`image_urls[0]`) hiển thị rõ đầy đủ 100% trong khung Cinema Showcase Frame với nền mờ Ambient Blur, không bị crop méo.
     - Hỗ trợ phím tắt điều khiển: `←`/`→` chuyển slide, `Space` tạm dừng/tiếp tục tự chạy, `Esc` thoát.
3. **Kiểm thử chất lượng:**
   - `web`: 320/320 tests PASS, `pnpm typecheck` và `pnpm lint` 0 lỗi.
   - `ai-service`: 91/91 tests PASS.

**Trước đó:** Đã hoàn thành Đợt 84 (**Cố định khung trên/dưới cột phải, tag chức năng bo tròn nằm cùng hàng, sắp xếp ngắn đến dài**):
1. **Cố định khung trên và dưới:**
   - Cố định chiều cao vùng Chức năng & Liên kết (`ProjectFeaturesAndLinks`) thành `h-[190px] sm:h-[200px] shrink-0` (Header tab `h-11 shrink-0`, nội dung `flex-1 min-h-0 overflow-y-auto scrollbar-slim`), triệt tiêu hoàn toàn hiện tượng rung giật hay co giãn layout khi chuyển tab hoặc khi số lượng chức năng khác nhau.
   - Vùng Nhận xét & Góp ý (`CommentSection`) chiếm trọn vẹn phần diện tích còn lại (`flex-1 min-h-0 flex flex-col`), ghim form gửi bình luận chắc chắn ở đáy.
2. **Tag chức năng bo tròn trên một hàng & sắp xếp ngắn đến dài:**
   - Thay thế các khối chữ nhật to đùng chiếm nguyên hàng bằng các tag bo tròn thanh lịch `rounded-full px-3 py-1.5` nằm trên cùng hàng linh hoạt (`flex flex-wrap items-center gap-2`).
   - Sắp xếp tự động mảng chức năng theo độ dài chuỗi từ ngắn nhất đến dài nhất (`a.trim().length - b.trim().length`), tạo bố cục thác đổ bậc thang cân đối, gọn gàng và đẹp mắt.
3. **Kiểm thử chất lượng:**
   - `web`: 320/320 tests PASS, `pnpm typecheck` và `pnpm lint` 0 lỗi.
   - `ai-service`: 91/91 tests PASS.

**Trước đó:** Đã hoàn thành Đợt 83 (**Khắc phục lỗi cắt đáy khung ảnh, cân bằng khoảng cách viền & nâng cấp Cinema Backdrop cho ảnh SPCK**):
1. **Khắc phục triệt để hiện tượng cắt khung ảnh và lệch khoảng cách xám:**
   - **Nguyên nhân gốc rễ:** Chiều cao cố định `lg:h-[420px]` trước đó khiến tổng chiều cao cột trái vượt quá chiều cao khả dụng của Modal trên màn hình laptop (~600px - 700px). Kết hợp với `lg:overflow-hidden` và `justify-between`, toàn bộ phần đáy của khung ảnh (viền dưới, nút phóng to, số thứ tự ảnh) và dải thumbnails (1, 2, 3) bị đẩy tuột ra ngoài và cắt cụt, tạo cảm giác "phần trên xám nhiều, phần dưới xám ít / cắt sát mép".
   - **Giải pháp xử lý:**
     - Tại `project-card.tsx`: Chuyển chiều cao khung sang cơ chế linh hoạt `flex-1 min-h-[220px] max-h-[340px]`, bỏ `justify-between` và `overflow-hidden` ở container gốc. Dải thumbnails được gắn `shrink-0` bảo toàn vị trí.
     - Tại `project-grid.tsx`: Thay `lg:overflow-hidden` ở cột trái bằng `overflow-y-auto scrollbar-slim lg:h-full` đảm bảo trong mọi tình huống màn hình nhỏ, người dùng vẫn cuộn xem trọn vẹn 100% nội dung.
     - **Nâng cấp nền Cinema Backdrop:** Đổi nền khung từ xám sáng `bg-muted/70` sang đen tuyền sang trọng `bg-zinc-950` kết hợp lớp mờ nghệ thuật `bg-black/40 backdrop-blur-2xs`. Căn giữa ảnh tuyệt đối với padding đồng đều 4 phía (`p-2 sm:p-2.5`), giúp cả ảnh Dark Mode (như Streamlit) lẫn Light Mode đều hòa quyện hài hòa, không còn các mảng xám chỏi màu thô kệch.
2. **Kiểm thử chất lượng:**
   - `web`: 320/320 tests PASS, `pnpm typecheck` và `pnpm lint` 0 lỗi.
   - `ai-service`: 91/91 tests PASS.

**Trước đó:** Đã hoàn thành Đợt 82 (**Tách cột phải: Chức năng & Liên kết ở trên, Nhận xét ở dưới; Tối đa hóa cỡ ảnh SPCK**):
1. **Tái cấu trúc 2 cột của Modal SPCK (`project-grid.tsx` & `project-card.tsx`):**
   - **Cột phải:** Chia 2 tầng rõ ràng:
     - Tầng trên (`ProjectFeaturesAndLinks`): Tiếp nhận "Các chức năng" và "Liên kết dự án & Nộp bài", hỗ trợ chuyển tab `[✨ Chức năng (X)]` và `[🔗 Liên kết (Y)]` mượt mà, cuộn nội bộ `scrollbar-slim`, nút đóng `✕` nằm ở góc trên bên phải.
     - Tầng dưới (`CommentSection`): Dành trọn phần còn lại cho trao đổi nhận xét và form gửi bình luận.
   - **Cột trái:** Loại bỏ khối Chức năng/Liên kết, tăng chiều cao khung ảnh chính lên `h-[340px] sm:h-[380px] lg:h-[420px]` (gấp 2.5 lần trước đây), hiển thị ảnh sản phẩm to bản, sắc nét, hoành tráng.
   - **Tương thích:** Trang chi tiết lớp (`teacher/classes/[id]`) không bật `twoColumn` nên vẫn hiển thị đầy đủ Chức năng & Liên kết bên dưới bài làm như bình thường.
2. **Kiểm thử chất lượng:**
   - `web`: 320/320 tests PASS, `pnpm typecheck` và `pnpm lint` 0 lỗi.
   - `ai-service`: 91/91 tests PASS.

**Trước đó:** Đã hoàn thành Đợt 81 (**Hiển thị đẹp mắt ảnh sản phẩm SPCK đa tỉ lệ dọc & ngang**):
1. **Khung ảnh 2 lớp Dual-Layer Ambient Blur + `object-contain` (`project-card.tsx`):**
   - Khắc phục lỗi ảnh dọc (chụp màn hình app mobile, biểu đồ dữ liệu...) bị cắt cụt/bể hình do `object-cover` trong khung dẹt ngang.
   - Lớp nền (Backdrop): Phóng to nhẹ và làm mờ sâu (`blur-2xl opacity-35 dark:opacity-45 saturate-150`) tạo vầng hào quang chuyển sắc theo đúng tông màu ảnh, khử hoàn toàn cảm giác trống trải ở 2 bên.
   - Lớp ảnh chính: `object-contain size-full` đổ bóng mềm (`drop-shadow-md`), bảo đảm 100% chi tiết ảnh (dọc, ngang, vuông) hiển thị trọn vẹn, sắc nét, không bị crop mất góc.
2. **Kiểm thử chất lượng:**
   - `web`: 320/320 tests PASS, `pnpm typecheck` và `pnpm lint` 0 lỗi.
   - `ai-service`: 91/91 tests PASS.

**Trước đó:** Đã hoàn thành Đợt 80 (**Khôi phục MultiSelect cho Điểm mạnh & Cần cải thiện ở buổi học tiêu chuẩn**):
1. **Khôi phục bộ chọn MultiSelect thủ công:**
   - Thay thế `SelectedBadges` bằng `MultiSelect` cho cả Điểm mạnh (`strengths`) và Cần cải thiện (`improvements`) tại `review-editor.tsx`.
   - Giáo viên có thể click dropdown để xem danh sách tiêu chí, tìm kiếm, tích/bỏ tích trực tiếp bằng tay hoặc gõ câu mới và nhấn Enter (tự động lưu vào `review_options` dùng chung).
   - Tích hợp mượt mà với "Áp dụng bộ combo" và "Copy điểm mạnh/cải thiện" — khi áp combo hay copy, các tiêu chí vẫn được đổ vào danh sách đã chọn, hiển thị badge có nút xóa và nút "✕ Bỏ chọn tất cả".
2. **Kiểm thử chất lượng:**
   - `web`: 320/320 tests PASS, `pnpm typecheck` và `pnpm lint` 0 lỗi.
   - `ai-service`: 91/91 tests PASS.

**Trước đó:** Đã hoàn thành Đợt 79 (**Nâng cấp văn phong gợi ý nội dung buổi học chuẩn sư phạm**):
1. **Nâng cấp prompt gợi ý nội dung buổi học (`build_session_content_prompt`):**
   - Hỗ trợ giáo viên nhập ghi chú/mô tả dài hay ngắn tùy ý (bài tập, mini-project, giáo trình...).
   - AI chắt lọc và biên soạn thành danh sách gạch đầu dòng (3-6 ý) có cấu trúc sư phạm rõ ràng: Khởi động/Ôn tập -> Kiến thức trọng tâm -> Thực hành/Dự án mini -> Thử thách mở rộng.
   - Mỗi gạch đầu dòng 1-2 câu hoàn chỉnh theo cấu trúc `[Hoạt động / Chủ đề / Dự án]: [Mô tả chi tiết việc học hoặc bài tập/sản phẩm cụ thể]`, tránh câu cụt lủn chỉ liệt kê từ khóa.
   - Vẫn bảo toàn 100% nguyên tắc: TUYỆT ĐỐI KHÔNG tự thêm công nghệ/kiến thức mới ngoài ghi chú GV (đảm bảo tính chính xác khi chảy vào nhận xét học viên và báo cáo Zalo gửi phụ huynh).
2. **Giao diện người dùng (`SessionContentSuggestDialog`):**
   - Nâng cấp mô tả và placeholder ô nhập ghi chú để giáo viên biết có thể gõ hoặc dán nội dung chi tiết/dài tùy ý; mở rộng chiều cao mặc định (`rows={5}`).
3. **Luôn tạo lại nhận xét AI mới khi áp nhận xét cả lớp (`applyReviewsFromSession`):**
   - Trước đây: `applyReviewsFromSession` bỏ qua học sinh đã có sẵn nhận xét để tiết kiệm lượt AI.
   - Cập nhật mới (user chốt 2026-10-13): Khi giáo viên chọn áp nhận xét từ buổi trước cho cả lớp, AI luôn tạo lại câu nhận xét mới cho 100% học sinh được áp (kể cả em đã có câu nhận xét cũ trước đó), bảo đảm đoạn văn nhận xét luôn tươi mới và bám sát ngữ cảnh buổi học hiện tại thay vì giữ nhận xét cũ.
4. **Khắc phục lỗi không nhận diện buổi nguồn đã có nhận xét (lớp CSA05):**
   - **Nguyên nhân gốc rễ:** Trước đây `page.tsx` và `applyReviewsFromSession` chỉ kiểm tra `row.strengths.length > 0 || row.improvements.length > 0`. Ở các buổi SPCK (như buổi 10, 11, 12 lớp CSA05), giáo viên đã có đầy đủ nhận xét AI (`ai_generated_comment`) cho cả 5 học sinh nhưng không tích checkbox điểm mạnh/cải thiện, dẫn đến hệ thống coi buổi đó là "chưa có nhận xét" và ẩn khỏi dropdown.
   - **Khắc phục:** Mở rộng điều kiện kiểm tra buổi có nhận xét: chấp nhận cả trường hợp đã có câu nhận xét AI (`Boolean(row.ai_generated_comment)`). Giờ đây buổi 10, 11, 12 hiển thị chính xác `(5 em đã nhận xét)` ở buổi 13.
5. **Bỏ tiêu đề buổi học khỏi prompt nhận xét (`build_review_prompt`):**
   - Không đưa `Buổi học: {session_title}` vào prompt, cấm AI nhắc đến số thứ tự hay tên buổi học (như 'Trong buổi 10...', 'Ở buổi học này...').
   - Thay bằng mục đích buổi học: Học lý thuyết & thực hành / Làm dự án SPCK / Kiểm tra định kỳ, kết hợp cùng nội dung chi tiết bài học (`session_content`).
6. **Kiểm thử chất lượng:**
   - `ai-service`: 91/91 tests PASS (thêm test kiểm tra mục đích buổi học thay vì tiêu đề).
   - `web`: 320/320 tests PASS, `pnpm typecheck` và `pnpm lint` 0 lỗi.

**Trước đó:** Đã hoàn thành Đợt 78 (**Lọc danh sách áp nhận xét giống buổi trước theo hình thức buổi học** — *Lưu ý: Không commit theo yêu cầu của user*):
1. **Lọc theo hình thức buổi học (`SessionFormat`):**
   - Tính năng "Áp nhận xét giống buổi trước cho CẢ LỚP" (`SessionForm`) tự động lọc danh sách buổi có thể áp theo đúng hình thức đang chọn ở `SessionFormatSelector`:
     - **Buổi học tiêu chuẩn (`standard`):** Chỉ hiển thị các buổi lý thuyết/thực hành thông thường (VD: 1, 2, 3, 4, 6, 7, 8).
     - **Bài kiểm tra (`periodic_test`):** Chỉ hiển thị các buổi kiểm tra định kỳ / thi (VD: 5, 9, 14).
     - **Làm đồ án (`project_period`):** Chỉ hiển thị các buổi giai đoạn hoàn thiện SPCK (VD: 10, 11, 12, 13).
     - **Thuyết trình demo (`final_presentation`):** Chỉ hiển thị các buổi báo cáo Demo Day (VD: 14).
2. **Cơ chế hoạt động & trải nghiệm người dùng (UX):**
   - Bổ sung helper `filterCopySessionsByFormat` trong `session-format.ts`.
   - Gắn `format: SessionFormat` vào interface `CopyFromSession`.
   - `page.tsx` query các buổi khác trong lớp (`.neq("sessions.id", session.id)`) kèm theo cờ format (`is_periodic_test`, `is_project_period`, `is_final_presentation`), sử dụng `resolveSessionFormat` để xác định chính xác hình thức buổi học nguồn.
   - Các logic lịch sử buổi trước của học viên (`priorCommentsByStudentId`, `priorSelectionsByStudentId`, `allPriorReviewsByStudentId`) được giữ nguyên chuẩn xác với điều kiện `sessions.session_number < current.session_number`.
   - Nếu đổi hình thức buổi học mà buổi đang chọn không còn thuộc hình thức mới, `copyFrom` tự động reset về `""`.
   - Hiển thị nhãn hình thức hiện tại ở tiêu đề khung và thông báo gợi ý rõ ràng khi chưa có buổi nào cùng hình thức có nhận xét.
3. **Kiểm thử chất lượng:** 320/320 tests PASS, `pnpm typecheck` và `pnpm lint` 0 lỗi.

**Trước đó nữa:** Đã hoàn thành Đợt 77 (**Giữ trạng thái chưa nhận xét cho lớp sao chép mới**):
1. **Khắc phục lỗi ô số buổi bị đánh dấu màu xanh & tiến độ 100% khi sao chép lớp:**
   - Trước đây `classes/[id]/page.tsx` tính màu ô số buổi và "Tiến độ lớp" dựa trên `filled = Boolean(session.content)` (đã có nội dung). Khi sao chép lớp, toàn bộ giáo án các buổi được sao chép nên các ô số buổi lập tức bị tô màu và tiến độ lớp bị đánh dấu 100%.
   - Chuyển logic tô màu ô số buổi và "Tiến độ lớp" sang đọc dữ liệu nhận xét thực tế (`student_reviews`):
     - `resolveSessionReviewState` xác định 3 mức: `completed` (ô số buổi xanh lá `bg-emerald-600`, nhãn `✓ Đã nhận xét`), `partial` (ô số buổi vàng cam `bg-amber-500`, nhãn `⏳ Đang nhận xét (X/Y)`), `unreviewed` (ô số buổi xám `bg-muted`, nhãn `Chưa nhận xét`).
     - "Tiến độ lớp" hiển thị đúng tỉ lệ số buổi đã hoàn thành nhận xét (lớp mới sao chép là 0%).
   - Sao chép lớp giữ nguyên giáo án, số buổi, danh sách học sinh và format buổi học (`is_periodic_test`, `is_project_period`, `is_final_presentation`).
2. **Kiểm thử chất lượng:** 315/315 tests PASS, typecheck và eslint 0 lỗi.

   - Tên tài khoản: `demo`
   - Mật khẩu: `demo`
   - Họ tên: `Học viên Demo` (Lớp DEMO)
4. **Điền sẵn nội dung mẫu hoàn chỉnh phục vụ giảng dạy/demo:**
   - Link thư mục Drive nộp bài mẫu (`student_drive_links`).
   - Sản phẩm cuối khóa mẫu ("Website quản lý thư viện thông minh") với đầy đủ mô tả, 7 tính năng, link GitHub, link Demo, link Canvas và ảnh chụp dự án.
   - Thảo luận & phản hồi mẫu trên dự án: Nhận xét của giáo viên Trương Hoàng Duy, câu trả lời của học viên demo (`@[Trương Hoàng Duy]...`), bình luận của bạn cùng lớp và phản hồi tương tác.
   - Sản phẩm mẫu của bạn cùng lớp ("Game giải đố mê cung 2D") để triển lãm thêm sinh động.
5. **Điền sẵn thông tin đăng nhập trên màn hình Login (ẩn bảng điền nhanh):**
   - Màn hình `/login` tự động điền sẵn tên tài khoản `demo` và mật khẩu `demo` vào 2 ô nhập.
   - Gỡ bỏ hoàn toàn khung banner "Điền nhanh" ở bên ngoài form theo yêu cầu của user để giao diện đăng nhập tự nhiên, gọn gàng và không để lộ thông tin tài khoản demo ra ngoài.
   - Action đăng nhập hỗ trợ mật khẩu `demo` thông qua mapping an toàn. Giáo viên chỉ cần mở trang đăng nhập lên là bấm "Đăng nhập" được ngay.

1. **Triệt tiêu hoàn toàn thanh cuộn cột trái trên Desktop (Zero Scroll Left Column):**
   - **Nguyên nhân gốc rễ:** Container cột trái (`project-grid.tsx`) trước đó dùng `overflow-y-auto scrollbar-slim` và `ProjectCard` dùng layout khối thông thường không co giãn theo flexbox (`space-y-3.5`). Khi tổng chiều cao các phần tử (Header + Mô tả + Banner ảnh + Chức năng + Links) vượt quá chiều cao cột dù chỉ 1px, trình duyệt lập tức sinh ra thanh cuộn dọc ở mép phải cột trái (đường ngăn cách giữa 2 cột).
   - **Giải pháp xử lý:**
     - Thiết lập cột trái trên desktop là `lg:overflow-hidden lg:h-full flex flex-col`.
     - Header bài làm được ghim cố định `shrink-0 pb-2.5 border-b`.
     - Container `ProjectCard` chuyển sang flexbox toàn chiều cao `twoColumn ? "h-full flex flex-col justify-between gap-2.5 sm:gap-3 overflow-hidden" : "space-y-3.5"`.
     - Mô tả dự án và Banner ảnh sản phẩm được tối ưu chiều cao gọn gàng, tinh tế (`shrink-0`), tuyệt đối không bị mất nội dung hay tràn khung.
2. **Chỉ cho phép thanh cuộn duy nhất ở "Các chức năng" (Strict Single-Element Scroll):**
   - Khối dưới cùng ("Các chức năng & Liên kết") tận dụng toàn bộ chiều cao còn lại của modal qua `flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 gap-3.5 items-stretch`.
   - Vùng danh sách chức năng nhận `flex-1 min-h-[90px] overflow-y-auto space-y-1.5 pr-1.5 scrollbar-slim`, tự động mở rộng theo màn hình và chỉ cuộn nội bộ bên trong khi có nhiều chức năng (ví dụ 7 tính năng như trong hình).
   - Cột trái hoàn toàn không còn bất kỳ thanh cuộn nào, chiều cao modal cố định chuẩn mực trên màn hình (`h-[92vh] max-h-[850px]`), 100% các thành phần cần hiển thị đều nguyên vẹn.
3. **Sửa lỗi nhảy 2 ảnh & điều hướng Lightbox phóng to:**
   - Đã loại bỏ hoàn toàn việc gọi action trong `onPointerDown`, chỉ dùng `onClick` kèm debounce 200ms để đảm bảo 1 cú click chỉ chuyển đúng 1 ảnh. Bấm ra ngoài khung ảnh đóng Lightbox và giữ nguyên modal dự án.
3. **Loại bỏ hoàn toàn tính năng AI ở phía học viên:**
   - **Form nhập sản phẩm (`project-editor.tsx`, `projects/page.tsx`, `sample-project-dialog.tsx`):**
     - Loại bỏ cụm nút `Độ khó: Tùy AI ▾` và `✨ AI gợi ý`, bỏ danh sách gợi ý tính năng và các logic/state liên quan.
     - **Bổ sung ô nhập Link Canvas (`project-editor.tsx`, `projects.ts`, `project-card.tsx`):** Thay thế trường ghi chú cũ bằng ô nhập `Link Canvas` (Canva/Canvas thuyết trình), dàn đều trên lưới 3 cột cân xứng (`Link GitHub`, `Link demo`, `Link Canvas`), validate URL an toàn và render `LinkChip` Canvas đồng bộ.
     - **Xem ảnh phóng to khi bấm ảnh thu nhỏ (`image-url-chips.tsx`):** Tích hợp `ImageLightbox` khi học viên bấm vào bất kỳ ảnh thumbnail nào trong phần nhập ảnh sản phẩm; có hiệu ứng hover zoom nhẹ và huy hiệu "🔍 Xem ảnh", nút xóa ảnh có `stopPropagation` riêng biệt.
     - **Nâng cấp độ nổi bật tiêu đề trường:** Font chữ các nhãn (`Tên dự án *`, `Mô tả dự án`, `Các chức năng`, `Ảnh sản phẩm`, `Link GitHub`, `Link demo`, `Link Canvas`) được nâng lên `text-base font-semibold text-foreground`, khoảng cách `space-y-2` thoáng đãng, dễ đọc và nổi bật rõ rệt.
      - **Nút "Bài mẫu" & Tối ưu chiều cao popup (`sample-project-dialog.tsx`):** Đặt ở góc trên bên phải cùng dòng với tiêu đề `Sản phẩm cuối khóa`. Thiết kế dialog kích thước cân đối chuẩn mực (`w-[94vw] sm:max-w-4xl lg:max-w-5xl`), chiều cao tinh chỉnh gọn gàng (~420px), khắc phục triệt để lỗi bị "kín trên dưới" (chạm sát 2 mép màn hình). Giảm padding dọc thừa của Header (`py-3`), Body (`py-3.5`) và Footer (`py-3`); nút Đóng vừa vặn chuẩn mực (`size="sm" h-9 px-6 text-sm font-semibold`); để lại khoảng thở trên/dưới thoáng đãng (~150px - 250px) trên mọi loại màn hình laptop/desktop và **100% không phát sinh thanh cuộn (Zero Scroll)**.
     - **Xóa dòng mô tả phụ:** Xóa bỏ chữ "Chỉnh sửa sản phẩm của bạn" bên dưới tiêu đề `Sản phẩm cuối khóa`. Bỏ query thừa `courses(code)`.
   - **Khối Thư mục nộp bài (`projects/page.tsx`, `drive-link-form.tsx`):**
     - Đổi tiêu đề: `📁 Thư mục nộp bài`.
     - Đổi mô tả: `Em sẽ tải tất cả bài tập (CP1, CP2, SPCK) vào đây. Giáo viên và các bạn sẽ theo dõi tại đường dẫn này.`
     - Xóa bỏ dòng chú thích phụ bên dưới chip link Drive (`Giáo viên và các bạn cùng lớp xem được đường dẫn này...`) để giao diện gọn gàng, thanh lịch.
   - **Trang hướng dẫn nộp bài (`guide/page.tsx`):** Xóa bỏ mục 5 ("5. Lấy API key Gemini miễn phí để dùng AI riêng") và link video hướng dẫn lấy API key.
   - **Trang Hồ sơ cá nhân (`profile/page.tsx`, `profile-form.tsx`, `password-form.tsx`):**
     - Ẩn hoàn toàn card `🔑 Provider AI của bạn` đối với tài khoản học viên (`profile.role !== "teacher"`).
     - **Cân bằng giao diện 2 Card (Thông tin cá nhân & Đổi mật khẩu):** Sử dụng `grid items-stretch md:grid-cols-2`, cả 2 card co giãn chiều cao bằng nhau 100% (`h-full flex flex-col justify-between`), đồng bộ icon Lucide (`User` và `Lock`), đồng bộ `CardFooter` có nền xám `border-t bg-muted/50 rounded-b-xl`, nút "Lưu thay đổi" và "Đổi mật khẩu" neo cố định ở đáy và nằm thẳng hàng ngang tuyệt đối từng pixel.
     - Đối với giáo viên: layout 2 cột cân xứng (cột trái gồm Thông tin cá nhân + Đổi mật khẩu, cột phải là Provider AI).
2. **Bố cục 2 Cột Split-View: Trải Dài Xuống, Fix 1 Ảnh To Đẹp Nhất, Ẩn Bớt Chức Năng & Tính Năng Reply (`project-grid.tsx`, `project-card.tsx`, `comment-section.tsx`):**
   - **Cột Trái (~60%) — Trải dài xuống 1 cột tự nhiên, 100% Zero Scroll:**
     - **Header bài làm:** Hộp icon Laptop bo góc (`size-10 rounded-xl bg-primary/10 text-primary`), tiêu đề sản phẩm font to ấn tượng (`text-xl sm:text-2xl font-bold tracking-tight text-foreground`), kèm huy hiệu `Lớp {code}`, tên tác giả với icon `User` và ngày cập nhật với icon `Calendar`.
     - **Mô tả dự án:** Bọc trong card cao cấp (`p-3 sm:p-3.5 text-xs sm:text-sm leading-relaxed text-foreground/95`), chữ to rõ ràng, trải rộng toàn bề ngang.
     - **Ảnh sản phẩm (Hero Banner Carousel & Chuyển ảnh qua lại):**
      - **Nút chuyển ảnh ◀ ▶ (Prev / Next):** Tích hợp nút ◀ và ▶ nổi bật ở 2 bên ảnh chính, bo tròn glassmorphism (`size-8 sm:size-9 rounded-full bg-black/60 text-white border border-white/20`), chuyển ảnh tuần hoàn mượt mà kèm badge chỉ số `{safeIndex + 1} / {totalImages}`.
      - **Dải Thumbnail tương tác:** Hiển thị toàn bộ các ảnh dưới dạng dải thumbnail nằm ngang. Bấm vào bất kỳ thumbnail nào sẽ đổi ngay ảnh chính sang ảnh đó, thumbnail đang chọn có viền `ring-2 ring-primary ring-offset-2 border-2 border-primary scale-105 opacity-100`.
      - **Điều hướng cảm ứng & Bàn phím:** Hỗ trợ vuốt chạm trái/phải (touch swipe) trên điện thoại/máy tính bảng và phím mũi tên.
      - **Nâng cấp ImageLightbox phóng to:** Nút ◀ ▶ z-index cao an toàn (`z-30`), chặn pointerdown lan truyền, dải thumbnail nhỏ ở đáy popup cho phép chuyển nhanh tới ảnh bất kỳ trong chế độ toàn màn hình, đồng bộ 2 chiều với thẻ bài làm.
      - **Các chức năng & Liên kết dự án (Chia 2 bên cân xứng, 100% không bị tràn):** Đặt song song "Các chức năng" (bên trái, khung cuộn mỏng nội bộ `max-h-32 sm:max-h-36 scrollbar-slim`) và "Liên kết dự án & Nộp bài" (bên phải, lưới 2 cột cho Drive, GitHub, Demo, Canvas, kèm ghi chú nếu có). Giúp tiết kiệm hơn 100px chiều cao theo trục dọc, giải quyết dứt điểm tình trạng liên kết bị tràn xuống đáy khuất tầm nhìn, đồng thời đảm bảo không phát sinh thanh cuộn ngoài cho modal.
      - **Độ cao hoàn hảo, không bị tràn (Zero Overflow):** Hero banner ảnh tối ưu `h-32 sm:h-38`, tổng chiều cao toàn bộ các khối chỉ ~420px, để lại khoảng trống thoải mái trên khung modal 850px và có scrollbar dự phòng an toàn.
   - **Cột Phải (~40%) — Giao diện nhận xét & câu trả lời dạng Thread bong bóng chuẩn Facebook:**
     - **Header nhận xét:** Tăng padding `px-6 py-4` và khoảng cách `gap-4` với nút đóng `X`, chữ và icon rộng rãi, sang trọng, không bị sát mép.
     - **Giao diện nhận xét & câu trả lời chuẩn Facebook (`comment-section.tsx`, `lib/project-comments.ts`):**
       - **Bong bóng chat Facebook:** Thiết kế bubble bo góc mềm mại (`rounded-2xl rounded-tl-xs px-3.5 py-2 bg-muted/60 dark:bg-muted/40`), tên tác giả in đậm kèm badge `[bạn]`, loại bỏ hoàn toàn viền card cứng nhắc cũ.
       - **Hàng hành động Facebook dưới bong bóng:** Dòng chữ nhỏ thanh lịch `Thời gian · Trả lời · Xóa`, bấm "Trả lời" kích hoạt banner reply và focus input ngay lập tức.
       - **Cấu trúc cây Thread thụt lề cha - con:** Các câu trả lời được thụt lề (`ml-4 sm:ml-4.5 pl-6 sm:pl-7`), có đường cong nối nhánh hình chữ L (`L-branch connector curve`) nối từ bình luận gốc xuống avatar nhỏ của câu trả lời.
       - **Mention tag inline:** Tên người được trả lời hiển thị dạng link `@Tên` màu xanh primary nổi bật ngay đầu nội dung giống hệt tag Facebook, bấm vào tag có thể trả lời tiếp người đó.
       - **Tách module logic thuần:** Hàm parse và gom nhóm thread chuyển sang `lib/project-comments.ts` kèm bộ unit test Vitest toàn diện.
     - **Avatar sinh động đa sắc:** Tự động tạo màu gradient ngẫu nhiên cố định theo tên học viên.
     - **Empty state truyền cảm hứng & Quick Suggestion Chips:** 4 nút gợi ý nhận xét nhanh 1 chạm tự điền vào input.
   - **Tối ưu Mobile (< lg):** Tự động chuyển về dạng 1 cột xếp dọc; khối bài làm ở trên có nút đóng `X` ở góc trên bên phải; khối nhận xét ở dưới có thanh cuộn và ô nhập ở đáy.
3. **Bộ lọc trạng thái hoàn thành lớp trong Triển Lãm & Danh Sách Lớp (`gallery-view.tsx`, `gallery/page.tsx`, `class-list.tsx`):**
   - **Tính toán trạng thái lớp hoàn thành:** Trong `teacher/gallery/page.tsx`, tự động phân tích buổi học cuối cùng (`total_sessions`) và số lượng nhận xét đã xử lý (`isHandled`) qua hàm chuẩn `isClassCompleted`.
   - **Thêm Filter Trạng thái hoàn thành:** Tích hợp bộ chọn `Select` gồm 3 mức: "Chưa hoàn thành" (Mặc định), "Đã hoàn thành", "Tất cả trạng thái".
   - **Mặc định là "Chưa hoàn thành":** Khi giáo viên vào xem Gallery, trang mặc định chỉ hiển thị các lớp chưa hoàn thành (đang học), giúp không bị ngập bởi các lớp cũ đã kết thúc.
   - **Đồng bộ Dropdown chọn lớp:** Dropdown lớp tự động lọc theo danh sách lớp khả dụng của trạng thái đang chọn.
   - **Badge nhận diện lớp:** Gắn nhãn `✓ Đã hoàn thành` màu xanh lá tinh tế bên cạnh mã lớp.
   - **Đồng bộ nhãn trong `class-list.tsx`:** Đổi nhãn `active: "Đang học"` thành `active: "Chưa hoàn thành"` để đồng bộ 100% ngữ nghĩa trên toàn bộ ứng dụng.
4. **Xem ảnh phóng to (Image Lightbox - `image-lightbox.tsx`, `project-card.tsx`, `safe-image.tsx`):**
   - Tạo mới component `ImageLightbox` qua React Portal (`createPortal(..., document.body)`), nền tối mờ `bg-black/90 backdrop-blur-md` với z-index cao nhất (`z-[100]`).
   - Bấm vào bất kỳ ảnh bài làm nào trong `ProjectCard` sẽ phóng to tức thì, có huy hiệu "🔍 Xem ảnh" khi hover và con trỏ `cursor-zoom-in`.
   - **Bấm ra ngoài ảnh CHỈ trở về nội dung hiện tại (không tắt popup lớn):** Bắt và chặn lan truyền `onPointerDown`, `onMouseDown`, `onClick` từ Lightbox lên document; bắt phím `Escape` ở Capture Phase với `e.stopImmediatePropagation()`; bổ sung guard `onPointerDownOutside` và `onEscapeKeyDown` tại `DialogContent` của modal cha. Đảm bảo khi bấm ra ngoài hoặc ấn ESC trong Lightbox, người dùng quay về đúng màn hình bài làm hiện tại mà không bị văng ra khỏi popup!
5. **Căn chỉnh độ rộng Header Navigation bằng với nội dung bên dưới (`app-nav.tsx`):**
   - Khắc phục lỗi co cụm kích thước do thiếu `w-full` trong container flexbox khiến header bị thu hẹp thành một viên pill ~380px lọt thỏm ở giữa màn hình lớn.
   - Thiết lập `w-[calc(100%-2rem)] sm:w-full max-w-5xl mx-auto` và khối con `flex w-full items-center justify-between px-4 sm:px-4`: thanh navigation kéo dài cân xứng 100% bằng phẳng với toàn bộ khối nội dung trang `main` (max-w-5xl) bên dưới.
   - Logo Eduverse bên trái và cụm tài khoản cá nhân bên phải dóng thẳng hàng dọc chuẩn xác từng pixel với lề của tiêu đề trang và lưới thẻ học viên.
6. **Kiểm thử chất lượng:**
   - `web/`: `pnpm test` (306/306 tests PASSED), `pnpm typecheck` (0 errors), `pnpm lint` (0 errors).
---
2. **Phân cấp 4 mức học lực cho quan sát bài thi cuối khóa (`presentation-evaluation.ts`):**
   - Mở rộng ngân hàng nhận xét của 2 nhóm: `Quá trình & Tác phong làm bài` và `Nắm vững kiến thức & Tư duy` (lên 40 mục nhận xét thực tế).
   - Chia thành 4 cấp bậc rõ rệt: 🌟 **Giỏi / Xuất sắc** (xanh lá), 👍 **Khá** (xanh dương), ⚖️ **Trung bình** (vàng hổ phách), ⚠️ **Cần cố gắng** (đỏ hồng).
2. **Sửa lỗi tràn mép dưới popup Rubric (`review-editor.tsx`):**
   - Ghi đè triệt để negative margin `-mx-4 -mb-4` mặc định của `DialogFooter` bằng `m-0 mx-0 mb-0 px-4 py-3 shrink-0 rounded-b-xl border-t bg-muted/30`.
   - Chữ và icon thông báo tự động lưu cùng nút "Đóng" hiển thị hoàn chỉnh, an toàn, không còn bị cắt lẹm mép trái/phải.
3. **Tự động đóng nhận xét khi bấm Lưu (`review-editor.tsx`):**
   - Thêm `detailsRef` vào `<details>` và handler `onSubmit` trên form nhận xét: khi giáo viên bấm nút "Lưu nhận xét", card nhận xét của học viên tự động gập lại ngay lập tức mà không cần bấm thủ công.
   - Thêm `useEffect`: nếu lưu thành công (`state?.success`), giữ card đóng và hiển thị badge xanh `✓ Đã lưu nhận xét.` trên thanh summary; nếu xảy ra lỗi (`state?.error`), tự động bung card ra để giáo viên xem thông báo lỗi.
4. **Ẩn Điểm mạnh & Cần cải thiện ở Buổi 14:**
   - Ẩn hoàn toàn `ComboBar`, menu copy điểm mạnh, và 2 cột `Điểm mạnh` / `Cần cải thiện` ở Buổi 14 (`hasFinalEvaluation = true`).
   - AI Service tự động tổng hợp quá trình học tập, điểm mạnh và hạn chế đa chiều từ lịch sử 13 buổi học trước (`allPriorReviews`).
5. **Bảng Đánh Giá Năng Lực & Tổng Điểm trong Dialog Popup:**
   - Thay thế việc nhúng toàn bộ component `PresentationEvaluationCard` trực tiếp trong form nhận xét (vốn kéo dài hàng trăm pixel).
   - Thiết kế Banner tóm tắt thanh lịch: hiển thị trạng thái `✓ Đã có dữ liệu` / `Chưa khởi tạo`, điểm tổng kết và nút `[ 📝 Mở Bảng Đánh Giá (Popup) ]` / `[ 📊 Khởi tạo & Mở Bảng Đánh Giá ]`.
   - Khi bấm mở, hiển thị trong Radix `Dialog` rộng rãi (`max-w-4xl`), có scrollbar riêng, footer đóng tiện lợi. Khi AI sinh xong nhận xét, tự động mở popup để giáo viên xem và điều chỉnh ngay.
6. **Kiểm thử chất lượng:**
   - `web/`: `pnpm test` (289/289 tests PASSED - 24 files), `pnpm typecheck` (0 errors), `pnpm lint` (0 errors).
   - `ai-service/`: `pytest` (87/87 tests PASSED).
1. **AI Service (`ai-service/`):**
   - Thêm schema `FinalPresentationReviewRequest`, `FinalPresentationReviewResponse`, `DemoScoreBreakdown` (bao gồm `knowledge_score`, `demo_total`, `total` thang 10), `DnlCriterionEvaluation`.
   - Viết prompt `build_final_presentation_review_prompt` tổng hợp toàn bộ 13 buổi học trước (buổi 1-13), thông tin đề tài SPCK của học viên và ghi chú buổi thuyết trình để sinh nhận xét tổng kết gửi phụ huynh cùng bộ điểm ĐNL & Demo Score.
   - **Quy tắc chia đều không dưới 6.0:** Tổng cả điểm kiến thức (thang 5.0) + demo sản phẩm (thang 5.0) được bảo đảm **không dưới 6.0 điểm** (thang 10), tự động chia đều cân đối 50/50 và chia đều 5 tiêu chí demo theo tỷ lệ trọng số chuẩn (40%, 10%, 20%, 20%, 10%). Đồng bộ 9 tiêu chí ĐNL đạt từ Khá trở lên (score >= 3).
   - Endpoint `POST /generate-final-presentation-review` (hỗ trợ cả Gemini và OpenAI). Pytest: 86/86 test xanh (100%).
2. **Frontend Web App (`web/`):**
   - **Tự động nhận diện Buổi 14 / Buổi cuối:** Checkbox "Buổi này là Thuyết trình sản phẩm cuối khóa (Demo Day / Buổi 14)" trong form buổi học (tự động bật nếu số thứ tự là 14 hoặc buổi cuối của lớp).
   - **Giao diện thẻ đánh giá Denise LMS ([presentation-evaluation-card.tsx](file:///d:/Project/Eduverse/web/src/app/(teacher)/teacher/sessions/[id]/presentation-evaluation-card.tsx)):**
     - Khớp giao diện Denise LMS Image 5: Hàng 1 là nhãn `Demo2024 | CSI` kèm ô nhập Điểm kiến thức (tối đa 5.0đ). 5 hàng tiếp theo cho 5 tiêu chí Demo sản phẩm (tổng 5.0đ).
     - Hiển thị `Demo Score: {total} / 10.0` kèm huy hiệu tóm tắt `Kiến thức: {k}/5.0` và `Demo SP: {d}/5.0`.
     - Thanh công cụ chọn nhanh mức điểm: `6.0đ (Tối thiểu)`, `7.0đ`, `7.5đ`, `8.0đ`, `8.5đ`, `9.0đ`, `9.5đ`, `10.0đ` tự động chia đều toàn bộ bảng điểm trong 1 click.
     - Cảnh báo nếu điểm tổng dưới 6.0đ kèm nút sửa nhanh.
     - 9 Tiêu chí ĐNL: KIẾN THỨC (Tự học, Tại lớp), KỸ NĂNG (Giao tiếp hợp tác, Sử dụng máy tính, Giải quyết vấn đề, Tư duy sáng tạo, Tư duy máy tính), THÁI ĐỘ (Trên lớp, Về nhà).
     - Radio 1-5, badge mức độ (TB/Khá/Giỏi) đổi màu tự động, ô nhận xét chỉnh sửa trực tiếp, nút 📋 Sao chép từng ô và nút 📋 "Sao chép toàn bộ bảng đánh giá Denise LMS".
   - **Editor Buổi 14 ([review-editor.tsx](file:///d:/Project/Eduverse/web/src/app/(teacher)/teacher/sessions/[id]/review-editor.tsx)):**
     - Banner tím/indigo Buổi 14, thẻ đề tài SPCK của học viên, ô ghi chú thuyết trình kèm quick chips gợi ý. Nút "✨ AI tổng kết Buổi 14 & Đánh giá năng lực".
     - Cache kết quả rubric vào `localStorage` theo key `eduverse_rubric_${sessionId}_${studentId}` không lo mất khi reload trang.
3. **Database Migration:**
   - Migration `20260911000000_final_presentation_session.sql`: thêm cột `is_final_presentation` vào bảng `sessions`.
   - Có cơ chế graceful fallback trong Server Action: Nếu user chưa kịp dán migration vào Supabase, hệ thống vẫn tự nhận diện theo `session_number === 14` và lưu bình thường không crash.
4. **Kiểm thử chất lượng:**
   - `ai-service`: `.venv/Scripts/python -m pytest` → 86/86 tests PASSED (100%).
   - `web/`: `pnpm typecheck` (0 errors), `pnpm lint` (0 errors), `pnpm test` (270/270 tests PASSED - 23 test files).
   - Nhánh Git: Đã commit và merge sạch từ `feature/final-presentation-review` vào `develop` và `main`, push lên `origin` thành công.
**`main` = `origin/main` = `79e4606`**
Migration mới: `supabase/migrations/20260928010000_realtime_project_comments.sql` (bật Supabase Realtime cho bảng `project_comments`).
🔴 **Phát hiện đầu phiên: `develop` bị BỎ SÓT một commit chỉ-sửa-docs trên
`main`** (`b8e8a1a`, không phải merge commit — có vẻ soạn trực tiếp trên
`main` ở phiên trước rồi quên đồng bộ ngược). Do nhánh `feature/parent-showcase-link`
tách từ `develop` (đang thiếu commit đó), các file docs sửa trong phiên này
ban đầu bị soạn ĐÈ LÊN bản CŨ (thiếu toàn bộ nội dung Đợt 57: xếp loại học lực
theo lớp, SPCK, combo "chân dung học viên"...). Phát hiện bằng cách so
`git diff --stat develop main` trước khi merge — thấy 5 file docs + 1 file
code lệch nhau đúng 1 commit. Xử lý: dựng lại toàn bộ docs Đợt 58 TRÊN NỀN bản
`main` (giữ nguyên nội dung Đợt 57), không phải merge conflict thô. **Bài học
lặp lại của Đợt 55**: đầu phiên thấy trạng thái nhánh lạ (ở đây là "hai nhánh
chuẩn lệch nhau") thì phải đối chiếu TRƯỚC khi viết đè, đọc DECISIONS.md.
**8 migration user đã xác nhận DÁN + CHẠY XONG** (Claude không tự verify
được — không query DB trực tiếp, trừ lúc probe bằng script tay). 6 migration
Đợt 57 (`20260805000000` → `20260828010000`, xem chi tiết lịch sử phiên
trước) + **2 migration MỚI Đợt 58**:
`20260829000000_class_showcase.sql` (`projects.image_urls`; bảng
`class_showcases`/`showcase_reactions`; RPC anon cho khách vãng lai),
`20260829010000_showcase_ratings.sql` (đổi thiết kế tương tác của khách —
"lời chúc" → "chấm điểm ẩn danh": đổi tên `allow_messages`→`allow_ratings`,
thêm `show_rating_results`, DROP bảng `showcase_messages` thay bằng
`showcase_ratings`, viết lại `get_showcase` + 2 RPC mới).
🔴 **Sự cố ngắn tương tự Đợt 57 nhưng KHÔNG chạm production của user vì phát
hiện trước khi user dán**: Claude sửa THẲNG vào `20260829000000.sql` sau khi
đổi thiết kế lời chúc→chấm điểm, dù user ĐÃ dán bản cũ và bật thử link (thấy
QR chạy được lần đầu). Vì code mới đọc cột `allow_ratings`/`show_rating_results`
chưa tồn tại, panel "🔗 Link cho phụ huynh" hiện "chưa bật" dù dòng
`class_showcases` vẫn còn — user báo lại đúng triệu chứng này. Sửa: trả file
`000000` về ĐÚNG bản đã dán, viết `20260829010000` làm bước chuyển đổi (dùng
`information_schema` nên dán lại nhiều lần không sao), và bịt luôn chỗ nuốt
`error` ở Server Action khiến "lỗi đọc dữ liệu" và "chưa bật link" hiện giống
hệt nhau trên UI. Toàn bộ bài học ở DECISIONS.md — **luật cũ nhắc lại nghiêm:
file trong `supabase/migrations/` mà user đã dán là BẤT BIẾN, kể cả vừa tạo
vài phút trước; đổi thiết kế = migration MỚI, không sửa file cũ.**
✅ **Đợt 58 là NGOẠI LỆ hiếm hoi trong dự án: ĐÃ nghiệm thu bằng mắt + ĐÃ chạy
E2E trên DB thật, cả hai đều xanh.** User tự bấm thử trên `pnpm dev` (sáng +
tối, điện thoại) và xác nhận "ổn định, đẹp mắt". Sau khi dán migration,
`pnpm test:e2e` chạy `e2e/showcase.e2e.ts` (40 ca) trên DB thật: **40/40
xanh** ở cả 2 lần chạy trong phiên. (`grading.e2e.ts` có 1-3 ca đỏ vì Gemini
"đang quá tải" — flake đã biết, không liên quan nhánh này.) Vẫn CHƯA nghiệm
thu: toàn bộ Đợt 48→57 cũ (xem cảnh báo trong lịch sử phiên bên dưới, chưa
đổi từ trước tới giờ).
🔴 **`.claude/docs/GIT-WORKFLOW-RULES.md` SIẾT hơn `.claude/rules/git-workflow.md`
cũ** — đọc file này ĐẦU MỖI PHIÊN:
- KHÔNG tự ý commit/push/merge `develop`→`main` — phải đợi user xác nhận rõ
  ràng MỖI LẦN.
- Commit message tiếng Anh, `feat:`/`fix:`, **KHÔNG** `Co-Authored-By` hay bất
  kỳ attribution nào của Claude.
- Luôn `git branch --show-current` TRƯỚC KHI SỬA CODE.
**Bắt đầu phiên sau:** `git checkout develop && git pull --ff-only && git checkout -b feature/<slug>`
— và **kiểm tra lại branch trước MỖI lần sửa file**, không chỉ lần đầu. Cũng
nên `git log --oneline -3 main ^develop` một lần đầu phiên để bắt sớm kiểu
lệch nhánh vừa dính ở trên.
⚠️ **`pnpm build` xung đột với `pnpm dev` đang chạy** (lỗi lạ "Cannot find
module for page") — port 3000 dùng chung `.next` cache. Luôn `netstat -ano |
grep ":3000 " | grep LISTENING` trước khi build; nếu có, nhờ user dừng dev
server (đừng tự kill tiến trình của user).
**Deploy:** sửa `web/` → chỉ Vercel; sửa `ai-service/` → **cả Render**
(`/health`, so `commit` với `git log --oneline -1 main`). Máy dev KHÔNG vào
được `onrender.com` — phải nhờ user tự mở.
**Sản phẩm hiện có** (nghiệp vụ ở FEATURES.md, lịch sử ở ROADMAP.md): auth
USERNAME; khóa→lớp→buổi + sao chép lớp + chuyển học viên qua dialog riêng +
xếp loại học lực tích 1 lần/lớp + xem nội dung buổi khác để tham khảo + áp
nhận xét buổi trước cho cả lớp; nhận xét AI theo buổi (buổi kiểm tra định kỳ
tách 2 phần, buổi SPCK có ô quan sát riêng, GV tự thêm nhóm kỹ năng riêng) +
tổng hợp từng HV; bộ combo nhận xét = "chân dung học viên"; gợi ý nội dung
buổi học chạy được kể cả không gõ gì; tin Zalo cả lớp; khu Chấm bài 3 tab; khu
học viên theo lớp + Drive; gallery + hồ sơ HV xuyên khóa; API key Gemini
riêng; trang vận hành `/teacher/admin`; 3 màn chiếu TV; **link triển lãm sản
phẩm cuối khóa cho PHỤ HUYNH** (mới — `/showcase/<token>`, không cần đăng
nhập, bản sắc thị giác riêng "Bảng vàng", QR chiếu TV, phụ huynh chấm điểm +
nhận xét ẩn danh từng em); `pnpm dev` tự mở trình duyệt.
## ✅ Cổng kiểm tra & E2E
`web/`: **lint + typecheck + `pnpm test` (229 unit test) + build**.
`ai-service/`: **`.venv/Scripts/python -m pytest`** (68 test — Đợt 58 KHÔNG đụng ai-service).
E2E chạy trong `web/` trên DB THẬT (tự tạo, tự dọn), chia **HAI LOẠI** (Đợt 41):
**A. `pnpm test:e2e`** — gọi THẲNG thân Server Action (`web/e2e/*.e2e.ts`).
Đổi chữ ký hàm là `pnpm typecheck` đỏ, đổi hành vi là bộ này đỏ. **138 ca** —
`showcase.e2e.ts` (Đợt 58) đã chạy thật, 40/40 xanh. Các bộ action Đợt 48→57
(combo, SPCK, xếp loại theo lớp...) **vẫn CHƯA có ca nào** (xem cảnh báo trên).
🔴 **Bộ này KHÔNG phủ lớp React bọc quanh action** — gọi thẳng thân hàm.
**E2E xanh ≠ UI chạy được**, vẫn phải bấm thử — đã dính lỗi này 1 lần (Đợt 47,
thiếu `startTransition`). Đợt 58 là ngoại lệ: ĐÃ bấm thử thật, không chỉ dựa E2E.
| Bộ | Test | Ghi chú |
|---|---|---|
| `admin-ops.e2e.ts` | 21 | trang vận hành: guard, 3 action service-role, dọn file |
| `signup-login.e2e.ts` | 22 | signup/login/logout + createCourse/createClass |
| `assignments-storage.e2e.ts` | 19 | createAssignment (có ca **rollback file**), deleteCourse |
| `grading.e2e.ts` | 26 | **cần ai-service**; chấm bài + hỏi bài + trắc nghiệm. Tiêu 6 lượt Gemini |
| `reviews.e2e.ts` | 10 | nhận xét theo buổi + đánh vắng + gợi ý nội dung; 1 ca cần ai-service. Schema Đợt 57; **CHƯA có ca cho `applyReviewsFromSession`/combo mới** |
| `showcase.e2e.ts` | 40 | **MỚI Đợt 58**; link phụ huynh: token, ẩn HV, chấm điểm/sửa lượt/ẩn danh thật, công tắc hiện điểm TB, thả tim, lượt xem, thu hồi link (tắt/bật/đổi token/hết hạn), ranh giới RLS 3 bảng mới. Không cần ai-service |
**B. `node --env-file=.env.local scripts/<script>`** — probe RLS gọi REST trần,
CỐ Ý bỏ qua code app. **ĐỪNG chuyển sang gọi action.** 7 script, ~101 ca —
xem chi tiết ở git log nếu cần (không đổi gì phiên này).
⚠️ Hạn mức Gemini free = **20 lượt/NGÀY theo Google Cloud PROJECT** (không theo
key). E2E gọi AI đỏ thì nghi hạn mức trước, đọc log ai-service (`Gemini quota
exhausted` vs `unavailable (high demand)`).
Công cụ chẩn đoán: `/health` ai-service, `scripts/check-integrity.mjs`,
`scripts/check-user.mjs`, `scripts/purge-test-users.mjs [--yes]`.
## 📌 Quyết định đã chốt → `.claude/docs/DECISIONS.md`
Đọc DECISIONS.md trước khi định làm ngược một quyết định cũ; thêm quyết định
mới cũng ghi vào đó. Phiên Đợt 58 thêm ~12 mục — trọng tâm: ảnh sản phẩm là
LINK NGOÀI (không Storage), trang công khai đi qua RPC SECURITY DEFINER
(không mở policy anon, không service-role), link hết hạn mặc định 7 ngày,
đổi "lời chúc" → "chấm điểm ẩn danh" (bảng KHÔNG có cột tên), điểm trung bình
mặc định KHÔNG hiện cho phụ huynh (tránh xếp hạng trẻ con), bản sắc thị giác
riêng "Bảng vàng" phải qua test tương phản WCAG AA, không dùng emoji làm phần
tử giao diện.
## ⚠️ Vấn đề đang mở / cần chú ý
### Nợ kỹ thuật đã biết, CHƯA làm
- 🟡 **E2E chưa phủ hầu hết action Đợt 48→57** (xem bảng trên) — `showcase.e2e.ts`
  của Đợt 58 là bộ MỚI DUY NHẤT đã đủ ca. Ưu tiên nếu làm tiếp:
  `applyReviewsFromSession` (rủi ro cao nhất, ghi hàng loạt + gọi AI hàng
  loạt), `setEnrollmentAcademicLevel`/combo mới Đợt 57, `addSkillGroup`/
  `deleteSkillGroup` Đợt 55.
- 🟡 Phần RENDER của component không có test — nghiệm thu bằng mắt (có ý thức).
- 🟡 `buildOpsReport` đếm dòng bằng `{ head: true }` — nuốt lỗi PostgREST (xem
  DECISIONS.md).
- 🟡 E2E action còn thiếu: tin Zalo, API key, mật khẩu — mới chỉ có probe RLS.
  Mẫu ở `web/e2e/_harness.ts`, nhớ khai tiền tố vào `test-user-prefixes.json`.
### Ràng buộc môi trường (không sửa được, phải sống chung)
- Migration dán tay vào Supabase SQL Editor — mạng chặn cổng 5432/6543. SQL
  KHÔNG xóa được Storage (lỗi 42501) — phải qua Storage API.
- CLI supabase KHÔNG có trong node_modules — sửa tay `database.types.ts` an
  toàn hơn `pnpm dlx supabase` (dấu `>` cắt trắng file nếu CLI lỗi giữa chừng).
- DLP công ty mã hóa file trên máy user → đã chặn ở `file-check.ts`/`storage.py`.
- `git push --force` bị chặn — cần thì đưa lệnh cho user tự chạy.
- Git identity local = `truonghoangduy2612@gmail.com` — Vercel chặn deploy nếu
  author khác, KHÔNG đổi.
- Render free cold start 30–60s; **`maxDuration = 60`** đã thêm ở
  `sessions/[id]/page.tsx` vì trang này có thể gọi AI cho cả lớp một lượt.
- Supabase free pause sau 7 ngày im; GitHub Actions keep-alive tự tắt nếu repo
  im 60 ngày.
- `pnpm dev` giờ TỰ MỞ trình duyệt (`web/scripts/dev.mjs`) — vẫn có thể để lại
  tiến trình mồ côi trên port 3000 nếu dừng không sạch; kill port + xóa
  `web/.next` nếu gặp lỗi lạ. Script dùng service key phải đặt TRONG
  `web/scripts/`.
## 🗂 Lịch sử phiên gần đây (nén — chi tiết đầy đủ nằm trong git log từng commit)
### 2026-08-29 — Đợt 58 (`feature/parent-showcase-link`) — link triển lãm sản phẩm cho PHỤ HUYNH
User muốn một link công khai gửi phụ huynh xem sản phẩm cuối khóa của cả lớp
trong buổi lễ tốt nghiệp. Khảo sát trước khi code (không có sẵn khái niệm
"khách vãng lai" trong app — mọi route đều sau `requireRole`), hỏi rõ 4 điểm
mơ hồ bằng `AskUserQuestion` (phạm vi, nội dung hiện, hiện tên đầy đủ hay
viết tắt, hạn dùng mặc định) trước khi viết migration đầu tiên.
**Thiết kế đổi 2 lần theo phản hồi trực tiếp** (giống nếp cũ của Đợt 48→54):
(1) bản đầu có "lời chúc" công khai + thanh tên các em dính đầu trang để
chuyển bạn; (2) user xem xong yêu cầu đổi hẳn sang "chấm điểm + nhận xét ẨN
DANH" (3 tiêu chí sao Sản phẩm/Thuyết trình/Sáng tạo, đều được bỏ trống) và
bỏ thanh tên → chuyển sang POPUP khi bấm vào từng em, vì thanh tên 12-20 nút
cuộn ngang không hợp điện thoại. Bảng `showcase_ratings` thay hẳn
`showcase_messages` — không có cột tên vì ẩn danh là RÀNG BUỘC THIẾT KẾ.
**Sự cố migration** (xem chi tiết ở "Trạng thái hiện tại" phía trên): sửa
thẳng file migration đã dán thay vì tạo file mới, khiến panel "chưa bật link"
sai sự thật ngay sau lần đổi thiết kế. Vá bằng migration nối tiếp
(`information_schema`, dán lại vô hại) + bịt chỗ nuốt `error` khiến triệu
chứng khó chẩn đoán.
## Cập nhật phiên làm việc (Cập nhật bởi: Gemini)
- Đợt 77: Sửa lỗi hiển thị trạng thái nhận xét khi sao chép lớp (`fix/duplicate-class-review-status`). Chuyển logic tô màu ô số buổi từ `Boolean(session.content)` sang đọc bảng `student_reviews` qua `resolveSessionReviewState`. Lớp mới sao chép giữ nguyên nội dung giáo án, số buổi, học sinh nhưng các ô số buổi ở trạng thái xám "Chưa nhận xét", tiến độ lớp 0%. Bổ sung unit test, 315/315 tests pass.
- Hoàn thành tính năng sinh lời chào Buổi 1 bằng AI (Gemini/OpenAI) thay vì hardcode. Tính năng lấy API Key/Provider từ cài đặt cá nhân của người dùng.
- Tinh chỉnh Prompt cho lời chào Buổi 1: không dùng emoji, format chuẩn Zalo, văn phong trang trọng, ngôn ngữ chuẩn học đường.
- Setup cron job để tự động dọn dẹp các bản ghi Showcase hết hạn (dùng `pg_cron`).
- Đã merge và deploy code (feature/ai-session-1-greeting -> develop -> main).
- Bổ sung tính năng lọc theo tên học viên & tên sản phẩm trên trang Showcase phụ huynh (`/showcase/[token]`), Thư viện học viên (`/student/classes/[classId]/gallery`), và Thư viện giáo viên (`/teacher/gallery`). Loại bỏ điều kiện `projects.length > 6` để các lớp nhỏ vẫn luôn có ô tìm kiếm. Đã bổ sung unit tests và pass toàn bộ 264 tests. (Nhánh `feature/showcase-name-filter`).
**Bản sắc thị giác riêng "Bảng vàng"** (user yêu cầu RÕ RÀNG "không phải
giao diện tối mặc định", duyệt bản kế hoạch trước khi code): palette ngà/than
ấm + đồng thau + đất nung khoanh trong `.showcase-theme`, Playfair Display +
Dancing Script, motif triện tốt nghiệp (phát triển từ icon mũ tốt nghiệp sẵn
có) dùng 3 cỡ, viền kép giấy khen, checklist thành tích thay hàng tag rời
rạc, sao/tim vẽ SVG thay emoji hệ thống. `contrast.test.ts` MỚI đọc hex thẳng
từ `globals.css`, ép mọi cặp chữ/nền cả 2 mode đạt WCAG AA — đổi màu không
qua test là biết ngay, không phải duyệt bằng mắt. Bug kỹ thuật đáng nhớ:
popup Radix portal ra ngoài cây DOM của layout nên không thừa kế được biến
font/màu — phải tách `.showcase-theme` (khai biến) khỏi `.showcase-surface`
(sơn nền) và truyền tay class font xuống popup.
**Phát hiện cuối phiên (trước khi merge)**: `develop` thiếu 1 commit
docs-only đã có trên `main` (xem "Trạng thái hiện tại") — dựng lại docs Đợt
58 trên nền `main` thay vì để git tự 3-way-merge các file prose dài.
Dependency MỚI (user duyệt): `qrcode-generator`. Ảnh sản phẩm đổi hẳn sang
link ngoài học viên tự dán (không Storage, user chốt vì chi phí — lợi phụ:
hết nạn file mồ côi).
`lint + typecheck + 229 unit test + build` sạch; `pnpm test:e2e` 138 ca,
`showcase.e2e.ts` (40 ca) 40/40 xanh trên DB thật sau khi user dán migration.
User tự nghiệm thu bằng mắt (sáng + tối, điện thoại): "ổn định, đẹp mắt".
> Phiên cũ hơn (Đợt 1→57): xem ROADMAP.md — đã có tóm tắt + bài học nén sẵn ở
> đó, không lặp lại ở đây nữa.