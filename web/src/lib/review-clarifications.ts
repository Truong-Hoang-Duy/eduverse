/**
 * Hệ thống câu hỏi làm rõ sư phạm trước khi AI tạo nhận xét & đánh giá 9 tiêu chí ĐNL
 * (Buổi 5, 9, 14) theo mẫu Clarifying Questions gọn nhẹ của Claude.
 *
 * Nguyên tắc cốt lõi:
 * 1. KHÔNG hỏi sâu chi tiết kỹ thuật/mã nguồn/dữ liệu của bài làm học sinh.
 *    Chỉ hỏi các câu hỏi sư phạm tổng quát về kỹ năng, nề nếp và biểu hiện học tập
 *    (tự tìm hiểu ngoài giờ, làm BTVN, phát biểu/hỏi bài, tự gỡ lỗi, nắm bài & thao tác
 *    máy tính, mức độ sáng tạo, sự tập trung trên lớp) — bao phủ trọn vẹn 9 tiêu chí ĐNL.
 * 2. Tức thì 0ms & CHỈ HỎI KHI CẦN (`status === "conflict" | "missing"`):
 *    - `"conflict"`: các tham số truyền vào bị mâu thuẫn nhau (VD: vừa tích chip tự tin/tập trung
 *      vừa tích chip rụt rè/xao nhãng, hoặc ghi chú mâu thuẫn với học lực / lịch sử buổi trước).
 *    - `"missing"`: thông tin kỹ năng/thói quen đó chưa được truyền vào qua chip quan sát hay ô ghi chú.
 *    - `"clear"`: đã có thông tin rõ ràng và nhất quán → KHÔNG hỏi lại trên popup.
 *    Nếu cả 7 nhóm đều `"clear"`, hệ thống chạy thẳng AI tạo đánh giá mà không bật popup thừa.
 */

import {
  auditSpckProject,
  type SpckProjectSnapshot,
} from "@/lib/spck-project-audit";

export const CLARIFICATIONS_STORAGE_PREFIX = "eduverse_clarifications_";
export const CUSTOM_CLARIFICATION_OPTION_ID = "__custom__";

export type CoreClarificationId =
  | "self_learning"
  | "homework_habit"
  | "communication"
  | "problem_solving"
  | "computer_and_code"
  | "creativity"
  | "class_attitude";

export type ClarificationQuestionStatus = "conflict" | "missing" | "clear";

export interface ClarificationOption {
  id: string;
  label: string;
  description: string;
  /** Chỉ dẫn sư phạm rõ ràng gửi vào prompt AI khi giáo viên chọn đáp án này. */
  aiDirective: string;
}

export interface CoreClarificationQuestion {
  id: CoreClarificationId;
  icon: string;
  skillBadge: string;
  question: string;
  status: ClarificationQuestionStatus;
  /** Giải thích ngắn vì sao câu hỏi này xuất hiện (thiếu tham số gì hoặc mâu thuẫn ở đâu). */
  statusReason: string | null;
  recommendedOptionId: string | null;
  options: ClarificationOption[];
  customPlaceholder: string;
}

export interface ClarificationAnswerEntry {
  optionId: string;
  customText?: string;
}

export interface StudentClarificationState {
  /** Map `questionId` -> lựa chọn của giáo viên. */
  answers: Record<string, ClarificationAnswerEntry>;
}

export interface ClarificationPriorReviewSlice {
  session_number: number;
  strengths?: string[];
  improvements?: string[];
  comment?: string | null;
  is_absent?: boolean;
  is_makeup_done?: boolean;
}

export interface BuildClarificationContextInput {
  isFinalPresentation: boolean;
  sessionNumber?: number;
  academicLevel?: string | null;
  selectedObservations: string[];
  gradingSummary: string;
  project?: SpckProjectSnapshot | null;
  priorReviews?: ClarificationPriorReviewSlice[];
}

export function clarificationsStorageKey(
  sessionId: string,
  studentId: string
): string {
  return `${CLARIFICATIONS_STORAGE_PREFIX}${sessionId}_${studentId}`;
}

function findMatchingPhrase(
  haystackLower: string,
  patterns: string[]
): string | null {
  for (const p of patterns) {
    if (haystackLower.includes(p.toLowerCase())) {
      return p;
    }
  }
  return null;
}

function extractPracticeScorePercent(summary: string): number | null {
  const explicit100 = summary.match(
    /(?:thực\s*hành|điểm(?:\s*thực\s*hành)?)[^\d]{0,20}(\d{1,3})\s*\/\s*100\b/i
  );
  if (explicit100) {
    const val = Number(explicit100[1]);
    if (val >= 0 && val <= 100) return val;
  }
  return null;
}

/**
 * Lọc danh sách các câu hỏi thực sự cần hỏi giáo viên (`conflict` lên trước, tiếp theo `missing`).
 * Các nhóm `"clear"` (đã truyền tham số rõ ràng, không mâu thuẫn) được ẩn hoàn toàn.
 */
export function getActiveClarificationQuestions(
  questions: CoreClarificationQuestion[]
): CoreClarificationQuestion[] {
  return [
    ...questions.filter((q) => q.status === "conflict"),
    ...questions.filter((q) => q.status === "missing"),
  ];
}

/**
 * Phân tích 7 chiều kỹ năng & nề nếp sư phạm (bao phủ đủ 9 tiêu chí ĐNL)
 * để phát hiện chiều nào đang `"missing"` (chưa truyền tham số) hoặc `"conflict"` (tham số mâu thuẫn).
 */
