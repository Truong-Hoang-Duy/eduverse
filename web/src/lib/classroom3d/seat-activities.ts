export type SeatActivityKind =
  | "library_book"
  | "ai_lab_console"
  | "cafe_group"
  | "theater_audience"
  | "theater_podium"
  | "rooftop_zen"
  | "playground_lounge"
  | "park_picnic"
  | "pool_resort"
  | "teacher_desk";

export interface SeatActivityMeta {
  kind: SeatActivityKind;
  emoji: string;
  actionLabel: string;
  dialogTitle: string;
  subtitle: string;
  accentHex: string;
  groupNumber?: number;
}

export interface LibraryBookPage {
  heading: string;
  body: string;
  code?: string;
}

export interface LibraryBook {
  id: string;
  emoji: string;
  title: string;
  category: string;
  coverHex: string;
  pages: LibraryBookPage[];
  quiz: {
    question: string;
    options: [string, string, string];
    correctIndex: 0 | 1 | 2;
    explanation: string;
  };
}

export interface RobotLabLevel {
  id: string;
  title: string;
  gridSize: number;
  start: { x: number; y: number; dir: 0 | 1 | 2 | 3 }; // 0:N, 1:E, 2:S, 3:W
  target: { x: number; y: number };
  obstacles: { x: number; y: number }[];
}

export interface LoungeRiddle {
  id: string;
  question: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  funFact: string;
}

