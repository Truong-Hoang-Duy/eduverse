"use client";

import {
  Bell,
  Camera,
  ChevronDown,
  ChevronUp,
  Compass,
  Dices,
  Flag,
  Flame,
  Gem,
  Lock,
  Megaphone,
  MessageSquare,
  MonitorPlay,
  Paintbrush,
  PartyPopper,
  Presentation,
  Skull,
  Sparkles,
  StopCircle,
  TrafficCone,
  Unlock,
  Users,
  Zap,
} from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { MAP_THEME_OPTIONS } from "@/lib/classroom3d/emotes";
import type {
  ClassroomProjectItem,
  MapThemeId,
  PlayerState,
  RoomMode,
  RoomState,
} from "@/lib/classroom3d/types";

export interface TeacherCommandBarProps {
  roomState: RoomState;
  players: PlayerState[];
  projects: ClassroomProjectItem[];
  isGeneratingQuiz: boolean;
  onSetMode: (mode: RoomMode) => void;
  onSetMapTheme: (theme: MapThemeId) => void;
  onToggleFreeChat: () => void;
  onGatherClass: () => void;
  onTriggerFireworks: () => void;
  onRingBell: () => void;
  onFocusRaisedHand: () => void;
  onSpinSpotlight: () => void;
  onSplitTeams: (count: number | null) => void;
  onPresentProject: (project: ClassroomProjectItem | null) => void;
  onStartQuizAi: (topicHint: string) => void;
  onAdvanceQuiz: () => void;
  onStartBossRaid: () => void;
  onStartTurfWar: () => void;
  onStartCaptureFlag: () => void;
  onStartLavaFloor: () => void;
  onStartGemRush: () => void;
  onStartCodeFreeze: () => void;
  onToggleCodeFreezeLight: () => void;
  onStopMiniGame: () => void;
  onStartPhotoBooth: () => void;
}

type DockSection = "control" | "stage" | "games" | "world";

