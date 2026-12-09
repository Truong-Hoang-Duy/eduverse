"use client";

import {
  BookOpen,
  Gamepad2,
  Keyboard,
  MapPin,
  Trophy,
  X,
} from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

type GuideTab = "controls" | "spaces" | "games";

const CONTROL_ROWS: { keys: string[]; title: string; desc: string }[] = [
  {
    keys: ["W", "A", "S", "D"],
    title: "Di chuyển 4 hướng trực quan",
    desc: "Hoặc dùng phím Mũi tên, hay Click chuột trái trực tiếp lên mặt sàn để nhân vật tự chạy tới.",
  },
  {
    keys: ["Space", "×2"],
    title: "Nhảy & Nhảy đôi trên không",
    desc: "Bấm Space lần 2 khi đang trên không để bật nhảy cao hơn — cực hữu ích khi né tia Laser & nhảy qua Dung Nham.",
  },
  {
    keys: ["Shift"],
    title: "Lướt nhanh Dash",
    desc: "Tăng tốc lướt vọt về phía trước trong nháy mắt (hồi chiêu 1.1 giây).",
  },
  {
    keys: ["E"],
    title: "Mở cửa · Đố vui NPC · Máy trạm & Xe buýt",
    desc: "Mở/đóng 6 cánh cửa tòa nhà 3D, trò chuyện & giải đố lập trình nhận Xu với Người đi bộ NPC, bắt Xe buýt nhanh hoặc mở 16 máy tính & 8 máy thùng Arcade!",
  },
  {
    keys: ["G", "R", "Chuột"],
    title: "Cầm nắm · Ném bắt cùng bạn bè · Úp rổ 3D",
    desc: "Click vào đồ vật hoặc nhấn G để cầm; nhấn R hoặc Shift+Click để ném parabol chuyền cho bạn cùng lớp bắt dính trên không (Combo Catch) hoặc ném bóng rổ vào rổ 3D ngoài sân!",
  },
  {
    keys: ["X"],
    title: "Lặn Biển Sâu Scuba & Khám Phá 6 Quần Xã Đáy Đại Dương",
    desc: "Đi bộ từ Bãi Cát Vàng bờ Nam xuống nước (hoặc khi đang đi tàu ngoài khơi) rồi nhấn phím X để mặc Đồ Lặn Scuba lặn xuống đáy biển (-8.6m): ngắm Vườn San Hô, Đền Cổ Atlantis, Tàu Đắm Galleon, Cá Voi Xanh 9m, Rừng Sứa Pha Lê & thu thập 8 Cổ Vật!",
  },
  {
    keys: ["B", "V", "E", "M"],
    title: "13 Phương Tiện (Tàu Ngầm Nautilus · Du Thuyền · Xe Đua F1) & Bản Đồ",
    desc: "Nhấn B chọn 13 phương tiện gồm cả Tàu Ngầm Kính Cầu Nautilus lặn đáy biển chở được 2 bạn đi chung! Đứng cạnh xe/tàu của bạn nhấn E để ngồi ghế phụ; lái ra biển câu cá & khám phá 3 Đảo Kho Báu!",
  },
  {
    keys: ["F"],
    title: "Sút Bóng Mạnh / Bắn Tia Luma / Bom Sơn",
    desc: "Sút bóng căng từ xa trên Sân Bóng Đá, bắn tia Luma đánh Trùm Mega Bug, ném Bom Sơn (Splatoon) hoặc cản địch cầm cờ.",
  },
  {
    keys: ["1", "–", "9"],
    title: "9 Hành động & Biểu cảm nhanh",
    desc: "Giơ tay hỏi bài (1), Xong bài (2), Vỗ tay (3), Pháo hoa (4), Nhảy (5), Thả tim (6), Trà sữa (7), Debug (8), Coder (9).",
  },
  {
    keys: ["C", "[", "]", "Cuộn"],
    title: "Khóa Isometric 60 FPS & Xoay nhanh 4 góc 90°",
    desc: "Bấm phím C (hoặc [ / ] và cụm nút 90° dưới Mini-Map) để xoay nhanh 4 hướng Bắc · Đông · Nam · Tây mượt mà kiểu Play Together. Cuộn chuột để Zoom xa/gần; chuột trái chuyên dùng để đi & cầm đồ.",
  },
  {
    keys: ["Enter", "H"],
    title: "Chat nhanh & Bảng Hướng dẫn",
    desc: "Nhấn Enter mở hộp chat / câu nói nhanh. Nhấn H bất cứ lúc nào để mở lại bảng hướng dẫn này.",
  },
];

