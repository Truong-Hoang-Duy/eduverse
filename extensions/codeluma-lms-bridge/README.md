# CodeLuma → MindX LMS Bridge (Chrome Extension v1.5.0)

Tiện ích mở rộng nội bộ giúp giáo viên kết nối 2 chiều giữa **CodeLuma** và giao diện **MindX LMS** (0 lưu DB phụ, tự động xóa sạch dữ liệu tạm sau khi điền xong):

- **Chấm bài tập `Submission / Mark Submission` (mới ở v1.4.0 — Hybrid 1-Click & Hàng loạt, 0 tải xuống ổ cứng):**
  - **Luồng 1 — Chấm lẻ 1-Click ngay trong popup LMS:** Mở popup `BH-CSI04-Lesson 1-...` → Extension tự nhận diện Khóa & Buổi đề bài trên CodeLuma → bấm **`✨ Chấm AI & Điền luôn`** để tải ngầm file đính kèm thẳng vào RAM (tự giải nén `.zip`, né lỗi DLP công ty mã hóa file, không rác `Downloads`), chấm AI và tự điền **`Score` (`0–100`)** + **`Note` (gạch đầu dòng nhận xét gọn sạch)**.
  - **Luồng 2 — Gom chấm hàng loạt bên CodeLuma:** Trên bảng `Mark Submission`, chọn cột `Homework N` hoặc tất cả bài `Submitted` → bấm **`⚡ Gom sang CodeLuma chấm hàng loạt`** → chấm/chỉnh sửa cả lớp trên `/teacher/assignments` → bấm **`🚀 Đẩy điểm sang MindX LMS`** → mở popup em nào trên LMS là tự điền sẵn `Score` + `Note` tức thì (`0ms`), đóng popup em cuối cùng tự động xóa sạch bộ nhớ tạm.
- **Buổi thường & buổi làm đồ án (1–4, 6–8, 10–13):** Điền tự động ô **Đánh giá chung** (ReactQuill).
- **Buổi kiểm tra định kỳ (5, 9):** Điền tự động điểm & nhận xét **9 tiêu chí ĐNL** + **Khảo sát PH (`0`)** + **Đánh giá chung** + **tự động đọc điểm Thực hành (`0..5`) & tích 10 câu Trắc nghiệm (`1..10`)** từ nhận xét trong cột **`Sản phẩm của học sinh`**.
- **Buổi tổng kết (14):** Điền tự động **9 tiêu chí ĐNL** + **Khảo sát PH (`0`)** + **Demo Score** + **Đánh giá chung** + **3 mục Thư từ MindX**.
- **Sản phẩm buổi kiểm tra 5, 9 (mới ở v1.6.0):** mở popup **`Sản phẩm của học sinh`** → bấm **`✨ Điền bài kiểm tra`** để lấy bài CP1/CP2 từ tab **`Submission`**: tiêu đề, tệp nộp, điểm và note chấm; thumbnail là logo MindX. Loại tệp LMS không nhận (`.txt`) được gắn thành link. Không cần CodeLuma hay AI. Chấm bài trước rồi mới điền để có đánh giá.
- **Sản phẩm cuối khóa (mới ở v1.5.0):** mở popup **`Sản phẩm của học sinh`** → bấm **`✨ Điền sản phẩm`** để điền tiêu đề, ảnh thumbnail (ảnh gần tỷ lệ 16:9 nhất), hình ảnh, link slide/demo/mã nguồn và bình luận AI từ sản phẩm em đã nhập trên CodeLuma. Cần đang đăng nhập CodeLuma bằng tài khoản Giáo viên. Không điền đè sản phẩm đã lưu.
- **Hỗ trợ Lớp dạy thay (`📥 Dạy thay`) & Tạo lớp cố định mới ở Buổi 1 (`➕ Tạo lớp`).**

> **Cam kết an toàn:** Tiện ích chỉ đọc props có sẵn trên trang, tải file bài nộp trong RAM của trình duyệt và thao tác điền ô giao diện trên trình duyệt của chính giáo viên — **KHÔNG** đụng cơ sở dữ liệu, **KHÔNG** gọi API ẩn lưu điểm của LMS và **KHÔNG tự bấm nút Save**. Giáo viên luôn soát lại toàn bộ nội dung rồi tự bấm **Save**.

## Cài đặt / Cập nhật nhanh
1. Mở Google Chrome (hoặc Edge), truy cập: `chrome://extensions/`
2. Bật công tắc **Developer mode** (Chế độ dành cho nhà phát triển) ở góc trên bên phải.
3. Nếu cài mới: bấm **Load unpacked** (Tải tiện ích đã giải nén) và chọn thư mục:
   ```
   d:\Project\Eduverse\extensions\codeluma-lms-bridge
   ```
   Nếu đã cài từ trước và vừa cập nhật code: bấm nút **🔄 (Reload)** trên thẻ tiện ích **CodeLuma → MindX LMS Bridge**.
4. Tải lại (F5) cả tab **CodeLuma** và tab **MindX LMS** đang mở.