export const LIBRARY_BOOKS: LibraryBook[] = [
  {
    id: "python-magic",
    emoji: "🐍",
    title: "Bí Kíp Python Siêu Gọn",
    category: "Python & Tư duy",
    coverHex: "#2B8A9C",
    pages: [
      {
        heading: "Trang 1: Biến & Kiểu dữ liệu",
        body: "Biến giống như một chiếc hộp dán nhãn để cất giữ thông tin. Trong Python, em không cần khai báo kiểu dữ liệu trước — chỉ cần đặt tên thật rõ nghĩa!",
        code: 'student_name = "Minh Anh"\nscore = 95\nis_passed = score >= 80\nprint(f"Chúc mừng {student_name}: {score} điểm!")',
      },
      {
        heading: "Trang 2: Vòng lặp for cực tiện",
        body: "Thay vì viết 10 dòng print giống nhau, vòng lặp for giúp máy tính làm việc lặp đi lặp lại trong chớp mắt.",
        code: 'skills = ["Python", "Web", "AI"]\nfor i, skill in enumerate(skills, 1):\n    print(f"{i}. Em đang học {skill}")',
      },
      {
        heading: "Trang 3: Hàm (Function) tái sử dụng",
        body: "Chia bài toán lớn thành các hàm nhỏ giúp code sạch đẹp, dễ sửa lỗi và dùng lại ở nhiều nơi.",
        code: "def calc_bonus(points):\n    return points * 2 if points >= 50 else points + 10\n\nprint(calc_bonus(60))  # Kết quả: 120",
      },
    ],
    quiz: {
      question: "Trong Python, hàm calc_bonus(60) ở trang 3 trả về giá trị nào?",
      options: ["70", "120", "60"],
      correctIndex: 1,
      explanation: "Vì 60 >= 50 nên hàm trả về 60 * 2 = 120!",
    },
  },
  {
    id: "web-craft",
    emoji: "🌐",
    title: "Thiết Kế Web Hiện Đại",
    category: "HTML · CSS · JS",
    coverHex: "#E07A5F",
    pages: [
      {
        heading: "Trang 1: Bộ ba HTML – CSS – JS",
        body: "HTML là khung xương của trang web, CSS là trang phục đẹp mắt, còn JavaScript là bộ não giúp trang web tương tác sống động.",
        code: '<button id="btn" class="card">\n  Bấm để nhận sao ⭐\n</button>',
      },
      {
        heading: "Trang 2: Flexbox căn giữa 1 dòng",
        body: "Muốn căn mọi phần tử vào đúng tâm màn hình? Flexbox chỉ cần 3 thuộc tính kinh điển.",
        code: ".hero {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 16px;\n}",
      },
      {
        heading: "Trang 3: Lắng nghe sự kiện Click",
        body: "Gắn addEventListener giúp trang web phản hồi ngay khi người dùng bấm nút hoặc gõ phím.",
        code: 'document.querySelector("#btn").addEventListener("click", () => {\n  alert("Chào mừng tới CodeLuma! 🚀");\n});',
      },
    ],
    quiz: {
      question: "Thuộc tính CSS nào biến một khung thành hộp linh hoạt Flexbox?",
      options: ["display: flex;", "position: center;", "layout: box;"],
      correctIndex: 0,
      explanation: "display: flex; kích hoạt Flexbox để căn chỉnh hàng/cột cực nhanh!",
    },
  },
  {
    id: "debug-detective",
    emoji: "🕵️",
    title: "Thám Tử Săn Bug",
    category: "Kỹ năng Lập trình",
    coverHex: "#52B788",
    pages: [
      {
        heading: "Trang 1: Đọc kỹ dòng báo lỗi",
        body: "Thông báo lỗi không đáng sợ — nó là manh mối chỉ đúng tên file, số dòng và lý do chương trình dừng lại!",
        code: '# TypeError: can only concatenate str (not "int") to str\nage = 12\nprint("Tuổi: " + str(age))  # Chuyển số sang chuỗi!',
      },
      {
        heading: "Trang 2: Phương pháp Vịt Cao Su 🦆",
        body: "Hãy thử giải thích từng dòng code của em cho chú vịt cao su trên bàn nghe. Rất nhiều lần em sẽ tự phát hiện lỗi ngay lúc đang giải thích!",
      },
      {
        heading: "Trang 3: Chia nhỏ để kiểm tra",
        body: "Đặt print() hoặc console.log() ở giữa chương trình để xem biến đang chứa giá trị gì trước và sau khi tính toán.",
      },
    ],
    quiz: {
      question: "Bước đầu tiên thông minh nhất khi gặp lỗi đỏ trên màn hình là gì?",
      options: [
        "Xóa hết code viết lại từ đầu",
        "Đọc kỹ tên lỗi và số dòng bị lỗi",
        "Tắt máy đi ngủ",
      ],
      correctIndex: 1,
      explanation: "Đọc đúng tên lỗi và số dòng giúp khoanh vùng bug nhanh gấp 3 lần!",
    },
  },
  {
    id: "ai-spark",
    emoji: "🤖",
    title: "Nhập Môn Trí Tuệ Nhân Tạo",
    category: "AI & Tương lai",
    coverHex: "#3B6E8C",
    pages: [
      {
        heading: "Trang 1: AI học từ dữ liệu như thế nào?",
        body: "Thay vì lập trình từng luật cứng nhắc, Machine Learning cho máy xem hàng nghìn ví dụ để tự rút ra quy luật nhận diện ảnh, giọng nói và văn bản.",
      },
      {
        heading: "Trang 2: Viết Prompt xịn cho AI",
        body: "Một câu lệnh (Prompt) tốt gồm 3 phần: Vai trò + Nhiệm vụ rõ ràng + Định dạng kết quả mong muốn.",
        code: "Vai trò: Thầy dạy Python vui tính\nNhiệm vụ: Giải thích vòng lặp while cho học sinh lớp 7\nĐịnh dạng: 3 gạch đầu dòng + 1 ví dụ ngắn",
      },
    ],
    quiz: {
      question: "Để AI trả lời chuẩn ý nhất, câu lệnh (Prompt) nên có gì?",
      options: [
        "Càng ngắn 1–2 chữ càng tốt",
        "Vai trò, nhiệm vụ rõ ràng và định dạng mong muốn",
        "Viết toàn chữ in hoa",
      ],
      correctIndex: 1,
      explanation: "Bối cảnh rõ ràng giúp AI hiểu đúng mục tiêu và trình bày gọn gàng!",
    },
  },
];

export const ROBOT_LAB_LEVELS: RobotLabLevel[] = [
  {
    id: "level-1",
    title: "Bài 1: Đường thẳng tới Lõi Năng Lượng",
    gridSize: 5,
    start: { x: 0, y: 2, dir: 1 },
    target: { x: 4, y: 2 },
    obstacles: [
      { x: 2, y: 1 },
      { x: 2, y: 3 },
    ],
  },
  {
    id: "level-2",
    title: "Bài 2: Rẽ góc chữ L vượt tường",
    gridSize: 5,
    start: { x: 0, y: 4, dir: 1 },
    target: { x: 3, y: 1 },
    obstacles: [
      { x: 1, y: 2 },
      { x: 2, y: 2 },
      { x: 2, y: 3 },
    ],
  },
  {
    id: "level-3",
    title: "Bài 3: Mê cung Phòng Lab AI",
    gridSize: 5,
    start: { x: 0, y: 0, dir: 1 },
    target: { x: 4, y: 4 },
    obstacles: [
      { x: 2, y: 0 },
      { x: 2, y: 1 },
      { x: 2, y: 2 },
      { x: 1, y: 4 },
      { x: 3, y: 3 },
    ],
  },
];

