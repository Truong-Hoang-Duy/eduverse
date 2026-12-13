"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

/**
 * Tọa độ tiêu điểm của người chơi hiện tại (cập nhật O(1) mỗi frame trong `classroom-scene.tsx`),
 * giúp toàn bộ biển tên 3D chỉ hiện gọn gàng khi nhân vật thực sự đi tới gần (xóa 100% tình trạng rối chữ từ xa!).
 */
export const liveLabelFocusTarget = {
  x: 0,
  y: 0,
  z: 0,
  active: false,
};

function roundRect(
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

/** Lọc bỏ các dòng phụ hướng dẫn nút bấm dư thừa (`[E]`, `[Click]`, `Bấm...`) vì thanh `[E]` dưới đáy đã tự hiện khi đứng gần! */
function isNoisyInstructionSubtext(subtext?: string): boolean {
  if (!subtext) return true;
  return /\[E|\bClick\b|Mở cửa|Nhấn|Bấm|Chạm vào|Chạy lên|Chạy vào|Đi bộ|Lướt/i.test(
    subtext
  );
}

/**
 * Biển nhãn 3D bằng thuần WebGL Sprite + CanvasTexture (Tinh gọn & Tự ẩn theo khoảng cách):
 * - Chỉ hiển thị khi người chơi lại gần (`revealDistance`: 10.5m với quầy/đồ vật, 18.5m với tên Tòa nhà lớn),
 *   và ẩn hoàn toàn nhãn khác tầng (`dy > 3.6m`) để màn hình 3D luôn thoáng sạch, 0 rối mắt!
 */
export function SpritePillLabel({
  position,
  text,
  subtext,
  showSubtext = false,
  bgHex = "#0F172A",
  borderHex = "#6366F1",
  textHex = "#FFFFFF",
  scaleX = 2.4,
  scaleY = 0.62,
  revealDistance,
}: {
  position: [number, number, number];
  text: string;
  subtext?: string;
  showSubtext?: boolean;
  bgHex?: string;
  borderHex?: string;
  textHex?: string;
  scaleX?: number;
  scaleY?: number;
  revealDistance?: number;
}) {
  const spriteRef = useRef<THREE.Sprite>(null);
  const matRef = useRef<THREE.SpriteMaterial>(null);
  const worldPos = useMemo(() => new THREE.Vector3(), []);

  const cleanSubtext =
    showSubtext && !isNoisyInstructionSubtext(subtext) ? subtext : undefined;
  const compactScaleX = cleanSubtext
    ? scaleX * 0.78
    : Math.min(scaleX * 0.68, 2.35);
  const compactScaleY = cleanSubtext
    ? scaleY * 0.76
    : Math.min(scaleY * 0.66, 0.42);
  const maxDist =
    revealDistance ?? (scaleX >= 3.7 ? 15.0 : scaleX >= 3.2 ? 10.2 : 8.0);

  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = cleanSubtext ? 152 : 112;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const fontStack = '"Be Vietnam Pro", "Segoe UI", system-ui, -apple-system, sans-serif';
      const safeText =
        text.length > 30 ? `${text.slice(0, 29).trimEnd()}…` : text;

      let titleFontPx = cleanSubtext ? 34 : 38;
      ctx.font = `700 ${titleFontPx}px ${fontStack}`;
      while (ctx.measureText(safeText).width > canvas.width - 88 && titleFontPx > 24) {
        titleFontPx -= 2;
        ctx.font = `700 ${titleFontPx}px ${fontStack}`;
      }

      const subFontPx = 24;
      const safeSub =
        cleanSubtext && cleanSubtext.length > 44
          ? `${cleanSubtext.slice(0, 43).trimEnd()}…`
          : cleanSubtext;
      let measuredW = ctx.measureText(safeText).width;
      if (safeSub) {
        ctx.font = `600 ${subFontPx}px ${fontStack}`;
        measuredW = Math.max(measuredW, ctx.measureText(safeSub).width);
      }

      const pillW = Math.min(canvas.width - 24, Math.max(240, measuredW + 76));
      const pillX = (canvas.width - pillW) / 2;
      const padY = 12;

      roundRect(
        ctx,
        pillX,
        padY,
        pillW,
        canvas.height - padY * 2,
        (canvas.height - padY * 2) / 2
      );
      ctx.fillStyle = bgHex;
      ctx.globalAlpha = 0.9;
      ctx.fill();
      ctx.globalAlpha = 1.0;
      ctx.strokeStyle = borderHex;
      ctx.lineWidth = 5;
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = textHex;
      ctx.font = `700 ${titleFontPx}px ${fontStack}`;
      ctx.fillText(
        safeText,
        canvas.width / 2,
        safeSub ? 54 : canvas.height / 2 + 1
      );

      if (safeSub) {
        ctx.font = `600 ${subFontPx}px ${fontStack}`;
        ctx.fillStyle = "#E2E8F0";
        ctx.fillText(safeSub, canvas.width / 2, 104);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [bgHex, borderHex, cleanSubtext, text, textHex]);

  useEffect(() => () => texture.dispose(), [texture]);

  useFrame(() => {
    const sp = spriteRef.current;
    const mat = matRef.current;
    if (!sp || !mat || !liveLabelFocusTarget.active) return;

    sp.getWorldPosition(worldPos);
    const d = Math.hypot(
      worldPos.x - liveLabelFocusTarget.x,
      worldPos.z - liveLabelFocusTarget.z
    );
    const floorDeltaY = Math.abs(worldPos.y - (liveLabelFocusTarget.y + 2.4));

    if (d > maxDist || floorDeltaY > 4.2) {
      sp.visible = false;
      return;
    }

    sp.visible = true;
    const fadeStart = maxDist * 0.68;
    const alpha =
      d <= fadeStart
        ? 0.94
        : Math.max(0, 0.94 * (1 - (d - fadeStart) / (maxDist - fadeStart)));
    mat.opacity = alpha;
  });

  return (
    <sprite
      ref={spriteRef}
      position={position}
      scale={[compactScaleX, compactScaleY, 1]}
      renderOrder={10}
    >
      <spriteMaterial
        ref={matRef}
        map={texture}
        transparent
        opacity={0.94}
        depthTest={true}
        depthWrite={false}
      />
    </sprite>
  );
}

/** Biển tên + Emote + Bong bóng thoại hợp nhất trên đầu nhân vật bằng 1 Sprite duy nhất (0 React DOM root). */
export function AvatarOverheadSprite({
  fullName,
  role,
  isSelf,
  emoteLabel,
  emoteEmoji,
  emoteAccentHex,
  speechBubble,
}: {
  fullName: string;
  role: "teacher" | "student";
  isSelf: boolean;
  emoteLabel: string | null;
  emoteEmoji: string | null;
  emoteAccentHex: string | null;
  speechBubble: string | null;
}) {
  const hasSpeech = Boolean(speechBubble);
  const hasEmote = Boolean(emoteLabel && emoteEmoji);

  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 280;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      // 1) Tên nhân vật nằm sát đáy canvas (gần đầu nhân vật nhất)
      const nameText = role === "teacher" ? `👑 ${fullName}` : fullName;
      ctx.font =
        '700 35px "Be Vietnam Pro", "Segoe UI", system-ui, -apple-system, sans-serif';
      const nameW = Math.min(596, Math.max(210, ctx.measureText(nameText).width + 64));
      const nameX = (canvas.width - nameW) / 2;
      const nameY = 204;
      const nameH = 62;

      roundRect(ctx, nameX, nameY, nameW, nameH, 31);
      ctx.fillStyle =
        role === "teacher"
          ? "#4F46E5"
          : isSelf
            ? "rgba(30, 27, 75, 0.92)"
            : "rgba(15, 23, 42, 0.85)";
      ctx.fill();
      ctx.strokeStyle =
        role === "teacher"
          ? "#FCD34D"
          : isSelf
            ? "#818CF8"
            : "rgba(255,255,255,0.35)";
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(
        nameText.length > 26 ? `${nameText.slice(0, 25)}…` : nameText,
        canvas.width / 2,
        nameY + nameH / 2 + 1
      );

      // 2) Nhãn Emote ngay trên tên
      let nextBottom = nameY - 12;
      if (hasEmote && emoteEmoji && emoteLabel) {
        const emText = `${emoteEmoji} ${emoteLabel}`;
        ctx.font =
          '700 28px "Be Vietnam Pro", "Segoe UI", system-ui, -apple-system, sans-serif';
        const emW = Math.min(580, Math.max(180, ctx.measureText(emText).width + 48));
        const emH = 48;
        const emX = (canvas.width - emW) / 2;
        const emY = nextBottom - emH;
        roundRect(ctx, emX, emY, emW, emH, 24);
        ctx.fillStyle = emoteAccentHex ?? "#6366F1";
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(emText, canvas.width / 2, emY + emH / 2 + 1);
        nextBottom = emY - 12;
      }

      // 3) Bong bóng thoại phía trên cùng
      if (hasSpeech && speechBubble) {
        const safeSpeech =
          speechBubble.length > 36 ? `${speechBubble.slice(0, 35)}…` : speechBubble;
        ctx.font =
          '700 27px "Be Vietnam Pro", "Segoe UI", system-ui, -apple-system, sans-serif';
        const spW = Math.min(616, Math.max(220, ctx.measureText(safeSpeech).width + 52));
        const spH = 54;
        const spX = (canvas.width - spW) / 2;
        const spY = Math.max(8, nextBottom - spH);
        roundRect(ctx, spX, spY, spW, spH, 24);
        ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
        ctx.fill();
        ctx.strokeStyle = "#A5B4FC";
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.fillStyle = "#0F172A";
        ctx.fillText(safeSpeech, canvas.width / 2, spY + spH / 2 + 1);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [emoteAccentHex, emoteEmoji, emoteLabel, fullName, hasEmote, hasSpeech, isSelf, role, speechBubble]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <sprite position={[0, 2.75, 0]} scale={[3.4, 1.48, 1]} renderOrder={12}>
      <spriteMaterial map={texture} transparent depthTest={false} />
    </sprite>
  );
}

/** Thanh máu Boss Mega Bug 404 bằng WebGL Sprite sắc nét (0 DOM root). */
export function BossHpSprite({
  bossName,
  hp,
  maxHp,
}: {
  bossName: string;
  hp: number;
  maxHp: number;
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 148;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      roundRect(ctx, 10, 10, 492, 128, 28);
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.fill();
      ctx.strokeStyle = "#FB7185";
      ctx.lineWidth = 5;
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.font =
        '700 30px "Be Vietnam Pro", "Segoe UI", system-ui, -apple-system, sans-serif';
      ctx.fillStyle = "#FDA4AF";
      ctx.fillText(`🐉 ${bossName}`, 256, 48);

      roundRect(ctx, 36, 68, 440, 28, 14);
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      ctx.fill();

      const ratio = maxHp > 0 ? Math.max(0, Math.min(1, hp / maxHp)) : 0;
      if (ratio > 0) {
        roundRect(ctx, 36, 68, Math.max(24, 440 * ratio), 28, 14);
        ctx.fillStyle = ratio > 0.4 ? "#EF4444" : "#F59E0B";
        ctx.fill();
      }

      ctx.font = "bold 24px monospace";
      ctx.fillStyle = "#FDE68A";
      ctx.fillText(`${hp} / ${maxHp} HP`, 256, 122);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [bossName, hp, maxHp]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <sprite position={[0, 2.35, 0]} scale={[3.4, 0.98, 1]} renderOrder={15}>
      <spriteMaterial map={texture} transparent depthTest={false} />
    </sprite>
  );
}