export function buildCoreClarificationQuestions(
  input: BuildClarificationContextInput
): CoreClarificationQuestion[] {
  const {
    isFinalPresentation,
    sessionNumber,
    academicLevel,
    selectedObservations,
    gradingSummary,
    project,
    priorReviews = [],
  } = input;

  const obsTextLower = selectedObservations.join(" | ").toLowerCase();
  const summaryRaw = gradingSummary ?? "";
  const summaryLower = summaryRaw.toLowerCase();
  const combinedTodayLower = `${obsTextLower} | ${summaryLower}`;

  const priorTextLower = priorReviews
    .map((r) =>
      [...(r.strengths ?? []), ...(r.improvements ?? []), r.comment ?? ""].join(
        " "
      )
    )
    .join(" | ")
    .toLowerCase();

  const audit = isFinalPresentation
    ? auditSpckProject(project ?? null, sessionNumber ?? 14)
    : null;

  const isWebSlideProject = audit?.slidePlatform === "Web Slide";
  const hasWebSlideOrDemoHint =
    isWebSlideProject ||
    audit?.demoStatus === "valid" ||
    Boolean(project?.demo_url?.trim()) ||
    /(?:tạo\s*(?:ra\s*)?(?:website|trang\s*web)|website\s*(?:demo|thuyết\s*trình|trình\s*chiếu|định\s*giá|dự\s*đoán)|trang\s*web\s*(?:demo|thuyết\s*trình|trình\s*chiếu)|streamlit|vercel|github\.io)/i.test(
      summaryRaw
    );

  // =========================================================================
  // 1. TỰ TÌM HIỂU NGOÀI GIỜ ([ĐNL 02] Kiến thức học viên tự học)
  // =========================================================================
  const hasExplicitSelfPos =
    /tự\s*(?:tìm\s*hiểu|học|nghiên\s*cứu|mày\s*mò|khám\s*phá|làm\s*thêm|mở\s*rộng)/i.test(
      combinedTodayLower
    ) ||
    Boolean(
      findMatchingPhrase(combinedTodayLower, [
        "chủ động tìm hiểu thêm kiến thức ngoài bài giảng",
        "biết tự tra cứu tài liệu",
        "tìm hiểu công nghệ mới ngoài chương trình",
        "đọc thêm tài liệu",
        "tra cứu tài liệu",
        "tra cứu lệnh",
      ])
    );

  const hasExplicitSelfNeg =
    /(?:chưa|ít|không)\s*(?:chủ\s*động\s*)?(?:tự\s*học|tự\s*tìm\s*hiểu|đọc\s*tài\s*liệu|mở\s*rộng)/i.test(
      combinedTodayLower
    ) ||
    Boolean(
      findMatchingPhrase(combinedTodayLower, [
        "nên chủ động tìm hiểu thêm ngoài giờ học",
        "cần rèn thói quen tự học ở nhà",
        "cần đọc thêm tài liệu ngoài bài giảng",
      ])
    );

  const priorSelfPos = Boolean(
    findMatchingPhrase(priorTextLower, [
      "chủ động tìm hiểu thêm",
      "tự tra cứu tài liệu",
      "tự tìm hiểu",
      "tìm hiểu công nghệ mới",
    ])
  );

  let selfStatus: ClarificationQuestionStatus = "missing";
  let selfReason: string | null = null;
  let selfRec: string | null = null;

  if (hasExplicitSelfPos && hasExplicitSelfNeg) {
    selfStatus = "conflict";
    selfReason =
      "Tham số đang mâu thuẫn: vừa có ghi nhận chủ động tự tìm hiểu/tra cứu, vừa có ghi nhận chưa tự học ngoài giờ.";
    selfRec = "self_lookup";
  } else if (hasExplicitSelfNeg && hasWebSlideOrDemoHint) {
    selfStatus = "conflict";
    selfReason =
      "Tham số đang mâu thuẫn: ghi chú nêu em ít tự học nhưng sản phẩm lại có website / bản demo mở rộng ngoài khung cơ bản.";
    selfRec = "self_proactive";
  } else if (hasExplicitSelfPos || hasExplicitSelfNeg) {
    selfStatus = "clear";
  } else {
    selfStatus = "missing";
    if (hasWebSlideOrDemoHint) {
      selfRec = "self_proactive";
      selfReason =
        isWebSlideProject ||
        /website.*thuyết\s*trình|trang\s*web.*thuyết\s*trình/i.test(summaryRaw)
          ? "Chưa truyền tham số tự học ngoài giờ — phát hiện em tự dựng website thuyết trình, gợi ý ghi nhận chủ động tìm hiểu."
          : "Chưa truyền tham số tự học ngoài giờ — phát hiện bản demo / sản phẩm mở rộng, gợi ý ghi nhận chủ động tìm hiểu.";
    } else if (priorSelfPos) {
      selfRec = "self_lookup";
      selfReason =
        "Chưa truyền tham số tự học ở buổi này (các buổi trước từng ghi nhận em có tra cứu tài liệu).";
    } else {
      selfRec = null;
      selfReason =
        "Chưa truyền thông tin về việc tự đọc tài liệu hoặc tìm hiểu thêm ngoài giờ học.";
    }
  }

  const selfLearningQuestion: CoreClarificationQuestion = {
    id: "self_learning",
    icon: "🔍",
    skillBadge: "ĐNL 02 · Kiến thức tự học",
    question:
      "Ngoài bài giảng của thầy trên lớp, em có tự tìm hiểu hoặc đọc thêm tài liệu không?",
    status: selfStatus,
    statusReason: selfReason,
    recommendedOptionId: selfRec,
    customPlaceholder:
      "VD: Em có tự xem lại tài liệu và tìm hiểu thêm cách dựng giao diện web đơn giản...",
    options: [
      {
        id: "self_proactive",
        label: "Chủ động tự tìm hiểu & làm thêm ngoài bài giảng",
        description:
          "Tự mày mò công cụ, tính năng hoặc kiến thức mở rộng ngoài bài mẫu (ĐNL 02: 4–5đ Khá/Giỏi)",
        aiDirective:
          "[ĐNL 02 - Kiến thức học viên tự học]: Giáo viên xác nhận em CÓ chủ động tự tìm hiểu, mày mò khám phá kiến thức/công cụ mở rộng ngoài bài giảng trên lớp. BẮT BUỘC chấm kien_thuc_tu_hoc mức 4 hoặc 5 điểm (Khá/Giỏi), khen tinh thần tự tìm tòi; TUYỆT ĐỐI CẤM viết 'chưa có nhiều ghi nhận về việc đọc tài liệu hoặc tự mở rộng kiến thức'.",
      },
      {
        id: "self_lookup",
        label: "Có tự xem lại bài cũ & tra cứu tài liệu khi thực hành",
        description:
          "Biết tự mở lại tài liệu, tra cứu cách dùng lệnh để hoàn thiện bài (ĐNL 02: 4đ Khá)",
        aiDirective:
          "[ĐNL 02 - Kiến thức học viên tự học]: Giáo viên xác nhận em có ý thức chủ động xem lại tài liệu bài học và tự tra cứu cách dùng lệnh khi làm bài. BẮT BUỘC chấm kien_thuc_tu_hoc mức 4 điểm (Khá), ghi nhận sự chủ động tra cứu này và khuyến khích em thử thêm các bài tập mở rộng; TUYỆT ĐỐI KHÔNG chê 'chưa có ghi nhận đọc tài liệu'.",
      },
      {
        id: "self_classroom_only",
        label: "Chủ yếu học và làm theo nội dung thầy hướng dẫn trên lớp",
        description:
          "Nắm bài trên lớp nhưng hiện chưa tự tìm hiểu mở rộng thêm ngoài giờ (ĐNL 02: 3đ Khá)",
        aiDirective:
          "[ĐNL 02 - Kiến thức học viên tự học]: Giáo viên xác nhận hiện tại em chủ yếu vận dụng những kiến thức thầy hướng dẫn trên lớp, chưa tự tìm hiểu mở rộng nhiều ngoài giờ. Chấm kien_thuc_tu_hoc mức 3 điểm (level 'Khá'), nhận xét nhẹ nhàng và khích lệ em tập thói quen tự tra cứu thêm tài liệu.",
      },
    ],
  };

  // =========================================================================
  // 2. LÀM BÀI TẬP VỀ NHÀ ([ĐNL 08] Thái độ luyện tập về nhà)
  // =========================================================================
  const hasExplicitFullHw =
    /(?:làm\s*(?:đầy\s*)?đủ|hoàn\s*thành\s*(?:đầy\s*)?đủ|làm\s*tốt)\s*(?:btvn|bài\s*tập\s*về\s*nhà)/i.test(
      combinedTodayLower
    ) ||
    Boolean(
      findMatchingPhrase(combinedTodayLower, [
        "chăm chỉ luyện tập thêm ở nhà",
        "xem lại bài giảng ở nhà để củng cố",
      ])
    );

  const hasExplicitPartialHw =
    /(?:còn\s*thiếu\s*(?:một\s*)?vài|chưa\s*đều|đôi\s*lúc\s*quên|làm\s*chưa\s*đủ|thiếu\s*1\s*bài)\s*(?:btvn|bài\s*tập\s*về\s*nhà)/i.test(
      combinedTodayLower
    );

  const hasExplicitMissingHw =
    /(?:chưa\s*làm|không\s*làm|thiếu\s*nhiều|bỏ\s*trống|chưa\s*hoàn\s*thành)\s*(?:btvn|bài\s*tập\s*về\s*nhà)|0\s*\/\s*\d+\s*bài/i.test(
      combinedTodayLower
    ) ||
    Boolean(
      findMatchingPhrase(combinedTodayLower, ["cần hoàn thành bài tập về nhà"])
    );

  const priorMissingHw =
    /(?:chưa\s*làm|chưa\s*hoàn\s*thành|không\s*làm|thiếu|0\s*\/\s*\d+)\s*(?:btvn|bài\s*tập\s*về\s*nhà)|cần\s*hoàn\s*thành\s*bài\s*tập\s*về\s*nhà/i.test(
      priorTextLower
    );
  const priorGoodHw =
    /(?:làm\s*(?:đầy\s*)?đủ|hoàn\s*thành\s*(?:đầy\s*)?đủ)\s*(?:btvn|bài\s*tập\s*về\s*nhà)|chăm\s*chỉ\s*luyện\s*tập\s*thêm\s*ở\s*nhà/i.test(
      priorTextLower
    );

  let hwStatus: ClarificationQuestionStatus = "missing";
  let hwReason: string | null = null;
  let hwRec: string | null = null;

  const todayHwSignalsCount =
    Number(hasExplicitFullHw) +
    Number(hasExplicitPartialHw) +
    Number(hasExplicitMissingHw);

  if (todayHwSignalsCount >= 2) {
    hwStatus = "conflict";
    hwReason =
      "Tham số BTVN đang mâu thuẫn: ghi chú hiện tại vừa có ý hoàn thành bài về nhà vừa có ý thiếu/chưa làm BTVN.";
    hwRec = "hw_partial";
  } else if (hasExplicitFullHw && priorMissingHw) {
    hwStatus = "conflict";
    hwReason =
      "Mâu thuẫn với lịch sử buổi trước: ghi chú hôm nay nêu làm đủ BTVN nhưng các buổi trước từng ghi nhận thiếu BTVN.";
    hwRec = "hw_partial";
  } else if (todayHwSignalsCount === 1) {
    hwStatus = "clear";
  } else if (priorGoodHw && priorMissingHw) {
    hwStatus = "conflict";
    hwReason =
      "Lịch sử các buổi trước ghi nhận trái ngược (có buổi làm đủ, có buổi thiếu BTVN) — thầy chốt tình hình chung cả đợt.";
    hwRec = "hw_partial";
  } else {
    hwStatus = "missing";
    if (priorMissingHw) {
      hwRec = "hw_partial";
      hwReason =
        "Chưa truyền thông tin BTVN ở buổi này (các buổi trước từng ghi nhận em thiếu BTVN).";
    } else if (priorGoodHw) {
      hwRec = "hw_complete";
      hwReason =
        "Chưa truyền thông tin BTVN ở buổi này (các buổi trước ghi nhận em có ôn tập ở nhà).";
    } else {
      hwRec = null;
      hwReason =
        "Chưa truyền thông tin về tình hình làm bài tập về nhà và tự ôn bài của em.";
    }
  }

  const homeworkQuestion: CoreClarificationQuestion = {
    id: "homework_habit",
    icon: "📚",
    skillBadge: "ĐNL 08 · Thái độ luyện tập về nhà",
    question: "Em có làm bài tập về nhà và tự ôn bài đều đặn không?",
    status: hwStatus,
    statusReason: hwReason,
    recommendedOptionId: hwRec,
    customPlaceholder:
      "VD: Làm đủ 4/5 bài, các buổi cuối tập trung làm sản phẩm nên nộp trễ 1 bài...",
    options: [
      {
        id: "hw_complete",
        label: "Làm bài tập về nhà đầy đủ, tự giác ôn luyện đều",
        description:
          "Giữ nề nếp tự học ở nhà tốt giúp nhớ chắc bài (ĐNL 08: 4–5đ Khá/Giỏi)",
        aiDirective:
          "[ĐNL 08 - Thái độ luyện tập về nhà]: Giáo viên xác nhận em hoàn thành bài tập về nhà đầy đủ, tự giác ôn luyện đều đặn. Chấm thai_do_ve_nha mức 4–5 điểm (Khá/Giỏi) và ghi nhận nề nếp tốt này.",
      },
      {
        id: "hw_partial",
        label: "Có làm bài nhưng chưa đều (đôi lúc thiếu bài / cần nhắc)",
        description:
          "Thỉnh thoảng còn quên hoặc làm chưa trọn vẹn BTVN (ĐNL 08: 3đ Khá)",
        aiDirective:
          "[ĐNL 08 - Thái độ luyện tập về nhà]: Giáo viên xác nhận em có làm bài tập về nhà nhưng chưa thật đều đặn, đôi lúc còn thiếu một vài bài hoặc cần nhắc nhở. Chấm thai_do_ve_nha mức 3 điểm (level 'Khá'), nhắc nhẹ nhàng em giữ khung giờ ôn tập cố định hàng tuần và đề xuất phụ huynh đồng hành nhắc lịch nhẹ nhàng trong Thư từ MindX.",
      },
      {
        id: "hw_missing",
        label: "Chưa làm hoặc thiếu nhiều bài tập về nhà",
        description:
          "Cần chấn chỉnh thói quen tự luyện tập tại nhà (ĐNL 08: bắt buộc 1–2đ TB + đề xuất PH hỗ trợ)",
        aiDirective:
          "[ĐNL 08 - Thái độ luyện tập về nhà]: Giáo viên xác nhận em CHƯA hoàn thành bài tập về nhà (thiếu nhiều bài / chưa tự luyện ở nhà). BẮT BUỘC chấm thai_do_ve_nha mức 1 hoặc 2 điểm (level 'TB', TUYỆT ĐỐI KHÔNG cho 3–5 điểm), giải thích nhẹ nhàng tác động sư phạm và đề xuất phụ huynh hỗ trợ khung giờ cố định mỗi tuần theo đúng HOMEWORK_PEDAGOGY_RULE.",
      },
    ],
  };

  // =========================================================================
  // 3. PHÁT BIỂU, HỎI BÀI & GIAO TIẾP ([ĐNL 03] Kỹ năng giao tiếp, hợp tác)
  // =========================================================================
  const strongPosCommMatch = findMatchingPhrase(combinedTodayLower, [
    "thuyết trình tự tin, lưu loát",
    "phong thái đĩnh đạc, tự nhiên",
    "diễn đạt mạch lạc, truyền cảm",
    "tương tác tốt với người nghe",
    "trả lời tốt câu hỏi phản biện",
    "lập luận tự tin, chặt chẽ",
    "phản xạ nhanh, trả lời trúng ý",
    "chủ động hỏi giáo viên khi gặp phần chưa rõ",
    "biết chủ động đặt câu hỏi đúng trọng tâm",
    "tích cực phát biểu",
    "hay phát biểu",
    "chủ động phát biểu",
    "chủ động hỏi bài",
  ]);
  const modPosCommMatch = findMatchingPhrase(combinedTodayLower, [
    "thuyết trình khá tự tin",
    "phong thái tương đối tự nhiên",
    "nói to, rõ ràng, rành mạch",
    "nói to, đủ nghe, rõ ràng",
    "diễn đạt tương đối trôi chảy",
    "có tương tác với khán giả",
    "trả lời khá các câu hỏi phản biện",
    "trả lời được câu hỏi gợi ý của thầy",
    "lắng nghe và tiếp thu góp ý tốt",
    "tiếp thu tốt các ý kiến đóng góp",
    "biết lắng nghe gợi ý",
    "chủ động nhờ giáo viên hỗ trợ",
    "hợp tác tốt, tuân thủ đúng hướng dẫn",
  ]);
  const negCommMatch = findMatchingPhrase(combinedTodayLower, [
    "còn hồi hộp, cần tự tin hơn",
    "cần nói to, rõ ràng hơn",
    "còn lúng túng khi trả lời câu hỏi khó",
    "cần tự tin hơn khi bảo vệ quan điểm",
    "còn nhìn vào slide nhiều khi nói",
    "cần tập luyện thuyết trình thêm",
    "cần rèn luyện thêm kỹ năng phản biện",
    "mạnh dạn hỏi khi chưa hiểu",
    "ít phát biểu",
    "chưa chủ động hỏi",
    "trầm tính",
    "rụt rè",
    "ngại hỏi",
    "ít nói",
  ]);

  let commStatus: ClarificationQuestionStatus = "missing";
  let commReason: string | null = null;
  let commRec: string | null = null;

  if (strongPosCommMatch && negCommMatch) {
    commStatus = "conflict";
    commReason = `Tham số giao tiếp đang mâu thuẫn giữa "${strongPosCommMatch}" và "${negCommMatch}".`;
    commRec = "comm_receptive";
  } else if (strongPosCommMatch || modPosCommMatch || negCommMatch) {
    commStatus = "clear";
  } else {
    commStatus = "missing";
    const priorActiveComm = Boolean(
      findMatchingPhrase(priorTextLower, [
        "tích cực phát biểu",
        "chủ động hỏi",
        "đặt câu hỏi đúng trọng tâm",
        "trình bày tự tin",
      ])
    );
    const priorShyComm = Boolean(
      findMatchingPhrase(priorTextLower, [
        "mạnh dạn hỏi khi chưa hiểu",
        "cần tự tin hơn khi đặt câu hỏi",
        "rụt rè",
        "ít phát biểu",
      ])
    );
    if (priorActiveComm && !priorShyComm) {
      commRec = "comm_proactive";
      commReason =
        "Chưa truyền tham số phát biểu/giao tiếp ở buổi này (lịch sử buổi trước ghi nhận em hay chủ động hỏi bài).";
    } else if (priorShyComm && !priorActiveComm) {
      commRec = "comm_shy";
      commReason =
        "Chưa truyền tham số phát biểu/giao tiếp ở buổi này (lịch sử buổi trước ghi nhận em còn rụt rè khi hỏi bài).";
    } else {
      commRec = null;
      commReason =
        "Chưa truyền thông tin về mức độ phát biểu, hỏi bài và trao đổi của em trên lớp.";
    }
  }

  const communicationQuestion: CoreClarificationQuestion = {
    id: "communication",
    icon: "💬",
    skillBadge: "ĐNL 03 · Kỹ năng giao tiếp, hợp tác",
    question: isFinalPresentation
      ? "Trên lớp em có hay phát biểu, hỏi bài và khi thuyết trình em trao đổi thế nào?"
      : "Trên lớp em có hay phát biểu, chủ động hỏi bài và tương tác với thầy/bạn không?",
    status: commStatus,
    statusReason: commReason,
    recommendedOptionId: commRec,
    customPlaceholder:
      "VD: Trên lớp ít tự giơ tay nhưng khi thầy hỏi thì trả lời rõ ý, hợp tác nhóm ngoan...",
    options: [
      {
        id: "comm_proactive",
        label: "Hay phát biểu, chủ động hỏi bài và trình bày tự tin",
        description:
          "Tương tác sôi nổi với thầy/bạn, diễn đạt rõ ràng (ĐNL 03: 4–5đ Khá/Giỏi)",
        aiDirective:
          "[ĐNL 03 - Kỹ năng giao tiếp, hợp tác]: Giáo viên xác nhận em giao tiếp cởi mở, tích cực phát biểu/chủ động hỏi bài khi học và trình bày ý tưởng rõ ràng, tự tin. Chấm ky_nang_giao_tiep mức 4–5 điểm (Khá/Giỏi).",
      },
      {
        id: "comm_receptive",
        label: "Lắng nghe tốt, trả lời rõ khi thầy hỏi nhưng ít tự phát biểu",
        description:
          "Hợp tác ngoan, hiểu và phản hồi đúng ý khi được hỏi (ĐNL 03: 3–4đ Khá)",
        aiDirective:
          "[ĐNL 03 - Kỹ năng giao tiếp, hợp tác]: Giáo viên xác nhận em lắng nghe hướng dẫn tốt, hợp tác ngoan và trả lời đúng trọng tâm khi thầy hỏi, dù chưa thường xuyên tự giơ tay phát biểu. Chấm ky_nang_giao_tiep mức 3–4 điểm (Khá), khuyến khích em mạnh dạn chia sẻ ý tưởng nhiều hơn.",
      },
      {
        id: "comm_shy",
        label: "Khá trầm tính / rụt rè, gặp khó thường ngồi im tự xoay xở",
        description:
          "Cần động viên mạnh dạn hỏi thầy sớm hơn và nói to, tự tin hơn (ĐNL 03: 3đ Khá)",
        aiDirective:
          "[ĐNL 03 - Kỹ năng giao tiếp, hợp tác]: Giáo viên xác nhận em khá trầm tính và còn rụt rè, khi gặp bài khó thường ngồi im tự xoay xở lâu thay vì hỏi thầy ngay. Chấm ky_nang_giao_tiep mức 3 điểm (Khá), động viên nhẹ nhàng để em tự tin đặt câu hỏi và trao đổi nhiều hơn.",
      },
    ],
  };

  // =========================================================================
  // 4. TỰ SUY NGHĨ & GỠ LỖI KHI GẶP KHÓ ([ĐNL 05] Giải quyết vấn đề & [ĐNL 07] Tư duy)
  // =========================================================================
  const strongPosPsMatch = findMatchingPhrase(combinedTodayLower, [
    "chủ động phát hiện và tự sửa lỗi",
    "tự tin khắc phục khi gặp lỗi nhỏ",
    "xử lý tốt tình huống khi demo",
    "bình tĩnh, chủ động tìm hướng giải quyết",
    "giải thích thuật toán mạch lạc",
    "hiểu sâu luồng hoạt động của app",
    "tư duy logic tốt, giải bài có phương pháp",
    "tự giải quyết được các câu hỏi thử thách",
    "cấu trúc chương trình mạch lạc, thuật toán hợp lý",
    "vận dụng linh hoạt kiến thức đã học để tự giải quyết bài toán mới",
    "kiên trì xử lý bài khó, không bỏ cuộc",
    "biết phân tích yêu cầu đề bài và chia nhỏ bài toán",
    "tự tìm ra và sửa được lỗi",
    "debug lỗi nhanh",
  ]);
  const modPosPsMatch = findMatchingPhrase(combinedTodayLower, [
    "tự xử lý được các lỗi nhỏ",
    "chủ động đọc thông báo lỗi và tự sửa được các lỗi nhỏ",
    "demo gặp lỗi nhỏ nhưng tự sửa được",
    "biết chia nhỏ bài toán",
    "hiểu được cấu trúc bài làm",
    "giải thích khá rõ các khối lệnh",
    "biết tự kiểm tra lại các chức năng chính",
    "biết tự chạy thử bài làm",
    "tự xử lý tốt các câu cơ bản nhưng cần thêm gợi ý ở phần nâng cao",
    "tư duy giải bài có trình tự",
  ]);
  const negPsMatch = findMatchingPhrase(combinedTodayLower, [
    "còn bị động khi gặp lỗi",
    "phụ thuộc nhiều vào sự hỗ trợ",
    "phụ thuộc nhiều vào gợi ý của thầy",
    "phụ thuộc bài mẫu",
    "còn phụ thuộc nhiều vào bài mẫu",
    "cần thầy gợi ý mới tiếp tục",
    "dễ bỏ cuộc khi gặp bài lạ",
    "dễ nản khi gặp thông báo lỗi",
    "dễ mất bình tĩnh hoặc nản chí khi gặp thông báo lỗi",
    "còn lúng túng khi gặp lỗi chạy chương trình",
    "còn lúng túng khi thao tác demo",
    "còn lúng túng khi đề bài đổi dữ liệu",
    "khó khăn khi đề bài thay đổi biến số",
    "tư duy logic còn hạn chế",
    "cần chủ động đưa ra hướng giải quyết",
    "cần hiểu sâu hơn về luồng code",
  ]);

  let psStatus: ClarificationQuestionStatus = "missing";
  let psReason: string | null = null;
  let psRec: string | null = null;

  if (strongPosPsMatch && negPsMatch) {
    psStatus = "conflict";
    psReason = `Tham số xử lý lỗi & tư duy đang mâu thuẫn giữa "${strongPosPsMatch}" và "${negPsMatch}".`;
    psRec = "ps_guided";
  } else if (strongPosPsMatch && academicLevel === "can_co_gang") {
    psStatus = "conflict";
    psReason = `Tham số đang mâu thuẫn giữa xếp loại học lực (Cần cố gắng) và quan sát "${strongPosPsMatch}".`;
    psRec = "ps_guided";
  } else if (
    negPsMatch &&
    !strongPosPsMatch &&
    !modPosPsMatch &&
    academicLevel === "gioi"
  ) {
    psStatus = "conflict";
    psReason = `Tham số đang mâu thuẫn giữa xếp loại học lực (Giỏi) và quan sát "${negPsMatch}".`;
    psRec = "ps_guided";
  } else if (strongPosPsMatch || modPosPsMatch || negPsMatch) {
    psStatus = "clear";
  } else {
    psStatus = "missing";
    psReason =
      "Chưa truyền thông tin về cách em tự suy nghĩ, chia bước và xử lý khi gặp lỗi.";
    if (academicLevel === "gioi") psRec = "ps_autonomous";
    else if (academicLevel === "kha") psRec = "ps_guided";
    else if (academicLevel === "can_co_gang") psRec = "ps_needs_support";
    else psRec = null;
  }

  const problemSolvingQuestion: CoreClarificationQuestion = {
    id: "problem_solving",
    icon: "🛠️",
    skillBadge: "ĐNL 05 · Giải quyết vấn đề & ĐNL 07 · Tư duy",
    question:
      "Khi gặp lỗi (bug) hoặc yêu cầu khó, kỹ năng tự suy nghĩ và gỡ lỗi của em thế nào?",
    status: psStatus,
    statusReason: psReason,
    recommendedOptionId: psRec,
    customPlaceholder:
      "VD: Tự sửa được các lỗi cơ bản, phần logic phức tạp thì cần thầy gợi ý hướng đi...",
    options: [
      {
        id: "ps_autonomous",
        label: "Bình tĩnh tự đọc lỗi, tự dò sửa và chia bước logic rõ ràng",
        description:
          "Độc lập xử lý tốt lỗi phát sinh và sắp xếp luồng bài mạch lạc (ĐNL 05 & 07: 4–5đ)",
        aiDirective:
          "[ĐNL 05 - Kỹ năng giải quyết vấn đề & ĐNL 07 - Tư duy máy tính]: Giáo viên xác nhận em bình tĩnh tự đọc thông báo lỗi, chủ động dò tìm nguyên nhân để tự sửa (debug) và biết chia bài toán thành các bước logic mạch lạc. Chấm mức 4–5 điểm (Khá/Giỏi).",
      },
      {
        id: "ps_guided",
        label: "Tự sửa được lỗi cơ bản; bài khó cần thầy gợi ý hướng tiếp cận",
        description:
          "Có tự thử trước, khi được gợi ý điểm mấu chốt thì tự làm tiếp được (ĐNL 05 & 07: 3–4đ)",
        aiDirective:
          "[ĐNL 05 - Kỹ năng giải quyết vấn đề & ĐNL 07 - Tư duy máy tính]: Giáo viên xác nhận em tự xử lý được các lỗi quen thuộc, còn khi gặp lỗi phức tạp hoặc bài lạ thì cần thầy gợi ý hướng đi rồi em tự hoàn thiện tiếp. Chấm mức 3–4 điểm (Khá), khuyên em rèn thói quen chạy thử từng phần nhỏ.",
      },
      {
        id: "ps_needs_support",
        label: "Còn lúng túng khi gặp lỗi, cần thầy hướng dẫn sát từng bước",
        description:
          "Dễ khựng lại khi chương trình báo lỗi, cần rèn kỹ năng tự kiểm tra từng đoạn (ĐNL 05 & 07: 2–3đ)",
        aiDirective:
          "[ĐNL 05 - Kỹ năng giải quyết vấn đề & ĐNL 07 - Tư duy máy tính]: Giáo viên xác nhận khi gặp lỗi phát sinh hoặc đề bài dài em vẫn còn lúng túng, phụ thuộc khá nhiều vào sự hướng dẫn từng bước của thầy. Chấm mức 2–3 điểm (TB/Khá) và góp ý nhẹ nhàng cách chia nhỏ bài, kiểm tra từng đoạn ngắn.",
      },
    ],
  };

  // =========================================================================
  // 5. NẮM BÀI TRÊN LỚP & THAO TÁC MÁY TÍNH ([ĐNL 01] & [ĐNL 04])
  // =========================================================================
  const strongPosCompMatch = findMatchingPhrase(combinedTodayLower, [
    "thao tác máy tính và soạn thảo code thành thạo",
    "thao tác máy tính và phần mềm lập trình nhanh, thành thạo",
    "thao tác máy tính thành thạo",
    "trình bày code ngăn nắp, đặt tên biến rõ ràng",
    "trình bày code gọn gàng, rõ ràng, dễ đọc",
    "thao tác demo nhanh nhẹn, tự tin",
    "demo mượt mà, ổn định",
    "làm chủ tốt các tính năng demo",
    "code sạch sẽ, tổ chức logic",
    "nắm rất chắc kiến thức và code",
    "nắm chắc kiến thức trọng tâm và cú pháp",
    "nhớ chắc cú pháp và quy trình xử lý",
    "lưu bài cẩn thận, đặt tên tệp và nộp đúng định dạng",
  ]);
  const modPosCompMatch = findMatchingPhrase(combinedTodayLower, [
    "thao tác trên phần mềm lập trình tương đối nhanh",
    "thao tác demo khá thành thạo",
    "demo tương đối ổn định",
    "chạy được đầy đủ tính năng chính",
    "code tổ chức khá khoa học",
    "nắm chắc kiến thức cốt lõi",
    "nắm chắc các kiến thức cốt lõi",
    "hiểu và áp dụng đúng các cú pháp đã học",
    "làm tốt phần lý thuyết trắc nghiệm",
    "làm tốt phần thực hành",
    "có cố gắng làm bài và hoàn thành được các câu cơ bản",
    "nhớ được các cú pháp cơ bản",
  ]);
  const negCompMatch = findMatchingPhrase(combinedTodayLower, [
    "thao tác gõ code và dùng chuột còn lúng túng",
    "thao tác máy tính còn chậm",
    "thao tác gõ lệnh hoặc dùng phần mềm còn chậm",
    "tốc độ làm bài còn chậm",
    "tốc độ làm bài còn hơi chậm",
    "chưa nắm chắc một số câu lệnh",
    "chưa nắm chắc các kiến thức cơ bản",
    "còn nhầm lẫn nhiều cú pháp",
    "còn hổng kiến thức nền tảng",
    "quên lưu bài hoặc nộp nhầm/thiếu tệp",
    "hay gặp lỗi đường dẫn hoặc tên tệp",
  ]);

  const practiceScorePct = extractPracticeScorePercent(summaryRaw);
  const hasGradingResultInSummary =
    practiceScorePct !== null ||
    /(?:trắc\s*nghiệm|thực\s*hành)\s*:/i.test(summaryRaw);

  let compStatus: ClarificationQuestionStatus = "missing";
  let compReason: string | null = null;
  let compRec: string | null = null;

  if (strongPosCompMatch && negCompMatch) {
    compStatus = "conflict";
    compReason = `Tham số nắm bài & thao tác máy đang mâu thuẫn giữa "${strongPosCompMatch}" và "${negCompMatch}".`;
    compRec = "comp_solid";
  } else if (
    strongPosCompMatch &&
    practiceScorePct !== null &&
    practiceScorePct < 50
  ) {
    compStatus = "conflict";
    compReason = `Mâu thuẫn giữa quan sát "${strongPosCompMatch}" và điểm thực hành thấp (${practiceScorePct}/100).`;
    compRec = "comp_solid";
  } else if (
    negCompMatch &&
    !strongPosCompMatch &&
    practiceScorePct !== null &&
    practiceScorePct >= 85
  ) {
    compStatus = "conflict";
    compReason = `Mâu thuẫn giữa quan sát "${negCompMatch}" và kết quả thực hành cao (${practiceScorePct}/100).`;
    compRec = "comp_solid";
  } else if (
    strongPosCompMatch ||
    modPosCompMatch ||
    negCompMatch ||
    hasGradingResultInSummary
  ) {
    compStatus = "clear";
  } else {
    compStatus = "missing";
    compReason =
      "Chưa truyền thông tin về mức độ nắm kiến thức trên lớp và kỹ năng thao tác máy tính.";
    if (academicLevel === "gioi") compRec = "comp_fluent";
    else if (academicLevel === "kha") compRec = "comp_solid";
    else if (academicLevel === "can_co_gang") compRec = "comp_slow";
    else compRec = null;
  }

  const computerAndCodeQuestion: CoreClarificationQuestion = {
    id: "computer_and_code",
    icon: "💻",
    skillBadge: "ĐNL 01 · Kiến thức lớp & ĐNL 04 · Máy tính",
    question:
      "Mức độ nắm bài trên lớp và kỹ năng thao tác máy tính của em thế nào?",
    status: compStatus,
    statusReason: compReason,
    recommendedOptionId: compRec,
    customPlaceholder:
      "VD: Hiểu bài trên lớp khá nhanh, thao tác phần mềm ổn nhưng đôi lúc đặt tên tệp chưa gọn...",
    options: [
      {
        id: "comp_fluent",
        label: "Nắm chắc bài trên lớp, thao tác máy nhanh và quản lý tệp gọn gàng",
        description:
          "Vận dụng chuẩn kiến thức đã học, sử dụng công cụ lập trình thành thạo (ĐNL 01 & 04: 4–5đ)",
        aiDirective:
          "[ĐNL 01 - Kiến thức học tại lớp & ĐNL 04 - Kỹ năng sử dụng máy tính]: Giáo viên xác nhận em nắm chắc kiến thức trên lớp, vận dụng đúng vào bài làm, thao tác phần mềm nhanh gọn và quản lý tệp/mã nguồn ngăn nắp. Chấm mức 4–5 điểm (Khá/Giỏi).",
      },
      {
        id: "comp_solid",
        label: "Nắm được kiến thức trọng tâm, thao tác khá quen tay nhưng cần rà soát kỹ hơn",
        description:
          "Làm được yêu cầu chính, đôi lúc còn sơ suất nhỏ về cú pháp hoặc tên tệp (ĐNL 01 & 04: 3–4đ)",
        aiDirective:
          "[ĐNL 01 - Kiến thức học tại lớp & ĐNL 04 - Kỹ năng sử dụng máy tính]: Giáo viên xác nhận em nắm được kiến thức cốt lõi trên lớp và thao tác máy tính khá quen tay, nhưng cần rèn thêm thói quen rà soát mã nguồn và kiểm tra tên tệp/đường dẫn cẩn thận trước khi nộp. Chấm mức 3–4 điểm (Khá).",
      },
      {
        id: "comp_slow",
        label: "Đôi lúc quên bài cũ, thao tác gõ lệnh và quản lý tệp còn chậm",
        description:
          "Cần ôn lại kiến thức nền tảng và luyện thao tác máy thường xuyên hơn (ĐNL 01 & 04: 2–3đ)",
        aiDirective:
          "[ĐNL 01 - Kiến thức học tại lớp & ĐNL 04 - Kỹ năng sử dụng máy tính]: Giáo viên xác nhận em đôi lúc còn quên kiến thức cũ và thao tác gõ lệnh, quản lý tệp trên máy tính còn chậm. Chấm mức 2–3 điểm (TB/Khá) và khuyên em luyện thực hành đều hơn.",
      },
    ],
  };

  // =========================================================================
  // 6. TƯ DUY SÁNG TẠO ([ĐNL 06] Tư duy sáng tạo)
  // =========================================================================
  const posCreaMatch = findMatchingPhrase(combinedTodayLower, [
    "ý tưởng sáng tạo, độc đáo",
    "đề tài mới mẻ, có tính ứng dụng",
    "có ý thức sáng tạo thêm tính năng",
    "giao diện đẹp mắt, thẩm mỹ cao",
    "slide trực quan, đẹp mắt",
    "tính năng phong phú, hoàn thiện tốt",
    "tính sáng tạo cao",
    "sáng tạo, chủ động thử cách làm mới",
    "có ý tưởng độc đáo",
    "không rập khuôn",
  ]);
  const modCreaMatch = findMatchingPhrase(combinedTodayLower, [
    "ý tưởng phù hợp, thực tế",
    "giao diện khá đẹp mắt, dễ nhìn",
    "slide chuẩn bị khá chỉn chu",
    "sản phẩm bám sát yêu cầu đề tài",
  ]);
  const negCreaMatch = findMatchingPhrase(combinedTodayLower, [
    "rập khuôn",
    "sao chép y nguyên",
    "chỉ làm theo mẫu",
    "chưa có ý tưởng riêng",
    "thiếu sáng tạo",
    "nên mạnh dạn thử ý tưởng mới thay vì làm theo mẫu",
    "cần phát huy sự sáng tạo",
  ]);

  let creaStatus: ClarificationQuestionStatus = "missing";
  let creaReason: string | null = null;
  let creaRec: string | null = null;

  if (posCreaMatch && negCreaMatch) {
    creaStatus = "conflict";
    creaReason = `Tham số sáng tạo đang mâu thuẫn giữa "${posCreaMatch}" và "${negCreaMatch}".`;
    creaRec = "crea_good";
  } else if (posCreaMatch || modCreaMatch || negCreaMatch) {
    creaStatus = "clear";
  } else {
    creaStatus = "missing";
    if (
      isWebSlideProject ||
      /website.*thuyết\s*trình|trang\s*web.*thuyết\s*trình/i.test(summaryRaw)
    ) {
      creaRec = "crea_high";
      creaReason =
        "Chưa truyền tham số trực tiếp về độ sáng tạo — phát hiện em tự dựng trang web trình bày, gợi ý mức sáng tạo tốt.";
    } else {
      creaRec = null;
      creaReason =
        "Chưa truyền thông tin về mức độ sáng tạo trong ý tưởng và cách trình bày bài làm.";
    }
  }

  const creativityQuestion: CoreClarificationQuestion = {
    id: "creativity",
    icon: "🎨",
    skillBadge: "ĐNL 06 · Tư duy sáng tạo",
    question: isFinalPresentation
      ? "Mức độ sáng tạo trong ý tưởng, tính năng và cách trình bày sản phẩm của em thế nào?"
      : "Mức độ sáng tạo trong cách trình bày bài làm và biến tấu ý tưởng của em thế nào?",
    status: creaStatus,
    statusReason: creaReason,
    recommendedOptionId: creaRec,
    customPlaceholder:
      "VD: Biết tự chọn chủ đề gần gũi và trình bày trực quan, dễ nhìn...",
    options: [
      {
        id: "crea_high",
        label: "Có ý tưởng riêng mới mẻ, chủ động biến tấu cách trình bày / tính năng",
        description:
          "Thể hiện dấu ấn cá nhân rõ nét, trình bày sinh động (ĐNL 06: 4–5đ Khá/Giỏi)",
        aiDirective:
          "[ĐNL 06 - Tư duy sáng tạo]: Giáo viên xác nhận em có ý tưởng mới mẻ, biết chủ động biến tấu tính năng và cách trình bày bài làm/sản phẩm mang dấu ấn riêng. Chấm tu_duy_sang_tao mức 4–5 điểm (Khá/Giỏi).",
      },
      {
        id: "crea_good",
        label: "Trình bày chỉn chu, hợp lý và có điểm nhấn vừa sức",
        description:
          "Bố cục gọn gàng, ý tưởng phù hợp với yêu cầu khóa học (ĐNL 06: 4đ Khá)",
        aiDirective:
          "[ĐNL 06 - Tư duy sáng tạo]: Giáo viên xác nhận em có ý tưởng phù hợp, thực tế và trình bày bài làm/sản phẩm gọn gàng, dễ theo dõi. Chấm tu_duy_sang_tao mức 4 điểm (Khá) và gợi ý em thử thêm các chi tiết cá nhân hóa mới.",
      },
      {
        id: "crea_basic",
        label: "Chủ yếu làm đúng theo khung bài mẫu, chưa có nhiều biến tấu mới",
        description:
          "Đảm bảo yêu cầu chuẩn nhưng còn an toàn, cần mạnh dạn thử ý tưởng riêng (ĐNL 06: 3đ Khá)",
        aiDirective:
          "[ĐNL 06 - Tư duy sáng tạo]: Giáo viên xác nhận hiện tại em chủ yếu làm đúng theo khung hướng dẫn/bài mẫu chuẩn trên lớp, chưa có nhiều biến tấu riêng. Chấm tu_duy_sang_tao mức 3 điểm (Khá), nhận xét chân thực và khích lệ em mạnh dạn thử nghiệm ý tưởng cá nhân.",
      },
    ],
  };

  // =========================================================================
  // 7. SỰ TẬP TRUNG & THÁI ĐỘ TRÊN LỚP ([ĐNL 09] Thái độ học tập trên lớp)
  // =========================================================================
  const posAttMatch = findMatchingPhrase(combinedTodayLower, [
    "làm bài tập trung cao độ",
    "thái độ làm bài nghiêm túc, tập trung tốt",
    "làm bài nghiêm túc, tập trung",
    "tác phong nghiêm túc, chỉn chu",
    "tự tin làm bài, không cần giáo viên nhắc nhở",
    "có tinh thần học hỏi, cầu tiến",
    "tập trung nghe giảng",
  ]);
  const modAttMatch = findMatchingPhrase(combinedTodayLower, [
    "có nỗ lực ngồi làm bài và hợp tác",
    "tác phong làm bài có tiến bộ",
  ]);
  const negAttMatch = findMatchingPhrase(combinedTodayLower, [
    "đôi lúc còn mất tập trung",
    "thường xuyên xao nhãng, thiếu tập trung",
    "cần nhắc nhở tập trung trong lúc làm bài",
    "còn xao nhãng, mở trang khác hoặc làm việc riêng",
    "cần rèn luyện thêm tính tự giác và kỷ luật",
    "cần tập trung hơn trong giờ học",
    "mất tập trung",
    "xao nhãng",
    "nói chuyện riêng",
    "làm việc riêng",
  ]);

  const unexcusedAbsences = priorReviews.filter((r) =>
    Boolean(r.is_absent && !r.is_makeup_done)
  ).length;
  const priorDistract =
    /mất\s*tập\s*trung|xao\s*nhãng|nói\s*chuyện\s*riêng|làm\s*việc\s*riêng/i.test(
      priorTextLower
    );

  let attStatus: ClarificationQuestionStatus = "missing";
  let attReason: string | null = null;
  let attRec: string | null = null;

  if (posAttMatch && negAttMatch) {
    attStatus = "conflict";
    attReason = `Tham số thái độ học tập đang mâu thuẫn giữa "${posAttMatch}" và "${negAttMatch}".`;
    attRec = "att_occasional_distract";
  } else if (posAttMatch || modAttMatch || negAttMatch) {
    attStatus = "clear";
  } else {
    attStatus = "missing";
    if (priorDistract) {
      attRec = "att_occasional_distract";
      attReason =
        "Chưa truyền tham số thái độ buổi này (lịch sử buổi trước từng ghi nhận đôi lúc cần nhắc tập trung).";
    } else if (priorReviews.length > 0 && unexcusedAbsences === 0) {
      attRec = "att_focused";
      attReason =
        "Chưa truyền tham số thái độ ngồi học buổi này (chuyên cần các buổi trước đầy đủ, gợi ý mức nghiêm túc).";
    } else {
      attRec = null;
      attReason =
        "Chưa truyền thông tin về thái độ ngồi học và mức độ tập trung trên lớp.";
    }
  }

  const classAttitudeQuestion: CoreClarificationQuestion = {
    id: "class_attitude",
    icon: "🌟",
    skillBadge: "ĐNL 09 · Thái độ học tập trên lớp",
    question: "Thái độ ngồi học và mức độ tập trung trên lớp của em thế nào?",
    status: attStatus,
    statusReason: attReason,
    recommendedOptionId: attRec,
    customPlaceholder:
      "VD: Ngoan và lễ phép, đầu giờ tập trung tốt nhưng cuối buổi đôi khi hơi mệt...",
    options: [
      {
        id: "att_focused",
        label: "Nghiêm túc, tập trung nghe giảng và theo sát tiến độ lớp",
        description:
          "Giữ nề nếp học tập ổn định trong giờ học (kết hợp thống kê chuyên cần cho ĐNL 09)",
        aiDirective:
          "[ĐNL 09 - Thái độ học tập trên lớp]: Giáo viên xác nhận trong giờ học em giữ thái độ nghiêm túc, tập trung nghe giảng và làm bài tích cực (kết hợp cùng dữ liệu thống kê chuyên cần của lịch sử buổi học để chấm điểm chính xác).",
      },
      {
        id: "att_occasional_distract",
        label: "Nhìn chung ngoan, đôi lúc còn phân tâm nhẹ cần thầy nhắc",
        description:
          "Khi được nhắc nhở thì quay lại bài ngay (ĐNL 09: nhận xét cân bằng, khích lệ giữ tập trung)",
        aiDirective:
          "[ĐNL 09 - Thái độ học tập trên lớp]: Giáo viên xác nhận trên lớp em ngoan và hợp tác, tuy đôi lúc trong giờ vẫn hơi phân tâm nhẹ nhưng khi thầy nhắc thì quay lại tập trung làm bài ngay. Nhắc nhẹ nhàng để em giữ sự tập trung đều suốt cả buổi.",
      },
      {
        id: "att_distracted",
        label: "Còn dễ xao nhãng trong giờ học, cần thầy đôn đốc thường xuyên",
        description:
          "Cần rèn sự tập trung để không bỏ lỡ bước hướng dẫn quan trọng (ĐNL 09: 2–3đ TB/Khá)",
        aiDirective:
          "[ĐNL 09 - Thái độ học tập trên lớp]: Giáo viên xác nhận trong giờ học em còn dễ xao nhãng, cần thầy đôn đốc thường xuyên mới giữ được nhịp làm bài. Chấm thai_do_tai_lop mức 2–3 điểm (TB/Khá) và khuyên em rèn sự tập trung khi thầy giảng mẫu.",
      },
    ],
  };

  const allQuestions: CoreClarificationQuestion[] = [
    selfLearningQuestion,
    homeworkQuestion,
    communicationQuestion,
    problemSolvingQuestion,
    computerAndCodeQuestion,
    creativityQuestion,
    classAttitudeQuestion,
  ];

  return [
    ...allQuestions.filter((q) => q.status === "conflict"),
    ...allQuestions.filter((q) => q.status === "missing"),
    ...allQuestions.filter((q) => q.status === "clear"),
  ];
}

