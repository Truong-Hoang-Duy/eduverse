import * as THREE from "three";

import type { DeskStationMeta } from "@/lib/classroom3d/desk-stations";
import type {
  ClassroomProjectItem,
  MiniGameState,
  RoomMode,
  WhiteboardStroke,
} from "@/lib/classroom3d/types";

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const words = text.split(/\s+/);
  let line = "";
  let lineCount = 0;
  let curY = y;

  for (let i = 0; i < words.length; i += 1) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      lineCount += 1;
      if (lineCount >= maxLines) {
        ctx.fillText(`${line}…`, x, curY);
        return curY + lineHeight;
      }
      ctx.fillText(line, x, curY);
      line = words[i];
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
    curY += lineHeight;
  }
  return curY;
}

const MODE_LABELS: Record<RoomMode, { label: string; color: string }> = {
  free: { label: "🔓 TỰ DO / GIẢI LAO", color: "#10B981" },
  focus_code: { label: "💻 TẬP TRUNG CODE", color: "#3B82F6" },
  demo_day: { label: "🎤 SÂN KHẤU DEMO DAY", color: "#EC4899" },
  locked: { label: "🔒 PHÒNG TẠM KHÓA", color: "#EF4444" },
};

/** Vẽ nội dung Màn chiếu TV 3D khổng lồ trên bục giảng theo trạng thái lớp học & mini-game. */
export function drawMainTvCanvas(
  canvas: HTMLCanvasElement,
  opts: {
    classCode: string;
    courseCode: string;
    courseName: string;
    accentHex: string;
    onlineCount: number;
    totalCount: number;
    roomMode: RoomMode;
    activeGame: MiniGameState | null;
    now: number;
    presenterName: string | null;
    presentedProject: ClassroomProjectItem | null;
    presentedImage: HTMLImageElement | null;
  }
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  // Nền Smart OLED TV hiện đại tông Slate-Teal dịu mắt (không tím tối)
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#102331");
  grad.addColorStop(0.55, "#183344");
  grad.addColorStop(1, "#0E1D28");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Chấm lưới nền cực mảnh phong cách kiến trúc số
  ctx.fillStyle = "rgba(255,255,255,0.045)";
  for (let gx = 28; gx < w; gx += 36) {
    for (let gy = 88; gy < h; gy += 36) {
      ctx.fillRect(gx, gy, 2, 2);
    }
  }

  // Thanh nhấn ấm trên cùng
  const topGrad = ctx.createLinearGradient(0, 0, w, 0);
  topGrad.addColorStop(0, "#2B8A9C");
  topGrad.addColorStop(0.5, "#38BDF8");
  topGrad.addColorStop(1, "#E9B44C");
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, w, 12);

  // Header góc trên kèm đồng hồ thời gian thực
  const timeStr = new Date(opts.now).toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
  ctx.font = "bold 26px system-ui, sans-serif";
  ctx.fillStyle = "#F1F5F9";
  ctx.fillText(`✦ CODELUMA STUDIO  ·  LỚP ${opts.classCode}`, 38, 58);

  ctx.font = "600 22px monospace";
  ctx.fillStyle = "#94D2BD";
  ctx.fillText(`🕒 ${timeStr}`, w - 465, 58);

  const modeMeta = MODE_LABELS[opts.roomMode];
  drawRoundedRect(ctx, w - 335, 25, 298, 46, 23);
  ctx.fillStyle = `${modeMeta.color}30`;
  ctx.fill();
  ctx.strokeStyle = modeMeta.color;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = "bold 19px system-ui, sans-serif";
  ctx.fillStyle = "#F8FAFC";
  ctx.textAlign = "center";
  ctx.fillText(modeMeta.label, w - 186, 55);
  ctx.textAlign = "left";

  // 1) Trạng thái Đấu trường Trắc nghiệm 3D
  if (opts.activeGame?.kind === "quiz_arena") {
    const g = opts.activeGame;
    const q = g.questions[g.currentIndex];
    if (g.status === "finished") {
      ctx.textAlign = "center";
      ctx.font = "bold 52px system-ui, sans-serif";
      ctx.fillStyle = "#FACC15";
      ctx.fillText("🏆 KẾT QUẢ ĐẤU TRƯỜNG TRẮC NGHIỆM", w / 2, 165);
      const top = Object.values(g.scores)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3);
      const medals = ["🥇", "🥈", "🥉"];
      top.forEach((entry, idx) => {
        drawRoundedRect(ctx, 180, 210 + idx * 92, w - 360, 74, 18);
        ctx.fillStyle = idx === 0 ? "#F59E0B33" : "#FFFFFF14";
        ctx.fill();
        ctx.font = "bold 34px system-ui, sans-serif";
        ctx.fillStyle = "#FFFFFF";
        ctx.textAlign = "left";
        ctx.fillText(`${medals[idx]}  ${entry.name}`, 215, 258 + idx * 92);
        ctx.textAlign = "right";
        ctx.fillStyle = "#FDE047";
        ctx.fillText(`${entry.score} điểm`, w - 215, 258 + idx * 92);
      });
      ctx.textAlign = "left";
      return;
    }

    if (q) {
      const remSec = Math.max(0, Math.ceil((g.phaseEndsAt - opts.now) / 1000));
      ctx.font = "bold 24px system-ui, sans-serif";
      ctx.fillStyle = "#93C5FD";
      ctx.fillText(
        `CÂU ${g.currentIndex + 1} / ${g.questions.length}  ·  ${
          g.status === "question"
            ? `⏱ CÒN ${remSec} GIÂY — CHẠY VÀO Ô A / B / C / D!`
            : "✨ CÔNG BỐ ĐÁP ÁN ĐÚNG"
        }`,
        40,
        125
      );

      ctx.font = "bold 36px system-ui, sans-serif";
      ctx.fillStyle = "#FFFFFF";
      wrapText(ctx, q.question, 40, 178, w - 80, 46, 2);

      const boxColors = ["#EF4444", "#3B82F6", "#F59E0B", "#10B981"];
      const letters = ["A", "B", "C", "D"];
      q.options.forEach((opt, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const bx = 40 + col * ((w - 104) / 2 + 24);
        const by = 285 + row * 102;
        const bw = (w - 104) / 2;
        const bh = 84;
        const isCorrect = g.status === "reveal" && i === q.correctIndex;
        const isWrong = g.status === "reveal" && i !== q.correctIndex;

        drawRoundedRect(ctx, bx, by, bw, bh, 18);
        ctx.fillStyle = isCorrect
          ? "#10B98155"
          : isWrong
            ? "#1E293B88"
            : `${boxColors[i]}33`;
        ctx.fill();
        ctx.strokeStyle = isCorrect ? "#34D399" : boxColors[i];
        ctx.lineWidth = isCorrect ? 5 : 2.5;
        ctx.stroke();

        ctx.font = "bold 30px system-ui, sans-serif";
        ctx.fillStyle = boxColors[i];
        ctx.fillText(letters[i], bx + 22, by + 52);

        ctx.font = "600 25px system-ui, sans-serif";
        ctx.fillStyle = isWrong ? "#64748B" : "#F8FAFC";
        wrapText(ctx, opt, bx + 64, by + 40, bw - 82, 30, 2);
      });

      if (g.status === "reveal" && q.explanation) {
        ctx.font = "600 22px system-ui, sans-serif";
        ctx.fillStyle = "#A7F3D0";
        ctx.fillText(`💡 ${q.explanation}`, 40, h - 22);
      }
      return;
    }
  }

  // 2) Trạng thái Boss Raid: Diệt Trùm Mega Bug 404
  if (opts.activeGame?.kind === "boss_raid") {
    const g = opts.activeGame;
    const remSec = Math.max(0, Math.ceil((g.endsAt - opts.now) / 1000));
    ctx.textAlign = "center";
    ctx.font = "bold 50px system-ui, sans-serif";
    ctx.fillStyle = g.status === "victory" ? "#34D399" : "#FB7185";
    ctx.fillText(
      g.status === "victory"
        ? "🏆 CHIẾN THẮNG! ĐÃ TIÊU DIỆT MEGA BUG 404!"
        : `🐉 BOSS RAID: ${g.bossName}`,
      w / 2,
      172
    );

    ctx.font = "bold 34px system-ui, sans-serif";
    ctx.fillStyle = "#F8FAFC";
    ctx.fillText(
      g.status === "victory"
        ? "Cả lớp hợp sức cứu máy chủ thành công!"
        : `❤️ HP BOSS: ${g.hp} / ${g.maxHp}   ·   ⏱ ${remSec}s`,
      w / 2,
      240
    );

    const barW = w - 220;
    drawRoundedRect(ctx, 110, 275, barW, 44, 22);
    ctx.fillStyle = "#FFFFFF1F";
    ctx.fill();
    const ratio = g.maxHp > 0 ? Math.max(0, g.hp / g.maxHp) : 0;
    if (ratio > 0) {
      drawRoundedRect(ctx, 110, 275, Math.max(44, barW * ratio), 44, 22);
      ctx.fillStyle = ratio > 0.4 ? "#EF4444" : "#F59E0B";
      ctx.fill();
    }

    ctx.font = "600 24px system-ui, sans-serif";
    ctx.fillStyle = "#CBD5E1";
    ctx.fillText(
      "Nhảy Space né tia Laser quét · Nhặt Ngọc Code hoặc bấm [F] bắn tia Luma hạ Boss!",
      w / 2,
      385
    );
    ctx.textAlign = "left";
    return;
  }

  // 2b) Trạng thái Sàn Dung Nham Code (Floor Is Lava)
  if (opts.activeGame?.kind === "lava_floor") {
    const g = opts.activeGame;
    const remSec = Math.max(0, Math.ceil((g.phaseEndsAt - opts.now) / 1000));
    ctx.textAlign = "center";
    ctx.font = "bold 54px system-ui, sans-serif";
    ctx.fillStyle = g.phase === "dropping" ? "#FB923C" : "#FDE047";
    ctx.fillText(
      g.status === "finished"
        ? "🏆 KẾT THÚC SÀN DUNG NHAM CODE!"
        : `🌋 SÀN DUNG NHAM · VÒNG ${g.round}/6`,
      w / 2,
      180
    );

    ctx.font = "bold 40px system-ui, sans-serif";
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(
      g.phase === "countdown"
        ? `⚠️ CHẠY VÀO Ô AN TOÀN "${g.safeSymbolHint}" (${remSec}s)!`
        : "🔥 DUNG NHAM BÙNG NỔ — ĐỨNG VỮNG TRÊN Ô XANH!",
      w / 2,
      275
    );

    ctx.font = "600 26px system-ui, sans-serif";
    ctx.fillStyle = "#CBD5E1";
    ctx.fillText("Né ô nhấp nháy vàng — nhảy qua khe dung nham bằng Space!", w / 2, 365);
    ctx.textAlign = "left";
    return;
  }

  // 2c) Trạng thái Đua Săn Ngọc Code (Gem Rush)
  if (opts.activeGame?.kind === "gem_rush") {
    const g = opts.activeGame;
    const remSec = Math.max(0, Math.ceil((g.endsAt - opts.now) / 1000));
    ctx.textAlign = "center";
    ctx.font = "bold 50px system-ui, sans-serif";
    ctx.fillStyle = "#38BDF8";
    ctx.fillText(
      g.status === "finished"
        ? "🏆 TOP SĂN NGỌC CODE SIÊU TỐC!"
        : `💎 ĐUA SĂN NGỌC CODE · ⏱ ${remSec}s`,
      w / 2,
      165
    );

    const top = Object.values(g.scores)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
    const medals = ["🥇", "🥈", "🥉"];
    top.forEach((entry, idx) => {
      drawRoundedRect(ctx, 200, 205 + idx * 72, w - 400, 58, 16);
      ctx.fillStyle = idx === 0 ? "#F59E0B33" : "#FFFFFF14";
      ctx.fill();
      ctx.font = "bold 28px system-ui, sans-serif";
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "left";
      ctx.fillText(`${medals[idx]}  ${entry.name}`, 230, 244 + idx * 72);
      ctx.textAlign = "right";
      ctx.fillStyle = "#38BDF8";
      ctx.fillText(`${entry.score}đ (x${entry.bestCombo})`, w - 230, 244 + idx * 72);
    });

    ctx.textAlign = "center";
    ctx.font = "600 22px system-ui, sans-serif";
    ctx.fillStyle = "#CBD5E1";
    ctx.fillText(
      "💎 +10đ · 🌟 Đạp Bệ phóng lấy Sao trên cao +30đ · ⚡ Nam châm + Turbo · Né 💣 Bug đỏ!",
      w / 2,
      465
    );
    ctx.textAlign = "left";
    return;
  }

  // 2d) Trạng thái 🎨 Tô Màu Chiếm Lãnh Thổ (Splatoon Turf War)
  if (opts.activeGame?.kind === "turf_war") {
    const g = opts.activeGame;
    const remSec = Math.max(0, Math.ceil((g.endsAt - opts.now) / 1000));
    let blueCount = 0;
    let orangeCount = 0;
    for (const t of g.tiles) {
      if (t.owner === "blue") blueCount += 1;
      else if (t.owner === "orange") orangeCount += 1;
    }
    const total = Math.max(1, g.tiles.length);
    const bluePct = Math.round((blueCount / total) * 100);
    const orangePct = Math.round((orangeCount / total) * 100);

    ctx.textAlign = "center";
    ctx.font = "bold 48px system-ui, sans-serif";
    ctx.fillStyle = "#F8FAFC";
    ctx.fillText(
      g.status === "finished"
        ? bluePct > orangePct
          ? "🏆 ĐỘI XANH CHIẾN THẮNG LÃNH THỔ!"
          : orangePct > bluePct
            ? "🏆 ĐỘI CAM CHIẾN THẮNG LÃNH THỔ!"
            : "🤝 HÒA NHAU CỰC KỊCH TÍNH!"
        : `🎨 TÔ MÀU CHIẾM LÃNH THỔ · ⏱ ${remSec}s`,
      w / 2,
      172
    );

    // Thanh % Đua Lãnh Thổ 2 đội
    const barX = 100;
    const barW = w - 200;
    drawRoundedRect(ctx, barX, 235, barW, 56, 28);
    ctx.fillStyle = "#334155";
    ctx.fill();
    if (bluePct > 0) {
      drawRoundedRect(ctx, barX, 235, Math.max(40, (barW * bluePct) / 100), 56, 28);
      ctx.fillStyle = "#38BDF8";
      ctx.fill();
    }
    if (orangePct > 0) {
      const ow = Math.max(40, (barW * orangePct) / 100);
      drawRoundedRect(ctx, barX + barW - ow, 235, ow, 56, 28);
      ctx.fillStyle = "#FB923C";
      ctx.fill();
    }

    ctx.font = "bold 36px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "#7DD3FC";
    ctx.fillText(`🔵 ĐỘI XANH: ${bluePct}%`, barX, 345);
    ctx.textAlign = "right";
    ctx.fillStyle = "#FDBA74";
    ctx.fillText(`🟠 ĐỘI CAM: ${orangePct}%`, barX + barW, 345);

    ctx.textAlign = "center";
    ctx.font = "600 23px system-ui, sans-serif";
    ctx.fillStyle = "#CBD5E1";
    ctx.fillText(
      "Chạy qua các ô gạch để tô màu đội mình · Bấm [F] ném Bom Sơn tô 3 ô cùng lúc!",
      w / 2,
      430
    );
    ctx.textAlign = "left";
    return;
  }

  // 2e) Trạng thái 🚩 Cướp Cờ Mã Nguồn (Capture the Code)
  if (opts.activeGame?.kind === "capture_flag") {
    const g = opts.activeGame;
    const remSec = Math.max(0, Math.ceil((g.endsAt - opts.now) / 1000));
    ctx.textAlign = "center";
    ctx.font = "bold 48px system-ui, sans-serif";
    ctx.fillStyle = "#F8FAFC";
    ctx.fillText(
      g.status === "finished"
        ? g.scores.blue > g.scores.orange
          ? "🏆 ĐỘI XANH CHIẾN THẮNG CƯỚP CỜ!"
          : g.scores.orange > g.scores.blue
            ? "🏆 ĐỘI CAM CHIẾN THẮNG CƯỚP CỜ!"
            : "🤝 HÒA NHAU NGANG TÀI NGANG SỨC!"
        : `🚩 CƯỚP CỜ MÃ NGUỒN · ⏱ ${remSec}s`,
      w / 2,
      172
    );

    ctx.font = "bold 76px system-ui, sans-serif";
    ctx.fillStyle = "#38BDF8";
    ctx.fillText(`🔵 ${g.scores.blue}`, w / 2 - 170, 295);
    ctx.fillStyle = "#94A3B8";
    ctx.fillText("—", w / 2, 290);
    ctx.fillStyle = "#FB923C";
    ctx.fillText(`${g.scores.orange} 🟠`, w / 2 + 170, 295);

    ctx.font = "600 24px system-ui, sans-serif";
    ctx.fillStyle = "#CBD5E1";
    ctx.fillText(
      `Chạm ${g.targetScore} điểm thắng! Đột kích lấy cờ đối thủ mang về nhà · Bấm [F] cản người cầm cờ!`,
      w / 2,
      395
    );
    ctx.textAlign = "left";
    return;
  }

  // 3) Trạng thái Đèn Đỏ - Đèn Xanh
  if (opts.activeGame?.kind === "code_freeze") {
    const isRed = opts.activeGame.status === "red";
    ctx.fillStyle = isRed ? "#7F1D1D" : "#064E3B";
    ctx.fillRect(0, 86, w, h - 86);
    ctx.textAlign = "center";
    ctx.font = "bold 74px system-ui, sans-serif";
    ctx.fillStyle = isRed ? "#FCA5A5" : "#6EE7B7";
    ctx.fillText(
      isRed ? "🔴 ĐÈN ĐỎ — ĐỨNG IM!" : "🟢 ĐÈN XANH — CHẠY LÊN BỤC!",
      w / 2,
      280
    );
    ctx.font = "600 30px system-ui, sans-serif";
    ctx.fillStyle = "#F8FAFC";
    ctx.fillText(
      isRed
        ? "Ai nhúc nhích sẽ quay về vạch xuất phát!"
        : "Chạy thật nhanh về phía bục giảng (z < -6) để về đích!",
      w / 2,
      360
    );
    ctx.textAlign = "left";
    return;
  }

  // 4) Chế độ Sân khấu Demo Day có sản phẩm đang thuyết trình
  if (opts.presentedProject) {
    const p = opts.presentedProject;
    ctx.font = "bold 24px system-ui, sans-serif";
    ctx.fillStyle = "#F472B6";
    ctx.fillText(`🎤 ĐANG THUYẾT TRÌNH: ${opts.presenterName ?? p.authorName}`, 40, 122);

    ctx.font = "bold 44px system-ui, sans-serif";
    ctx.fillStyle = "#FFFFFF";
    wrapText(ctx, p.name, 40, 178, w - 500, 52, 2);

    ctx.font = "500 24px system-ui, sans-serif";
    ctx.fillStyle = "#CBD5E1";
    const desc = p.description || "Sản phẩm sáng tạo cuối khóa tại CodeLuma.";
    wrapText(ctx, desc, 40, 290, w - 500, 34, 4);

    if (p.features.length > 0) {
      ctx.font = "600 21px system-ui, sans-serif";
      ctx.fillStyle = "#A5B4FC";
      p.features.slice(0, 3).forEach((feat, idx) => {
        ctx.fillText(`✦ ${feat.slice(0, 52)}`, 40, 445 + idx * 32);
      });
    }

    // Khung ảnh sản phẩm bên phải
    const imgX = w - 430;
    const imgY = 120;
    const imgW = 390;
    const imgH = 340;
    drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 20);
    ctx.fillStyle = "#1E293B";
    ctx.fill();
    ctx.strokeStyle = opts.accentHex;
    ctx.lineWidth = 4;
    ctx.stroke();

    if (opts.presentedImage && opts.presentedImage.complete && opts.presentedImage.naturalWidth > 0) {
      ctx.save();
      drawRoundedRect(ctx, imgX + 4, imgY + 4, imgW - 8, imgH - 8, 16);
      ctx.clip();
      ctx.drawImage(opts.presentedImage, imgX + 4, imgY + 4, imgW - 8, imgH - 8);
      ctx.restore();
    } else {
      ctx.textAlign = "center";
      ctx.font = "bold 28px system-ui, sans-serif";
      ctx.fillStyle = "#94A3B8";
      ctx.fillText("🚀 SẢN PHẨM CUỐI KHÓA", imgX + imgW / 2, imgY + imgH / 2);
      ctx.textAlign = "left";
    }
    return;
  }

  // 5) Màn hình Chào mừng Lớp học mặc định
  ctx.textAlign = "center";
  ctx.font = "bold 64px system-ui, sans-serif";
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText(`LỚP ${opts.classCode}`, w / 2, 225);

  ctx.font = "600 32px system-ui, sans-serif";
  ctx.fillStyle = "#C7D2FE";
  ctx.fillText(`${opts.courseCode}  ·  ${opts.courseName}`, w / 2, 285);

  drawRoundedRect(ctx, w / 2 - 230, 330, 460, 62, 31);
  ctx.fillStyle = `${opts.accentHex}33`;
  ctx.fill();
  ctx.strokeStyle = opts.accentHex;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.font = "bold 25px system-ui, sans-serif";
  ctx.fillStyle = "#F8FAFC";
  ctx.fillText(
    `👥 Đang trong phòng: ${opts.onlineCount} / ${opts.totalCount} thành viên`,
    w / 2,
    370
  );

  ctx.font = "500 22px system-ui, sans-serif";
  ctx.fillStyle = "#94A3B8";
  ctx.fillText(
    "WASD / Click sàn để di chuyển · Space Nhảy · E Tương tác · 1–9 Hành động vui · C Đổi góc nhìn",
    w / 2,
    458
  );
  ctx.textAlign = "left";
}