export type RobotCmd = "FWD" | "LEFT" | "RIGHT";

export function simulateRobotProgram(
  level: RobotLabLevel,
  commands: RobotCmd[]
): {
  path: { x: number; y: number; dir: 0 | 1 | 2 | 3 }[];
  reachedTarget: boolean;
  crashed: boolean;
} {
  let x = level.start.x;
  let y = level.start.y;
  let dir: 0 | 1 | 2 | 3 = level.start.dir;
  const path: { x: number; y: number; dir: 0 | 1 | 2 | 3 }[] = [{ x, y, dir }];
  const obstacleSet = new Set(level.obstacles.map((o) => `${o.x},${o.y}`));

  for (const cmd of commands) {
    if (cmd === "LEFT") {
      dir = ((dir + 3) % 4) as 0 | 1 | 2 | 3;
    } else if (cmd === "RIGHT") {
      dir = ((dir + 1) % 4) as 0 | 1 | 2 | 3;
    } else {
      const dx = dir === 1 ? 1 : dir === 3 ? -1 : 0;
      const dy = dir === 2 ? 1 : dir === 0 ? -1 : 0;
      const nx = x + dx;
      const ny = y + dy;
      if (
        nx < 0 ||
        ny < 0 ||
        nx >= level.gridSize ||
        ny >= level.gridSize ||
        obstacleSet.has(`${nx},${ny}`)
      ) {
        return { path, reachedTarget: false, crashed: true };
      }
      x = nx;
      y = ny;
    }
    path.push({ x, y, dir });
    if (x === level.target.x && y === level.target.y) {
      return { path, reachedTarget: true, crashed: false };
    }
  }
  return {
    path,
    reachedTarget: x === level.target.x && y === level.target.y,
    crashed: false,
  };
}

export const LOUNGE_RIDDLES: LoungeRiddle[] = [
  {
    id: "r1",
    question: "Ngôn ngữ lập trình nào được đặt tên theo một nhóm hài nước Anh?",
    options: ["Python", "Java", "Scratch"],
    correctIndex: 0,
    funFact: "Guido van Rossum đặt tên Python theo show hài Monty Python!",
  },
  {
    id: "r2",
    question: "Từ 'Bug' (lỗi phần mềm) bắt nguồn từ con vật nào mắc kẹt trong máy tính năm 1947?",
    options: ["Con kiến", "Con bướm đêm (moth)", "Con nhện"],
    correctIndex: 1,
    funFact: "Kỹ sư Grace Hopper đã dán con bướm đêm thật vào sổ nhật ký máy tính Mark II!",
  },
  {
    id: "r3",
    question: "Trong hệ nhị phân (Binary), số 5 được viết là gì?",
    options: ["101", "110", "100"],
    correctIndex: 0,
    funFact: "1×4 + 0×2 + 1×1 = 5 — máy tính lưu mọi thứ bằng 0 và 1!",
  },
  {
    id: "r4",
    question: "Phím tắt nào giúp hoàn tác (Undo) nhanh khi lỡ tay xóa nhầm code?",
    options: ["Ctrl + S", "Ctrl + Z", "Ctrl + P"],
    correctIndex: 1,
    funFact: "Ctrl + Z là người bạn thân nhất của mọi lập trình viên!",
  },
];

export const ZEN_QUOTES: string[] = [
  "Mỗi dòng code em viết hôm nay là một viên gạch xây nên sản phẩm tuyệt vời ngày mai.",
  "Khi gặp bug khó, hít sâu 4 giây — câu trả lời thường xuất hiện lúc tâm trí thư giãn nhất.",
  "Lập trình không phải là không bao giờ sai, mà là kiên nhẫn sửa từng lỗi nhỏ một.",
  "Sáng tạo bắt đầu khi em dám thử nghiệm ý tưởng của riêng mình!",
];

/**
 * Trả về hoạt động tương tác tương ứng với từng loại ghế ngồi trong 8 phòng 3D.
 * (Bàn máy tính `seat-desk-*` trả về null vì đã có hệ thống 16 Game & VS Code riêng.)
 */