/**
 * Khởi tạo map câu trả lời ban đầu CHỈ cho các câu đang active (`conflict` / `missing`):
 * - Giữ nguyên câu trả lời giáo viên đã chọn trước đó cho câu active đó.
 * - Nếu chưa chọn mà có `recommendedOptionId` từ tín hiệu gián tiếp (web slide, lịch sử...),
 *   điền sẵn phương án đề xuất để giáo viên duyệt 1 chạm (hoặc bấm lại để bỏ chọn).
 */
export function buildInitialClarificationAnswers(
  activeQuestions: CoreClarificationQuestion[],
  savedState: StudentClarificationState | null
): Record<string, ClarificationAnswerEntry> {
  const savedAnswers = savedState?.answers ?? {};
  const answers: Record<string, ClarificationAnswerEntry> = {};

  for (const q of activeQuestions) {
    if (q.status === "clear") continue;
    if (savedAnswers[q.id]) {
      answers[q.id] = savedAnswers[q.id];
    } else if (q.recommendedOptionId) {
      answers[q.id] = { optionId: q.recommendedOptionId };
    }
  }

  return answers;
}

/** Đọc trạng thái câu hỏi làm rõ đã lưu trong `localStorage` của học viên. */
export function readClarificationStateFromStorage(
  sessionId: string,
  studentId: string,
  storage?: Pick<Storage, "getItem"> | null
): StudentClarificationState | null {
  const targetStorage =
    storage ?? (typeof window !== "undefined" ? window.localStorage : null);
  if (!targetStorage) return null;

  try {
    const raw = targetStorage.getItem(
      clarificationsStorageKey(sessionId, studentId)
    );
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    const rec = parsed as Record<string, unknown>;
    const rawAnswers = rec.answers;
    const answers: Record<string, ClarificationAnswerEntry> = {};
    if (
      rawAnswers &&
      typeof rawAnswers === "object" &&
      !Array.isArray(rawAnswers)
    ) {
      for (const [k, v] of Object.entries(
        rawAnswers as Record<string, unknown>
      )) {
        // Bỏ qua các câu hỏi AI đào sâu cũ (`ai_*`) từ phiên bản trước nếu còn lưu trong trình duyệt
        if (!k || k.startsWith("ai_") || !v || typeof v !== "object" || Array.isArray(v)) {
          continue;
        }
        const entry = v as Record<string, unknown>;
        const optionId =
          typeof entry.optionId === "string" ? entry.optionId.trim() : "";
        const customText =
          typeof entry.customText === "string"
            ? entry.customText.trim().slice(0, 500)
            : undefined;
        if (optionId) {
          answers[k] = {
            optionId,
            ...(customText ? { customText } : {}),
          };
        }
      }
    }

    return { answers };
  } catch {
    return null;
  }
}

