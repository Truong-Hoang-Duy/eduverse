import type { RealtimeChannel } from "@supabase/supabase-js";

import { createClient } from "@/lib/supabase/client";

import type {
  ArcadeScoreSyncPacket,
  PvpPacket,
} from "./live-arcade-pvp";
import type {
  AvatarConfig,
  EmoteId,
  PlayerState,
  RoomState,
  RoomZone,
  SoccerBallState,
  SparkProjectile,
  TeamSide,
  WhiteboardStroke,
} from "./types";

export interface MovePacket {
  userId: string;
  zone: RoomZone;
  x: number;
  y: number;
  z: number;
  yaw: number;
  targetX: number | null;
  targetZ: number | null;
  vx: number;
  vz: number;
  isRunning: boolean;
  isJumping: boolean;
  isDashing?: boolean;
  seatedAt: string | null;
  ts: number;
}

export interface EmotePacket {
  userId: string;
  emote: EmoteId | null;
  expiresAt: number;
}

export interface SpeechPacket {
  userId: string;
  fullName: string;
  text: string;
  expiresAt: number;
}

export interface PresencePayload {
  userId: string;
  fullName: string;
  role: "teacher" | "student";
  zone: RoomZone;
  avatar: AvatarConfig;
  badgeTitle: string | null;
  x: number;
  z: number;
  yaw: number;
}

export interface BossHitPacket {
  orbId: string | null;
  damage: number;
  userId: string;
  fullName: string;
}

export interface GemClaimPacket {
  gemId: string;
  userId: string;
  fullName: string;
  comboMultiplier: number;
}

export interface LavaEliminatedPacket {
  userId: string;
  fullName: string;
  round: number;
}

export interface TurfPaintPacket {
  tileIds: string[];
  team: TeamSide;
  userId: string;
  fullName: string;
}

export type FlagActionPacket =
  | { action: "pickup"; flagTeam: TeamSide; userId: string; fullName: string }
  | { action: "score"; scoringTeam: TeamSide; userId: string; fullName: string }
  | { action: "return"; flagTeam: TeamSide; taggerName?: string };

export interface WhiteboardPacket {
  action: "stroke" | "clear";
  stroke?: WhiteboardStroke;
}

export interface ClassroomTransportHandlers {
  onPresenceSync: (members: PresencePayload[]) => void;
  onMove: (packet: MovePacket) => void;
  onEmote: (packet: EmotePacket) => void;
  onSpeech: (packet: SpeechPacket) => void;
  onRoomState: (state: RoomState) => void;
  onBallState: (ball: SoccerBallState) => void;
  onBossHit: (packet: BossHitPacket) => void;
  onGemClaim: (packet: GemClaimPacket) => void;
  onLavaEliminated: (packet: LavaEliminatedPacket) => void;
  onTurfPaint: (packet: TurfPaintPacket) => void;
  onFlagAction: (packet: FlagActionPacket) => void;
  onSpark: (spark: SparkProjectile) => void;
  onWhiteboard: (packet: WhiteboardPacket) => void;
  onArcadeScore?: (packet: ArcadeScoreSyncPacket) => void;
  onPvpPacket?: (packet: PvpPacket) => void;
  onStatusChange?: (status: "connecting" | "connected" | "offline") => void;
}

/**
 * Giao diện trừu tượng hóa tầng mạng Multiplayer (ClassroomTransport).
 * Mặc định dùng Supabase Realtime (0đ/tháng) với Waypoint/Delta Sync;
 * sẵn sàng chuyển sang FastAPI WebSocket nếu sau này mở rộng lớp >30 học viên.
 */