export function getSeatActivity(seatId: string | null): SeatActivityMeta | null {
  if (!seatId || seatId.startsWith("seat-desk-")) return null;

  if (seatId.startsWith("seat-lib-")) {
    return {
      kind: "library_book",
      emoji: "📖",
      actionLabel: "Đọc sách Lập trình",
      dialogTitle: "Tủ Sách CodeLuma",
      subtitle: "Chọn 1 cuốn sách, lật trang học nhanh & trả lời câu hỏi cuối sách",
      accentHex: "#B45309",
    };
  }

  if (seatId.startsWith("seat-lab-")) {
    return {
      kind: "ai_lab_console",
      emoji: "🤖",
      actionLabel: "Lập trình Robot Mini",
      dialogTitle: "Bảng Điều Khiển Robot AI Lab",
      subtitle: "Ghép khối lệnh dẫn Robot vượt chướng ngại vật lấy Lõi Năng Lượng",
      accentHex: "#0284C7",
    };
  }

  if (seatId.startsWith("seat-cafe-")) {
    const match = /^seat-cafe-g(\d+)-/.exec(seatId);
    const groupNumber = match ? Number(match[1]) : 1;
    return {
      kind: "cafe_group",
      emoji: "☕",
      actionLabel: `Thảo luận Nhóm ${groupNumber}`,
      dialogTitle: `Bàn Thảo Luận Nhóm ${groupNumber} · Cafe Code`,
      subtitle: "Ghi giấy note ý tưởng nhóm, bấm giờ họp nhanh & gọi đồ uống",
      accentHex: "#C2410C",
      groupNumber,
    };
  }

  if (seatId === "seat-theater-podium") {
    return {
      kind: "theater_podium",
      emoji: "🎤",
      actionLabel: "Mở Bục Thuyết Trình",
      dialogTitle: "Bục Diễn Giả Demo Day",
      subtitle: "Đồng hồ đếm ngược 3 phút, dàn ý thuyết trình & nút chào khán giả",
      accentHex: "#BE123C",
    };
  }

  if (seatId.startsWith("seat-theater-")) {
    return {
      kind: "theater_audience",
      emoji: "🍿",
      actionLabel: "Cổ vũ & Bình chọn",
      dialogTitle: "Ghế Khán Giả Demo Day",
      subtitle: "Gửi tràng pháo tay, pháo hoa, chấm sao & lời khen cho bạn thuyết trình",
      accentHex: "#E11D48",
    };
  }

  if (seatId.startsWith("seat-roof-")) {
    return {
      kind: "rooftop_zen",
      emoji: "🌿",
      actionLabel: "Thư giãn & Ngắm Cá Koi",
      dialogTitle: "Góc Zen Sân Thượng",
      subtitle: "Hít thở thư giãn 4-4-4, ghi mục tiêu buổi học & cho đàn cá Koi ăn",
      accentHex: "#0F766E",
    };
  }

  if (seatId.startsWith("seat-sofa-")) {
    return {
      kind: "playground_lounge",
      emoji: "🧋",
      actionLabel: "Giải lao & Đố vui",
      dialogTitle: "Góc Trà Sữa & Đố Vui Công Nghệ",
      subtitle: "Chọn vị trà sữa yêu thích & giải nhanh câu đố lập trình thú vị",
      accentHex: "#059669",
    };
  }

  if (seatId.startsWith("seat-campfire-")) {
    return {
      kind: "park_picnic",
      emoji: "🔥",
      actionLabel: "Đàn Guitar & Lửa trại",
      dialogTitle: "Đồi Lửa Trại Glamping & Nhạc Acoustic",
      subtitle: "Gảy hợp âm Guitar bên ánh lửa trại bập bùng & nướng kẹo Marshmallow",
      accentHex: "#EA580C",
    };
  }

  if (seatId.startsWith("seat-park-")) {
    return {
      kind: "park_picnic",
      emoji: "🎸",
      actionLabel: "Đàn Guitar & Dã ngoại",
      dialogTitle: "Góc Dã Ngoại & Đàn Guitar Công Viên",
      subtitle: "Gảy hợp âm Guitar Acoustic thư giãn & chọn món ăn nhẹ Picnic",
      accentHex: "#15803D",
    };
  }

  if (seatId.startsWith("seat-pool-")) {
    return {
      kind: "pool_resort",
      emoji: "🥥",
      actionLabel: "Gọi Nước Mát Hồ Bơi",
      dialogTitle: "Ghế Nghỉ Tắm Nắng · Hồ Bơi Resort",
      subtitle: "Thưởng thức dừa tươi, kem nhiệt đới & rủ bạn thi bơi 4 làn Olympic",
      accentHex: "#0284C7",
    };
  }

  if (seatId === "seat-teacher") {
    return {
      kind: "teacher_desk",
      emoji: "📋",
      actionLabel: "Mở Sổ Giáo Án",
      dialogTitle: "Bàn Giáo Viên · Sổ Lên Lớp",
      subtitle: "Xem nhanh nội dung các buổi học gần nhất & gửi lời động viên cả lớp",
      accentHex: "#0D9488",
    };
  }

  return null;
}
