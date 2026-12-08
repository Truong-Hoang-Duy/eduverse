"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";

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

/**
 * Biển nhãn 3D bằng thuần WebGL Sprite + CanvasTexture:
 * - TUYỆT ĐỐI tránh lỗi React 19 `Attempted to synchronously unmount a root` & `removeChild` của drei `<Html>`.
 * - Không tạo DOM nodes rời → giữ 60 FPS cực mượt và xuất hiện trọn vẹn cả trong ảnh chụp Photo Booth PNG!
 */
export function SpritePillLabel({
  position,
  text,
  subtext,
  bgHex = "#0F172A",
  borderHex = "#6366F1",
  textHex = "#FFFFFF",
  scaleX = 2.4,
  scaleY = 0.62,
}: {
  position: [number, number, number];
  text: string;
  subtext?: string;
  bgHex?: string;
  borderHex?: string;
  textHex?: string;
  scaleX?: number;
  scaleY?: number;
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = subtext ? 156 : 128;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const pad = 12;
      roundRect(
        ctx,
        pad,
        pad,
        canvas.width - pad * 2,
        canvas.height - pad * 2,
        36
      );
      ctx.fillStyle = bgHex;
      ctx.fill();
      ctx.strokeStyle = borderHex;
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = textHex;
      ctx.font = subtext
        ? "bold 38px system-ui, -apple-system, sans-serif"
        : "bold 44px system-ui, -apple-system, sans-serif";
      const safeText = text.length > 22 ? `${text.slice(0, 21)}…` : text;
      ctx.fillText(safeText, canvas.width / 2, subtext ? 58 : canvas.height / 2 + 2);

      if (subtext) {
        ctx.font = "bold 28px system-ui, -apple-system, sans-serif";
        ctx.fillStyle = "#FDE047";
        ctx.fillText(subtext, canvas.width / 2, 108);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [bgHex, borderHex, subtext, text, textHex]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <sprite position={position} scale={[scaleX, scaleY, 1]} renderOrder={10}>
      <spriteMaterial map={texture} transparent depthTest={false} />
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
      ctx.font = "bold 36px system-ui, -apple-system, sans-serif";
      const nameW = Math.min(580, Math.max(210, ctx.measureText(nameText).width + 64));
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
        ctx.font = "bold 28px system-ui, -apple-system, sans-serif";
        const emW = Math.min(560, Math.max(180, ctx.measureText(emText).width + 48));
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
          speechBubble.length > 34 ? `${speechBubble.slice(0, 33)}…` : speechBubble;
        ctx.font = "bold 27px system-ui, -apple-system, sans-serif";
        const spW = Math.min(610, Math.max(220, ctx.measureText(safeSpeech).width + 52));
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
      ctx.font = "bold 30px system-ui, sans-serif";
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
