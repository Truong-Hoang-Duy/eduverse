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
  Power,
  Presentation,
  Skull,
  Sparkles,
  StopCircle,
  TrafficCone,
  Trophy,
  Unlock,
  Users,
  Video,
  Wrench,
  Zap,
} from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { MAP_THEME_OPTIONS } from "@/lib/classroom3d/emotes";
import { WEATHER_OPTIONS } from "@/lib/classroom3d/world-life-upgrades";
import type {
  ClassroomProjectItem,
  MapThemeId,
  PlayerState,
  RoomMode,
  RoomState,
  WeatherKind,
} from "@/lib/classroom3d/types";

export interface TeacherCommandBarProps {
  roomState: RoomState;
  players: PlayerState[];
  projects: ClassroomProjectItem[];
  isGeneratingQuiz: boolean;
  room3DEnabledForStudents?: boolean;
  onToggleRoom3DForStudents?: () => void;
  onSetMode: (mode: RoomMode) => void;
  onSetMapTheme: (theme: MapThemeId) => void;
  onToggleFreeChat: () => void;
  onGatherClass: () => void;
  onGatherAndFocusDesk?: () => void;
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
  onStartGlassBridge?: () => void;
  onStartServerRescue?: () => void;
  onToggleCodeFreezeLight: () => void;
  onStopMiniGame: () => void;
  onStartPhotoBooth: () => void;
  onStartFlycamTour?: () => void;
  isRecordingFlycam?: boolean;
  onSetWeather?: (weather: WeatherKind) => void;
  onSetBreakTimerMinutes?: (minutes: number | null) => void;
  onSpawnLessonBugs?: () => void;
  isSpawningBugs?: boolean;
  onOpenOscarCeremony?: () => void;
}

type DockSection = "control" | "stage" | "games" | "world";