const ROOM_CARDS = [
  {
    title: "🏫 Phòng học Studio",
    color: "border-teal-400/35 bg-teal-500/10",
    items: [
      "**16 máy vi tính với 16 màn hình & game/ứng dụng khác nhau hoàn toàn:** VS Code, Rắn Săn Mồi, Flappy Bug, Phá Gạch, Lật Thẻ 4×4, Đua Gõ Code, 2048, Đập Bug, Tetris, Vẽ Pixel Art, Đàn Piano 8-Bit, Bắn Tàu, Mê Cung Robot, Cờ Caro AI, Simon & Pháo Hoa!",
      "**Bảng Trắng 3D** vẽ sơ đồ & ký tên đồng bộ cả lớp (xuất ảnh PNG).",
      "**Máy bán nước Nhật Bản 🧃**, **Kệ sách rút bí kíp 🏆**, **Máy đĩa than Lo-Fi 🎹** và **Đồng hồ chạy giờ thật 🕰️**.",
    ],
  },
  {
    title: "🕹️ Phòng Game Arcade & Esports",
    color: "border-cyan-400/40 bg-cyan-500/15",
    items: [
      "**8 máy thùng & buồng lái 3D chuyên biệt:** 🏎️ Đua Xe Turbo Outrun, 🧸 Máy Gắp Thú Gacha (sưu tập 12 linh vật R→UR), 💃 Sàn Nhảy Rhythm DDR 4 phím, 🏀 Bóng Rổ Siêu Xạ Thủ, 🏒 Bàn Air Hockey đấu AI, 💣 Dò Mìn Logic Pro, 🏰 Thủ Thành Diệt Bug & 👻 Pac-Coder!",
      "**Đài Bảng Vàng Kho 24 Game 🏆:** xem tổng điểm kỷ lục, mở khóa huy hiệu **Đồng → Bạc → Vàng → Kim Cương** và nhảy nhanh sang bất kỳ game nào trong 24 game!",
    ],
  },
  {
    title: "🌳 Công viên Dạo bộ & Picnic",
    color: "border-emerald-400/40 bg-emerald-500/12",
    items: [
      "Không gian mở 360° ngắm **vòng đu quay, khinh khí cầu, biển đảo xanh** — dạo đường lát đá, ngồi xích đu gỗ & thảm picnic.",
      "Tung đồng xu ước nguyện tại **Đài Phun Nước ⛲**, lấy kem mát lạnh ở **Xe Kem 🍦**, hoặc ngồi xuống gảy **Đàn Guitar Acoustic 🎸**!",
    ],
  },
  {
    title: "🏊 Hồ bơi Resort & Cầu trượt",
    color: "border-sky-400/40 bg-sky-500/12",
    items: [
      "Nhảy xuống **Hồ bơi 4 làn nước xanh trong** để nhân vật tự chuyển sang động tác **bơi ếch + vòng sóng nước** mát rượi, hoặc bật cao trên **Cầu nhảy lò xo**!",
      "Nằm nghỉ trên **Ghế tắm nắng dù sọc** hoặc ghé **Quầy Bar Hồ Bơi 🥥** gọi dừa tươi & sinh tố nhiệt đới.",
    ],
  },
  {
    title: "⚽ Sân Vận Động Bóng Đá",
    color: "border-lime-400/40 bg-lime-500/12",
    items: [
      "Sân cỏ sọc chuyên nghiệp có **khán đài, 4 trụ đèn pha Stadium & bảng tỉ số trực tiếp** — chạy dẫn bóng hoặc bấm **[F] Sút bóng căng** từ xa ghi bàn (1 quả vào gôn = 1 bàn thắng)!",
      "Tương tác **Bàn Chiến Thuật Sân Bóng** để đá giao hữu trực tiếp hoặc thi **Sút Luân Lưu 11m** 5 lượt với Thủ môn AI.",
    ],
  },
  {
    title: "🏀 Khu Liên Hợp Thể Thao · Go-Kart · Bóng Chuyền Biển",
    color: "border-orange-400/40 bg-orange-500/12",
    items: [
      "**Sân Bóng Rổ Đường Phố 3x3 (NBA Street):** thi ném rổ parabol 3 điểm & Swish không chạm vành.",
      "**Sân Đôi Cầu Lông & Pickleball + Sân Bóng Chuyền Bãi Biển:** thi đấu phản xạ đối kháng qua lưới.",
      "**Đường Đua Go-Kart F1 & Lòng Chảo Skatepark:** có dải tăng tốc Turbo 3D thật trên mặt đường để phóng xe **[V]** và đua bấm giờ Time-Trial!",
    ],
  },
  {
    title: "🎡 Công Viên Carnival · Phố Đêm Ẩm Thực · Đài Thiên Văn",
    color: "border-pink-400/40 bg-pink-500/12",
    items: [
      "**Công viên Carnival:** Vòng quay Ngựa gỗ Carousel 3D, Đấu trường Xe Điện Đụng Neon và **3 Bạt Nhún Trampoline** bật tung lên không trung!",
      "**Phố Đêm Ẩm Thực Đèn Lồng & Bến Du Thuyền:** 4 quầy món ngon (Takoyaki, Trà chanh giã tay, BBQ, Chè) cầm trực tiếp trên tay nhân vật.",
      "**Đài Thiên Văn Vũ Trụ & Đồi Lửa Trại:** xoay kính viễn vọng ngắm 6 Thiên thể Hệ Mặt Trời, ngồi khúc gỗ lửa trại và dạo bàn cờ khổng lồ.",
    ],
  },
  {
    title: "📚 Thư viện Code & Tự học",
    color: "border-amber-400/35 bg-amber-500/10",
    items: [
      "4 bàn đọc gỗ óc chó có đèn học xanh cổ điển, 2 ghế đọc sách êm ái và kệ sách lớn 3 phía.",
      "Tương tác **Quả cầu Tri thức** (phím **E** hoặc click) để rút câu đố & bí kíp lập trình hay.",
    ],
  },
  {
    title: "🤖 Phòng Lab AI & Robotics",
    color: "border-cyan-400/35 bg-cyan-500/10",
    items: [
      "4 trạm Robotics với cánh tay robot mini, tủ server AI và drone tuần tra bay lơ lửng.",
      "Kích hoạt **Lõi AI Hologram** ở trung tâm để nhận ý tưởng dự án AI / lập trình mới lạ.",
    ],
  },
  {
    title: "☕ Quán Cafe Thảo luận Nhóm",
    color: "border-orange-400/35 bg-orange-500/10",
    items: [
      "4 bàn tròn **Nhóm 1–4** (16 chỗ ngồi) cho các nhóm tụ họp thảo luận sản phẩm cuối khóa.",
      "Ghé **Quầy Pha chế Espresso & Matcha** bấm **E** gọi đồ uống & bánh ngọt tiếp năng lượng.",
    ],
  },
  {
    title: "🎬 Hội trường Rạp chiếu Demo Day",
    color: "border-rose-400/35 bg-rose-500/10",
    items: [
      "Sân khấu thuyết trình rộng lớn, màn chiếu OLED khổng lồ và 18 ghế rạp phim bậc thang 3 hàng.",
      "Ghé **Quầy Bắp rang bơ 🍿** cổ vũ bạn bè lên sân khấu Demo Day!",
    ],
  },
  {
    title: "🌿 Vườn Sân thượng & Hồ cá Koi",
    color: "border-pink-400/35 bg-pink-500/10",
    items: [
      "Đi bộ qua **cầu gỗ Nhật Bản** ngắm đàn cá Koi 3D bơi lượn, hoa anh đào nở rộ và đèn đá ấm áp.",
      "Đứng trên cầu bấm **E** hoặc click mặt hồ để cho đàn cá Koi ăn thư giãn sau giờ code.",
    ],
  },
  {
    title: "🚀 Sảnh Triển lãm Sản phẩm",
    color: "border-sky-400/35 bg-sky-500/10",
    items: [
      "Mỗi sản phẩm cuối khóa của lớp hiện thành một gian hàng 3D có ảnh bìa thật.",
      "Đi tới gian hàng bấm **E** hoặc click màn hình 3D để mở chi tiết sản phẩm, chạy link Demo và gửi lời khen cho bạn!",
    ],
  },
  {
    title: "⚽ Sân chơi & Giải lao",
    color: "border-emerald-400/35 bg-emerald-500/10",
    items: [
      "Đá **Bóng đá vật lý** tính bàn thắng 2 khung thành, nhảy **Bệ phóng Jump Pad**, lướt **Sàn Tăng Tốc** và ngồi Sofa uống trà sữa.",
      "Khu **📸 Photo Booth Kỷ niệm** để Thầy chụp ảnh cả lớp 3–2–1 tải về gửi Zalo.",
    ],
  },
  {
    title: "🏟️ Đấu trường Mini-Game 3D",
    color: "border-amber-400/35 bg-amber-500/10",
    items: [
      "Tự động kích hoạt khi Thầy mở bất kỳ Mini-Game nào — **trống sạch 100% không bàn ghế cản đường**!",
      "Hết game cả lớp tự động quay trở về phòng học ngay lập tức.",
    ],
  },
];

