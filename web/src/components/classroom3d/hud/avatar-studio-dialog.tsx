"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Check, Lock, Save, Sparkles, Trophy, X } from "lucide-react";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { saveUserAvatarConfig } from "@/lib/actions/classroom3d";
import {
  BACKPACK_OPTIONS,
  EYEWEAR_OPTIONS,
  GENDER_OPTIONS,
  HAIR_COLORS,
  HAIR_STYLES,
  HEAD_ACCESSORIES,
  OUTFIT_STYLES,
  PANTS_COLORS,
  PET_OPTIONS,
  SHIRT_COLORS,
  SKIN_TONES,
  TRAIL_AURA_OPTIONS,
  applyGenderPreset,
} from "@/lib/classroom3d/avatar";
import type { AvatarConfig, UnlockStatus } from "@/lib/classroom3d/types";

import { AvatarCharacterMesh } from "../avatar-3d";

type StudioTab = "appearance" | "accessories" | "pets" | "achievements";

export function AvatarStudioDialog({
  open,
  classId,
  role,
  initialAvatar,
  unlocks,
  onClose,
  onApplied,
}: {
  open: boolean;
  classId: string;
  role: "teacher" | "student";
  initialAvatar: AvatarConfig;
  unlocks: UnlockStatus;
  onClose: () => void;
  onApplied: (next: AvatarConfig) => void;
}) {
  const [draft, setDraft] = useState<AvatarConfig>(initialAvatar);
  const [tab, setTab] = useState<StudioTab>("appearance");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!open) return null;

  const handleSave = () => {
    setStatusMsg(null);
    startTransition(async () => {
      try {
        window.localStorage.setItem(
          `codeluma_avatar_3d_${classId}`,
          JSON.stringify(draft)
        );
      } catch {
        // ignore storage errors
      }
      const res = await saveUserAvatarConfig(classId, draft);
      if (res.error) {
        setStatusMsg(res.error);
        return;
      }
      const applied = res.config ?? draft;
      onApplied(applied);
      setStatusMsg(
        res.savedToDb
          ? "Đã lưu nhân vật lên tài khoản CodeLuma!"
          : "Đã áp dụng nhân vật (lưu cục bộ trên máy này)!"
      );
      window.setTimeout(() => onClose(), 650);
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-6"
    >
      <div className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-slate-900 text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-md">
              <Sparkles className="size-4.5" />
            </span>
            <div>
              <h2 className="text-base font-bold">Xưởng Nhân vật 3D & Thú cưng</h2>
              <p className="text-xs text-slate-400">
                Kéo chuột để xoay 360° · Mở khóa thêm đồ cực chất khi hoàn thiện hồ sơ trên CodeLuma
              </p>
            </div>
          </div>
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={onClose}
            className="rounded-full text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="size-4" />
          </Button>
        </div>

        {/* Body */}
        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-12">
          {/* Cột trái: Xoay 360° 3D Live Preview nền bầu trời tươi sáng */}
          <div className="relative flex min-h-[260px] flex-col bg-gradient-to-b from-sky-800/85 via-teal-900/75 to-slate-900 md:col-span-5">
            <Canvas camera={{ position: [0, 1.5, 3.6], fov: 42 }} dpr={[1, 1.5]}>
              <ambientLight intensity={1.08} />
              <directionalLight position={[4, 6, 4]} intensity={1.4} />
              <pointLight position={[-3, 2, 2]} color="#5EEAD4" intensity={0.9} />
              <group position={[0, -0.85, 0]}>
                <AvatarCharacterMesh
                  avatar={draft}
                  isMoving={false}
                  isRunning={false}
                  isJumping={false}
                  isSeated={false}
                  emote={null}
                  role={role}
                />
                <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <circleGeometry args={[1.25, 28]} />
                  <meshStandardMaterial color="#145369" roughness={0.6} />
                </mesh>
              </group>
              <OrbitControls
                enablePan={false}
                minDistance={2.2}
                maxDistance={5.2}
                target={[0, 0.15, 0]}
              />
            </Canvas>
            <div className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-[11px] font-medium text-indigo-200/80">
              🖱️ Kéo chuột để xoay nhân vật 360°
            </div>
          </div>

          {/* Cột phải: Bộ tùy biến 4 tab */}
          <div className="flex min-h-0 flex-col border-t border-white/10 md:col-span-7 md:border-t-0 md:border-l">
            <div className="flex gap-1 border-b border-white/10 bg-slate-950/50 p-2">
              {(
                [
                  ["appearance", "Ngoại hình"],
                  ["accessories", "Phụ kiện"],
                  ["pets", "Thú cưng"],
                  ["achievements", "Thành tựu"],
                ] as [StudioTab, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`flex-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    tab === id
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "text-slate-300 hover:bg-white/10"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {tab === "appearance" && (
                <>
                  {/* Chọn Giới Tính Nam / Nữ */}
                  <div>
                    <p className="mb-2 text-xs font-semibold text-slate-300">
                      Giới tính nhân vật
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {GENDER_OPTIONS.map((g) => {
                        const active = (draft.gender ?? "male") === g.id;
                        return (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() =>
                              setDraft((d) => applyGenderPreset(d, g.id))
                            }
                            className={`flex items-center gap-2.5 rounded-2xl border p-2.5 text-left transition-all ${
                              active
                                ? "border-teal-400 bg-teal-500/25 text-white shadow-sm"
                                : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                            }`}
                          >
                            <span className="text-2xl">{g.emoji}</span>
                            <div>
                              <div className="text-xs font-bold">{g.label}</div>
                              <div className="text-[10px] text-slate-300">
                                {g.desc}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Chọn Kiểu Trang Phục (5 kiểu: Hoodie, Đồng phục, Đá banh, Chân váy, Đồ bơi) */}
                  <div>
                    <p className="mb-2 text-xs font-semibold text-slate-300">
                      Kiểu trang phục ({OUTFIT_STYLES.length} kiểu)
                    </p>
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                      {OUTFIT_STYLES.map((o) => {
                        const curOutfit =
                          draft.outfitStyle ??
                          (draft.gender === "female" ? "pleated_skirt" : "hoodie");
                        const active = curOutfit === o.id;
                        return (
                          <button
                            key={o.id}
                            type="button"
                            onClick={() =>
                              setDraft((d) => ({ ...d, outfitStyle: o.id }))
                            }
                            className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition-colors ${
                              active
                                ? "border-teal-400 bg-teal-500/25 text-white"
                                : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                            }`}
                          >
                            <span>{o.emoji}</span>
                            <span className="truncate">{o.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-semibold text-slate-300">Màu da</p>
                    <div className="flex flex-wrap gap-2">
                      {SKIN_TONES.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setDraft((d) => ({ ...d, skinTone: s.hex }))}
                          title={s.label}
                          className={`size-8 rounded-full border-2 transition-transform ${
                            draft.skinTone === s.hex
                              ? "scale-110 border-white ring-2 ring-indigo-400"
                              : "border-white/25"
                          }`}
                          style={{ backgroundColor: s.hex }}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-semibold text-slate-300">
                      Kiểu tóc ({HAIR_STYLES.length} kiểu)
                    </p>
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                      {HAIR_STYLES.map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => setDraft((d) => ({ ...d, hairStyle: h.id }))}
                          className={`rounded-xl border px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                            draft.hairStyle === h.id
                              ? "border-indigo-400 bg-indigo-500/25 text-white"
                              : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                          }`}
                        >
                          {h.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-semibold text-slate-300">Màu tóc</p>
                    <div className="flex flex-wrap gap-2">
                      {HAIR_COLORS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setDraft((d) => ({ ...d, hairColor: c.hex }))}
                          title={c.label}
                          className={`size-7 rounded-full border-2 transition-transform ${
                            draft.hairColor === c.hex
                              ? "scale-110 border-white ring-2 ring-indigo-400"
                              : "border-white/25"
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-semibold text-slate-300">
                      Áo Hoodie CodeLuma
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {SHIRT_COLORS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setDraft((d) => ({ ...d, shirtColor: c.hex }))}
                          title={c.label}
                          className={`size-7 rounded-full border-2 transition-transform ${
                            draft.shirtColor === c.hex
                              ? "scale-110 border-white ring-2 ring-indigo-400"
                              : "border-white/25"
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-semibold text-slate-300">Màu quần</p>
                    <div className="flex flex-wrap gap-2">
                      {PANTS_COLORS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setDraft((d) => ({ ...d, pantsColor: c.hex }))}
                          title={c.label}
                          className={`size-7 rounded-full border-2 transition-transform ${
                            draft.pantsColor === c.hex
                              ? "scale-110 border-white ring-2 ring-indigo-400"
                              : "border-white/25"
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                  </div>
                </>
              )}

              {tab === "accessories" && (
                <>
                  <div>
                    <p className="mb-2 text-xs font-semibold text-slate-300">Mũ & Phụ kiện đầu</p>
                    <div className="grid grid-cols-2 gap-2">
                      {HEAD_ACCESSORIES.map((item) => {
                        const unlocked = unlocks.unlockedAccessories.includes(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            disabled={!unlocked}
                            onClick={() =>
                              setDraft((d) => ({ ...d, headAccessory: item.id }))
                            }
                            className={`flex flex-col rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                              draft.headAccessory === item.id
                                ? "border-indigo-400 bg-indigo-500/25 text-white"
                                : unlocked
                                  ? "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
                                  : "cursor-not-allowed border-white/5 bg-white/[0.02] text-slate-500"
                            }`}
                          >
                            <span className="flex items-center justify-between font-semibold">
                              {item.label}
                              {!unlocked && <Lock className="size-3 text-amber-400" />}
                            </span>
                            {!unlocked && item.unlockHint && (
                              <span className="mt-0.5 text-[10px] text-amber-300/80">
                                Mở khóa: {item.unlockHint}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-semibold text-slate-300">Kính mắt</p>
                    <div className="grid grid-cols-2 gap-2">
                      {EYEWEAR_OPTIONS.map((item) => {
                        const unlocked = unlocks.unlockedEyewear.includes(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            disabled={!unlocked}
                            onClick={() => setDraft((d) => ({ ...d, eyewear: item.id }))}
                            className={`flex flex-col rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                              draft.eyewear === item.id
                                ? "border-indigo-400 bg-indigo-500/25 text-white"
                                : unlocked
                                  ? "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
                                  : "cursor-not-allowed border-white/5 bg-white/[0.02] text-slate-500"
                            }`}
                          >
                            <span className="flex items-center justify-between font-semibold">
                              {item.label}
                              {!unlocked && <Lock className="size-3 text-amber-400" />}
                            </span>
                            {!unlocked && item.unlockHint && (
                              <span className="mt-0.5 text-[10px] text-amber-300/80">
                                Mở khóa: {item.unlockHint}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-semibold text-slate-300">Balo & Cánh sau lưng</p>
                    <div className="grid grid-cols-2 gap-2">
                      {BACKPACK_OPTIONS.map((item) => {
                        const unlocked = unlocks.unlockedBackpacks.includes(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            disabled={!unlocked}
                            onClick={() => setDraft((d) => ({ ...d, backpack: item.id }))}
                            className={`flex flex-col rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                              draft.backpack === item.id
                                ? "border-indigo-400 bg-indigo-500/25 text-white"
                                : unlocked
                                  ? "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
                                  : "cursor-not-allowed border-white/5 bg-white/[0.02] text-slate-500"
                            }`}
                          >
                            <span className="flex items-center justify-between font-semibold">
                              {item.label}
                              {!unlocked && <Lock className="size-3 text-amber-400" />}
                            </span>
                            {!unlocked && item.unlockHint && (
                              <span className="mt-0.5 text-[10px] text-amber-300/80">
                                Mở khóa: {item.unlockHint}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-semibold text-slate-300">Hào quang bước chân</p>
                    <div className="grid grid-cols-3 gap-2">
                      {TRAIL_AURA_OPTIONS.map((item) => {
                        const unlocked = unlocks.unlockedAuras.includes(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            disabled={!unlocked}
                            onClick={() => setDraft((d) => ({ ...d, trailAura: item.id }))}
                            className={`flex flex-col rounded-xl border px-2.5 py-2 text-left text-xs transition-colors ${
                              draft.trailAura === item.id
                                ? "border-indigo-400 bg-indigo-500/25 text-white"
                                : unlocked
                                  ? "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
                                  : "cursor-not-allowed border-white/5 bg-white/[0.02] text-slate-500"
                            }`}
                          >
                            <span className="flex items-center justify-between font-semibold">
                              {item.label}
                              {!unlocked && <Lock className="size-3 text-amber-400" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {tab === "pets" && (
                <div className="space-y-2.5">
                  {PET_OPTIONS.map((pet) => {
                    const unlocked = unlocks.unlockedPets.includes(pet.id);
                    const selected = draft.pet === pet.id;
                    return (
                      <button
                        key={pet.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => setDraft((d) => ({ ...d, pet: pet.id }))}
                        className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-3 text-left transition-colors ${
                          selected
                            ? "border-indigo-400 bg-indigo-500/25 text-white"
                            : unlocked
                              ? "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
                              : "cursor-not-allowed border-white/5 bg-white/[0.02] text-slate-500"
                        }`}
                      >
                        <div>
                          <div className="text-sm font-bold">{pet.label}</div>
                          <div className="mt-0.5 text-xs text-slate-400">
                            {pet.description}
                          </div>
                          {!unlocked && pet.unlockHint && (
                            <div className="mt-1 text-[11px] font-medium text-amber-300">
                              🔒 Mở khóa khi: {pet.unlockHint}
                            </div>
                          )}
                        </div>
                        {selected ? (
                          <Check className="size-4 shrink-0 text-emerald-400" />
                        ) : !unlocked ? (
                          <Lock className="size-4 shrink-0 text-amber-400" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              )}

              {tab === "achievements" && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 rounded-2xl border border-indigo-400/30 bg-indigo-500/15 p-3 text-xs text-indigo-100">
                    <Trophy className="size-4 shrink-0 text-amber-300" />
                    <span>
                      Danh hiệu hiện tại:{" "}
                      <strong>{unlocks.badgeTitle ?? "Học viên CodeLuma"}</strong>
                    </span>
                  </div>
                  {unlocks.milestones.map((m) => (
                    <div
                      key={m.id}
                      className={`flex items-start justify-between gap-3 rounded-2xl border p-3 ${
                        m.done
                          ? "border-emerald-500/35 bg-emerald-500/10"
                          : "border-white/10 bg-white/5"
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold text-white">{m.title}</div>
                        <div className="mt-0.5 text-[11px] text-slate-300">
                          Phần thưởng: {m.reward}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          m.done
                            ? "bg-emerald-500/25 text-emerald-300"
                            : "bg-white/10 text-slate-300"
                        }`}
                      >
                        {m.progressLabel}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-slate-950/60 px-4 py-3">
              <div className="text-xs text-emerald-300">{statusMsg ?? ""}</div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                  className="text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  Đóng
                </Button>
                <Button
                  size="sm"
                  disabled={isPending}
                  onClick={handleSave}
                  className="gap-1.5 bg-indigo-600 text-white hover:bg-indigo-500"
                >
                  <Save className="size-3.5" />
                  {isPending ? "Đang lưu..." : "Lưu & Áp dụng"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