export interface ClassroomTransport {
  connect(initialPresence: PresencePayload): void;
  disconnect(): void;
  updatePresence(payload: PresencePayload): void;
  sendMove(packet: MovePacket): void;
  sendEmote(packet: EmotePacket): void;
  sendSpeech(packet: SpeechPacket): void;
  sendRoomState(state: RoomState): void;
  sendBallState(ball: SoccerBallState): void;
  sendBossHit(packet: BossHitPacket): void;
  sendGemClaim(packet: GemClaimPacket): void;
  sendLavaEliminated(packet: LavaEliminatedPacket): void;
  sendTurfPaint(packet: TurfPaintPacket): void;
  sendFlagAction(packet: FlagActionPacket): void;
  sendSpark(spark: SparkProjectile): void;
  sendWhiteboard(packet: WhiteboardPacket): void;
  sendArcadeScore(packet: ArcadeScoreSyncPacket): void;
  sendPvpPacket(packet: PvpPacket): void;
}

/**
 * Bộ điều tiết Waypoint / Delta Sync (giải bài toán fan-out Supabase Free Tier):
 * - Đứng yên hoặc ngồi bàn → 0 gói tin/giây.
 * - Đang đi/chạy → tối đa ~3 gói/giây (320ms/gói), HOẶC phát ngay khi đổi hướng mạnh / nhảy / đổi ghế / click waypoint.
 */
export class WaypointSyncController {
  private lastSentAt = 0;
  private lastPacket: MovePacket | null = null;
  private readonly minIntervalMs: number;

  constructor(minIntervalMs: number = 320) {
    this.minIntervalMs = minIntervalMs;
  }

  shouldEmit(next: MovePacket): boolean {
    if (!this.lastPacket) {
      this.record(next);
      return true;
    }

    const prev = this.lastPacket;
    const elapsed = next.ts - this.lastSentAt;

    // Sự kiện rời rạc quan trọng: đổi phòng, ngồi/đứng, nhảy, dash, đổi điểm click-to-move → gửi ngay
    const stateFlipped =
      prev.zone !== next.zone ||
      prev.seatedAt !== next.seatedAt ||
      prev.isJumping !== next.isJumping ||
      prev.isDashing !== next.isDashing ||
      prev.targetX !== next.targetX ||
      prev.targetZ !== next.targetZ;

    if (stateFlipped) {
      this.record(next);
      return true;
    }

    const prevMoving = Math.hypot(prev.vx, prev.vz) > 0.08;
    const nextMoving = Math.hypot(next.vx, next.vz) > 0.08;

    // Bắt đầu đi hoặc dừng hẳn → gửi ngay (để bạn bè thấy dừng chuẩn vị trí)
    if (prevMoving !== nextMoving) {
      this.record(next);
      return true;
    }

    // Đứng yên hoàn toàn → 0 gói/giây!
    if (!nextMoving) {
      const movedDist = Math.hypot(next.x - prev.x, next.z - prev.z);
      if (movedDist > 0.25 && elapsed >= this.minIntervalMs) {
        this.record(next);
        return true;
      }
      return false;
    }

    // Đang di chuyển: gửi lại khi hết chu kỳ throttle HOẶC đổi hướng đáng kể (> 35°)
    const angleDiff = Math.abs(shortestAngleDelta(prev.yaw, next.yaw));
    if (elapsed >= this.minIntervalMs || (angleDiff > 0.6 && elapsed >= 140)) {
      this.record(next);
      return true;
    }

    return false;
  }

  reset(): void {
    this.lastSentAt = 0;
    this.lastPacket = null;
  }

  private record(packet: MovePacket): void {
    this.lastSentAt = packet.ts;
    this.lastPacket = { ...packet };
  }
}

