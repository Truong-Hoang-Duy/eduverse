"use server";

import { revalidatePath } from "next/cache";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/database.types";
import { SKILL_GROUPS, type SkillGroup } from "@/lib/skill-groups";
import {
  SPCK_OBSERVATION_BANK,
  SPCK_SKILL_GROUPS,
} from "@/lib/spck-evaluation";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

const VALID_CATEGORIES = [
  "strength",
  "improvement",
  "test_process",
  "project_progress",
] as const;

/** `skill_group` chấp nhận 1 trong các giá trị cố định chuẩn hoặc SPCK, HOẶC id
 *  của một nhóm giáo viên tự thêm (`review_skill_groups`, phải THUỘC chính giáo
 *  viên này) — giá trị lạ/không thuộc về mình rơi về "other". */
async function resolveSkillGroup(
  supabase: SupabaseClient<Database>,
  teacherId: string,
  value: string
): Promise<string> {
  if (SKILL_GROUPS.some((g) => g.value === value)) return value;
  if (SPCK_SKILL_GROUPS.some((g) => g.value === value)) return value;
  const { data } = await supabase
    .from("review_skill_groups")
    .select("id")
    .eq("id", value)
    .eq("teacher_id", teacherId)
    .maybeSingle();
  return data ? value : "other";
}

// ---------- Danh mục nhận xét (review_options) ----------