export function TeacherCommandBar({
  roomState,
  players,
  projects,
  isGeneratingQuiz,
  onSetMode,
  onSetMapTheme,
  onToggleFreeChat,
  onGatherClass,
  onTriggerFireworks,
  onRingBell,
  onFocusRaisedHand,
  onSpinSpotlight,
  onSplitTeams,
  onPresentProject,
  onStartQuizAi,
  onAdvanceQuiz,
  onStartBossRaid,
  onStartTurfWar,
  onStartCaptureFlag,
  onStartLavaFloor,
  onStartGemRush,
  onStartCodeFreeze,
  onToggleCodeFreezeLight,
  onStopMiniGame,
  onStartPhotoBooth,
}: TeacherCommandBarProps) {
  const [expanded, setExpanded] = useState(false);
  const [section, setSection] = useState<DockSection>("control");
  const [quizHint, setQuizHint] = useState("");

  const raisedHandCount = players.filter(
    (p) => p.emote === "raise_hand" && p.role === "student"
  ).length;

  return (
    <div
      className={`pointer-events-auto overflow-hidden rounded-2xl border border-teal-400/35 bg-slate-950/88 text-white shadow-2xl backdrop-blur-md transition-all ${
        expanded ? "w-[300px] max-w-[92vw]" : "w-auto"
      }`}
    >
      {/* Nút thu gọn mặc định (không choán màn hình 3D!) */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between gap-2 bg-gradient-to-r from-teal-600/95 to-cyan-700/95 px-3.5 py-2 text-left text-xs font-bold"
      >
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span>👑</span>
          <span>{expanded ? "Điều khiển Giáo viên" : "Điều khiển"}</span>
          {raisedHandCount > 0 && (
            <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-black text-slate-950">
              🙋 {raisedHandCount}
            </span>
          )}
        </span>
        {expanded ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
      </button>

      {expanded && (
        <div className="space-y-2.5 p-2.5 text-xs">
          {/* 4 tab gọn trong dock */}
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-white/5 p-1">
            {(
              [
                ["control", "Lớp học"],
                ["stage", "Demo Day"],
                ["games", "Mini-Game"],
                ["world", "Map & Ảnh"],
              ] as [DockSection, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSection(id)}
                className={`rounded-lg py-1 text-[11px] font-semibold transition-colors ${
                  section === id
                    ? "bg-teal-600 text-white shadow-xs"
                    : "text-slate-300 hover:bg-white/10"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* 1) ĐIỀU KHIỂN LỚP HỌC & KỶ LUẬT */}
          {section === "control" && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ["free", "Tự do", Unlock],
                    ["focus_code", "Tập trung code", MonitorPlay],
                    ["demo_day", "Demo Day", Presentation],
                    ["locked", "Khóa phòng", Lock],
                  ] as const
                ).map(([mode, label, Icon]) => {
                  const active = roomState.mode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onSetMode(mode)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 font-semibold transition-colors ${
                        active
                          ? "border-teal-400 bg-teal-500/30 text-white"
                          : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                      }`}
                    >
                      <Icon className="size-3.5" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={onGatherClass}
                  className="justify-start gap-1.5 bg-white/8 text-white hover:bg-white/15"
                >
                  <Megaphone className="size-3.5 text-sky-400" />
                  Tập hợp lớp
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={onTriggerFireworks}
                  className="justify-start gap-1.5 bg-white/8 text-white hover:bg-white/15"
                >
                  <PartyPopper className="size-3.5 text-pink-400" />
                  Pháo hoa lớp
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={onRingBell}
                  className="justify-start gap-1.5 bg-white/8 text-white hover:bg-white/15"
                >
                  <Bell className="size-3.5 text-amber-400" />
                  Rung chuông
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={onFocusRaisedHand}
                  className="justify-start gap-1.5 bg-white/8 text-white hover:bg-white/15"
                >
                  <Compass className="size-3.5 text-emerald-400" />
                  Tới HV giơ tay
                </Button>
              </div>

              <button
                type="button"
                onClick={onToggleFreeChat}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-1.5 font-medium ${
                  roomState.freeChatEnabled
                    ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                    : "border-white/10 bg-white/5 text-slate-300"
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <MessageSquare className="size-3.5" />
                  Chat tự do (có lọc ngôn từ)
                </span>
                <span className="font-bold">
                  {roomState.freeChatEnabled ? "BẬT" : "TẮT"}
                </span>
              </button>
            </div>
          )}

          {/* 2) DEMO DAY & RANDOM SPOTLIGHT / CHIA NHÓM */}
          {section === "stage" && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                <Button
                  size="xs"
                  onClick={onSpinSpotlight}
                  className="gap-1.5 bg-amber-500 text-slate-950 hover:bg-amber-400"
                >
                  <Dices className="size-3.5" />
                  Quay Spotlight
                </Button>
                {roomState.randomGroups ? (
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => onSplitTeams(null)}
                    className="border-white/20 bg-white/5 text-white hover:bg-white/15"
                  >
                    Tắt vùng Đội
                  </Button>
                ) : (
                  <Button
                    size="xs"
                    onClick={() => onSplitTeams(3)}
                    className="gap-1.5 bg-indigo-600 text-white hover:bg-indigo-500"
                  >
                    <Users className="size-3.5" />
                    Chia 3 đội A-C
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-1">
                <span className="text-[11px] text-slate-400">Chia nhanh:</span>
                {[2, 3, 4].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => onSplitTeams(n)}
                    className="rounded-lg bg-white/10 px-2 py-0.5 text-[11px] font-bold hover:bg-indigo-600"
                  >
                    {n} đội
                  </button>
                ))}
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-300">
                  <span>Mời lên sân khấu Demo Day ({projects.length} SP):</span>
                  {roomState.presentationProjectId && (
                    <button
                      type="button"
                      onClick={() => onPresentProject(null)}
                      className="text-rose-300 hover:underline"
                    >
                      Hạ màn chiếu
                    </button>
                  )}
                </div>
                <div className="max-h-32 space-y-1 overflow-y-auto pr-1">
                  {projects.length === 0 ? (
                    <p className="rounded-lg bg-white/5 p-2 text-[11px] text-slate-400">
                      Chưa có sản phẩm cuối khóa nào trong lớp.
                    </p>
                  ) : (
                    projects.map((p) => {
                      const active = roomState.presentationProjectId === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => onPresentProject(p)}
                          className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-[11px] transition-colors ${
                            active
                              ? "border-fuchsia-400 bg-fuchsia-500/30 text-white"
                              : "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
                          }`}
                        >
                          <span className="truncate font-semibold">
                            🎤 {p.authorName} — {p.name}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 3) MINI-GAMES 3D ÔN BÀI & GIẢI LAO */}
          {section === "games" && (
            <div className="space-y-2">
              {roomState.activeGame ? (
                <div className="space-y-2 rounded-xl border border-amber-400/35 bg-amber-500/10 p-2.5">
                  <div className="font-bold text-amber-200">
                    Đang chạy:{" "}
                    {roomState.activeGame.kind === "quiz_arena"
                      ? "⚡ Đấu trường Trắc nghiệm"
                      : roomState.activeGame.kind === "boss_raid"
                        ? "🐉 Boss Raid: Mega Bug 404"
                        : roomState.activeGame.kind === "turf_war"
                          ? "🎨 Tô Màu Lãnh Thổ (Splatoon)"
                          : roomState.activeGame.kind === "capture_flag"
                            ? "🚩 Cướp Cờ Mã Nguồn (CTF)"
                            : roomState.activeGame.kind === "lava_floor"
                              ? "🌋 Sàn Dung Nham Code"
                              : roomState.activeGame.kind === "gem_rush"
                                ? "💎 Đua Săn Ngọc Code"
                                : "🚦 Đèn Đỏ – Đèn Xanh"}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {roomState.activeGame.kind === "quiz_arena" &&
                      roomState.activeGame.status !== "finished" && (
                        <Button
                          size="xs"
                          onClick={onAdvanceQuiz}
                          className="bg-emerald-600 text-white hover:bg-emerald-500"
                        >
                          {roomState.activeGame.status === "question"
                            ? "Chấm & Công bố đáp án"
                            : "Câu tiếp theo →"}
                        </Button>
                      )}
                    {roomState.activeGame.kind === "code_freeze" && (
                      <Button
                        size="xs"
                        onClick={onToggleCodeFreezeLight}
                        className={
                          roomState.activeGame.status === "red"
                            ? "bg-emerald-600 text-white hover:bg-emerald-500"
                            : "bg-rose-600 text-white hover:bg-rose-500"
                        }
                      >
                        {roomState.activeGame.status === "red"
                          ? "Bật 🟢 Đèn Xanh"
                          : "Bật 🔴 Đèn Đỏ"}
                      </Button>
                    )}
                    <Button
                      size="xs"
                      variant="outline"
                      onClick={onStopMiniGame}
                      className="gap-1 border-rose-400/40 bg-rose-500/20 text-rose-100 hover:bg-rose-500/35"
                    >
                      <StopCircle className="size-3.5" />
                      Kết thúc game
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Game Đồng đội HOT nhất (Splatoon / Gimkit CTF / Boss Co-op) */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-bold tracking-wider text-sky-300 uppercase">
                      🏆 Game Đồng Đội (2 Đội & Co-op)
                    </div>
                    <Button
                      size="xs"
                      onClick={onStartTurfWar}
                      className="w-full justify-start gap-2 bg-gradient-to-r from-sky-500 to-orange-500 font-bold text-white hover:opacity-95"
                    >
                      <Paintbrush className="size-3.5 shrink-0" />
                      <span>🎨 Tô Màu Lãnh Thổ (Splatoon 60s)</span>
                    </Button>
                    <Button
                      size="xs"
                      onClick={onStartCaptureFlag}
                      className="w-full justify-start gap-2 bg-gradient-to-r from-indigo-500 to-rose-500 font-bold text-white hover:opacity-95"
                    >
                      <Flag className="size-3.5 shrink-0" />
                      <span>🚩 Cướp Cờ Mã Nguồn (CTF 2 Đội)</span>
                    </Button>
                    <Button
                      size="xs"
                      onClick={onStartBossRaid}
                      className="w-full justify-start gap-2 bg-gradient-to-r from-rose-600 to-orange-600 text-white hover:opacity-95"
                    >
                      <Skull className="size-3.5 shrink-0" />
                      <span>🐉 Boss Raid: Cả lớp Diệt Trùm</span>
                    </Button>
                  </div>

                  {/* Game Hành động & Sinh tồn */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                      🎮 Sinh tồn & Tốc độ (Fall Guys)
                    </div>
                    <Button
                      size="xs"
                      onClick={onStartLavaFloor}
                      className="w-full justify-start gap-2 bg-gradient-to-r from-amber-500 to-red-600 text-white hover:opacity-95"
                    >
                      <Flame className="size-3.5 shrink-0" />
                      <span>🌋 Sàn Dung Nham Code 5×5</span>
                    </Button>
                    <Button
                      size="xs"
                      onClick={onStartGemRush}
                      className="w-full justify-start gap-2 bg-gradient-to-r from-sky-500 to-indigo-600 text-white hover:opacity-95"
                    >
                      <Gem className="size-3.5 shrink-0" />
                      <span>💎 Đua Săn Ngọc & Sao Bay Cao 60s</span>
                    </Button>
                    <Button
                      size="xs"
                      onClick={onStartCodeFreeze}
                      className="w-full justify-start gap-2 bg-emerald-600 text-white hover:bg-emerald-500"
                    >
                      <TrafficCone className="size-3.5 shrink-0" />
                      <span>🚦 Đèn Đỏ – Đèn Xanh</span>
                    </Button>
                  </div>

                  {/* Trắc nghiệm AI ôn bài */}
                  <div className="space-y-1.5 rounded-xl border border-indigo-400/25 bg-indigo-500/10 p-2">
                    <input
                      type="text"
                      value={quizHint}
                      onChange={(e) => setQuizHint(e.target.value)}
                      placeholder="Chủ đề Quiz AI (trống = lấy từ buổi học)"
                      className="w-full rounded-lg border border-white/15 bg-slate-900/90 px-2.5 py-1.5 text-[11px] text-white placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none"
                    />
                    <Button
                      size="xs"
                      disabled={isGeneratingQuiz}
                      onClick={() => onStartQuizAi(quizHint)}
                      className="w-full gap-1.5 bg-indigo-600 text-white hover:bg-indigo-500"
                    >
                      <Zap className="size-3.5" />
                      {isGeneratingQuiz
                        ? "AI đang soạn 5 câu..."
                        : "⚡ Đấu trường Trắc nghiệm AI"}
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* 4) BẢN ĐỒ CHỦ ĐỀ & CHỤP ẢNH KỶ NIỆM */}
          {section === "world" && (
            <div className="space-y-2">
              <div className="space-y-1">
                <div className="text-[11px] font-semibold text-slate-300">
                  Phong cách Kiến trúc Phòng 3D ({MAP_THEME_OPTIONS.length}):
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {MAP_THEME_OPTIONS.map((theme) => (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => onSetMapTheme(theme.id)}
                      title={theme.description}
                      className={`rounded-xl border px-2 py-1.5 text-left text-[11px] font-semibold transition-colors ${
                        roomState.mapTheme === theme.id
                          ? "border-teal-400 bg-teal-500/30 text-white"
                          : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                      }`}
                    >
                      {theme.emoji} {theme.shortLabel}
                    </button>
                  ))}
                </div>
              </div>

              <Button
                size="sm"
                onClick={onStartPhotoBooth}
                disabled={roomState.photoBoothCountdown !== null}
                className="w-full gap-1.5 bg-gradient-to-r from-amber-400 via-orange-500 to-pink-500 font-bold text-slate-950 hover:opacity-95"
              >
                <Camera className="size-4" />
                {roomState.photoBoothCountdown !== null
                  ? `Đang đếm ngược ${roomState.photoBoothCountdown}...`
                  : "📸 Chụp ảnh Kỷ niệm Lớp 3D (PNG)"}
              </Button>
              <p className="flex items-center gap-1 text-[10px] text-slate-400">
                <Sparkles className="size-3 shrink-0 text-amber-300" />
                Tự xếp cả lớp vào phông nền kỷ niệm, đếm ngược 3–2–1 và tải ảnh PNG gửi Zalo!
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