export function shortestAngleDelta(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/**
 * Nội suy chuyển động 60 FPS mượt mà cho nhân vật của các bạn cùng lớp từ gói Waypoint/Delta.
 */
export function interpolateRemotePlayer(
  current: PlayerState,
  target: MovePacket,
  dt: number
): PlayerState {
  const blend = Math.min(1, 1 - Math.exp(-10 * dt));

  // Nếu có vận tốc hoặc waypoint, dự đoán nhẹ vị trí mong muốn để bù độ trễ mạng
  let desiredX = target.x;
  let desiredZ = target.z;
  if (target.targetX !== null && target.targetZ !== null) {
    const dx = target.targetX - current.x;
    const dz = target.targetZ - current.z;
    const dist = Math.hypot(dx, dz);
    const speed = target.isRunning ? 7.2 : 4.6;
    if (dist > 0.15) {
      const step = Math.min(dist, speed * dt);
      desiredX = current.x + (dx / dist) * step;
      desiredZ = current.z + (dz / dist) * step;
    } else {
      desiredX = target.targetX;
      desiredZ = target.targetZ;
    }
  } else if (Math.hypot(target.vx, target.vz) > 0.05) {
    desiredX = target.x + target.vx * Math.min(0.18, dt * 2);
    desiredZ = target.z + target.vz * Math.min(0.18, dt * 2);
  }

  // Teleport nếu đổi phòng hoặc chênh lệch quá lớn (VD Thầy bấm Tập hợp / Tập trung code)
  const zoneChanged = current.zone !== target.zone;
  const jumpDist = Math.hypot(target.x - current.x, target.z - current.z);
  const nextX =
    zoneChanged || jumpDist > 4.5
      ? target.x
      : current.x + (desiredX - current.x) * blend;
  const nextZ =
    zoneChanged || jumpDist > 4.5
      ? target.z
      : current.z + (desiredZ - current.z) * blend;
  const nextY = current.y + (target.y - current.y) * Math.min(1, blend * 1.4);
  const nextYaw = current.yaw + shortestAngleDelta(current.yaw, target.yaw) * blend;

  return {
    ...current,
    zone: target.zone,
    x: nextX,
    y: nextY,
    z: nextZ,
    yaw: nextYaw,
    targetX: target.targetX,
    targetZ: target.targetZ,
    vx: target.vx,
    vz: target.vz,
    isRunning: target.isRunning,
    isJumping: target.isJumping,
    isDashing: Boolean(target.isDashing),
    seatedAt: target.seatedAt,
    lastUpdated: target.ts,
  };
}

/** Triển khai ClassroomTransport trên Supabase Realtime (Presence + Broadcast theo classId). */
export class SupabaseClassroomTransport implements ClassroomTransport {
  private channel: RealtimeChannel | null = null;
  private isSubscribed = false;
  private readonly classId: string;
  private readonly selfUserId: string;
  private readonly handlers: ClassroomTransportHandlers;

  constructor(
    classId: string,
    selfUserId: string,
    handlers: ClassroomTransportHandlers
  ) {
    this.classId = classId;
    this.selfUserId = selfUserId;
    this.handlers = handlers;
  }

  connect(initialPresence: PresencePayload): void {
    this.disconnect();
    this.handlers.onStatusChange?.("connecting");

    const supabase = createClient();
    const channel = supabase.channel(`classroom3d:${this.classId}`, {
      config: {
        presence: { key: this.selfUserId },
        broadcast: { self: false },
      },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<PresencePayload>();
        const members: PresencePayload[] = [];
        for (const entries of Object.values(state)) {
          const latest = entries[entries.length - 1];
          if (latest && latest.userId) {
            members.push(latest);
          }
        }
        this.handlers.onPresenceSync(members);
      })
      .on("broadcast", { event: "move" }, ({ payload }) => {
        if (payload && typeof payload === "object") {
          this.handlers.onMove(payload as MovePacket);
        }
      })
      .on("broadcast", { event: "emote" }, ({ payload }) => {
        if (payload && typeof payload === "object") {
          this.handlers.onEmote(payload as EmotePacket);
        }
      })
      .on("broadcast", { event: "speech" }, ({ payload }) => {
        if (payload && typeof payload === "object") {
          this.handlers.onSpeech(payload as SpeechPacket);
        }
      })
      .on("broadcast", { event: "room_state" }, ({ payload }) => {
        if (payload && typeof payload === "object") {
          this.handlers.onRoomState(payload as RoomState);
        }
      })
      .on("broadcast", { event: "ball" }, ({ payload }) => {
        if (payload && typeof payload === "object") {
          this.handlers.onBallState(payload as SoccerBallState);
        }
      })
      .on("broadcast", { event: "boss_hit" }, ({ payload }) => {
        if (payload && typeof payload === "object") {
          this.handlers.onBossHit(payload as BossHitPacket);
        }
      })
      .on("broadcast", { event: "gem_claim" }, ({ payload }) => {
        if (payload && typeof payload === "object") {
          this.handlers.onGemClaim(payload as GemClaimPacket);
        }
      })
      .on("broadcast", { event: "lava_out" }, ({ payload }) => {
        if (payload && typeof payload === "object") {
          this.handlers.onLavaEliminated(payload as LavaEliminatedPacket);
        }
      })
      .on("broadcast", { event: "turf_paint" }, ({ payload }) => {
        if (payload && typeof payload === "object") {
          this.handlers.onTurfPaint(payload as TurfPaintPacket);
        }
      })
      .on("broadcast", { event: "flag_action" }, ({ payload }) => {
        if (payload && typeof payload === "object") {
          this.handlers.onFlagAction(payload as FlagActionPacket);
        }
      })
      .on("broadcast", { event: "spark" }, ({ payload }) => {
        if (payload && typeof payload === "object") {
          this.handlers.onSpark(payload as SparkProjectile);
        }
      })
      .on("broadcast", { event: "whiteboard" }, ({ payload }) => {
        if (payload && typeof payload === "object") {
          this.handlers.onWhiteboard(payload as WhiteboardPacket);
        }
      })
      .on("broadcast", { event: "arcade_score" }, ({ payload }) => {
        if (payload && typeof payload === "object") {
          this.handlers.onArcadeScore?.(payload as ArcadeScoreSyncPacket);
        }
      })
      .on("broadcast", { event: "pvp_duel" }, ({ payload }) => {
        if (payload && typeof payload === "object") {
          this.handlers.onPvpPacket?.(payload as PvpPacket);
        }
      });

    channel.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        this.isSubscribed = true;
        this.handlers.onStatusChange?.("connected");
        await channel.track(initialPresence);
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        this.isSubscribed = false;
        this.handlers.onStatusChange?.("offline");
      }
    });

    this.channel = channel;
  }

  disconnect(): void {
    if (this.channel) {
      const supabase = createClient();
      void supabase.removeChannel(this.channel);
      this.channel = null;
    }
    this.isSubscribed = false;
  }

  updatePresence(payload: PresencePayload): void {
    if (!this.channel || !this.isSubscribed) return;
    void this.channel.track(payload);
  }

  sendMove(packet: MovePacket): void {
    this.emit("move", packet);
  }

  sendEmote(packet: EmotePacket): void {
    this.emit("emote", packet);
  }

  sendSpeech(packet: SpeechPacket): void {
    this.emit("speech", packet);
  }

  sendRoomState(state: RoomState): void {
    this.emit("room_state", state);
  }

  sendBallState(ball: SoccerBallState): void {
    this.emit("ball", ball);
  }

  sendBossHit(packet: BossHitPacket): void {
    this.emit("boss_hit", packet);
  }

  sendGemClaim(packet: GemClaimPacket): void {
    this.emit("gem_claim", packet);
  }

  sendLavaEliminated(packet: LavaEliminatedPacket): void {
    this.emit("lava_out", packet);
  }

  sendTurfPaint(packet: TurfPaintPacket): void {
    this.emit("turf_paint", packet);
  }

  sendFlagAction(packet: FlagActionPacket): void {
    this.emit("flag_action", packet);
  }

  sendSpark(spark: SparkProjectile): void {
    this.emit("spark", spark);
  }

  sendWhiteboard(packet: WhiteboardPacket): void {
    this.emit("whiteboard", packet);
  }

  sendArcadeScore(packet: ArcadeScoreSyncPacket): void {
    this.emit("arcade_score", packet);
  }

  sendPvpPacket(packet: PvpPacket): void {
    this.emit("pvp_duel", packet);
  }

  private emit(event: string, payload: unknown): void {
    if (!this.channel || !this.isSubscribed) return;
    void this.channel.send({
      type: "broadcast",
      event,
      payload,
    });
  }
}