export async function addReviewOption(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const category = String(formData.get("category") ?? "");
  const label = String(formData.get("label") ?? "").trim();
  const rawSkillGroup = String(formData.get("skill_group") ?? "");

  if (!VALID_CATEGORIES.includes(category as (typeof VALID_CATEGORIES)[number])) {
    return { error: "Danh mục không hợp lệ." };
  }
  if (!label) {
    return { error: "Nhập nội dung lựa chọn." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }

  const skillGroup = await resolveSkillGroup(supabase, user.id, rawSkillGroup);

  const { error } = await supabase
    .from("review_options")
    .insert({ teacher_id: user.id, category, label, skill_group: skillGroup });
  if (error) {
    return { error: `Không thêm được: ${error.message}` };
  }

  revalidatePath("/teacher/settings");
  // Danh mục cũng hiện trong ô chọn nhận xét theo buổi (review-editor) — mục
  // vừa thêm ở đó không cần refresh (đã tự chọn sẵn), nhưng GIỮ đồng bộ với
  // deleteReviewOption bên dưới cho nhất quán.
  revalidatePath("/teacher/sessions/[id]", "page");
  return { success: "Đã thêm." };
}

export async function updateReviewOption(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const id = String(formData.get("id") ?? "");
  const label = String(formData.get("label") ?? "").trim();

  if (!id) {
    return { error: "Thiếu lựa chọn cần sửa." };
  }
  if (!label) {
    return { error: "Nhập nội dung lựa chọn." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }

  const { error } = await supabase
    .from("review_options")
    .update({ label })
    .eq("id", id)
    .eq("teacher_id", user.id);
  if (error) {
    return { error: `Không lưu được: ${error.message}` };
  }

  revalidatePath("/teacher/settings");
  revalidatePath("/teacher/sessions/[id]", "page");
  return { success: "Đã cập nhật." };
}

export async function deleteReviewOption(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = await createClient();
  await supabase.from("review_options").delete().eq("id", id);
  revalidatePath("/teacher/settings");
  // Xóa được gọi cả từ ô chọn trong trang buổi học (MultiSelect onDelete) —
  // không revalidate thì mục vừa xóa vẫn hiện trong danh sách cho tới khi
  // tải lại trang thủ công.
  revalidatePath("/teacher/sessions/[id]", "page");
}

// Bộ mặc định: 6+6 (GĐ2) → 15+13 (Đợt 15) → 33+26 (Đợt 16: +6 nhóm) →
// ≥10 mỗi nhóm (Đợt 17, yêu cầu user 2026-07-18) — mọi nhóm skill_group
// (trừ 'other' — catch-all, không cần default) có ít nhất 10 lựa chọn.
const DEFAULT_STRENGTHS: [string, SkillGroup][] = [
  // thinking (10)
  ["Tư duy logic tốt", "thinking"],
  ["Biết phân tích đề bài trước khi bắt tay code", "thinking"],
  ["Hiểu bài nhanh, nắm được bản chất vấn đề", "thinking"],
  ["Tiếp thu nhanh", "thinking"],
  ["Biết áp dụng kiến thức cũ vào bài mới", "thinking"],
  ["Biết đặt vấn đề rõ ràng trước khi giải quyết", "thinking"],
  ["Suy luận có hệ thống, từng bước rõ ràng", "thinking"],
  ["Biết chia nhỏ bài toán lớn thành các bước nhỏ hơn", "thinking"],
  ["Liên hệ được kiến thức đã học với tình huống mới", "thinking"],
  ["Nắm chắc bản chất thay vì học vẹt", "thinking"],
  // creativity (10)
  ["Sáng tạo, chủ động thử cách làm mới", "creativity"],
  ["Có ý tưởng độc đáo, khác biệt", "creativity"],
  ["Không rập khuôn, thích thử nghiệm cái mới", "creativity"],
  ["Nghĩ ra giải pháp bất ngờ, ít ai nghĩ tới", "creativity"],
  ["Biết biến tấu bài mẫu thành phiên bản của riêng mình", "creativity"],
  ["Thích khám phá tính năng mới ngoài yêu cầu đề bài", "creativity"],
  ["Kết hợp nhiều kiến thức khác nhau vào một sản phẩm", "creativity"],
  ["Không ngại thử sai để tìm ra cách hay hơn", "creativity"],
  ["Có gu thẩm mỹ tốt khi thiết kế giao diện", "creativity"],
  ["Biến ý tưởng đơn giản thành sản phẩm thú vị", "creativity"],
  // coding (10)
  ["Code sạch, dễ đọc", "coding"],
  ["Nắm vững cú pháp đã học", "coding"],
  ["Tự tìm ra và sửa được lỗi (debug tốt)", "coding"],
  ["Debug lỗi nhanh", "coding"],
  ["Hoàn thành tốt bài tập trên lớp", "coding"],
  ["Viết hàm ngắn gọn, mỗi hàm làm đúng một việc", "coding"],
  ["Biết tách code thành các phần nhỏ dễ quản lý", "coding"],
  ["Sử dụng đúng cấu trúc dữ liệu phù hợp bài toán", "coding"],
  ["Kiểm tra lại code trước khi nộp bài", "coding"],
  ["Áp dụng đúng kiến thức đã học vào bài tập mới", "coding"],
  // computer_skills (10)
  ["Thao tác máy tính thành thạo", "computer_skills"],
  ["Gõ phím nhanh, chính xác", "computer_skills"],
  ["Biết sử dụng phím tắt hiệu quả", "computer_skills"],
  ["Biết quản lý file, thư mục gọn gàng", "computer_skills"],
  ["Sử dụng trình duyệt và công cụ cần thiết tốt", "computer_skills"],
  ["Biết chụp màn hình, quay video khi cần", "computer_skills"],
  ["Cài đặt phần mềm/công cụ học tập không cần hỗ trợ", "computer_skills"],
  ["Gõ tiếng Việt có dấu thành thạo", "computer_skills"],
  ["Biết dùng nhiều cửa sổ/tab làm việc hiệu quả", "computer_skills"],
  ["Xử lý sự cố máy tính cơ bản tốt", "computer_skills"],
  // ai_usage (10)
  ["Biết đặt câu hỏi rõ ràng, hiệu quả khi dùng AI hỗ trợ", "ai_usage"],
  ["Biết dùng AI để hiểu bài, không chỉ để có đáp án", "ai_usage"],
  ["Biết kiểm tra lại kết quả AI đưa ra trước khi dùng", "ai_usage"],
  ["Biết chọn công cụ AI phù hợp với từng việc cần làm", "ai_usage"],
  ["Dùng AI để ôn tập, tự đặt câu hỏi kiểm tra bản thân", "ai_usage"],
  ["Biết yêu cầu AI giải thích lại khi chưa hiểu", "ai_usage"],
  ["Kết hợp AI với tự tư duy để ra kết quả tốt hơn", "ai_usage"],
  ["Nhận ra khi nào AI trả lời sai để tự sửa lại", "ai_usage"],
  ["Dùng AI hỗ trợ tìm ý tưởng, không sao chép nguyên văn", "ai_usage"],
  ["Biết giới hạn của AI, không tin tuyệt đối", "ai_usage"],
  // questioning (10)
  ["Chủ động hỏi khi cần", "questioning"],
  ["Đặt câu hỏi đúng trọng tâm", "questioning"],
  ["Câu hỏi thể hiện đã suy nghĩ trước khi hỏi", "questioning"],
  ["Hỏi đúng lúc, không ngắt lời người khác", "questioning"],
  ["Câu hỏi ngắn gọn, dễ hiểu", "questioning"],
  ["Biết hỏi thêm để làm rõ vấn đề chưa chắc chắn", "questioning"],
  ["Không ngại hỏi lại nếu chưa nghe rõ", "questioning"],
  ["Đặt câu hỏi giúp cả lớp cùng hiểu bài hơn", "questioning"],
  ["Ghi lại câu hỏi để hỏi vào lúc phù hợp", "questioning"],
  ["Hỏi có chọn lọc, không hỏi tràn lan", "questioning"],
  // attitude (10)
  ["Tập trung nghe giảng", "attitude"],
  ["Chăm chỉ luyện tập thêm ở nhà", "attitude"],
  ["Tích cực phát biểu xây dựng bài", "attitude"],
  ["Có tinh thần trách nhiệm với bài làm", "attitude"],
  ["Đúng giờ, chuẩn bị bài đầy đủ", "attitude"],
  ["Kiên trì khi gặp bài khó", "attitude"],
  ["Giữ thái độ tích cực khi gặp khó khăn", "attitude"],
  ["Không nản lòng khi bài chưa chạy đúng ngay", "attitude"],
  ["Sẵn sàng làm lại bài khi chưa đạt yêu cầu", "attitude"],
  ["Thái độ cầu tiến, muốn học hỏi thêm", "attitude"],
  // discipline (10)
  ["Đi học đúng giờ, đầy đủ", "discipline"],
  ["Giữ trật tự, không gây ồn trong giờ học", "discipline"],
  ["Tuân thủ nội quy lớp học", "discipline"],
  ["Ngồi học đúng tư thế, không xao nhãng", "discipline"],
  ["Mang đầy đủ dụng cụ học tập", "discipline"],
  ["Tắt các ứng dụng gây xao nhãng khi học", "discipline"],
  ["Giữ gìn thiết bị máy tính cẩn thận", "discipline"],
  ["Nộp bài đúng nơi, đúng định dạng yêu cầu", "discipline"],
  ["Không sử dụng điện thoại trong giờ học", "discipline"],
  ["Chuẩn bị bài trước khi vào lớp", "discipline"],
  // self_study (10)
  ["Chủ động tìm hiểu thêm kiến thức ngoài bài giảng", "self_study"],
  ["Biết tự tra cứu tài liệu để giải quyết vấn đề", "self_study"],
  ["Ham học hỏi, hay đặt câu hỏi mở rộng bài học", "self_study"],
  ["Xem lại bài giảng ở nhà để củng cố kiến thức", "self_study"],
  ["Tự làm thêm bài tập ngoài yêu cầu", "self_study"],
  ["Ghi chép lại những gì tự học được", "self_study"],
  ["Tìm hiểu công nghệ mới ngoài chương trình học", "self_study"],
  ["Xem video hướng dẫn để mở rộng kiến thức", "self_study"],
  ["Tự đặt mục tiêu học tập cho bản thân", "self_study"],
  ["Kiên trì tự học dù gặp khó khăn", "self_study"],
  // collaboration (10)
  ["Biết giúp đỡ bạn bè", "collaboration"],
  ["Trình bày ý tưởng rõ ràng cho người khác hiểu", "collaboration"],
  ["Lắng nghe góp ý tốt", "collaboration"],
  ["Làm việc nhóm tốt", "collaboration"],
  ["Chia sẻ kiến thức cho bạn cùng lớp", "collaboration"],
  ["Biết phối hợp khi làm bài nhóm", "collaboration"],
  ["Tôn trọng ý kiến khác biệt của bạn học", "collaboration"],
  ["Hòa đồng, dễ kết bạn trong lớp", "collaboration"],
  ["Biết phân chia công việc hợp lý khi làm nhóm", "collaboration"],
  ["Động viên bạn khi bạn gặp khó khăn", "collaboration"],
  // presentation (12)
  ["Trình bày tự tin, rõ ràng", "presentation"],
  ["Demo sản phẩm mạch lạc, đúng trọng tâm", "presentation"],
  ["Trả lời câu hỏi tốt", "presentation"],
  ["Biết tóm tắt ý chính ngắn gọn, dễ hiểu", "presentation"],
  ["Kiểm soát tốt thời gian thuyết trình", "presentation"],
  ["Chuẩn bị slide/nội dung thuyết trình chu đáo", "presentation"],
  ["Biết tương tác với người nghe (giao tiếp mắt, đặt câu hỏi)", "presentation"],
  ["Trình bày ý tưởng mạch lạc, có logic", "presentation"],
  ["Biết dùng ngôn ngữ cơ thể khi trình bày", "presentation"],
  ["Giọng nói to, rõ, dễ nghe", "presentation"],
  ["Biết dùng ví dụ minh họa khi giải thích", "presentation"],
  ["Trình bày có mở đầu, thân bài, kết luận rõ ràng", "presentation"],
];

const DEFAULT_IMPROVEMENTS: [string, SkillGroup][] = [
  // thinking (10)
  ["Cần suy nghĩ kỹ đề bài trước khi bắt tay code", "thinking"],
  ["Nên thử nhiều cách giải quyết khác nhau", "thinking"],
  ["Cần ôn lại kiến thức nền tảng", "thinking"],
  ["Cần rèn tư duy logic", "thinking"],
  ["Cần đọc kỹ đề bài hơn trước khi làm", "thinking"],
  ["Nên phân tích bài toán trước khi viết code ngay", "thinking"],
  ["Cần luyện thêm các dạng bài tư duy logic", "thinking"],
  ["Nên tự đặt câu hỏi \"tại sao\" khi học bài mới", "thinking"],
  ["Cần rèn khả năng suy luận từng bước", "thinking"],
  ["Cần tránh vội vàng kết luận khi chưa đủ dữ kiện", "thinking"],
  // creativity (10)
  ["Nên mạnh dạn thử ý tưởng mới thay vì làm theo mẫu có sẵn", "creativity"],
  ["Cần phát huy sự sáng tạo trong bài làm", "creativity"],
  ["Nên thử thêm ý tưởng khác ngoài cách làm quen thuộc", "creativity"],
  ["Cần mạnh dạn thử nghiệm dù có thể sai", "creativity"],
  ["Nên tham khảo thêm nhiều nguồn để có ý tưởng mới", "creativity"],
  ["Cần tự tin hơn với ý tưởng của bản thân", "creativity"],
  ["Nên biến tấu bài mẫu thay vì sao chép y nguyên", "creativity"],
  ["Cần luyện tư duy mở, không rập khuôn", "creativity"],
  ["Nên đặt câu hỏi \"còn cách nào khác không\"", "creativity"],
  ["Cần dành thời gian suy nghĩ ý tưởng trước khi bắt tay làm", "creativity"],
  // coding (10)
  ["Đặt tên biến rõ nghĩa hơn", "coding"],
  ["Chú ý căn lề, định dạng code", "coding"],
  ["Cẩn thận hơn để tránh lỗi chính tả trong code", "coding"],
  ["Cần kiên nhẫn hơn khi gặp lỗi", "coding"],
  ["Cần cải thiện tốc độ làm bài", "coding"],
  ["Nên kiểm tra lại code trước khi nộp bài", "coding"],
  ["Cần luyện thói quen viết chú thích giải thích code", "coding"],
  ["Nên chia nhỏ hàm thay vì viết 1 hàm quá dài", "coding"],
  ["Nên thử nhiều trường hợp trước khi hoàn thành", "coding"],
  ["Cần tránh lặp code, nên tách thành hàm dùng chung", "coding"],
  // computer_skills (10)
  ["Cần làm quen thêm với các công cụ/phần mềm hỗ trợ", "computer_skills"],
  ["Cần luyện thao tác copy/paste, tìm kiếm nhanh hơn", "computer_skills"],
  ["Nên học cách quản lý file gọn gàng hơn", "computer_skills"],
  ["Cần luyện gõ tiếng Việt có dấu chuẩn xác hơn", "computer_skills"],
  ["Nên làm quen thêm với bàn phím và chuột", "computer_skills"],
  ["Cần cẩn thận hơn khi lưu file, tránh mất dữ liệu", "computer_skills"],
  ["Nên học thêm cách dùng nhiều cửa sổ cùng lúc", "computer_skills"],
  ["Cần luyện thao tác máy tính để nhanh hơn", "computer_skills"],
  ["Nên sao lưu bài làm thường xuyên hơn", "computer_skills"],
  ["Cần luyện gõ phím nhanh hơn", "computer_skills"],
  // ai_usage (10)
  ["Không nên phụ thuộc hoàn toàn vào AI, cần tự suy nghĩ trước", "ai_usage"],
  ["Cần kiểm tra lại kết quả AI trả về thay vì copy nguyên", "ai_usage"],
  ["Nên học cách đặt câu hỏi cho AI rõ ràng hơn", "ai_usage"],
  ["Nên hỏi AI từng bước nhỏ thay vì hỏi cả bài", "ai_usage"],
  ["Cần đọc kỹ câu trả lời của AI trước khi dùng", "ai_usage"],
  ["Nên thử tự làm trước khi hỏi AI", "ai_usage"],
  ["Cần phân biệt AI trả lời đúng hay sai", "ai_usage"],
  ["Nên dùng AI để học thêm, không chỉ để chép bài", "ai_usage"],
  ["Cần diễn đạt câu hỏi cụ thể hơn khi hỏi AI", "ai_usage"],
  ["Nên ghi chú lại những gì học được từ AI", "ai_usage"],
  // questioning (10)
  ["Mạnh dạn hỏi khi chưa hiểu", "questioning"],
  ["Nên hỏi cụ thể hơn thay vì hỏi chung chung", "questioning"],
  ["Nên hỏi ngay khi thắc mắc, đừng để dồn lại", "questioning"],
  ["Cần hỏi ngay khi chưa hiểu, đừng để tích lũy", "questioning"],
  ["Nên chuẩn bị câu hỏi trước khi vào lớp", "questioning"],
  ["Cần diễn đạt câu hỏi rõ ràng hơn", "questioning"],
  ["Nên hỏi đúng người, đúng thời điểm", "questioning"],
  ["Cần tự tin hơn khi đặt câu hỏi trước lớp", "questioning"],
  ["Nên ghi lại câu hỏi để không quên hỏi", "questioning"],
  ["Cần suy nghĩ kỹ trước khi hỏi để câu hỏi có giá trị hơn", "questioning"],
  // attitude (10)
  ["Cần tập trung hơn trong giờ học", "attitude"],
  ["Cần hoàn thành bài tập về nhà", "attitude"],
  ["Cần chủ động hơn trong giờ học", "attitude"],
  ["Cần chuẩn bị bài trước khi đến lớp", "attitude"],
  ["Cần ghi chú bài học đầy đủ hơn", "attitude"],
  ["Cần hoàn thành bài đúng thời hạn", "attitude"],
  ["Cần kiên nhẫn hơn khi gặp bài khó", "attitude"],
  ["Nên giữ tinh thần tích cực hơn khi mắc lỗi", "attitude"],
  ["Cần có trách nhiệm hơn với deadline", "attitude"],
  ["Nên đặt mục tiêu học tập rõ ràng hơn mỗi buổi", "attitude"],
  // discipline (10)
  ["Cần giữ trật tự, không làm việc riêng", "discipline"],
  ["Cần đi học đúng giờ hơn", "discipline"],
  ["Cần chuẩn bị dụng cụ học tập đầy đủ hơn", "discipline"],
  ["Nên ngồi học đúng tư thế hơn", "discipline"],
  ["Cần hạn chế dùng điện thoại trong giờ học", "discipline"],
  ["Nên giữ gìn thiết bị học tập cẩn thận hơn", "discipline"],
  ["Cần nộp bài đúng hạn, đúng định dạng", "discipline"],
  ["Nên xin phép rõ ràng khi cần ra ngoài", "discipline"],
  ["Cần tắt thông báo gây xao nhãng khi học", "discipline"],
  ["Nên sắp xếp góc học tập gọn gàng hơn", "discipline"],
  // self_study (10)
  ["Nên chủ động tìm hiểu thêm ngoài giờ học", "self_study"],
  ["Cần rèn thói quen tự học ở nhà", "self_study"],
  ["Nên xem lại bài cũ thường xuyên hơn", "self_study"],
  ["Cần dành thời gian tự luyện tập thêm ở nhà", "self_study"],
  ["Nên chủ động tìm bài tập để luyện thêm", "self_study"],
  ["Cần đọc thêm tài liệu ngoài bài giảng", "self_study"],
  ["Nên ghi chú lại kiến thức đã tự học được", "self_study"],
  ["Cần kiên trì hơn khi tự học gặp khó khăn", "self_study"],
  ["Nên đặt lịch tự học đều đặn mỗi tuần", "self_study"],
  ["Cần chủ động hỏi khi tự học không hiểu", "self_study"],
  // collaboration (10)
  ["Nên chủ động trao đổi với bạn học hơn", "collaboration"],
  ["Nên chia sẻ nhiều hơn với bạn cùng lớp", "collaboration"],
  ["Cần lắng nghe ý kiến của bạn học nhiều hơn", "collaboration"],
  ["Nên chủ động giúp đỡ bạn khi bạn cần", "collaboration"],
  ["Cần hòa đồng hơn với các bạn trong lớp", "collaboration"],
  ["Nên góp ý xây dựng thay vì chỉ trích", "collaboration"],
  ["Cần biết nhường nhịn khi làm việc nhóm", "collaboration"],
  ["Nên chủ động phối hợp khi làm bài nhóm", "collaboration"],
  ["Cần tôn trọng ý kiến khác biệt hơn", "collaboration"],
  ["Nên giao tiếp cởi mở hơn với bạn học", "collaboration"],
  // presentation (12)
  ["Cần luyện nói to, rõ ràng hơn", "presentation"],
  ["Nên chuẩn bị kỹ nội dung trước khi trình bày", "presentation"],
  ["Cần bình tĩnh, tự tin hơn khi thuyết trình", "presentation"],
  ["Cần luyện giao tiếp mắt với người nghe", "presentation"],
  ["Cần tự tin hơn khi đứng trước lớp", "presentation"],
  ["Cần giảm nói lắp/ấp úng khi trình bày", "presentation"],
  ["Cần luyện cách xử lý khi bị hỏi khó", "presentation"],
  ["Cần tự tin hơn khi trình bày ý tưởng", "presentation"],
  ["Cần luyện kiểm soát thời gian trình bày", "presentation"],
  ["Cần hạn chế đọc/nhìn giấy khi thuyết trình", "presentation"],
  ["Cần luyện cách trình bày mạch lạc, có trình tự", "presentation"],
  ["Nên luyện tập trước gương để tự tin hơn", "presentation"],
];

// Danh mục "quá trình làm bài" cho buổi có kiểm tra định kỳ (thêm 2026-08-05,
// mở rộng 51 mục theo danh sách GV chốt 2026-12-13) — KHÔNG theo skill_group
// (mọi dòng để "other"), vì đây là quan sát quá trình làm bài kiểm tra hôm đó.
const DEFAULT_TEST_PROCESS: string[] = [
  "Đọc kỹ đề trước khi làm",
  "Làm bài nghiêm túc, tập trung",
  "Tự tin, bình tĩnh khi làm bài",
  "Biết áp dụng kiến thức cũ",
  "Cần nhắc nhở tập trung trong lúc làm bài",
  "Căng thẳng, hồi hộp khi làm bài",
  "Chưa tự tin về bài làm",
  "Chưa vận dụng tốt kiến thức cũ",
  "Còn bỏ dở một số câu chưa làm",
  "Phụ thuộc bài mẫu",
  "Trao đổi bài với bạn trong lúc kiểm tra",
  "Xin làm bù/bổ sung sau khi hết giờ",
  "Kiên trì xử lý bài khó, không bỏ cuộc giữa chừng",
  "Hợp tác tốt, tuân thủ đúng hướng dẫn của thầy trong giờ kiểm tra",
  "Dễ mất bình tĩnh hoặc nản chí khi gặp thông báo lỗi",
  "Hay nhìn bài bạn hoặc hỏi bạn khi gặp câu chưa rõ",
  "Còn xao nhãng, mở trang khác hoặc làm việc riêng trong lúc kiểm tra",
  "Phụ thuộc nhiều vào gợi ý của thầy mới tiếp tục được bước tiếp theo",
  "Phân bổ thời gian hợp lý giữa phần lý thuyết và phần thực hành",
  "Biết làm câu dễ trước, câu khó sau để tối ưu thời gian",
  "Dành thời gian rà soát lại bài trước khi bấm nộp",
  "Tốc độ làm bài còn chậm",
  "Phân bổ thời gian chưa đều nên phần cuối làm hơi gấp",
  "Nộp bài khá vội vàng, chưa kịp kiểm tra lại kết quả trước khi nộp",
  "Biết phân tích yêu cầu đề bài và chia nhỏ bài toán thành từng bước rõ ràng",
  "Hiểu đúng yêu cầu ở cả câu cơ bản lẫn câu mở rộng",
  "Làm tốt phần lý thuyết trắc nghiệm, nắm chắc khái niệm cốt lõi",
  "Làm tốt phần thực hành, hoàn thành đầy đủ các yêu cầu chính của đề",
  "Đọc lướt đề nên bỏ sót một vài yêu cầu nhỏ trong bài",
  "Hiểu nhầm yêu cầu ở một số câu dẫn đến làm lệch hướng đề bài",
  "Còn lúng túng khi đề bài đổi dữ liệu hoặc yêu cầu khác bài mẫu trên lớp",
  "Thao tác máy tính và phần mềm lập trình nhanh, thành thạo",
  "Biết tự chạy thử bài làm với nhiều trường hợp để kiểm tra kết quả",
  "Chủ động đọc thông báo lỗi và tự sửa được các lỗi nhỏ phát sinh",
  "Trình bày code gọn gàng, rõ ràng, dễ đọc",
  "Thao tác gõ lệnh hoặc dùng phần mềm còn chậm, hay sai lỗi chính tả/cú pháp",
  "Chưa có thói quen chạy thử lại toàn bộ chương trình từ đầu trước khi nộp",
  "Còn lúng túng khi gặp lỗi chạy chương trình, chưa biết tự khoanh vùng nguyên nhân",
  "Mã nguồn còn lộn xộn hoặc để dư các đoạn lệnh/thư viện chưa dùng đến",
  "Vận dụng linh hoạt kiến thức đã học để tự giải quyết bài toán mới",
  "Nhớ chắc cú pháp và quy trình xử lý, không cần xem lại tài liệu nhiều",
  "Biết chủ động đặt câu hỏi đúng trọng tâm khi gặp phần đề chưa rõ",
  "Tự xử lý tốt các câu cơ bản nhưng cần thêm gợi ý ở phần nâng cao",
  "Đã nhớ cú pháp cơ bản nhưng vận dụng vào bài thực hành chưa linh hoạt",
  "Còn hổng kiến thức nền tảng ở một số buổi trước, hay nhầm lẫn câu lệnh",
  "Còn hay mở lại bài cũ hoặc tìm kiếm quá nhiều, chưa tự tin viết độc lập",
  "Lưu bài cẩn thận, đặt tên tệp và nộp đúng định dạng yêu cầu",
  "Có ghi chú, nhận xét rõ ràng cho kết quả trong bài làm",
  "Quên lưu bài hoặc nộp nhầm/thiếu tệp đính kèm, cần nhắc kiểm tra lại",
  "Chưa bổ sung nhận xét hoặc giải thích kết quả sau khi chạy chương trình",
  "Hay gặp lỗi đường dẫn hoặc tên tệp dữ liệu khi chạy bài kiểm tra",
];

/** Thêm nhanh bộ lựa chọn "quá trình làm bài kiểm tra" mặc định. Tách riêng
 *  khỏi `seedDefaultOptions` (strength/improvement) vì giáo viên cũ đã seed
 *  2 danh mục kia rồi thì nút đó không hiện lại nữa — category này cần nút
 *  riêng, gate theo chính nó rỗng hay không. */
export async function seedDefaultTestProcessOptions(): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const rows = DEFAULT_TEST_PROCESS.map((label) => ({
    teacher_id: user.id,
    category: "test_process",
    label,
    skill_group: "other",
  }));
  await supabase.from("review_options").insert(rows);
  revalidatePath("/teacher/settings");
}

// Danh mục "quan sát SPCK" (sản phẩm cuối khóa, buổi 9-13) —
// Ngân hàng 44 nhận xét chia theo 3 cấp độ học lực và 6 nhóm kỹ năng (spck-evaluation.ts).

/** Thêm nhanh hoặc đồng bộ bộ lựa chọn "quan sát SPCK" mặc định (44 nhận xét chia 6 nhóm kỹ năng). */
export async function seedDefaultProjectProgressOptions(): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  // Lấy các options project_progress đã có của teacher này
  const { data: existing } = await supabase
    .from("review_options")
    .select("id, label, skill_group")
    .eq("teacher_id", user.id)
    .eq("category", "project_progress");

  const existingMap = new Map<string, { id: string; skill_group: string }>();
  for (const row of existing ?? []) {
    existingMap.set(row.label.trim().toLowerCase(), row);
  }

  // 1. Cập nhật lại skill_group cho các item cũ nếu đang là 'other'
  for (const item of SPCK_OBSERVATION_BANK) {
    const found = existingMap.get(item.label.trim().toLowerCase());
    if (found && found.skill_group === "other") {
      await supabase
        .from("review_options")
        .update({ skill_group: item.skillGroup })
        .eq("id", found.id);
    }
  }

  // 2. Thêm mới các item còn thiếu
  const rowsToInsert = SPCK_OBSERVATION_BANK
    .filter((item) => !existingMap.has(item.label.trim().toLowerCase()))
    .map((item) => ({
      teacher_id: user.id,
      category: "project_progress",
      label: item.label,
      skill_group: item.skillGroup,
    }));

  if (rowsToInsert.length > 0) {
    await supabase.from("review_options").insert(rowsToInsert);
  }

  revalidatePath("/teacher/settings");
  revalidatePath("/teacher/sessions/[id]", "page");
}

