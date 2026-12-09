"use client";

import { Car, RotateCcw, Share2, Sparkles, Trophy, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import type { GrabbablePropKind } from "@/lib/classroom3d/city-grabbables";
import type { CityVenueHubId } from "@/lib/classroom3d/types";

import { playArcadeTone } from "./arcade-games-action";

export interface CityVenueHubDialogProps {
  venueId: CityVenueHubId | null;
  onClose: () => void;
  onLiveScore?: (
    gameKey: string,
    gameLabel: string,
    gameEmoji: string,
    score: number
  ) => void;
  onShareAchievement: (msg: string) => void;
  onOrderProp?: (kind: GrabbablePropKind, label: string) => void;
  onSummonTrackVehicle?: () => void;
}

const VENUE_HEADER_META: Record<
  CityVenueHubId,
  {
    emoji: string;
    title: string;
    subtitle: string;
    gradient: string;
    border: string;
  }
> = {
  basketball_court: {
    emoji: "🏀",
    title: "Sân Bóng Rổ Đường Phố 3x3 (NBA Street)",
    subtitle: "Di chuột căn quỹ đạo parabol ném rổ 3 điểm & Swish không chạm vành!",
    gradient: "from-orange-700/90 to-amber-800/90",
    border: "border-orange-400/35",
  },
  racquet_court: {
    emoji: "🏸",
    title: "Cụm Sân Đôi Cầu Lông & Pickleball",
    subtitle: "Đổi nhanh giữa Sân Cầu Lông Smash và Sân Pickleball Kitchen — chạm 7 điểm thắng!",
    gradient: "from-teal-700/90 to-emerald-800/90",
    border: "border-teal-400/35",
  },
  beach_volleyball: {
    emoji: "🏐",
    title: "Sân Bóng Chuyền Bãi Biển 2v2",
    subtitle: "Di chuột điều khiển cặp VĐV bãi biển đỡ bóng & bật nhảy đập bóng qua lưới!",
    gradient: "from-amber-700/90 to-orange-800/90",
    border: "border-amber-400/35",
  },
  kart_circuit: {
    emoji: "🏎️",
    title: "Đường Đua Go-Kart F1 & Sàn Skatepark",
    subtitle: "Đua bấm giờ 3 vòng qua 4 cổng Checkpoint — cán dải Turbo để bứt tốc!",
    gradient: "from-yellow-700/90 to-slate-800/90",
    border: "border-yellow-400/35",
  },
  carnival_hub: {
    emoji: "🎡",
    title: "Công Viên Vui Chơi Carnival & Xe Điện Đụng",
    subtitle: "Lái Xe Điện Đụng Neon húc văng đối thủ & săn sao vàng Carnival trong 30 giây!",
    gradient: "from-pink-700/90 to-purple-800/90",
    border: "border-pink-400/35",
  },
  observatory_hub: {
    emoji: "🔭",
    title: "Đài Thiên Văn Vũ Trụ CodeLuma",
    subtitle: "Xoay kính viễn vọng quan sát 6 Thiên thể Hệ Mặt Trời & giải đố Thiên văn lập trình!",
    gradient: "from-indigo-800/90 to-slate-900/90",
    border: "border-indigo-400/35",
  },
  night_market: {
    emoji: "🍢",
    title: "Phố Đêm Ẩm Thực Đèn Lồng Ven Biển",
    subtitle: "Chọn món ngon nóng hổi & thức uống mát lạnh cầm trực tiếp trên tay nhân vật 3D!",
    gradient: "from-rose-700/90 to-amber-800/90",
    border: "border-amber-400/35",
  },
};

const PLANETS = [
  {
    id: "mars",
    name: "Sao Hỏa (Hành Tinh Đỏ)",
    color: "#EA580C",
    ring: false,
    dist: "227,9 triệu km từ Mặt Trời",
    fact: "Có ngọn núi lửa Olympus Mons cao 21,9 km (gấp gần 2,5 lần đỉnh Everest) và các robot tự hành của NASA chạy code Python/C++!",
    quizQ: "Robot tự hành Perseverance trên Sao Hỏa gửi ảnh về Trái Đất bằng sóng gì?",
    options: ["Sóng âm thanh", "Sóng vô tuyến (Radio)", "Cáp quang biển"],
    answer: 1,
  },
  {
    id: "saturn",
    name: "Sao Thổ (Vành Đai Băng)",
    color: "#FACC15",
    ring: true,
    dist: "1,43 tỷ km từ Mặt Trời",
    fact: "Hệ vành đai khổng lồ rộng hơn 280.000 km cấu tạo từ hàng tỷ tảng băng và bụi vũ trụ lấp lánh.",
    quizQ: "Khối lượng riêng trung bình của Sao Thổ nhỏ hơn nước, nghĩa là gì?",
    options: [
      "Nặng gấp 10 lần sắt",
      "Nổi được nếu có bể nước khổng lồ",
      "Không có lực hấp dẫn",
    ],
    answer: 1,
  },
  {
    id: "jupiter",
    name: "Sao Mộc (Vua Hành Tinh)",
    color: "#D97706",
    ring: false,
    dist: "778,5 triệu km từ Mặt Trời",
    fact: "Hành tinh lớn nhất Hệ Mặt Trời với cơn bão Vết Đỏ Lớn tồn tại hơn 300 năm và hơn 90 mặt trăng!",
    quizQ: "Sao Mộc chủ yếu được cấu tạo từ hai nguyên tố khí nào?",
    options: ["Hydro và Heli", "Oxy và Nitơ", "Sắt và Đồng"],
    answer: 0,
  },
  {
    id: "neptune",
    name: "Sao Hải Vương (Băng Khổng Lồ)",
    color: "#38BDF8",
    ring: false,
    dist: "4,5 tỷ km từ Mặt Trời",
    fact: "Hành tinh đầu tiên được tìm ra bằng tính toán Toán học trước cả khi nhìn thấy qua kính viễn vọng!",
    quizQ: "Vì sao Sao Hải Vương có màu xanh dương rực rỡ?",
    options: ["Có đại dương nước ngọt", "Khí Metan hấp thụ ánh sáng đỏ", "Phủ rừng cây xanh"],
    answer: 1,
  },
  {
    id: "venus",
    name: "Sao Kim (Sao Mai / Sao Hôm)",
    color: "#FDE047",
    ring: false,
    dist: "108,2 triệu km từ Mặt Trời",
    fact: "Hành tinh nóng nhất Hệ Mặt Trời (~465°C) do hiệu ứng nhà kính dày đặc và tự quay ngược chiều kim đồng hồ.",
    quizQ: "Trên Sao Kim, Mặt Trời mọc ở hướng nào?",
    options: ["Hướng Tây", "Hướng Bắc", "Hướng Nam"],
    answer: 0,
  },
  {
    id: "orion",
    name: "Tinh Vân Orion (M42)",
    color: "#EC4899",
    ring: false,
    dist: "1.344 năm ánh sáng",
    fact: "Vườn ươm sao khổng lồ nhìn thấy được từ Trái Đất — nơi hàng trăm ngôi sao trẻ và hệ hành tinh mới đang hình thành!",
    quizQ: "1 năm ánh sáng là đơn vị đo đại lượng nào?",
    options: ["Thời gian (365 ngày)", "Quãng đường ánh sáng đi trong 1 năm", "Nhiệt độ ngôi sao"],
    answer: 1,
  },
];

const NIGHT_MARKET_MENU: {
  id: string;
  emoji: string;
  name: string;
  desc: string;
  propKind: GrabbablePropKind;
}[] = [
  {
    id: "lemon_tea",
    emoji: "🍋",
    name: "Trà Chanh Giã Tay Phố Biển",
    desc: "Chanh hương Quảng Đông thơm lừng, mát lạnh sảng khoái",
    propKind: "boba_cup",
  },
  {
    id: "takoyaki_combo",
    emoji: "🐙",
    name: "Takoyaki & Trà Sữa Kem Trứng",
    desc: "Bánh bạch tuộc Nhật nóng giòn kèm ly trà sữa béo ngậy",
    propKind: "boba_cup",
  },
  {
    id: "coconut_ice",
    emoji: "🍦",
    name: "Kem Ốc Quế Dừa Non Đảo Ngọc",
    desc: "Kem dừa tươi rắc đậu phộng rang & sô-cô-la giòn",
    propKind: "ice_cream",
  },
  {
    id: "bbq_coconut",
    emoji: "🥥",
    name: "Xiên Nướng BBQ & Dừa Xiêm Lạnh",
    desc: "Combo dạo phố biển cực đỉnh cùng bạn cùng lớp",
    propKind: "coconut_drink",
  },
  {
    id: "hot_cocoa",
    emoji: "☕",
    name: "Cacao Nóng Ngắm Sao Đêm",
    desc: "Ấm bụng trước khi lên Đồi Lửa Trại & Đài Thiên Văn",
    propKind: "coffee_cup",
  },
];

/** 1) SÂN BÓNG RỔ 3x3: Ném bóng parabol 10 quả tính điểm 2đ / 3đ / Swish! */
function StreetBasketballGame({
  onScore,
  onShare,
}: {
  onScore: (pts: number) => void;
  onShare: (msg: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const W = 430;
  const H = 260;
  const [pts, setPts] = useState(0);
  const [ballsLeft, setBallsLeft] = useState(8);
  const [msg, setMsg] = useState("Di chuột căn đường chấm vàng vào rổ rồi Click NÉM!");

  const aimRef = useRef({ x: 310, y: 70 });
  const ballRef = useRef<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    scored: boolean;
  } | null>(null);
  const hoopYRef = useRef(102);
  const ptsRef = useRef(0);
  const leftRef = useRef(8);

  const reset = () => {
    ballRef.current = null;
    ptsRef.current = 0;
    leftRef.current = 8;
    setPts(0);
    setBallsLeft(8);
    setMsg("Loạt 8 bóng mới — nhắm đỉnh parabol rơi thẳng vào vành rổ cam!");
  };

  useEffect(() => {
    let raf = 0;
    let t = 0;
    const HOOP_X = 354;

    const loop = () => {
      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx) return;
      t += 0.035;
      hoopYRef.current = 104 + Math.sin(t * 1.4) * 26;
      const hy = hoopYRef.current;

      if (ballRef.current) {
        const b = ballRef.current;
        const prevY = b.y;
        b.x += b.vx;
        b.y += b.vy;
        b.vy += 0.28;

        // Va bảng rổ bật lại
        if (b.x >= 380 && b.x <= 392 && b.y >= hy - 42 && b.y <= hy + 12) {
          b.x = 379;
          b.vx = -Math.abs(b.vx) * 0.55;
        }

        // Rơi xuyên qua miệng rổ từ trên xuống
        if (
          !b.scored &&
          prevY <= hy &&
          b.y >= hy &&
          Math.abs(b.x - HOOP_X) <= 19
        ) {
          b.scored = true;
          const swish = Math.abs(b.x - HOOP_X) <= 8;
          const add = swish ? 3 : 2;
          ptsRef.current += add;
          setPts(ptsRef.current);
          onScore(ptsRef.current * 15);
          setMsg(
            swish
              ? `🔥 SWISH KHÔNG CHẠM VÀNH! +3 Điểm (Tổng ${ptsRef.current}đ)`
              : `🏀 VÀO RỔ ĐẸP MẮT! +2 Điểm (Tổng ${ptsRef.current}đ)`
          );
          playArcadeTone(swish ? 920 : 720, "triangle", 0.22, 0.13);
        }

        if (b.y > H + 20 || b.x > W + 20) {
          if (!b.scored) {
            setMsg("💨 Hơi lệch vành rổ — căn lại góc parabol nhé!");
            playArcadeTone(190, "sawtooth", 0.14, 0.08);
          }
          ballRef.current = null;
          leftRef.current = Math.max(0, leftRef.current - 1);
          setBallsLeft(leftRef.current);
        }
      }

      ctx.fillStyle = "#0F172A";
      ctx.fillRect(0, 0, W, H - 36);
      ctx.fillStyle = "#C2593F";
      ctx.fillRect(0, H - 36, W, 36);

      // Đường vòm quỹ đạo ngắm
      if (!ballRef.current && leftRef.current > 0) {
        const vx0 = Math.max(3.5, Math.min(10.5, (aimRef.current.x - 68) * 0.032));
        const vy0 = Math.max(-12.5, Math.min(-4.5, (aimRef.current.y - (H - 64)) * 0.06));
        ctx.fillStyle = "rgba(253,224,71,0.65)";
        let sx = 68;
        let sy = H - 64;
        let svy = vy0;
        for (let i = 0; i < 18; i++) {
          sx += vx0 * 1.4;
          sy += svy * 1.4;
          svy += 0.28 * 1.4;
          ctx.beginPath();
          ctx.arc(sx, sy, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Cầu thủ đứng ném vạch 3 điểm
      ctx.fillStyle = "#38BDF8";
      ctx.fillRect(54, H - 74, 22, 38);
      ctx.fillStyle = "#FDE68A";
      ctx.beginPath();
      ctx.arc(65, H - 84, 10, 0, Math.PI * 2);
      ctx.fill();

      // Trụ rổ + Bảng kính + Vành cam
      ctx.fillStyle = "#475569";
      ctx.fillRect(390, hy - 32, 8, H - 36 - (hy - 32));
      ctx.fillStyle = "#E0F2FE";
      ctx.fillRect(382, hy - 44, 7, 54);
      ctx.strokeStyle = "#F97316";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(HOOP_X - 18, hy);
      ctx.lineTo(382, hy);
      ctx.stroke();

      // Quả bóng rổ cam
      const bx = ballRef.current ? ballRef.current.x : 74;
      const by = ballRef.current ? ballRef.current.y : H - 66;
      ctx.fillStyle = "#F97316";
      ctx.beginPath();
      ctx.arc(bx, by, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#7C2D12";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [onScore]);

  const shoot = () => {
    if (ballRef.current || leftRef.current <= 0) return;
    const vx0 = Math.max(3.5, Math.min(10.5, (aimRef.current.x - 68) * 0.032));
    const vy0 = Math.max(-12.5, Math.min(-4.5, (aimRef.current.y - (H - 64)) * 0.06));
    ballRef.current = { x: 74, y: H - 66, vx: vx0, vy: vy0, scored: false };
    playArcadeTone(380, "triangle", 0.08, 0.09);
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-full max-w-[430px] items-center justify-between text-xs">
        <span className="font-black text-orange-300">🏀 Tổng điểm: {pts}đ</span>
        <span className="font-bold text-amber-200">Bóng còn: {ballsLeft}/8</span>
      </div>
      <div className="relative overflow-hidden rounded-2xl border border-orange-400/35 shadow-xl">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            aimRef.current = {
              x: ((e.clientX - r.left) / r.width) * W,
              y: ((e.clientY - r.top) / r.height) * H,
            };
          }}
          onClick={shoot}
          className="block max-w-full cursor-crosshair"
        />
        {ballsLeft === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-slate-950/85 p-4 text-center">
            <Trophy className="size-8 text-amber-300" />
            <div className="text-base font-black">KẾT QUẢ NÉM RỔ 3x3: {pts} ĐIỂM!</div>
            <div className="flex gap-2">
              <Button size="sm" onClick={reset} className="bg-orange-500 font-bold text-slate-950">
                Ném hiệp mới
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  onShare(`🏀 Vừa ghi ${pts} điểm trên Sân Bóng Rổ Đường Phố 3x3!`)
                }
                className="gap-1 border-amber-400/50 text-amber-200"
              >
                <Share2 className="size-3.5" /> Khoe lớp
              </Button>
            </div>
          </div>
        )}
      </div>
      <div className="flex w-full max-w-[430px] items-center justify-between text-xs">
        <span className="truncate font-semibold text-amber-200">{msg}</span>
        <Button size="xs" variant="ghost" onClick={reset} className="gap-1 text-slate-300">
          <RotateCcw className="size-3.5" /> Đặt lại
        </Button>
      </div>
    </div>
  );
}

/** 2) CẦU LÔNG / PICKLEBALL & BÓNG CHUYỀN BÃI BIỂN: Đối kháng qua lưới chạm 5 điểm! */
function NetRallySportGame({
  sport,
  onScore,
  onShare,
}: {
  sport: "racquet" | "volleyball";
  onScore: (pts: number) => void;
  onShare: (msg: string) => void;
}) {
  const [subMode, setSubMode] = useState<"badminton" | "pickleball">("pickleball");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const W = 430;
  const H = 248;
  const [me, setMe] = useState(0);
  const [ai, setAi] = useState(0);
  const [done, setDone] = useState<"me" | "ai" | null>(null);

  const padYRef = useRef(H / 2);
  const aiYRef = useRef(H / 2);
  const ballRef = useRef({ x: W / 2, y: H / 2, vx: -4.2, vy: 2.2 });
  const meRef = useRef(0);
  const aiRef = useRef(0);

  const reset = () => {
    meRef.current = 0;
    aiRef.current = 0;
    setMe(0);
    setAi(0);
    setDone(null);
    ballRef.current = { x: W / 2, y: H / 2, vx: -4.2, vy: 2.2 };
  };

  useEffect(() => {
    if (done) return undefined;
    let raf = 0;

    const loop = () => {
      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx) return;
      const b = ballRef.current;

      b.x += b.vx;
      b.y += b.vy;
      if (b.y < 14 || b.y > H - 14) b.vy *= -1;

      const aiSpeed = sport === "volleyball" ? 2.9 : subMode === "badminton" ? 3.4 : 3.0;
      const diff = b.y - aiYRef.current;
      aiYRef.current += Math.sign(diff) * Math.min(aiSpeed, Math.abs(diff));

      // Vợt/Tay người chơi bên trái (x = 28)
      if (b.x <= 36 && b.vx < 0 && Math.abs(b.y - padYRef.current) <= 30) {
        b.vx = Math.min(7.8, Math.abs(b.vx) * 1.05);
        b.vy = (b.y - padYRef.current) * 0.18;
        playArcadeTone(620, "triangle", 0.06, 0.08);
      }
      // Đối thủ AI bên phải (x = W - 28)
      if (b.x >= W - 36 && b.vx > 0 && Math.abs(b.y - aiYRef.current) <= 28) {
        b.vx = -Math.min(7.6, Math.abs(b.vx) * 1.03);
        b.vy = (b.y - aiYRef.current) * 0.17;
        playArcadeTone(440, "triangle", 0.06, 0.07);
      }

      if (b.x > W) {
        const next = meRef.current + 1;
        meRef.current = next;
        setMe(next);
        onScore(next * 50);
        playArcadeTone(860, "triangle", 0.2, 0.12);
        if (next >= 5) setDone("me");
        ballRef.current = { x: W / 2, y: H / 2, vx: -4.3, vy: 2.3 };
      } else if (b.x < 0) {
        const next = aiRef.current + 1;
        aiRef.current = next;
        setAi(next);
        playArcadeTone(190, "sawtooth", 0.18, 0.09);
        if (next >= 5) setDone("ai");
        ballRef.current = { x: W / 2, y: H / 2, vx: 4.2, vy: -2.1 };
      }

      // Mặt sân
      ctx.fillStyle =
        sport === "volleyball"
          ? "#D9A05B"
          : subMode === "pickleball"
            ? "#0284C7"
            : "#059669";
      ctx.fillRect(0, 0, W, H);
      if (sport === "racquet" && subMode === "pickleball") {
        ctx.fillStyle = "#EA580C";
        ctx.fillRect(W / 2 - 42, 10, 84, H - 20);
      }
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2;
      ctx.strokeRect(10, 10, W - 20, H - 20);
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(W / 2, 8);
      ctx.lineTo(W / 2, H - 8);
      ctx.stroke();
      ctx.setLineDash([]);

      // Người chơi & AI
      ctx.fillStyle = "#38BDF8";
      ctx.fillRect(22, padYRef.current - 25, 10, 50);
      ctx.fillStyle = "#FB7185";
      ctx.fillRect(W - 32, aiYRef.current - 25, 10, 50);

      // Trái cầu / bóng
      ctx.fillStyle = sport === "volleyball" ? "#FEF08A" : "#FFFFFF";
      ctx.beginPath();
      ctx.arc(b.x, b.y, sport === "volleyball" ? 9 : 6.5, 0, Math.PI * 2);
      ctx.fill();

      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [done, onScore, sport, subMode]);

  const titleLabel =
    sport === "volleyball"
      ? "Bóng Chuyền Bãi Biển 2v2"
      : subMode === "pickleball"
        ? "Pickleball"
        : "Cầu Lông";

  return (
    <div className="flex flex-col items-center gap-3">
      {sport === "racquet" && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setSubMode("pickleball");
              reset();
            }}
            className={`rounded-full px-3.5 py-1 text-xs font-bold ${
              subMode === "pickleball"
                ? "bg-sky-500 text-slate-950"
                : "bg-white/10 text-slate-300"
            }`}
          >
            🏓 Sân Pickleball
          </button>
          <button
            type="button"
            onClick={() => {
              setSubMode("badminton");
              reset();
            }}
            className={`rounded-full px-3.5 py-1 text-xs font-bold ${
              subMode === "badminton"
                ? "bg-emerald-500 text-slate-950"
                : "bg-white/10 text-slate-300"
            }`}
          >
            🏸 Sân Cầu Lông
          </button>
        </div>
      )}

      <div className="flex w-full max-w-[430px] items-center justify-between text-xs font-bold">
        <span className="text-sky-300">🔵 Bạn: {me}/5 điểm</span>
        <span className="text-slate-400">Di chuột lên/xuống để đỡ & đập bóng</span>
        <span className="text-rose-300">Đội AI: {ai}/5 🟠</span>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-white/20 shadow-xl">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            padYRef.current = ((e.clientY - r.top) / r.height) * H;
          }}
          className="block max-w-full cursor-ns-resize"
        />
        {done && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-slate-950/85 p-4 text-center">
            <Trophy className="size-8 text-amber-300" />
            <div className="text-base font-black">
              {done === "me"
                ? `CHIẾN THẮNG ${titleLabel.toUpperCase()} (${me} – ${ai})!`
                : `KẾT THÚC SÉT ĐẤU (${me} – ${ai})`}
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={reset} className="bg-teal-500 font-bold text-slate-950">
                Đấu sét mới
              </Button>
              {done === "me" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    onShare(`🏆 Vừa thắng ${me}–${ai} tại Sân ${titleLabel} CodeLuma!`)
                  }
                  className="gap-1 border-amber-400/50 text-amber-200"
                >
                  <Share2 className="size-3.5" /> Khoe lớp
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** 3) GO-KART TIME-TRIAL & XE ĐIỆN ĐỤNG CARNIVAL */
function KartOrBumperArenaGame({
  mode,
  onScore,
  onShare,
  onSummonTrackVehicle,
}: {
  mode: "kart" | "carnival";
  onScore: (pts: number) => void;
  onShare: (msg: string) => void;
  onSummonTrackVehicle?: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const W = 430;
  const H = 250;
  const [pts, setPts] = useState(0);
  const [timeLeft, setTimeLeft] = useState(25);

  const cursorRef = useRef({ x: 110, y: 125 });
  const playerRef = useRef({ x: 110, y: 125 });
  const starRef = useRef({ x: 310, y: 80 });
  const rivalRef = useRef({ x: 300, y: 180, vx: -2.4, vy: 2.1 });
  const ptsRef = useRef(0);

  const reset = () => {
    ptsRef.current = 0;
    setPts(0);
    setTimeLeft(25);
    playerRef.current = { x: 110, y: 125 };
    starRef.current = { x: 310, y: 80 };
  };

  useEffect(() => {
    if (timeLeft <= 0) return undefined;
    const id = window.setInterval(() => {
      setTimeLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timeLeft]);

  useEffect(() => {
    if (timeLeft <= 0) return undefined;
    let raf = 0;

    const loop = () => {
      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx) return;

      const p = playerRef.current;
      p.x += (cursorRef.current.x - p.x) * 0.16;
      p.y += (cursorRef.current.y - p.y) * 0.16;

      const rv = rivalRef.current;
      rv.x += rv.vx;
      rv.y += rv.vy;
      if (rv.x < 24 || rv.x > W - 24) rv.vx *= -1;
      if (rv.y < 24 || rv.y > H - 24) rv.vy *= -1;

      // Ăn Sao / Checkpoint
      if (Math.hypot(p.x - starRef.current.x, p.y - starRef.current.y) < 24) {
        ptsRef.current += 25;
        setPts(ptsRef.current);
        onScore(ptsRef.current);
        playArcadeTone(880, "triangle", 0.14, 0.11);
        starRef.current = {
          x: 45 + Math.random() * (W - 90),
          y: 40 + Math.random() * (H - 80),
        };
      }

      // Trong Carnival: húc Xe điện đụng AI được cộng thêm +15đ!
      if (mode === "carnival" && Math.hypot(p.x - rv.x, p.y - rv.y) < 26) {
        rv.vx = -rv.vx * 1.05;
        rv.vy = -rv.vy * 1.05;
        rv.x += rv.vx * 4;
        rv.y += rv.vy * 4;
        ptsRef.current += 15;
        setPts(ptsRef.current);
        onScore(ptsRef.current);
        playArcadeTone(520, "square", 0.1, 0.08);
      }

      ctx.fillStyle = mode === "kart" ? "#1E293B" : "#1E1B4B";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = mode === "kart" ? "#FACC15" : "#EC4899";
      ctx.lineWidth = 4;
      ctx.strokeRect(10, 10, W - 20, H - 20);

      if (mode === "kart") {
        ctx.fillStyle = "#15803D";
        ctx.fillRect(135, 82, 160, 86);
        ctx.strokeStyle = "#EF4444";
        ctx.strokeRect(135, 82, 160, 86);
      }

      // Sao vàng / Cờ Checkpoint
      ctx.fillStyle = "#FACC15";
      ctx.beginPath();
      ctx.arc(starRef.current.x, starRef.current.y, 11, 0, Math.PI * 2);
      ctx.fill();

      // Xe AI
      ctx.fillStyle = "#FB7185";
      ctx.beginPath();
      ctx.arc(rv.x, rv.y, 13, 0, Math.PI * 2);
      ctx.fill();

      // Xe của bạn
      ctx.fillStyle = "#22D3EE";
      ctx.beginPath();
      ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2;
      ctx.stroke();

      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [mode, onScore, timeLeft]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-full max-w-[430px] items-center justify-between text-xs font-bold">
        <span className="text-cyan-300">
          {mode === "kart" ? "🏎️ Điểm Checkpoint:" : "🎡 Điểm Húc & Sao:"} {pts}đ
        </span>
        <span className="text-amber-200">⏱️ Còn: {timeLeft}s</span>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-white/20 shadow-xl">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            cursorRef.current = {
              x: ((e.clientX - r.left) / r.width) * W,
              y: ((e.clientY - r.top) / r.height) * H,
            };
          }}
          className="block max-w-full cursor-pointer"
        />
        {timeLeft === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-slate-950/85 p-4 text-center">
            <Trophy className="size-8 text-amber-300" />
            <div className="text-base font-black">HOÀN THÀNH: {pts} ĐIỂM!</div>
            <div className="flex gap-2">
              <Button size="sm" onClick={reset} className="bg-amber-400 font-bold text-slate-950">
                Chơi lượt mới
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  onShare(
                    mode === "kart"
                      ? `🏎️ Vừa ghi ${pts}đ đua bấm giờ tại Đường Đua Go-Kart F1!`
                      : `🎡 Vừa ghi ${pts}đ tại Đấu Trường Xe Điện Đụng Carnival!`
                  )
                }
                className="gap-1 border-amber-400/50 text-amber-200"
              >
                <Share2 className="size-3.5" /> Khoe lớp
              </Button>
            </div>
          </div>
        )}
      </div>

      {mode === "kart" && onSummonTrackVehicle && (
        <Button
          size="xs"
          onClick={onSummonTrackVehicle}
          className="gap-1.5 bg-yellow-400 font-bold text-slate-950 hover:bg-yellow-300"
        >
          <Car className="size-3.5" />
          Gọi ngay Xe Đua ra Đường Đua 3D bên ngoài (cán dải Turbo!)
        </Button>
      )}
    </div>
  );
}

export function CityVenueHubDialog({
  venueId,
  onClose,
  onLiveScore,
  onShareAchievement,
  onOrderProp,
  onSummonTrackVehicle,
}: CityVenueHubDialogProps) {
  const [planetIdx, setPlanetIdx] = useState(0);
  const [selectedAns, setSelectedAns] = useState<number | null>(null);

  useEffect(() => {
    setSelectedAns(null);
  }, [planetIdx, venueId]);

  if (!venueId) return null;

  const meta = VENUE_HEADER_META[venueId];
  const activePlanet = PLANETS[planetIdx] ?? PLANETS[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        className={`flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border ${meta.border} bg-[#0D1926] text-white shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`flex items-center justify-between border-b border-white/10 bg-gradient-to-r ${meta.gradient} px-5 py-3.5`}
        >
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-black/25 text-xl">
              {meta.emoji}
            </span>
            <div>
              <h2 className="text-base font-black">{meta.title}</h2>
              <p className="text-xs text-white/85">{meta.subtitle}</p>
            </div>
          </div>
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={onClose}
            className="rounded-full text-white hover:bg-black/20"
          >
            <X className="size-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {venueId === "basketball_court" && (
            <StreetBasketballGame
              onScore={(s) =>
                onLiveScore?.("sport:bball_3x3", "Bóng Rổ 3x3", "🏀", s)
              }
              onShare={onShareAchievement}
            />
          )}

          {venueId === "racquet_court" && (
            <NetRallySportGame
              sport="racquet"
              onScore={(s) =>
                onLiveScore?.(
                  "sport:racquet",
                  "Cầu Lông & Pickleball",
                  "🏸",
                  s
                )
              }
              onShare={onShareAchievement}
            />
          )}

          {venueId === "beach_volleyball" && (
            <NetRallySportGame
              sport="volleyball"
              onScore={(s) =>
                onLiveScore?.(
                  "sport:beach_volley",
                  "Bóng Chuyền Biển",
                  "🏐",
                  s
                )
              }
              onShare={onShareAchievement}
            />
          )}

          {venueId === "kart_circuit" && (
            <KartOrBumperArenaGame
              mode="kart"
              onScore={(s) =>
                onLiveScore?.("sport:gokart", "Đua Go-Kart F1", "🏎️", s)
              }
              onShare={onShareAchievement}
              onSummonTrackVehicle={() => {
                onSummonTrackVehicle?.();
                onClose();
              }}
            />
          )}

          {venueId === "carnival_hub" && (
            <div className="space-y-4">
              <KartOrBumperArenaGame
                mode="carnival"
                onScore={(s) =>
                  onLiveScore?.(
                    "fun:bumper_carnival",
                    "Xe Điện Đụng Carnival",
                    "🎡",
                    s
                  )
                }
                onShare={onShareAchievement}
              />
              {onOrderProp && (
                <div className="flex items-center justify-between rounded-2xl border border-pink-400/25 bg-pink-500/10 px-4 py-2.5 text-xs">
                  <span>🍭 Quầy Kẹo Bông & Kem Ốc Quế Carnival miễn phí!</span>
                  <Button
                    size="xs"
                    onClick={() => {
                      onOrderProp("ice_cream", "Kem Bông Gòn Carnival");
                      onClose();
                    }}
                    className="bg-pink-500 font-bold text-white hover:bg-pink-400"
                  >
                    Lấy cầm trên tay
                  </Button>
                </div>
              )}
            </div>
          )}

          {venueId === "observatory_hub" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {PLANETS.map((pl, idx) => (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => setPlanetIdx(idx)}
                    className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                      planetIdx === idx
                        ? "bg-indigo-500 text-white shadow"
                        : "bg-white/8 text-slate-300 hover:bg-white/15"
                    }`}
                  >
                    🪐 {pl.name.split(" (")[0]}
                  </button>
                ))}
              </div>

              <div className="grid gap-4 rounded-2xl border border-indigo-400/25 bg-slate-950/75 p-4 sm:grid-cols-[150px_1fr]">
                {/* Thị kính Kính viễn vọng 3D mô phỏng */}
                <div className="relative mx-auto flex size-34 items-center justify-center rounded-full border-4 border-indigo-300/40 bg-[#050816] shadow-inner">
                  <div
                    style={{ backgroundColor: activePlanet.color }}
                    className="size-16 rounded-full shadow-lg"
                  />
                  {activePlanet.ring && (
                    <div className="pointer-events-none absolute h-6 w-28 -rotate-12 rounded-full border-4 border-amber-200/75" />
                  )}
                  <Sparkles className="absolute top-3 right-4 size-3.5 text-cyan-200" />
                </div>

                <div className="space-y-2 text-xs">
                  <div className="text-sm font-black text-indigo-200">
                    {activePlanet.name}
                  </div>
                  <div className="text-[11px] font-semibold text-cyan-300">
                    📍 Khoảng cách: {activePlanet.dist}
                  </div>
                  <p className="leading-relaxed text-slate-200">
                    {activePlanet.fact}
                  </p>
                </div>
              </div>

              <div className="space-y-2 rounded-2xl border border-white/10 bg-white/5 p-3.5 text-xs">
                <div className="font-bold text-amber-200">
                  🌟 Đố vui Thiên văn: {activePlanet.quizQ}
                </div>
                <div className="grid gap-1.5 sm:grid-cols-3">
                  {activePlanet.options.map((opt, idx) => {
                    const isPicked = selectedAns === idx;
                    const isCorrect = idx === activePlanet.answer;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setSelectedAns(idx);
                          if (isCorrect) {
                            playArcadeTone(880, "triangle", 0.2, 0.12);
                            onLiveScore?.(
                              "edu:observatory",
                              "Đài Thiên Văn",
                              "🔭",
                              120
                            );
                          } else {
                            playArcadeTone(200, "sawtooth", 0.15, 0.08);
                          }
                        }}
                        className={`rounded-xl border p-2.5 text-left font-semibold transition ${
                          selectedAns === null
                            ? "border-white/10 bg-slate-900/80 hover:border-indigo-400"
                            : isCorrect
                              ? "border-emerald-400 bg-emerald-500/25 text-emerald-100"
                              : isPicked
                                ? "border-rose-400 bg-rose-500/25 text-rose-100"
                                : "border-white/10 opacity-50"
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {venueId === "night_market" && (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {NIGHT_MARKET_MENU.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    playArcadeTone(760, "triangle", 0.16, 0.11);
                    onOrderProp?.(item.propKind, `${item.emoji} ${item.name}`);
                    onClose();
                  }}
                  className="flex items-start gap-3 rounded-2xl border border-white/12 bg-white/5 p-3.5 text-left transition hover:border-amber-400 hover:bg-amber-500/15"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-2xl">
                    {item.emoji}
                  </span>
                  <div>
                    <div className="text-xs font-black text-amber-100">
                      {item.name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-300">
                      {item.desc}
                    </div>
                    <div className="mt-1.5 text-[10px] font-bold text-emerald-300">
                      ✋ Bấm để nhận món & cầm trên tay 3D
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