/** Ghi trạng thái câu trả lời làm rõ xuống `localStorage`. */
export function writeClarificationStateToStorage(
  sessionId: string,
  studentId: string,
  state: StudentClarificationState
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      clarificationsStorageKey(sessionId, studentId),
      JSON.stringify({ answers: state.answers })
    );
  } catch {}
}

/**
 * Chuyển các lựa chọn làm rõ của giáo viên (trên các mục `conflict` / `missing`)
 * thành danh sách chỉ dẫn sư phạm gửi sang `ai-service` (`/generate-final-presentation-review`).
 * Các mục hiện đã `"clear"` (giáo viên vừa bổ sung đủ chip/ghi chú không mâu thuẫn) sẽ không
 * bị ghi đè bởi câu trả lời cũ.
 */
export function formatClarificationsForAi(params: {
  coreQuestions: CoreClarificationQuestion[];
  answers: Record<string, ClarificationAnswerEntry>;
}): string[] {
  const { coreQuestions, answers } = params;
  const directives: string[] = [];

  for (const q of coreQuestions) {
    if (q.status === "clear") continue;
    const ans = answers[q.id];
    if (!ans?.optionId) continue;

    if (ans.optionId === CUSTOM_CLARIFICATION_OPTION_ID) {
      const text = (ans.customText ?? "").trim();
      if (text) {
        directives.push(
          `[${q.skillBadge}] — Câu hỏi "${q.question}": Giáo viên xác nhận trực tiếp: "${text}". BẮT BUỘC phản ánh đúng chi tiết thực tế này vào nhận xét và điểm tiêu chí ĐNL tương ứng.`
        );
      }
      continue;
    }

    const chosen = q.options.find((o) => o.id === ans.optionId);
    if (chosen) {
      directives.push(chosen.aiDirective);
    }
  }

  return directives;
}