/** Tạo CanvasTexture màn hình code rực rỡ cho các bàn máy tính học viên (dùng chung InstancedMesh). */
export function createCodeMonitorTexture(accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = "#1E293B";
    ctx.fillRect(0, 0, 256, 22);
    // 3 nút traffic lights
    ["#EF4444", "#F59E0B", "#10B981"].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(14 + i * 14, 11, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    const lines = [
      { x: 16, w: 96, c: accentHex },
      { x: 28, w: 148, c: "#38BDF8" },
      { x: 28, w: 112, c: "#A78BFA" },
      { x: 42, w: 164, c: "#34D399" },
      { x: 42, w: 86, c: "#FBBF24" },
      { x: 28, w: 132, c: "#F472B6" },
      { x: 16, w: 72, c: "#94A3B8" },
    ];
    lines.forEach((l, idx) => {
      ctx.fillStyle = l.c;
      drawRoundedRect(ctx, l.x, 36 + idx * 16, l.w, 8, 4);
      ctx.fill();
    });
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Tạo CanvasTexture cho gian trưng bày sản phẩm cuối khóa 3D (Phase 4). */
export function drawExpoBoothCanvas(
  canvas: HTMLCanvasElement,
  opts: {
    projectName: string;
    studentName: string;
    accentHex: string;
    hasProject: boolean;
    coverImage: HTMLImageElement | null;
  }
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = "#0F172A";
  ctx.fillRect(0, 0, w, h);

  if (
    opts.hasProject &&
    opts.coverImage &&
    opts.coverImage.complete &&
    opts.coverImage.naturalWidth > 0
  ) {
    ctx.drawImage(opts.coverImage, 0, 0, w, h * 0.68);
  } else {
    const g = ctx.createLinearGradient(0, 0, w, h * 0.68);
    g.addColorStop(0, opts.hasProject ? opts.accentHex : "#1E293B");
    g.addColorStop(1, "#1E1B4B");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h * 0.68);
    ctx.textAlign = "center";
    ctx.font = "bold 46px system-ui, sans-serif";
    ctx.fillStyle = "#FFFFFFCC";
    ctx.fillText(opts.hasProject ? "🚀" : "✦", w / 2, h * 0.38);
    ctx.textAlign = "left";
  }

  ctx.fillStyle = "#0B1120";
  ctx.fillRect(0, h * 0.68, w, h * 0.32);
  ctx.fillStyle = opts.accentHex;
  ctx.fillRect(0, h * 0.68, w, 5);

  ctx.font = "bold 24px system-ui, sans-serif";
  ctx.fillStyle = "#FFFFFF";
  wrapText(ctx, opts.projectName, 16, h * 0.68 + 34, w - 32, 28, 1);

  ctx.font = "600 19px system-ui, sans-serif";
  ctx.fillStyle = "#A5B4FC";
  ctx.fillText(
    opts.hasProject ? `👤 ${opts.studentName} · Nhấn E xem` : "Gian hàng chờ sản phẩm",
    16,
    h - 18
  );
}

/** Tạo phông nền Studio Chụp ảnh Kỷ niệm tông Xanh Teal · Vàng Kem sang trọng (không tím). */
export function createPhotoBoothTexture(
  classCode: string,
  courseName: string,
  accentHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 1024, 512);
    grad.addColorStop(0, "#143642");
    grad.addColorStop(0.5, accentHex || "#2B8A9C");
    grad.addColorStop(1, "#1D4E5F");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // Chấm sao lung linh
    ctx.fillStyle = "#FEF3C738";
    for (let i = 0; i < 40; i += 1) {
      const sx = ((i * 197) % 980) + 20;
      const sy = ((i * 113) % 470) + 20;
      ctx.beginPath();
      ctx.arc(sx, sy, 4 + (i % 4) * 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Khung viền vàng champagne mảnh
    drawRoundedRect(ctx, 26, 26, 972, 460, 28);
    ctx.strokeStyle = "#FDE68A88";
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.font = "bold 32px system-ui, sans-serif";
    ctx.fillStyle = "#FDE68A";
    ctx.fillText("✦ CODELUMA STUDIO · KỶ NIỆM LỚP HỌC ✦", 512, 92);

    ctx.font = "bold 88px system-ui, sans-serif";
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(`LỚP ${classCode}`, 512, 218);

    ctx.font = "600 34px system-ui, sans-serif";
    ctx.fillStyle = "#D8F3DC";
    ctx.fillText(courseName, 512, 282);

    ctx.font = "500 25px system-ui, sans-serif";
    ctx.fillStyle = "#FFFFFFD8";
    ctx.fillText("Cùng nhau sáng tạo những sản phẩm công nghệ tuyệt vời! 📸", 512, 355);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Tạo vân sàn gỗ sồi Scandinavian sáng ấm dịu mắt cho Phòng học 3D. */
export function createOakFloorTexture(baseHex: string, plankHex: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);
    const rows = 8;
    const rowH = 512 / rows;
    for (let r = 0; r < rows; r += 1) {
      ctx.fillStyle = r % 2 === 0 ? baseHex : plankHex;
      ctx.fillRect(0, r * rowH, 512, rowH - 2);
      // Mạch gỗ dọc xen kẽ tự nhiên
      ctx.fillStyle = "rgba(120, 92, 62, 0.14)";
      ctx.fillRect(0, (r + 1) * rowH - 2, 512, 2);
      const seamX = ((r * 173) % 420) + 46;
      ctx.fillRect(seamX, r * rowH, 2, rowH);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  return tex;
}

/**
 * Vẽ màn hình 3D RIÊNG BIỆT cho từng trạm máy vi tính (16 giao diện khác nhau rõ rệt khi nhìn trong phòng 3D!).
 */
export function createDeskStationScreenTexture(
  station: DeskStationMeta,
  deskNumber: number
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    const empty = new THREE.CanvasTexture(canvas);
    empty.colorSpace = THREE.SRGBColorSpace;
    return empty;
  }

  const w = canvas.width;
  const h = canvas.height;

  // Nền riêng của từng ứng dụng/game
  ctx.fillStyle = station.screenBgHex;
  ctx.fillRect(0, 0, w, h);

  // Thanh tiêu đề nhỏ phía trên cùng
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fillRect(0, 0, w, 26);
  ctx.fillStyle = station.accentHex;
  ctx.fillRect(0, 24, w, 2);
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.fillStyle = "#F8FAFC";
  ctx.fillText(`#${deskNumber} ${station.emoji} ${station.shortName}`, 10, 17);

  const top = 30;
  const bodyH = h - top;

  switch (station.id) {
    case "vscode": {
      ctx.fillStyle = "#252526";
      ctx.fillRect(0, top, 52, bodyH);
      const colors = ["#569CD6", "#4EC9B0", "#CE9178", "#DCDCAA", "#9CDCFE", "#C586C0"];
      for (let i = 0; i < 8; i += 1) {
        const y = top + 12 + i * 16;
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillRect(62 + (i % 3) * 14, y, 70 + ((i * 37) % 130), 7);
      }
      ctx.fillStyle = "#007ACC";
      ctx.fillRect(0, h - 14, w, 14);
      break;
    }

    case "snake": {
      ctx.strokeStyle = "rgba(34,197,94,0.16)";
      for (let gx = 0; gx < w; gx += 20) {
        ctx.beginPath();
        ctx.moveTo(gx, top);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = top; gy < h; gy += 20) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }
      // Thân rắn xanh neon uốn lượn
      const segs = [
        [80, 120], [100, 120], [120, 120], [140, 120],
        [140, 100], [140, 80], [160, 80], [180, 80], [200, 80],
      ];
      segs.forEach(([sx, sy], idx) => {
        ctx.fillStyle = idx === segs.length - 1 ? "#86EFAC" : "#22C55E";
        drawRoundedRect(ctx, sx, sy, 18, 18, 4);
        ctx.fill();
      });
      // Táo đỏ rực
      ctx.fillStyle = "#EF4444";
      ctx.beginPath();
      ctx.arc(255, 89, 9, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case "flappy": {
      const sky = ctx.createLinearGradient(0, top, 0, h);
      sky.addColorStop(0, "#38BDF8");
      sky.addColorStop(1, "#BAE6FD");
      ctx.fillStyle = sky;
      ctx.fillRect(0, top, w, bodyH);
      // Ống tường lửa xanh lá
      ctx.fillStyle = "#16A34A";
      ctx.fillRect(150, top, 36, 52);
      ctx.fillRect(150, top + 106, 36, 60);
      ctx.fillRect(245, top, 36, 82);
      ctx.fillRect(245, top + 132, 36, 34);
      // Chú chim vàng
      ctx.fillStyle = "#FACC15";
      ctx.beginPath();
      ctx.arc(92, 106, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#F97316";
      ctx.fillRect(104, 103, 10, 6);
      ctx.fillStyle = "#0F172A";
      ctx.beginPath();
      ctx.arc(97, 101, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case "breakout": {
      const rowCols = ["#E07A5F", "#F59E0B", "#2A9D8F", "#38BDF8"];
      for (let r = 0; r < 4; r += 1) {
        ctx.fillStyle = rowCols[r];
        for (let c = 0; c < 6; c += 1) {
          if (r === 3 && (c === 2 || c === 3)) continue;
          drawRoundedRect(ctx, 18 + c * 48, top + 10 + r * 18, 42, 12, 3);
          ctx.fill();
        }
      }
      // Bóng & thanh đỡ
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(172, 134, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#38BDF8";
      drawRoundedRect(ctx, 118, h - 22, 86, 11, 5);
      ctx.fill();
      break;
    }

    case "memory": {
      const icons = ["🐍", "⚛️", "🚀", "💎", "🤖", "🔥", "🎮", "🧩"];
      for (let r = 0; r < 2; r += 1) {
        for (let c = 0; c < 4; c += 1) {
          const revealed = (r + c) % 2 === 0;
          const cx = 24 + c * 70;
          const cy = top + 16 + r * 70;
          ctx.fillStyle = revealed ? "#1E4D5C" : "#2B8A9C";
          drawRoundedRect(ctx, cx, cy, 58, 56, 8);
          ctx.fill();
          ctx.font = "24px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#FFFFFF";
          ctx.fillText(revealed ? icons[(r * 4 + c) % icons.length] : "?", cx + 29, cy + 37);
        }
      }
      ctx.textAlign = "left";
      break;
    }

    case "typing": {
      ctx.fillStyle = "#162A3E";
      drawRoundedRect(ctx, 20, top + 16, w - 40, 56, 10);
      ctx.fill();
      ctx.font = "bold 28px monospace";
      ctx.fillStyle = "#4ADE80";
      ctx.fillText("func", 44, top + 54);
      ctx.fillStyle = "#E2E8F0";
      ctx.fillText("tion()", 114, top + 54);
      // Thanh tốc độ WPM
      ctx.fillStyle = "#38BDF8";
      drawRoundedRect(ctx, 24, top + 94, 210, 14, 7);
      ctx.fill();
      ctx.font = "bold 18px system-ui, sans-serif";
      ctx.fillStyle = "#FDE68A";
      ctx.fillText("⚡ 88 WPM · COMBO x12", 24, top + 138);
      break;
    }

    case "game2048": {
      const tiles = [
        [2, 4, 8, 16],
        [32, 64, 128, 256],
        [4, 16, 512, 2048],
      ];
      const palette: Record<number, string> = {
        2: "#EEE4DA",
        4: "#EDE0C8",
        8: "#F2B179",
        16: "#F59563",
        32: "#F67C5F",
        64: "#F65E3B",
        128: "#EDCF72",
        256: "#EDCC61",
        512: "#EDC850",
        2048: "#EAB308",
      };
      ctx.textAlign = "center";
      for (let r = 0; r < 3; r += 1) {
        for (let c = 0; c < 4; c += 1) {
          const val = tiles[r][c];
          const tx = 28 + c * 68;
          const ty = top + 10 + r * 48;
          ctx.fillStyle = palette[val] ?? "#CBD5E1";
          drawRoundedRect(ctx, tx, ty, 60, 40, 6);
          ctx.fill();
          ctx.font = "bold 16px system-ui, sans-serif";
          ctx.fillStyle = val <= 4 ? "#334155" : "#FFFFFF";
          ctx.fillText(String(val), tx + 30, ty + 26);
        }
      }
      ctx.textAlign = "left";
      break;
    }

    case "whack": {
      ctx.textAlign = "center";
      for (let r = 0; r < 2; r += 1) {
        for (let c = 0; c < 3; c += 1) {
          const hx = 68 + c * 92;
          const hy = top + 46 + r * 66;
          ctx.fillStyle = "#0F172A";
          ctx.beginPath();
          ctx.ellipse(hx, hy + 14, 32, 13, 0, 0, Math.PI * 2);
          ctx.fill();
          if ((r === 0 && c === 1) || (r === 1 && c === 0) || (r === 1 && c === 2)) {
            ctx.font = "30px system-ui, sans-serif";
            ctx.fillText(r === 0 ? "🐛" : c === 2 ? "🌟" : "🦆", hx, hy + 8);
          }
        }
      }
      ctx.textAlign = "left";
      break;
    }

    case "tetris": {
      // Giếng xếp gạch ở giữa
      ctx.fillStyle = "#07101A";
      ctx.fillRect(92, top + 6, 136, bodyH - 12);
      const blocks: [number, number, string][] = [
        [0, 5, "#06B6D4"], [1, 5, "#06B6D4"], [2, 5, "#06B6D4"], [3, 5, "#06B6D4"],
        [4, 5, "#F59E0B"], [5, 5, "#F59E0B"], [4, 4, "#F59E0B"], [5, 4, "#F59E0B"],
        [1, 4, "#E07A5F"], [2, 4, "#E07A5F"], [2, 3, "#E07A5F"], [3, 4, "#E07A5F"],
        [2, 1, "#22C55E"], [3, 1, "#22C55E"], [3, 2, "#22C55E"], [4, 2, "#22C55E"],
      ];
      for (const [bx, by, col] of blocks) {
        ctx.fillStyle = col;
        drawRoundedRect(ctx, 98 + bx * 21, top + 12 + by * 23, 19, 21, 3);
        ctx.fill();
      }
      break;
    }

    case "pixel_art": {
      const heart = [
        "01100110",
        "11111111",
        "11111111",
        "01111110",
        "00111100",
        "00011000",
      ];
      // Bảng màu bên trái
      const pal = ["#EC4899", "#F59E0B", "#22C55E", "#38BDF8", "#FFFFFF"];
      pal.forEach((col, i) => {
        ctx.fillStyle = col;
        drawRoundedRect(ctx, 18, top + 14 + i * 28, 22, 22, 4);
        ctx.fill();
      });
      // Lưới vẽ pixel
      for (let r = 0; r < heart.length; r += 1) {
        for (let c = 0; c < heart[r].length; c += 1) {
          ctx.fillStyle =
            heart[r][c] === "1"
              ? "#F43F5E"
              : (r + c) % 2 === 0
                ? "#334155"
                : "#1E293B";
          ctx.fillRect(92 + c * 22, top + 16 + r * 22, 20, 20);
        }
      }
      break;
    }

    case "piano": {
      // Sóng nhạc equalizer trên cùng
      const eq = [32, 54, 42, 66, 48, 60, 36, 52, 28, 44];
      eq.forEach((eh, i) => {
        ctx.fillStyle = i % 2 === 0 ? "#10B981" : "#38BDF8";
        drawRoundedRect(ctx, 20 + i * 28, top + 72 - eh, 18, eh, 4);
        ctx.fill();
      });
      // Phím đàn trắng & đen ở dưới
      for (let k = 0; k < 8; k += 1) {
        ctx.fillStyle = k === 2 ? "#A7F3D0" : "#FFFFFF";
        ctx.fillRect(16 + k * 36, h - 72, 33, 66);
      }
      [0, 1, 3, 4, 5].forEach((k) => {
        ctx.fillStyle = "#0F172A";
        ctx.fillRect(39 + k * 36, h - 72, 20, 40);
      });
      break;
    }

    case "space_shooter": {
      // Sao nền
      ctx.fillStyle = "#FFFFFF";
      for (let s = 0; s < 16; s += 1) {
        ctx.fillRect((s * 43) % w, top + ((s * 29) % bodyH), 2, 2);
      }
      // Quái vật pixel
      ctx.fillStyle = "#F43F5E";
      for (let c = 0; c < 5; c += 1) {
        drawRoundedRect(ctx, 38 + c * 52, top + 18, 28, 18, 4);
        ctx.fill();
      }
      // Tia laser & phi thuyền
      ctx.fillStyle = "#FACC15";
      ctx.fillRect(158, top + 58, 5, 42);
      ctx.fillStyle = "#38BDF8";
      ctx.beginPath();
      ctx.moveTo(160, h - 46);
      ctx.lineTo(136, h - 14);
      ctx.lineTo(184, h - 14);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case "maze": {
      ctx.strokeStyle = "#14B8A6";
      ctx.lineWidth = 6;
      ctx.strokeRect(26, top + 14, w - 52, bodyH - 28);
      ctx.beginPath();
      ctx.moveTo(90, top + 14);
      ctx.lineTo(90, top + 100);
      ctx.moveTo(155, top + 54);
      ctx.lineTo(155, h - 14);
      ctx.moveTo(222, top + 14);
      ctx.lineTo(222, top + 96);
      ctx.stroke();
      ctx.font = "22px system-ui, sans-serif";
      ctx.fillText("🤖", 42, top + 64);
      ctx.fillText("⭐", 112, top + 118);
      ctx.fillText("🏁", 242, h - 26);
      break;
    }

    case "caro": {
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 2;
      const cell = 28;
      const ox = 90;
      const oy = top + 10;
      for (let i = 0; i <= 5; i += 1) {
        ctx.beginPath();
        ctx.moveTo(ox + i * cell, oy);
        ctx.lineTo(ox + i * cell, oy + 5 * cell);
        ctx.moveTo(ox, oy + i * cell);
        ctx.lineTo(ox + 5 * cell, oy + i * cell);
        ctx.stroke();
      }
      ctx.font = "bold 20px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#E07A5F";
      ctx.fillText("X", ox + 14, oy + 22);
      ctx.fillText("X", ox + 42, oy + 50);
      ctx.fillText("X", ox + 70, oy + 78);
      ctx.fillStyle = "#38BDF8";
      ctx.fillText("O", ox + 70, oy + 22);
      ctx.fillText("O", ox + 42, oy + 78);
      ctx.textAlign = "left";
      break;
    }

    case "simon": {
      const cx = w / 2;
      const cy = top + bodyH / 2;
      const pads: [number, number, string][] = [
        [Math.PI, Math.PI * 1.5, "#10B981"],
        [Math.PI * 1.5, Math.PI * 2, "#E07A5F"],
        [0, Math.PI * 0.5, "#38BDF8"],
        [Math.PI * 0.5, Math.PI, "#F59E0B"],
      ];
      for (const [a1, a2, col] of pads) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, 62, a1 + 0.06, a2 - 0.06);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = "#0F172A";
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case "particles": {
      const bursts: [number, number, string][] = [
        [86, top + 64, "#F97316"],
        [182, top + 98, "#38BDF8"],
        [248, top + 54, "#FACC15"],
      ];
      for (const [bx, by, col] of bursts) {
        ctx.strokeStyle = col;
        ctx.lineWidth = 3;
        for (let k = 0; k < 10; k += 1) {
          const ang = (k / 10) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(bx + Math.cos(ang) * 8, by + Math.sin(ang) * 8);
          ctx.lineTo(bx + Math.cos(ang) * 34, by + Math.sin(ang) * 34);
          ctx.stroke();
        }
      }
      break;
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Vẽ các nét bút bảng trắng dùng chung lên Canvas texture 3D kèm ghi chú góc dễ thương. */
export function drawWhiteboardCanvas(
  canvas: HTMLCanvasElement,
  strokes: WhiteboardStroke[],
  classCode: string
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = "#FCFDFD";
  ctx.fillRect(0, 0, w, h);

  // Lưới chấm mảnh kiểu bảng kiến trúc
  ctx.fillStyle = "#DCE5E8";
  for (let gx = 32; gx < w; gx += 36) {
    for (let gy = 68; gy < h; gy += 36) {
      ctx.fillRect(gx, gy, 2, 2);
    }
  }

  // Thanh tiêu đề màu xanh Teal sạch sẽ
  ctx.fillStyle = "#E6F4F6";
  ctx.fillRect(0, 0, w, 54);
  ctx.fillStyle = "#2B8A9C";
  ctx.fillRect(0, 52, w, 3);
  ctx.font = "bold 23px system-ui, sans-serif";
  ctx.fillStyle = "#143642";
  ctx.fillText(`✏️ Bảng Trắng · Lớp ${classCode}  (Nhấn E hoặc Click để vẽ chung)`, 24, 35);

  // Tờ giấy note vàng nhỏ gắn nam châm góc trên phải
  ctx.save();
  ctx.translate(w - 135, 68);
  ctx.rotate(0.04);
  ctx.fillStyle = "#FEF08A";
  ctx.fillRect(0, 0, 112, 74);
  ctx.fillStyle = "#E07A5F";
  ctx.beginPath();
  ctx.arc(56, 10, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = "bold 14px system-ui, sans-serif";
  ctx.fillStyle = "#78350F";
  ctx.fillText("Code sạch,", 14, 38);
  ctx.fillText("chơi vui! ✦", 14, 58);
  ctx.restore();

  if (strokes.length === 0) {
    ctx.textAlign = "center";
    ctx.font = "500 26px system-ui, sans-serif";
    ctx.fillStyle = "#94A3B8";
    ctx.fillText("Vẽ sơ đồ thuật toán hoặc ký tên kỷ niệm tại đây!", w / 2, h / 2 + 12);
    ctx.textAlign = "left";
    return;
  }

  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const stroke of strokes) {
    if (stroke.points.length < 2) continue;
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = stroke.width;
    ctx.beginPath();
    ctx.moveTo(stroke.points[0][0] * w, stroke.points[0][1] * h);
    for (let i = 1; i < stroke.points.length; i += 1) {
      ctx.lineTo(stroke.points[i][0] * w, stroke.points[i][1] * h);
    }
    ctx.stroke();
  }
}
