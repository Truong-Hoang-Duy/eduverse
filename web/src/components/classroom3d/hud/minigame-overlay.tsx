"use client";

import { Download, Trophy, X } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  TEAM_META,
  computeLeaderboard,
  computeTurfPercentages,
} from "@/lib/classroom3d/minigames";
import type { MiniGameState } from "@/lib/classroom3d/types";

/**
 * Bảng HUD nổi cho Mini-Games 3D (Quiz Arena, Bug Smash, Code Freeze) + đếm ngược Photo Booth & xem trước ảnh PNG.
 */
export function MiniGameOverlay({
  activeGame,
  photoBoothCountdown,
  capturedPhotoUrl,
  classCode,
  toastBanner,
  onClosePhoto,
}: {
  activeGame: MiniGameState | null;
  photoBoothCountdown: number | null;
  capturedPhotoUrl: string | null;
  classCode: string;
  toastBanner: string | null;
  onClosePhoto: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!activeGame) return undefined;
    const t = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(t);
  }, [activeGame]);

  const handleDownloadPhoto = () => {
    if (!capturedPhotoUrl) return;
    const a = document.createElement("a");
    a.href = capturedPhotoUrl;
    a.download = `anh-ky-niem-3d-lop-${classCode}.png`;
    a.click();
  };

  return (
    <>
      {/* Thông báo nhanh nổi ở giữa trên */}
      {toastBanner && (
        <div className="pointer-events-none fixed top-16 left-1/2 z-30 -translate-x-1/2 rounded-full border border-amber-300/60 bg-slate-950/90 px-4 py-1.5 text-xs font-bold text-amber-200 shadow-xl backdrop-blur-md">
          {toastBanner}
        </div>
      )}

      {/* Đếm ngược Chụp ảnh Kỷ niệm 3 - 2 - 1 */}
      {photoBoothCountdown !== null && photoBoothCountdown > 0 && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center">
          <div className="flex flex-col items-center gap-2 rounded-3xl border border-amber-300/60 bg-slate-950/80 px-10 py-6 text-center text-white shadow-2xl backdrop-blur-md">
            <div className="text-sm font-bold tracking-wider text-amber-300 uppercase">
              📸 Cười tươi vẫy tay nào cả lớp ơi!
            </div>
            <div className="text-7xl font-black text-white">{photoBoothCountdown}</div>
          </div>
        </div>
      )}

      {/* Modal tải ảnh Kỷ niệm PNG vừa chụp */}
      {capturedPhotoUrl && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-3xl overflow-hidden rounded-3xl border border-white/15 bg-slate-900 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
              <div>
                <h3 className="text-base font-bold">📸 Ảnh Kỷ niệm 3D · Lớp {classCode}</h3>
                <p className="text-xs text-slate-400">
                  Tải ngay file PNG sắc nét để gửi vào nhóm Zalo lớp & phụ huynh!
                </p>
              </div>
              <Button
                size="icon-sm"
                variant="ghost"
                onClick={onClosePhoto}
                className="rounded-full text-slate-300 hover:bg-white/10"
              >
                <X className="size-4" />
              </Button>
            </div>
            <div className="bg-slate-950 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={capturedPhotoUrl}
                alt={`Ảnh kỷ niệm lớp ${classCode}`}
                className="w-full rounded-2xl border border-white/15 object-contain"
              />
            </div>
            <div className="flex justify-end gap-2 border-t border-white/10 px-5 py-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={onClosePhoto}
                className="text-slate-300 hover:bg-white/10"
              >
                Đóng
              </Button>
              <Button
                size="sm"
                onClick={handleDownloadPhoto}
                className="gap-1.5 bg-indigo-600 text-white hover:bg-indigo-500"
              >
                <Download className="size-4" />
                Tải ảnh PNG
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* HUD Đấu trường Trắc nghiệm 3D */}
      {activeGame?.kind === "quiz_arena" && (
        <div className="pointer-events-none fixed top-16 left-1/2 z-20 w-[640px] max-w-[92vw] -translate-x-1/2 rounded-2xl border border-indigo-400/40 bg-slate-950/88 p-3 text-white shadow-2xl backdrop-blur-md">
          {activeGame.status === "finished" ? (
            <div className="space-y-2 text-center">
              <div className="flex items-center justify-center gap-1.5 text-sm font-black text-amber-300">
                <Trophy className="size-4" />
                <span>BẢNG XẾP HẠNG ĐẤU TRƯỜNG TRẮC NGHIỆM</span>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {computeLeaderboard(activeGame.scores, 3).map((item) => (
                  <span
                    key={item.userId}
                    className="rounded-full border border-amber-300/40 bg-amber-500/15 px-3 py-1 text-xs font-bold"
                  >
                    #{item.rank} {item.name} · {item.score}đ
                  </span>
                ))}
              </div>
            </div>
          ) : (
            (() => {
              const q = activeGame.questions[activeGame.currentIndex];
              if (!q) return null;
              const remSec = Math.max(
                0,
                Math.ceil((activeGame.phaseEndsAt - now) / 1000)
              );
              const letters = ["A", "B", "C", "D"];
              const colors = [
                "border-red-400/60 bg-red-500/20",
                "border-blue-400/60 bg-blue-500/20",
                "border-amber-400/60 bg-amber-500/20",
                "border-emerald-400/60 bg-emerald-500/20",
              ];
              return (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-indigo-300">
                    <span>
                      ⚡ Câu {activeGame.currentIndex + 1}/{activeGame.questions.length}
                    </span>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-amber-300">
                      {activeGame.status === "question"
                        ? `⏱ ${remSec}s — Chạy vào ô đáp án!`
                        : "✨ Công bố đáp án"}
                    </span>
                  </div>
                  <div className="text-sm font-bold leading-snug">{q.question}</div>
                  <div className="grid grid-cols-2 gap-1.5 text-xs">
                    {q.options.map((opt, idx) => {
                      const isCorrect =
                        activeGame.status === "reveal" && idx === q.correctIndex;
                      return (
                        <div
                          key={idx}
                          className={`rounded-xl border px-2.5 py-1.5 font-medium ${
                            isCorrect
                              ? "border-emerald-300 bg-emerald-500/40 font-bold text-white"
                              : colors[idx]
                          }`}
                        >
                          <span className="mr-1.5 font-black">{letters[idx]}.</span>
                          {opt}
                        </div>
                      );
                    })}
                  </div>
                  {activeGame.status === "reveal" && q.explanation && (
                    <div className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] text-emerald-200">
                      💡 {q.explanation}
                    </div>
                  )}
                </div>
              );
            })()
          )}
        </div>
      )}

      {/* HUD 🐉 BOSS RAID: DIỆT TRÙM MEGA BUG 404 */}
      {activeGame?.kind === "boss_raid" && (
        <div className="pointer-events-none fixed top-16 left-1/2 z-20 w-[560px] max-w-[92vw] -translate-x-1/2 space-y-1.5 rounded-2xl border border-rose-400/50 bg-slate-950/90 p-3 text-white shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between gap-2 text-xs font-black">
            <span className="text-rose-300">
              {activeGame.status === "victory"
                ? "🏆 CHIẾN THẮNG! ĐÃ HẠ GỤC MEGA BUG 404!"
                : `🐉 BOSS RAID: ${activeGame.bossName}`}
            </span>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-amber-300">
              {activeGame.status === "victory"
                ? "🎉 SERVER ĐÃ AN TOÀN!"
                : `⏱ ${Math.max(0, Math.ceil((activeGame.endsAt - now) / 1000))}s`}
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-gradient-to-r from-rose-500 via-orange-500 to-amber-400 transition-all"
              style={{
                width: `${
                  activeGame.maxHp > 0
                    ? Math.max(0, (activeGame.hp / activeGame.maxHp) * 100)
                    : 0
                }%`,
              }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
            <span>
              Space nhảy né Laser · Nhặt Ngọc xanh (-3 HP) hoặc bấm <strong>[F]</strong> bắn Boss (-1 HP)!
            </span>
            <span className="font-mono font-bold text-rose-200">
              {activeGame.hp}/{activeGame.maxHp} HP
            </span>
          </div>
          {Object.keys(activeGame.damageByUser).length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {computeLeaderboard(
                Object.fromEntries(
                  Object.entries(activeGame.damageByUser).map(([id, d]) => [
                    id,
                    { name: d.name, score: d.damage },
                  ])
                ),
                3
              ).map((entry) => (
                <span
                  key={entry.userId}
                  className="rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-bold text-amber-200"
                >
                  #{entry.rank} {entry.name}: {entry.score} sát thương
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* HUD 🌋 SÀN DUNG NHAM CODE (FLOOR IS LAVA) */}
      {activeGame?.kind === "lava_floor" && (
        <div className="pointer-events-none fixed top-16 left-1/2 z-20 flex max-w-[92vw] -translate-x-1/2 flex-wrap items-center justify-center gap-3 rounded-2xl border border-orange-400/60 bg-slate-950/90 px-4 py-2.5 text-white shadow-2xl backdrop-blur-md">
          <span className="text-xs font-black text-orange-300">
            🌋 SÀN DUNG NHAM · VÒNG {activeGame.round}/6
          </span>
          {activeGame.status === "finished" ? (
            <span className="rounded-full bg-emerald-500/30 px-3 py-0.5 text-xs font-bold text-emerald-200">
              🏆 Hoàn tất sinh tồn!
            </span>
          ) : activeGame.phase === "countdown" ? (
            <span className="rounded-full bg-amber-400/25 px-3 py-0.5 text-xs font-bold text-amber-200">
              ⚠️ Chạy tới ô xanh <code className="font-mono">{activeGame.safeSymbolHint}</code> ({Math.max(0, Math.ceil((activeGame.phaseEndsAt - now) / 1000))}s)
            </span>
          ) : (
            <span className="rounded-full bg-rose-600 px-3 py-0.5 text-xs font-black text-white">
              🔥 DUNG NHAM BÙNG NỔ — ĐỪNG RƠI XUỐNG!
            </span>
          )}
          <span className="text-[11px] text-slate-300">
            Bị loại: {Object.keys(activeGame.eliminated).length}
          </span>
        </div>
      )}

      {/* HUD 💎 ĐUA SĂN NGỌC CODE SIÊU TỐC */}
      {activeGame?.kind === "gem_rush" && (
        <div className="pointer-events-none fixed top-16 left-1/2 z-20 w-[560px] max-w-[92vw] -translate-x-1/2 space-y-1.5 rounded-2xl border border-sky-400/50 bg-slate-950/90 px-4 py-2.5 text-white shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between text-xs font-black">
            <span className="text-sky-300">
              💎 ĐUA SĂN NGỌC CODE · ĐỢT {activeGame.wave}
            </span>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-amber-300">
              {activeGame.status === "finished"
                ? "🏆 Hết giờ!"
                : `⏱ ${Math.max(0, Math.ceil((activeGame.endsAt - now) / 1000))}s`}
            </span>
          </div>
          <div className="text-[11px] text-slate-300">
            💎 +10đ · 🌟 Đạp Bệ Phóng lấy Sao trên cao +30đ · ⚡ Nam châm + Turbo · Ăn liên tiếp x4 Combo!
          </div>
          {Object.keys(activeGame.scores).length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {computeLeaderboard(
                Object.fromEntries(
                  Object.entries(activeGame.scores).map(([id, s]) => [
                    id,
                    { name: s.name, score: s.score },
                  ])
                ),
                3
              ).map((entry) => (
                <span
                  key={entry.userId}
                  className="rounded-full bg-sky-500/20 px-2.5 py-0.5 text-[10px] font-bold text-sky-100"
                >
                  #{entry.rank} {entry.name}: {entry.score}đ
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* HUD 🎨 TÔ MÀU CHIẾM LÃNH THỔ (SPLATOON TURF WAR) */}
      {activeGame?.kind === "turf_war" &&
        (() => {
          const pct = computeTurfPercentages(activeGame.tiles);
          const remSec = Math.max(0, Math.ceil((activeGame.endsAt - now) / 1000));
          return (
            <div className="pointer-events-none fixed top-16 left-1/2 z-20 w-[560px] max-w-[92vw] -translate-x-1/2 space-y-1.5 rounded-2xl border border-sky-400/50 bg-slate-950/90 px-4 py-2.5 text-white shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between text-xs font-black">
                <span className="text-sky-300">
                  🔵 Đội Xanh {pct.bluePct}%
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-amber-300">
                  {activeGame.status === "finished"
                    ? pct.bluePct > pct.orangePct
                      ? "🏆 Đội Xanh thắng!"
                      : pct.orangePct > pct.bluePct
                        ? "🏆 Đội Cam thắng!"
                        : "🤝 Hòa!"
                    : `🎨 TÔ MÀU · ⏱ ${remSec}s`}
                </span>
                <span className="text-orange-300">
                  {pct.orangePct}% Đội Cam 🟠
                </span>
              </div>
              <div className="relative h-3.5 w-full overflow-hidden rounded-full bg-slate-700">
                <div
                  className="absolute top-0 bottom-0 left-0 bg-sky-400 transition-all"
                  style={{ width: `${pct.bluePct}%` }}
                />
                <div
                  className="absolute top-0 right-0 bottom-0 bg-orange-400 transition-all"
                  style={{ width: `${pct.orangePct}%` }}
                />
              </div>
              <div className="text-center text-[11px] text-slate-300">
                Chạy qua ô gạch để tô màu đội mình · Bấm <strong>[F]</strong> ném Bom Sơn tô 3 ô!
              </div>
            </div>
          );
        })()}

      {/* HUD 🚩 CƯỚP CỜ MÃ NGUỒN (GIMKIT / ROBLOX CAPTURE THE CODE) */}
      {activeGame?.kind === "capture_flag" && (
        <div className="pointer-events-none fixed top-16 left-1/2 z-20 w-[560px] max-w-[92vw] -translate-x-1/2 space-y-1.5 rounded-2xl border border-indigo-400/50 bg-slate-950/90 px-4 py-2.5 text-white shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between text-xs font-black">
            <span className="text-sky-300">
              {TEAM_META.blue.emoji} Đội Xanh: {activeGame.scores.blue}/{activeGame.targetScore}
            </span>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-amber-300">
              {activeGame.status === "finished"
                ? activeGame.scores.blue > activeGame.scores.orange
                  ? "🏆 Đội Xanh vô địch!"
                  : activeGame.scores.orange > activeGame.scores.blue
                    ? "🏆 Đội Cam vô địch!"
                    : "🤝 Hòa!"
                : `🚩 CƯỚP CỜ · ⏱ ${Math.max(0, Math.ceil((activeGame.endsAt - now) / 1000))}s`}
            </span>
            <span className="text-orange-300">
              {activeGame.scores.orange}/{activeGame.targetScore} Đội Cam {TEAM_META.orange.emoji}
            </span>
          </div>
          <div className="text-center text-[11px] text-slate-300">
            Cướp cờ ở căn cứ đối thủ mang về nhà ghi điểm · Bấm <strong>[F]</strong> hoặc chạm cản địch cầm cờ!
          </div>
        </div>
      )}

      {/* HUD Đèn Đỏ - Đèn Xanh */}
      {activeGame?.kind === "code_freeze" && (
        <div
          className={`pointer-events-none fixed top-16 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded-2xl border-2 px-5 py-2 text-sm font-black text-white shadow-2xl backdrop-blur-md ${
            activeGame.status === "red"
              ? "border-rose-300 bg-rose-700/90"
              : "border-emerald-300 bg-emerald-700/90"
          }`}
        >
          <span>
            {activeGame.status === "red"
              ? "🔴 ĐÈN ĐỎ — ĐỨNG IM!"
              : "🟢 ĐÈN XANH — CHẠY LÊN VẠCH ĐÍCH!"}
          </span>
          {activeGame.winners.length > 0 && (
            <span className="rounded-full bg-black/30 px-2.5 py-0.5 text-xs">
              🏆 Về đích: {activeGame.winners.length}
            </span>
          )}
        </div>
      )}

      {/* HUD 🌉 CẦU KÍNH THUẬT TOÁN (GLASS BRIDGE) */}
      {activeGame?.kind === "glass_bridge" && (
        <div className="pointer-events-none fixed top-16 left-1/2 z-20 w-[560px] max-w-[92vw] -translate-x-1/2 space-y-1.5 rounded-2xl border border-cyan-400/50 bg-slate-950/90 px-4 py-2.5 text-white shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between text-xs font-black">
            <span className="text-cyan-300">🌉 CẦU KÍNH THUẬT TOÁN (6 BẬC)</span>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-amber-300">
              {activeGame.status === "finished"
                ? "🏆 Đã kết thúc!"
                : `⏱ ${Math.max(0, Math.ceil((activeGame.endsAt - now) / 1000))}s`}
            </span>
            <span className="text-emerald-300">
              🏆 Qua cầu: {activeGame.finishers.length} bạn
            </span>
          </div>
          <div className="text-center text-[11px] text-slate-300">
            Đọc câu đố trên mỗi bậc → Nhảy (<strong>Space</strong>) lên tấm kính có đáp án ĐÚNG để tiến về Đích Vàng!
          </div>
          {activeGame.finishers.length > 0 && (
            <div className="flex flex-wrap justify-center gap-1.5 pt-0.5 text-[11px] font-bold text-amber-300">
              {activeGame.finishers.slice(0, 4).map((f, idx) => (
                <span
                  key={f.userId}
                  className="rounded-full bg-amber-500/20 px-2.5 py-0.5"
                >
                  #{idx + 1} {f.name}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* HUD 🛠️ GIẢI CỨU TRẠM SERVER (CO-OP SERVER RESCUE) */}
      {activeGame?.kind === "server_rescue" && (
        <div className="pointer-events-none fixed top-16 left-1/2 z-20 w-[560px] max-w-[92vw] -translate-x-1/2 space-y-1.5 rounded-2xl border border-rose-400/50 bg-slate-950/90 px-4 py-2.5 text-white shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between text-xs font-black">
            <span className="text-rose-300">
              🔥 Nhiệt độ Lõi: {Math.round(activeGame.coreHeat)}%
            </span>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-amber-300">
              {activeGame.status === "victory"
                ? "🏆 CỨU TRẠM SERVER THÀNH CÔNG!"
                : activeGame.status === "defeat"
                  ? "💥 QUÁ TẢI NHIỆT ĐỘ!"
                  : `🛠️ ĐÃ VÁ: ${activeGame.patchedCount}/${activeGame.targetPatches} · ⏱ ${Math.max(0, Math.ceil((activeGame.endsAt - now) / 1000))}s`}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all"
              style={{
                width: `${Math.min(100, (activeGame.patchedCount / Math.max(1, activeGame.targetPatches)) * 100)}%`,
              }}
            />
          </div>
          <div className="text-center text-[11px] text-slate-300">
            Chạy tới các tủ Server đang đỏ lửa bấm <strong>[E]</strong> để vá Bug (hoặc bắn <strong>[F]</strong> hạ nhiệt)!
          </div>
        </div>
      )}
    </>
  );
}