// ===========================================================================
// AI viết lại LỜI câu hỏi cho sát từng học viên (yêu cầu user 2026-12-28).
// Câu nào được hỏi, đáp án và mức điểm vẫn do luật cố định ở trên quyết định;
// AI chỉ đổi `question` + `statusReason` để hiển thị. `formatClarificationsForAi`
// vẫn dùng câu hỏi gốc, nên đáp án gửi đi không phụ thuộc vào bản viết lại.
// ===========================================================================

export interface PersonalizedClarificationText {
  id: string;
  question: string;
  statusReason: string | null;
}

/** Câu hỏi gửi sang ai-service (snake_case như schema FastAPI). */
export interface ClarificationQuestionPayload {
  id: string;
  skill_badge: string;
  question: string;
  status: "conflict" | "missing";
  status_reason: string | null;
  option_labels: string[];
}

const MAX_PRIOR_HIGHLIGHTS = 6;
const MAX_HIGHLIGHT_CHARS = 240;

function clip(text: string, max: number): string {
  const trimmed = text.trim().replace(/\s+/g, " ");
  return trimmed.length > max ? `${trimmed.slice(0, max - 1).trimEnd()}…` : trimmed;
}

/** Chỉ các câu đang được hỏi (conflict/missing), đúng thứ tự hiển thị. */
export function buildClarificationQuestionPayload(
  questions: CoreClarificationQuestion[]
): ClarificationQuestionPayload[] {
  return getActiveClarificationQuestions(questions).map((q) => ({
    id: q.id,
    skill_badge: q.skillBadge,
    question: q.question,
    status: q.status === "conflict" ? "conflict" : "missing",
    status_reason: q.statusReason,
    option_labels: q.options.map((o) => o.label),
  }));
}