const GAME_CARDS = [
  {
    badge: "ĐỒNG ĐỘI",
    title: "🎨 Tô Màu Chiếm Lãnh Thổ (Splatoon 60s)",
    desc: "Chia 2 đội 🔵 Xanh vs 🟠 Cam trên lưới 36 ô. Chạy qua để tô màu đội mình, bấm [F] ném Bom Sơn tô 3 ô cùng lúc. Đội chiếm % cao hơn thắng!",
  },
  {
    badge: "ĐỒNG ĐỘI",
    title: "🚩 Cướp Cờ Mã Nguồn (Gimkit / Roblox CTF)",
    desc: "Đột kích sang căn cứ đối thủ lấy Tinh thể Cờ cõng trên lưng mang về nhà ghi điểm (chạm 3 thắng). Bấm [F] hoặc chạm địch đang cầm cờ để trả cờ về căn cứ!",
  },
  {
    badge: "CO-OP CẢ LỚP",
    title: "🐉 Boss Raid: Diệt Trùm MEGA BUG 404",
    desc: "Cả lớp hợp sức đánh Trùm giữa sân! Canh bấm Space nhảy qua tia Laser quét 360°, nhặt Ngọc xanh (-3 HP) hoặc bấm [F] bắn hạ Boss (-1 HP).",
  },
  {
    badge: "SINH TỒN",
    title: "🌋 Sàn Dung Nham Code 5×5 (Fall Guys)",
    desc: "Chạy thật nhanh vào ô xanh có ký hiệu code an toàn trước khi các ô nhấp nháy vàng sụp xuống biển dung nham qua 6 vòng!",
  },
  {
    badge: "TỐC ĐỘ",
    title: "💎 Đua Săn Ngọc & Sao Bay Cao (60s)",
    desc: "Nhặt Lam Ngọc (+10đ), đạp Bệ Phóng lấy Sao Vàng trên cao (+30đ), ăn Ngọc Nam Châm + Turbo và giữ chuỗi Combo tới x4!",
  },
  {
    badge: "MỚI · OBBI",
    title: "🌉 Cầu Kính Thuật Toán & 🛠️ Giải Cứu Trạm Server",
    desc: "Nhảy qua 6 bậc Cầu Kính đôi chọn biểu thức code đúng để tới Đích Vàng, hoặc cả lớp hợp sức chạy vá 4 Tủ Server đang bốc khói trước khi quá nhiệt!",
  },
  {
    badge: "MỚI · THẾ GIỚI",
    title: "🚁 Code Python Bay Drone 3D · 🎵 Ban Nhạc · 🎣 Câu Cá & 🐛 Săn Bug",
    desc: "Viết code Python trong VS Code điều khiển Drone 3D bay vẽ hình trên bầu trời, hòa tấu 4 nhạc cụ 120 BPM ở Sân khấu Biển, câu 12 loài cá lập trình & thu phục 10 Quái vật Bug vào sổ BugDex!",
  },
  {
    badge: "ÔN BÀI",
    title: "⚡ Đấu trường Trắc nghiệm AI & 🚦 Đèn Đỏ–Xanh",
    desc: "Chạy vào 4 ô A/B/C/D trả lời câu hỏi AI soạn đúng buổi học, hoặc đua chạm vạch đích đứng im khi Đèn Đỏ bật!",
  },
];