/** Thêm nhanh bộ lựa chọn mặc định cho giáo viên mới. */
export async function seedDefaultOptions(): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const rows = [
    ...DEFAULT_STRENGTHS.map(([label, skill_group]) => ({
      teacher_id: user.id,
      category: "strength",
      label,
      skill_group,
    })),
    ...DEFAULT_IMPROVEMENTS.map(([label, skill_group]) => ({
      teacher_id: user.id,
      category: "improvement",
      label,
      skill_group,
    })),
  ];
  await supabase.from("review_options").insert(rows);
  revalidatePath("/teacher/settings");
}

// ---------- Mẫu tin Zalo (zalo_templates) ----------

export async function addZaloTemplate(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const name = String(formData.get("name") ?? "").trim();
  const templateText = String(formData.get("template_text") ?? "").trim();

  if (!name || !templateText) {
    return { error: "Nhập tên mẫu và nội dung mẫu." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }

  const { error } = await supabase
    .from("zalo_templates")
    .insert({ teacher_id: user.id, name, template_text: templateText });
  if (error) {
    return { error: `Không thêm được: ${error.message}` };
  }

  // Mẫu tạo/sửa ở Cài đặt nhưng CHỌN ở trang buổi học → revalidate cả hai,
  // route buổi học động nên dùng mẫu "[id]" + "page".
  revalidatePath("/teacher/settings");
  revalidatePath("/teacher/sessions/[id]", "page");
  return { success: "Đã lưu mẫu tin." };
}

/** Sửa mẫu đã lưu — GV cần chỉnh markup (`**đậm**`, `- ` bullet) cho khớp cấu
 *  trúc tin gửi phụ huynh mà không phải xóa đi tạo lại (yêu cầu user 2026-09-04). */
export async function updateZaloTemplate(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const templateText = String(formData.get("template_text") ?? "").trim();

  if (!id) {
    return { error: "Thiếu mẫu cần sửa." };
  }
  if (!name || !templateText) {
    return { error: "Nhập tên mẫu và nội dung mẫu." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }

  const { error } = await supabase
    .from("zalo_templates")
    .update({ name, template_text: templateText })
    .eq("id", id)
    .eq("teacher_id", user.id);
  if (error) {
    return { error: `Không lưu được: ${error.message}` };
  }

  revalidatePath("/teacher/settings");
  revalidatePath("/teacher/sessions/[id]", "page");
  return { success: `Đã cập nhật mẫu "${name}".` };
}

export async function deleteZaloTemplate(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = await createClient();
  await supabase.from("zalo_templates").delete().eq("id", id);
  revalidatePath("/teacher/settings");
  revalidatePath("/teacher/sessions/[id]", "page");
}

const DEFAULT_ZALO_TEMPLATES = [
  {
    name: "Thông báo buổi học",
    template_text: `**Kính gửi Quý Phụ huynh,**

**Thầy xin thông tin tới Quý Phụ huynh về nội dung học tập của lớp {ten_lop} trong {buoi} như sau:**

**Kiến thức đã học:**
- {tom_tat}

**Đánh giá chung quá trình học tập:**
- {loi_nhan}

**Hướng dẫn sau buổi học:**
- Chủ động ôn tập bài học tại nhà
- Nghiên cứu thêm các nội dung liên quan
- Hoàn thành bài tập thực hành trước buổi học tiếp theo

**Theo dõi kết quả học tập:**
- Thầy đã cập nhật nhận xét chi tiết của buổi học trên Học bạ trực tuyến. Quý Phụ huynh vui lòng truy cập để theo dõi và nắm bắt tình hình học tập của con em mình.

**_Trân trọng,_
_Thầy giáo_**`,
  },
  {
    name: "SPCK (Làm đồ án)",
    template_text: `**Kính gửi Quý Phụ huynh,**

**Thầy xin thông tin tới Quý Phụ huynh về tiến độ làm sản phẩm cuối khóa của lớp {ten_lop} trong {buoi} như sau:**

**Nội dung thực hiện trong buổi:**
- {tom_tat}

**Đánh giá chung quá trình làm đồ án:**
- {loi_nhan}

**Hướng dẫn sau buổi học:**
- Chủ động ôn tập lại kiến thức đã học tại nhà
- Tiếp tục triển khai các phần việc trong kế hoạch đã đề ra cho sản phẩm cuối khóa
- Ghi chú lại những phần còn vướng mắc để trao đổi với thầy vào buổi học tiếp theo
- Chuẩn bị sẵn nội dung, dữ liệu cần thiết cho buổi học sau

**Theo dõi kết quả học tập:**
- Thầy đã cập nhật nhận xét chi tiết trên Học bạ trực tuyến. Quý Phụ huynh vui lòng truy cập để theo dõi và nắm bắt tiến độ của con.

**_Trân trọng,_
_Thầy giáo_**`,
  },
  {
    name: "Thông báo kiểm tra",
    template_text: `**Kính gửi Quý Phụ huynh,**

**Thầy xin thông tin tới Quý Phụ huynh về buổi kiểm tra đánh giá của lớp {ten_lop} trong {buoi} như sau:**

**Nội dung bài kiểm tra:**
- {tom_tat}

**Đánh giá chung tinh thần làm bài của lớp:**
- {loi_nhan}

**Hướng dẫn sau buổi học:**
- Chủ động xem lại các câu hỏi hoặc bài thực hành chưa đạt điểm tối đa
- Ôn tập củng cố các phần kiến thức còn thiếu sót để chuẩn bị cho giai đoạn tiếp theo

**Theo dõi kết quả học tập:**
- Thầy đã cập nhật nhận xét và kết quả kiểm tra chi tiết trên Học bạ trực tuyến. Quý Phụ huynh vui lòng truy cập để nắm bắt kết quả của con em mình.

**_Trân trọng,_
_Thầy giáo_**`,
  },
  {
    name: "Buổi thuyết trình (Demo Day)",
    template_text: `**Kính gửi Quý Phụ huynh,**

**Thầy xin chúc mừng toàn thể các em học sinh lớp {ten_lop} đã hoàn thành buổi báo cáo sản phẩm cuối khóa ({buoi}) đầy ấn tượng:**

**Nội dung buổi báo cáo:**
- {tom_tat}

**Đánh giá chung buổi thuyết trình:**
- {loi_nhan}

**Lời nhắn nhủ:**
- Chúc mừng các em đã xuất sắc bảo vệ sản phẩm công nghệ của mình và hoàn thành trọn vẹn khóa học!
- Thầy đã cập nhật bảng đánh giá năng lực toàn khóa trên Học bạ trực tuyến. Kính mời Quý Phụ huynh truy cập để theo dõi thành quả của con.

**_Trân trọng,_
_Thầy giáo_**`,
  },
];

/** Thêm các mẫu tin Zalo chuẩn theo 4 hình thức buổi học. */
export async function seedDefaultTemplate(): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const { data: existing } = await supabase
    .from("zalo_templates")
    .select("name")
    .eq("teacher_id", user.id);

  const existingNames = new Set((existing ?? []).map((t) => t.name));
  const toInsert = DEFAULT_ZALO_TEMPLATES.filter(
    (t) => !existingNames.has(t.name)
  ).map((t) => ({
    teacher_id: user.id,
    name: t.name,
    template_text: t.template_text,
  }));

  if (toInsert.length > 0) {
    await supabase.from("zalo_templates").insert(toInsert);
  }
  revalidatePath("/teacher/settings");
  revalidatePath("/teacher/sessions/[id]", "page");
}