/**
 * Tóm tắt ngắn các buổi gần nhất (mới nhất trước) để AI có chi tiết thật mà
 * lồng vào câu hỏi — không gửi cả nhận xét dài.
 */
export function buildClarificationPriorHighlights(
  priorReviews: ClarificationPriorReviewSlice[]
): string[] {
  return [...priorReviews]
    .sort((a, b) => b.session_number - a.session_number)
    .map((r) => {
      const label = `Buổi ${r.session_number}`;
      if (r.is_absent && !r.is_makeup_done) return `${label}: vắng học`;
      const parts: string[] = [];
      if (r.is_absent && r.is_makeup_done) parts.push("nghỉ có phép, đã học bù");
      if (r.strengths?.length) parts.push(`mạnh: ${r.strengths.join(", ")}`);
      if (r.improvements?.length) {
        parts.push(`cần cải thiện: ${r.improvements.join(", ")}`);
      }
      if (parts.length === 0 && r.comment?.trim()) parts.push(r.comment);
      return parts.length ? clip(`${label}: ${parts.join("; ")}`, MAX_HIGHLIGHT_CHARS) : "";
    })
    .filter(Boolean)
    .slice(0, MAX_PRIOR_HIGHLIGHTS);
}

/**
 * Khóa nhận diện bộ câu đang hỏi: đổi chip/ghi chú làm bộ câu (hoặc lý do) đổi
 * thì khóa đổi → viết lại; mở lại popup với cùng dữ liệu thì dùng lại bản cũ.
 */
export function clarificationPersonalizationSignature(
  questions: CoreClarificationQuestion[]
): string {
  return JSON.stringify(
    getActiveClarificationQuestions(questions).map((q) => [
      q.id,
      q.status,
      q.statusReason ?? "",
      q.recommendedOptionId ?? "",
    ])
  );
}

/** Thay lời câu hỏi/lý do bằng bản AI viết lại; id lạ hoặc rỗng thì giữ bản gốc. */
export function applyPersonalizedClarifications(
  questions: CoreClarificationQuestion[],
  personalized: PersonalizedClarificationText[] | null | undefined
): CoreClarificationQuestion[] {
  if (!personalized?.length) return questions;
  const byId = new Map(personalized.map((p) => [p.id, p]));
  return questions.map((q) => {
    const p = byId.get(q.id);
    if (!p) return q;
    const question = p.question.trim();
    const reason = p.statusReason?.trim();
    return {
      ...q,
      question: question || q.question,
      statusReason: reason || q.statusReason,
    };
  });
}