export function HelpGuideDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<GuideTab>("controls");

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-slate-900 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-teal-700/80 to-sky-700/80 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-white/15">
              <BookOpen className="size-4.5" />
            </span>
            <div>
              <h2 className="text-base font-bold">Bảng Hướng Dẫn Phòng Học 3D</h2>
              <p className="text-xs text-teal-100">
                Chọn Nhân vật Nam / Nữ & 5 Trang phục 3D · 13 Không gian mở & Phòng học · 7 Mini-Game
              </p>
            </div>
          </div>
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={onClose}
            className="rounded-full text-white hover:bg-white/15"
          >
            <X className="size-4" />
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1.5 border-b border-white/10 bg-slate-950/50 p-2.5">
          {(
            [
              ["controls", "Phím điều khiển", Keyboard],
              ["spaces", "13 Không gian & Đồ vật", MapPin],
              ["games", "Luật 7 Mini-Game", Trophy],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors ${
                tab === id
                  ? "bg-teal-600 text-white shadow-sm"
                  : "text-slate-300 hover:bg-white/10"
              }`}
            >
              <Icon className="size-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {tab === "controls" && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {CONTROL_ROWS.map((row) => (
                <div
                  key={row.title}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-3"
                >
                  <div className="flex items-center gap-1.5">
                    {row.keys.map((k) => (
                      <kbd
                        key={k}
                        className="rounded-lg border border-teal-300/40 bg-teal-500/20 px-2 py-0.5 font-mono text-[11px] font-bold text-teal-200"
                      >
                        {k}
                      </kbd>
                    ))}
                  </div>
                  <div className="mt-2 text-xs font-bold text-white">
                    {row.title}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">
                    {row.desc}
                  </p>
                </div>
              ))}
            </div>
          )}

          {tab === "spaces" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {ROOM_CARDS.map((card) => (
                <div
                  key={card.title}
                  className={`space-y-2 rounded-2xl border p-3.5 ${card.color}`}
                >
                  <h3 className="text-sm font-bold text-white">{card.title}</h3>
                  <ul className="space-y-1.5 text-xs leading-relaxed text-slate-200">
                    {card.items.map((item, idx) => (
                      <li key={idx} className="flex gap-1.5">
                        <span className="text-teal-300">•</span>
                        <span>{item.replace(/\*\*/g, "")}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {tab === "games" && (
            <div className="space-y-2.5">
              {GAME_CARDS.map((g) => (
                <div
                  key={g.title}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-teal-500/25 px-2 py-0.5 text-[10px] font-black text-teal-200">
                      {g.badge}
                    </span>
                    <span className="text-sm font-bold text-white">
                      {g.title}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    {g.desc}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-white/10 bg-slate-950/60 px-5 py-3">
          <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Gamepad2 className="size-3.5 text-teal-300" />
            Mẹo: Nhấn phím <kbd className="rounded bg-white/10 px-1.5 font-mono text-white">H</kbd> để mở/đóng nhanh bảng này.
          </span>
          <Button
            size="sm"
            onClick={onClose}
            className="rounded-full bg-teal-600 px-5 text-white hover:bg-teal-500"
          >
            Đã hiểu, vào chơi ngay!
          </Button>
        </div>
      </div>
    </div>
  );
}