export function TeacherCommandBar({
  roomState,
  players,
  projects,
  isGeneratingQuiz,
  room3DEnabledForStudents = true,
  onToggleRoom3DForStudents,
  onSetMode,
  onSetMapTheme,
  onToggleFreeChat,
  onGatherClass,
  onGatherAndFocusDesk,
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
  onStartGlassBridge,
  onStartServerRescue,
  onToggleCodeFreezeLight,
  onStopMiniGame,
  onStartPhotoBooth,
  onStartFlycamTour,
  isRecordingFlycam = false,
  onSetWeather,
  onSetBreakTimerMinutes,
  onSpawnLessonBugs,
  isSpawningBugs = false,
  onOpenOscarCeremony,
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
      {/* Nút thu gọn mặc định + Nút 1-Click TẬP TRUNG HỌC VIỆN luôn hiện sẵn cho Giáo viên! */}
      <div className="flex w-full items-center justify-between gap-1.5 bg-gradient-to-r from-teal-600/95 to-cyan-700/95 px-2.5 py-1.5">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex min-w-0 flex-1 items-center gap-1.5 py-0.5 text-left text-xs font-bold"
        >
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span>👑</span>
            <span>{expanded ? "Điều khiển GV" : "Điều khiển"}</span>
            {raisedHandCount > 0 && (
              <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-black text-slate-950">
                🙋 {raisedHandCount}
              </span>
            )}
          </span>
          {expanded ? (
            <ChevronUp className="size-3.5 shrink-0" />
          ) : (
            <ChevronDown className="size-3.5 shrink-0" />
          )}
        </button>

        <button
          type="button"
          onClick={onGatherClass}
          title="Triệu hồi tức thì toàn bộ học viên từ Trung tâm thương mại, Tòa nhà cao tầng, Phố ăn vặt & Biển về thẳng Tòa Học viện!"
          className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-amber-300/70 bg-amber-400 px-2.5 py-1 text-[11px] font-black text-slate-950 shadow-sm transition hover:bg-amber-300 active:scale-95"
        >
          <span>🏫</span>
          <span>Tập trung Học viện</span>
        </button>
      </div>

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
              {onToggleRoom3DForStudents && (
                <button
                  type="button"
                  onClick={onToggleRoom3DForStudents}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 font-bold transition-colors ${
                    room3DEnabledForStudents
                      ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30"
                      : "border-rose-400/60 bg-rose-500/25 text-rose-100 hover:bg-rose-500/35"
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <Power className="size-3.5" />
                    <span>
                      {room3DEnabledForStudents
                        ? "Phòng 3D: Đang MỞ cho HS"
                        : "Phòng 3D: ĐÃ TẮT với HS"}
                    </span>
                  </span>
                  <span className="rounded-md bg-black/30 px-2 py-0.5 text-[10px]">
                    {room3DEnabledForStudents ? "Bấm để Tắt" : "Bấm Mở lại"}
                  </span>
                </button>
              )}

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

              {/* Khối Nút Nổi Bật: Triệu hồi học viên từ TTTM / Tòa cao tầng / Ngoài biển về Học viện */}
              <div className="rounded-xl border border-amber-400/45 bg-amber-500/12 p-2">
                <p className="mb-1.5 text-[10px] font-bold text-amber-200">
                  🏫 Quản lý học viên đi dạo TTTM · Cao ốc · Biển:
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  <button
                    type="button"
                    onClick={onGatherClass}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-3 py-2 text-xs font-black text-slate-950 shadow transition hover:bg-amber-300"
                  >
                    <Megaphone className="size-3.5" />
                    <span>🏫 Tập trung cả lớp về Học viện</span>
                  </button>
                  {onGatherAndFocusDesk && (
                    <button
                      type="button"
                      onClick={onGatherAndFocusDesk}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-teal-300/50 bg-teal-500/25 px-3 py-1.5 text-[11px] font-bold text-teal-100 transition hover:bg-teal-500/40"
                    >
                      <MonitorPlay className="size-3.5 text-teal-300" />
                      <span>💻 Tập trung & Ngồi khóa tại máy Học viện</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={onGatherClass}
                  className="justify-start gap-1.5 bg-white/8 text-white hover:bg-white/15"
                >
                  <Megaphone className="size-3.5 text-sky-400" />
                  Tập hợp nhanh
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

              {/* Hẹn Giờ Giải Lao Tự Động Khóa Phòng 3D */}
              {onSetBreakTimerMinutes && (
                <div className="space-y-1 rounded-xl border border-amber-400/30 bg-amber-500/10 p-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-amber-200">
                    <span>⏱️ Mở giải lao tự khóa:</span>
                    {roomState.breakEndsAt && (
                      <button
                        type="button"
                        onClick={() => onSetBreakTimerMinutes(null)}
                        className="text-[10px] text-rose-300 hover:underline"
                      >
                        Huỷ hẹn giờ
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {[5, 10, 15].map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => onSetBreakTimerMinutes(mins)}
                        className="rounded-lg bg-amber-500/25 py-1 text-[11px] font-black text-amber-100 hover:bg-amber-500 hover:text-slate-950"
                      >
                        ☕ {mins} phút
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Thả 10 Quái Vật Bug Theo Bài Học Hôm Nay */}
              {onSpawnLessonBugs && (
                <Button
                  size="xs"
                  disabled={isSpawningBugs}
                  onClick={onSpawnLessonBugs}
                  className="w-full gap-1.5 bg-gradient-to-r from-rose-600 to-amber-600 font-bold text-white hover:brightness-110"
                >
                  <span>🐛</span>
                  <span>
                    {isSpawningBugs
                      ? "Đang thả 10 Quái Vật Bug..."
                      : "Thả 10 Bug Bài Hôm Nay Ra Phố!"}
                  </span>
                </Button>
              )}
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

              {onOpenOscarCeremony && (
                <Button
                  size="xs"
                  onClick={onOpenOscarCeremony}
                  className="w-full gap-1.5 bg-gradient-to-r from-amber-400 via-yellow-500 to-orange-500 font-black text-slate-950 hover:brightness-105"
                >
                  <Trophy className="size-3.5" />
                  🏆 Mở Gala Trao Giải Oscar Demo Day
                </Button>
              )}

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
                                : roomState.activeGame.kind === "glass_bridge"
                                  ? "🌉 Cầu Kính Thuật Toán"
                                  : roomState.activeGame.kind === "server_rescue"
                                    ? "🛠️ Giải Cứu Trạm Server"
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
                    {onStartServerRescue && (
                      <Button
                        size="xs"
                        onClick={onStartServerRescue}
                        className="w-full justify-start gap-2 bg-gradient-to-r from-red-600 to-amber-600 font-bold text-white hover:opacity-95"
                      >
                        <Wrench className="size-3.5 shrink-0" />
                        <span>🛠️ Giải Cứu Trạm Server (Co-op)</span>
                      </Button>
                    )}
                  </div>

                  {/* Game Hành động & Sinh tồn */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                      🎮 Sinh tồn & Tốc độ (Fall Guys)
                    </div>
                    {onStartGlassBridge && (
                      <Button
                        size="xs"
                        onClick={onStartGlassBridge}
                        className="w-full justify-start gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 font-bold text-white hover:opacity-95"
                      >
                        <Sparkles className="size-3.5 shrink-0" />
                        <span>🌉 Cầu Kính Thuật Toán (6 Bậc)</span>
                      </Button>
                    )}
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

              {onSetWeather && (
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-slate-300">
                    Thời tiết Động Toàn Thành Phố:
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {WEATHER_OPTIONS.map((w) => {
                      const active = (roomState.weather ?? "clear") === w.id;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => onSetWeather(w.id)}
                          title={w.desc}
                          className={`rounded-lg border px-1.5 py-1 text-left text-[10px] font-bold transition ${
                            active
                              ? "border-amber-300 bg-amber-500/25 text-white"
                              : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                          }`}
                        >
                          {w.emoji} {w.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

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

              {onStartFlycamTour && (
                <Button
                  size="sm"
                  disabled={isRecordingFlycam}
                  onClick={onStartFlycamTour}
                  className="w-full gap-1.5 bg-gradient-to-r from-rose-500 via-fuchsia-600 to-cyan-600 font-bold text-white hover:brightness-110"
                >
                  <Video className="size-4" />
                  {isRecordingFlycam
                    ? "🎥 Flycam đang bay quay phim..."
                    : "🎥 Quay Video Flycam Kỷ Yếu (.webm)"}
                </Button>
              )}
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
