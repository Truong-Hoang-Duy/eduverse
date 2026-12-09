"use client";

import { useFrame } from "@react-three/fiber";
import { memo, type MutableRefObject, useMemo, useRef } from "react";
import * as THREE from "three";

import {
  QUIZ_ZONES,
  TEAM_ZONE_COLORS,
  getZoneJumpPads,
  getZoneSpeedStrips,
} from "@/lib/classroom3d/layout";
import {
  CTF_BASE_POS,
  LAVA_GRID_ORIGIN,
  TEAM_META,
  TURF_GRID_ORIGIN,
  computeLeaderboard,
  getBossLaserAngle,
} from "@/lib/classroom3d/minigames";
import type {
  BossRaidGameState,
  CaptureFlagGameState,
  GemEntity,
  GemRushGameState,
  GlassBridgeGameState,
  LavaFloorGameState,
  MiniGameState,
  RoomZone,
  ServerRescueGameState,
  SoccerBallState,
  SparkProjectile,
  TurfWarGameState,
} from "@/lib/classroom3d/types";
import { GLASS_BRIDGE_LAYOUT } from "@/lib/classroom3d/pedagogy-upgrades";

import { BossHpSprite, SpritePillLabel } from "./sprite-label-3d";

/** Bệ phóng Nhảy Cao & Sàn Tăng Tốc — CHỈ đặt ở Sân chơi và Đấu trường (không cản lớp học!). */
function WorldJumpPadsAndBoosts({ zone }: { zone: RoomZone }) {
  const ringRefs = useRef<(THREE.Mesh | null)[]>([]);
  const pads = getZoneJumpPads(zone);
  const strips = getZoneSpeedStrips(zone);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    ringRefs.current.forEach((m, idx) => {
      if (!m) return;
      const pulse = 0.88 + Math.sin(t * 5 + idx) * 0.14;
      m.scale.set(pulse, pulse, 1);
      m.position.y = 0.22 + ((t * 0.9 + idx * 0.3) % 0.65);
    });
  });

  if (pads.length === 0 && strips.length === 0) return null;

  return (
    <group>
      {pads.map((pad, idx) => (
        <group key={pad.id} position={[pad.x, 0, pad.z]}>
          {/* Đế bệ phóng */}
          <mesh position={[0, 0.08, 0]}>
            <cylinderGeometry args={[pad.radius, pad.radius * 1.12, 0.16, 20]} />
            <meshStandardMaterial
              color="#1E1B4B"
              metalness={0.5}
              roughness={0.3}
            />
          </mesh>
          <mesh position={[0, 0.17, 0]}>
            <cylinderGeometry args={[pad.radius * 0.82, pad.radius * 0.82, 0.04, 20]} />
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#0EA5E9"
              emissiveIntensity={1.25}
            />
          </mesh>
          {/* Vòng sáng bay lên biểu thị lực bật */}
          <mesh
            ref={(el) => {
              ringRefs.current[idx] = el;
            }}
            position={[0, 0.4, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[0.55, 0.72, 24]} />
            <meshBasicMaterial
              color="#7DD3FC"
              transparent
              opacity={0.75}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}

      {/* Dải Sàn Tăng Tốc Turbo neon */}
      {strips.map((strip) => (
        <group key={strip.id} position={[strip.x, 0.03, strip.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[strip.width, strip.length]} />
            <meshStandardMaterial
              color="#0F172A"
              emissive="#10B981"
              emissiveIntensity={0.35}
              transparent
              opacity={0.72}
            />
          </mesh>
          {[-0.75, 0, 0.75].map((oz, i) => (
            <mesh
              key={i}
              position={[0, 0.015, oz]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <ringGeometry args={[0.26, 0.42, 3]} />
              <meshBasicMaterial
                color="#34D399"
                side={THREE.DoubleSide}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** Tia năng lượng Luma Spark bay khi người chơi bấm phím F. */
function SparkProjectiles3D({ sparks }: { sparks: SparkProjectile[] }) {
  return (
    <group>
      {sparks.map((s) => (
        <group key={s.id} position={[s.x, s.y, s.z]}>
          <mesh>
            <octahedronGeometry args={[0.24, 1]} />
            <meshStandardMaterial
              color={s.color}
              emissive={s.color}
              emissiveIntensity={1.6}
            />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.36, 10, 10]} />
            <meshBasicMaterial
              color={s.color}
              transparent
              opacity={0.3}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** 🐉 TRÙM MEGA BUG 404 KHỔNG LỒ + TIA LASER QUÉT 360° + NGỌC CODE NĂNG LƯỢNG! */
function BossRaidObjects({ game }: { game: BossRaidGameState }) {
  const bossRef = useRef<THREE.Group>(null);
  const laserRef = useRef<THREE.Group>(null);
  const shieldRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const now = Date.now();
    if (bossRef.current) {
      const hitRecoil = now - game.lastHitAt < 180 ? 0.22 : 0;
      bossRef.current.position.y = 2.0 + Math.sin(t * 3.2) * 0.25 + hitRecoil;
      bossRef.current.rotation.y = Math.sin(t * 1.4) * 0.35;
      const s = game.status === "victory" ? 0.01 : 1 + (hitRecoil > 0 ? 0.1 : 0);
      bossRef.current.scale.set(s, s, s);
    }
    if (shieldRef.current) {
      shieldRef.current.rotation.y = -t * 2.2;
      shieldRef.current.rotation.x = t * 1.1;
    }
    if (laserRef.current && game.status === "active") {
      laserRef.current.rotation.y = -getBossLaserAngle(game, now);
    }
  });

  const isFlashing = Date.now() - game.lastHitAt < 160;

  return (
    <group>
      {/* Thân Trùm Mega Bug 404 */}
      {game.status !== "victory" && (
        <group position={[game.bossX, 0, game.bossZ]}>
          <group ref={bossRef} position={[0, 2.0, 0]}>
            {/* Lõi giáp chính */}
            <mesh castShadow>
              <dodecahedronGeometry args={[1.35, 0]} />
              <meshStandardMaterial
                color={isFlashing ? "#FFFFFF" : "#DC2626"}
                emissive={isFlashing ? "#FDE047" : "#991B1B"}
                emissiveIntensity={isFlashing ? 1.8 : 0.7}
                roughness={0.3}
                metalness={0.4}
              />
            </mesh>
            {/* Mắt kính Laser đỏ rực */}
            <mesh position={[0, 0.2, 1.12]}>
              <boxGeometry args={[1.5, 0.36, 0.35]} />
              <meshStandardMaterial
                color="#FACC15"
                emissive="#F59E0B"
                emissiveIntensity={1.6}
              />
            </mesh>
            {/* Sừng Bug */}
            <mesh position={[-0.65, 1.35, 0.2]} rotation={[0.2, 0, 0.4]}>
              <coneGeometry args={[0.22, 0.85, 6]} />
              <meshStandardMaterial color="#1E293B" />
            </mesh>
            <mesh position={[0.65, 1.35, 0.2]} rotation={[0.2, 0, -0.4]}>
              <coneGeometry args={[0.22, 0.85, 6]} />
              <meshStandardMaterial color="#1E293B" />
            </mesh>
            {/* 4 khối giáp bay quanh Boss */}
            <group ref={shieldRef}>
              {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((a, idx) => (
                <mesh
                  key={idx}
                  position={[Math.cos(a) * 2.05, 0, Math.sin(a) * 2.05]}
                >
                  <boxGeometry args={[0.38, 0.38, 0.38]} />
                  <meshStandardMaterial
                    color="#F97316"
                    emissive="#EF4444"
                    emissiveIntensity={0.9}
                  />
                </mesh>
              ))}
            </group>

            {/* Thanh máu nổi trên đầu Boss bằng WebGL Sprite */}
            <BossHpSprite
              bossName={game.bossName}
              hp={game.hp}
              maxHp={game.maxHp}
            />
          </group>

          {/* TIA LASER QUÉT 360° NGANG CHÂN (NHẢY SPACE ĐỂ NÉ!) */}
          <group ref={laserRef} position={[0, 0.42, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.11, 0.11, 22, 12]} />
              <meshStandardMaterial
                color="#FB7185"
                emissive="#EF4444"
                emissiveIntensity={2.0}
              />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.22, 0.22, 22, 12]} />
              <meshBasicMaterial
                color="#F43F5E"
                transparent
                opacity={0.28}
                depthWrite={false}
              />
            </mesh>
          </group>
        </group>
      )}

      {/* Ngọc Code Năng Lượng mọc xung quanh phòng — chạy chạm vào là bắn tia phản công vào Boss! */}
      {game.status === "active" &&
        game.orbs.map((orb) =>
          orb.collected ? null : (
            <group key={orb.id} position={[orb.x, 0.85, orb.z]}>
              <mesh>
                <octahedronGeometry args={[0.42, 0]} />
                <meshStandardMaterial
                  color="#38BDF8"
                  emissive="#0EA5E9"
                  emissiveIntensity={1.4}
                />
              </mesh>
              <mesh position={[0, -0.8, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.45, 0.65, 20]} />
                <meshBasicMaterial
                  color="#38BDF8"
                  transparent
                  opacity={0.75}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          )
        )}
    </group>
  );
}

/** 🌋 LƯỚI 5×5 SÀN DUNG NHAM CODE (FLOOR IS LAVA — FALL GUYS). */
function LavaFloorObjects({ game }: { game: LavaFloorGameState }) {
  const totalSpan = 5 * (LAVA_GRID_ORIGIN.tileSize + LAVA_GRID_ORIGIN.gap);
  const centerX = LAVA_GRID_ORIGIN.x + (totalSpan - LAVA_GRID_ORIGIN.tileSize) / 2;
  const centerZ = LAVA_GRID_ORIGIN.z + (totalSpan - LAVA_GRID_ORIGIN.tileSize) / 2;

  return (
    <group>
      {/* Biển dung nham nóng rực ngay bên dưới lưới gạch */}
      <mesh position={[centerX, 0.02, centerZ]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[totalSpan + 0.8, totalSpan + 0.8]} />
        <meshStandardMaterial
          color="#EA580C"
          emissive="#F97316"
          emissiveIntensity={1.35}
        />
      </mesh>

      {/* 25 ô gạch Code phát sáng */}
      {game.tiles.map((tile) => {
        if (tile.status === "lava") return null;
        const isWarn = tile.status === "warning";
        const isSafeHint = tile.symbol === game.safeSymbolHint;
        const color = isWarn
          ? "#FACC15"
          : isSafeHint
            ? "#10B981"
            : "#4F46E5";
        return (
          <group key={tile.id} position={[tile.x, 0.14, tile.z]}>
            <mesh receiveShadow>
              <boxGeometry
                args={[LAVA_GRID_ORIGIN.tileSize, 0.22, LAVA_GRID_ORIGIN.tileSize]}
              />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={isWarn ? 0.95 : 0.4}
                roughness={0.35}
              />
            </mesh>
            <SpritePillLabel
              position={[0, 0.34, 0]}
              text={tile.symbol}
              bgHex={isWarn ? "#78350F" : "#0F172A"}
              borderHex={isWarn ? "#FDE047" : color}
              textHex={isWarn ? "#FEF08A" : "#FFFFFF"}
              scaleX={1.25}
              scaleY={0.44}
            />
          </group>
        );
      })}
    </group>
  );
}

/** 💎 NGỌC CODE, SAO BAY CAO & BẪY BUG ĐỎ CHO ĐUA SĂN NGỌC CODE. */
function GemItem3D({ gem }: { gem: GemEntity }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    ref.current.rotation.y = t * (gem.kind === "gold_sky" ? 3.2 : 2.1);
    ref.current.position.y = gem.y + Math.sin(t * 4 + gem.x) * 0.16;
  });

  if (gem.collected) return null;

  if (gem.kind === "trap_bug") {
    return (
      <group ref={ref} position={[gem.x, gem.y, gem.z]}>
        <mesh>
          <dodecahedronGeometry args={[0.38, 0]} />
          <meshStandardMaterial
            color="#EF4444"
            emissive="#DC2626"
            emissiveIntensity={1.1}
          />
        </mesh>
      </group>
    );
  }

  const color =
    gem.kind === "gold_sky"
      ? "#FACC15"
      : gem.kind === "turbo_magnet"
        ? "#A855F7"
        : "#38BDF8";
  const radius = gem.kind === "gold_sky" ? 0.48 : 0.36;

  return (
    <group ref={ref} position={[gem.x, gem.y, gem.z]}>
      <mesh>
        <octahedronGeometry args={[radius, 0]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={1.35}
          metalness={0.35}
          roughness={0.2}
        />
      </mesh>
      {gem.kind === "turbo_magnet" && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.56, 0.04, 8, 20]} />
          <meshStandardMaterial
            color="#34D399"
            emissive="#10B981"
            emissiveIntensity={1.3}
          />
        </mesh>
      )}
    </group>
  );
}

function GemRushObjects({ game }: { game: GemRushGameState }) {
  if (game.status === "finished") {
    const top3 = computeLeaderboard(
      Object.fromEntries(
        Object.entries(game.scores).map(([id, s]) => [
          id,
          { name: s.name, score: s.score },
        ])
      ),
      3
    );
    const heights = [1.25, 0.9, 0.65];
    const xs = [0, -2.1, 2.1];
    const colors = ["#FACC15", "#CBD5E1", "#D97706"];
    const medals = ["🥇", "🥈", "🥉"];
    return (
      <group position={[0, 0, -6.2]}>
        {top3.map((winner, idx) => (
          <group key={winner.userId} position={[xs[idx], 0, 0]}>
            <mesh position={[0, heights[idx] / 2, 0]} castShadow>
              <boxGeometry args={[1.8, heights[idx], 1.5]} />
              <meshStandardMaterial color={colors[idx]} metalness={0.45} roughness={0.25} />
            </mesh>
            <SpritePillLabel
              position={[0, heights[idx] + 0.72, 0]}
              text={`${medals[idx]} ${winner.name}`}
              subtext={`${winner.score} điểm`}
              bgHex="#0F172A"
              borderHex="#FCD34D"
              scaleX={2.4}
              scaleY={0.82}
            />
          </group>
        ))}
      </group>
    );
  }

  return (
    <group>
      {game.gems.map((gem) => (
        <GemItem3D key={gem.id} gem={gem} />
      ))}
    </group>
  );
}

/** 🎨 LƯỚI 6×6 TÔ MÀU CHIẾM LÃNH THỔ (SPLATOON TURF WAR). */
function TurfWarObjects({ game }: { game: TurfWarGameState }) {
  return (
    <group>
      {game.tiles.map((tile) => {
        const color =
          tile.owner === "blue"
            ? TEAM_META.blue.hex
            : tile.owner === "orange"
              ? TEAM_META.orange.hex
              : "#475569";
        const isOwned = tile.owner !== null;
        return (
          <mesh
            key={tile.id}
            position={[tile.x, isOwned ? 0.14 : 0.08, tile.z]}
            receiveShadow
          >
            <boxGeometry
              args={[TURF_GRID_ORIGIN.tileSize, isOwned ? 0.18 : 0.1, TURF_GRID_ORIGIN.tileSize]}
            />
            <meshStandardMaterial
              color={color}
              emissive={isOwned ? color : "#000000"}
              emissiveIntensity={isOwned ? 0.45 : 0}
              roughness={0.35}
            />
          </mesh>
        );
      })}
    </group>
  );
}

/** 🚩 ĐẤU TRƯỜNG CƯỚP CỜ MÃ NGUỒN (GIMKIT / ROBLOX CAPTURE THE CODE). */
function CaptureFlagObjects({ game }: { game: CaptureFlagGameState }) {
  const flagBlueRef = useRef<THREE.Group>(null);
  const flagOrangeRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (flagBlueRef.current) {
      flagBlueRef.current.position.y = 1.1 + Math.sin(t * 3.5) * 0.16;
      flagBlueRef.current.rotation.y = t * 1.4;
    }
    if (flagOrangeRef.current) {
      flagOrangeRef.current.position.y = 1.1 + Math.sin(t * 3.5 + 1.5) * 0.16;
      flagOrangeRef.current.rotation.y = -t * 1.4;
    }
  });

  return (
    <group>
      {/* Vạch chia sân giữa đấu trường */}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.24, 19.5]} />
        <meshBasicMaterial color="#FFFFFF" transparent opacity={0.65} />
      </mesh>

      {/* Căn cứ Đội Xanh (Trái) & Đội Cam (Phải) */}
      {(["blue", "orange"] as const).map((side) => {
        const base = CTF_BASE_POS[side];
        const meta = TEAM_META[side];
        const flag = game.flags[side];
        return (
          <group key={side} position={[base.x, 0, base.z]}>
            <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[2.3, 32]} />
              <meshStandardMaterial
                color={meta.hex}
                emissive={meta.hex}
                emissiveIntensity={0.55}
                transparent
                opacity={0.45}
              />
            </mesh>
            <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[2.15, 2.45, 32]} />
              <meshBasicMaterial color={meta.hex} side={THREE.DoubleSide} />
            </mesh>
            <SpritePillLabel
              position={[0, 2.7, 0]}
              text={`${meta.emoji} Căn cứ ${meta.name}`}
              bgHex="#0F172A"
              borderHex={meta.hex}
              scaleX={2.5}
              scaleY={0.55}
            />

            {/* Tinh thể Cờ Mã Nguồn tại căn cứ (ẩn khi có người đang cõng trên lưng!) */}
            {!flag.carrierId && (
              <group ref={side === "blue" ? flagBlueRef : flagOrangeRef}>
                <mesh>
                  <octahedronGeometry args={[0.62, 0]} />
                  <meshStandardMaterial
                    color={meta.hex}
                    emissive={meta.hex}
                    emissiveIntensity={1.25}
                    metalness={0.35}
                    roughness={0.2}
                  />
                </mesh>
                <mesh position={[0, -0.45, 0]}>
                  <cylinderGeometry args={[0.06, 0.06, 1.3, 8]} />
                  <meshStandardMaterial color="#F8FAFC" />
                </mesh>
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
}

/** 4 ô sáng A/B/C/D trên sàn & Bục vinh quang Top 3 cho Đấu trường Trắc nghiệm 3D. */
function QuizArenaObjects({
  game,
}: {
  game: Extract<MiniGameState, { kind: "quiz_arena" }>;
}) {
  const currentQ = game.questions[game.currentIndex];
  const top3 = useMemo(
    () => (game.status === "finished" ? computeLeaderboard(game.scores, 3) : []),
    [game.scores, game.status]
  );

  if (game.status === "finished") {
    const heights = [1.25, 0.9, 0.65];
    const xs = [0, -2.1, 2.1];
    const colors = ["#FACC15", "#CBD5E1", "#D97706"];
    const medals = ["🥇", "🥈", "🥉"];

    return (
      <group position={[0, 0, -6.2]}>
        {top3.map((winner, idx) => (
          <group key={winner.userId} position={[xs[idx], 0, 0]}>
            <mesh position={[0, heights[idx] / 2, 0]} castShadow>
              <boxGeometry args={[1.8, heights[idx], 1.5]} />
              <meshStandardMaterial
                color={colors[idx]}
                metalness={0.45}
                roughness={0.25}
              />
            </mesh>
            <SpritePillLabel
              position={[0, heights[idx] + 0.72, 0]}
              text={`${medals[idx]} ${winner.name}`}
              subtext={`${winner.score} điểm`}
              bgHex="#0F172A"
              borderHex="#FCD34D"
              scaleX={2.4}
              scaleY={0.82}
            />
          </group>
        ))}
      </group>
    );
  }

  return (
    <group>
      {QUIZ_ZONES.map((z) => {
        const isReveal = game.status === "reveal";
        const isCorrect = isReveal && currentQ?.correctIndex === z.index;
        const isWrong = isReveal && currentQ?.correctIndex !== z.index;

        return (
          <group
            key={z.letter}
            position={[z.centerX, isWrong ? -0.15 : 0.04, z.centerZ]}
          >
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[z.maxX - z.minX, z.maxZ - z.minZ]} />
              <meshStandardMaterial
                color={isCorrect ? "#10B981" : z.color}
                emissive={isCorrect ? "#10B981" : z.color}
                emissiveIntensity={isCorrect ? 1.1 : isWrong ? 0.08 : 0.45}
                transparent
                opacity={isWrong ? 0.25 : 0.62}
              />
            </mesh>
            <SpritePillLabel
              position={[0, 0.55, 0]}
              text={isCorrect ? `${z.letter} ✓` : z.letter}
              bgHex={isCorrect ? "#059669" : isWrong ? "#1E293B" : "#0F172A"}
              borderHex={isCorrect ? "#A7F3D0" : z.color}
              textHex={isWrong ? "#64748B" : "#FFFFFF"}
              scaleX={1.6}
              scaleY={0.7}
            />
          </group>
        );
      })}
    </group>
  );
}

/** Pháo hoa 3D toàn lớp khi Thầy bấm "🎉 Pháo hoa toàn lớp" hoặc hạ gục Boss. */
function ClassFireworks3D({ triggeredAt }: { triggeredAt: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const particles = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => {
        const angle = (i / 28) * Math.PI * 2;
        const radius = 2 + (i % 5) * 2.1;
        const colors = ["#FACC15", "#EC4899", "#38BDF8", "#10B981", "#A855F7"];
        return {
          x: Math.cos(angle) * radius,
          z: Math.sin(angle) * radius - 1.5,
          height: 3.5 + (i % 4) * 1.1,
          color: colors[i % colors.length],
        };
      }),
    []
  );

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const elapsed = (Date.now() - triggeredAt) / 1000;
    const visible = triggeredAt > 0 && elapsed >= 0 && elapsed < 5.5;
    groupRef.current.visible = visible;
    if (!visible) return;
    const t = clock.getElapsedTime();
    groupRef.current.rotation.y = t * 0.8;
    groupRef.current.position.y =
      Math.sin(Math.min(1, elapsed / 1.5) * Math.PI * 0.5) * 2.2;
  });

  return (
    <group ref={groupRef} visible={false}>
      {particles.map((p, idx) => (
        <mesh key={idx} position={[p.x, p.height, p.z]}>
          <octahedronGeometry args={[0.2, 0]} />
          <meshStandardMaterial
            color={p.color}
            emissive={p.color}
            emissiveIntensity={1.4}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Quả bóng đá 3D xoay thực tế theo vận tốc lăn trên sân cỏ (60–144 FPS qua ref). */
function SoccerBall3D({
  ball,
  ballRef,
}: {
  ball: SoccerBallState;
  ballRef?: MutableRefObject<SoccerBallState>;
}) {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (!groupRef.current) return;
    const live = ballRef?.current ?? ball;
    groupRef.current.position.set(live.x, live.y, live.z);
    groupRef.current.rotation.x += live.vz * dt * 2.2;
    groupRef.current.rotation.z -= live.vx * dt * 2.2;
  });

  return (
    <group ref={groupRef} position={[ball.x, ball.y, ball.z]}>
      <mesh castShadow>
        <icosahedronGeometry args={[0.35, 1]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.32} />
      </mesh>
      <mesh>
        <icosahedronGeometry args={[0.355, 0]} />
        <meshStandardMaterial color="#0F172A" wireframe />
      </mesh>
    </group>
  );
}

/** Vòng tròn ánh sáng đánh dấu điểm Click-to-Move trên sàn. */
function GlassBridgeObjects({ game }: { game: GlassBridgeGameState }) {
  return (
    <group>
      {/* Bệ xuất phát & Bệ Đích Vàng */}
      <mesh position={[0, 0.08, GLASS_BRIDGE_LAYOUT.startZ]}>
        <boxGeometry args={[7.4, 0.16, 2.2]} />
        <meshStandardMaterial color="#0EA5E9" roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.12, GLASS_BRIDGE_LAYOUT.goalZ]}>
        <boxGeometry args={[7.8, 0.24, 2.5]} />
        <meshStandardMaterial
          color="#FACC15"
          emissive="#F59E0B"
          emissiveIntensity={0.75}
          metalness={0.4}
          roughness={0.25}
        />
      </mesh>
      <SpritePillLabel
        position={[0, 1.5, GLASS_BRIDGE_LAYOUT.goalZ]}
        text="🏆 ĐÍCH CẦU KÍNH"
        subtext="Chạm bục vàng để chiến thắng!"
        borderHex="#FACC15"
        scaleX={3.0}
        scaleY={0.76}
      />

      {/* 6 Nhịp Cầu Kính Thuật Toán Đôi */}
      {game.rows.map((row) => {
        const leftBroken = row.brokenSide === "left";
        const rightBroken = row.brokenSide === "right";
        return (
          <group key={row.rowIndex} position={[0, 0, row.z]}>
            <SpritePillLabel
              position={[0, 1.85, 0.65]}
              text={`Bậc ${row.rowIndex + 1}: ${row.prompt}`}
              borderHex="#38BDF8"
              scaleX={3.6}
              scaleY={0.72}
            />

            {/* Tấm kính Trái */}
            {!leftBroken && (
              <group position={[GLASS_BRIDGE_LAYOUT.leftX, 0.1, 0]}>
                <mesh>
                  <boxGeometry
                    args={[
                      GLASS_BRIDGE_LAYOUT.panelWidth,
                      0.14,
                      GLASS_BRIDGE_LAYOUT.panelDepth,
                    ]}
                  />
                  <meshStandardMaterial
                    color={
                      row.revealedSafe && row.safeSide === "left"
                        ? "#10B981"
                        : "#38BDF8"
                    }
                    emissive={
                      row.revealedSafe && row.safeSide === "left"
                        ? "#10B981"
                        : "#0284C7"
                    }
                    emissiveIntensity={0.65}
                    transparent
                    opacity={0.78}
                    roughness={0.12}
                  />
                </mesh>
                <SpritePillLabel
                  position={[0, 0.72, 0]}
                  text={row.leftLabel}
                  bgHex="#0F172A"
                  borderHex="#38BDF8"
                  scaleX={2.3}
                  scaleY={0.58}
                />
              </group>
            )}

            {/* Tấm kính Phải */}
            {!rightBroken && (
              <group position={[GLASS_BRIDGE_LAYOUT.rightX, 0.1, 0]}>
                <mesh>
                  <boxGeometry
                    args={[
                      GLASS_BRIDGE_LAYOUT.panelWidth,
                      0.14,
                      GLASS_BRIDGE_LAYOUT.panelDepth,
                    ]}
                  />
                  <meshStandardMaterial
                    color={
                      row.revealedSafe && row.safeSide === "right"
                        ? "#10B981"
                        : "#38BDF8"
                    }
                    emissive={
                      row.revealedSafe && row.safeSide === "right"
                        ? "#10B981"
                        : "#0284C7"
                    }
                    emissiveIntensity={0.65}
                    transparent
                    opacity={0.78}
                    roughness={0.12}
                  />
                </mesh>
                <SpritePillLabel
                  position={[0, 0.72, 0]}
                  text={row.rightLabel}
                  bgHex="#0F172A"
                  borderHex="#38BDF8"
                  scaleX={2.3}
                  scaleY={0.58}
                />
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
}

function ServerRescueObjects({ game }: { game: ServerRescueGameState }) {
  const pulseRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!pulseRef.current) return;
    const t = clock.getElapsedTime();
    pulseRef.current.children.forEach((child, idx) => {
      child.position.y = 2.6 + Math.sin(t * 4.5 + idx) * 0.16;
    });
  });

  return (
    <group>
      {game.racks.map((rack) => (
        <group key={rack.id} position={[rack.x, 0, rack.z]}>
          {/* Vòng cảnh báo nhiệt độ quanh chân tủ Server */}
          <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.25, 1.55, 28]} />
            <meshBasicMaterial
              color={rack.overheating ? "#EF4444" : "#10B981"}
              side={THREE.DoubleSide}
            />
          </mesh>

          {/* Khối tủ Server 3D */}
          <mesh position={[0, 1.15, 0]} castShadow>
            <boxGeometry args={[1.35, 2.3, 1.05]} />
            <meshStandardMaterial
              color="#0F172A"
              emissive={rack.overheating ? "#DC2626" : "#0EA5E9"}
              emissiveIntensity={rack.overheating ? 0.55 : 0.18}
              metalness={0.6}
              roughness={0.28}
            />
          </mesh>

          {/* Dải đèn LED mặt tủ */}
          {[-0.5, 0, 0.5].map((ly, li) => (
            <mesh key={li} position={[0, 1.15 + ly, 0.54]}>
              <boxGeometry args={[0.95, 0.12, 0.04]} />
              <meshStandardMaterial
                color={rack.overheating ? "#F87171" : "#34D399"}
                emissive={rack.overheating ? "#EF4444" : "#10B981"}
                emissiveIntensity={1.5}
              />
            </mesh>
          ))}

          <SpritePillLabel
            position={[0, 2.75, 0]}
            text={rack.overheating ? `🔥 ${rack.label}` : `✅ ${rack.label}`}
            subtext={
              rack.overheating ? "[E] Vá lỗi Bug ngay!" : "Hoạt động ổn định"
            }
            borderHex={rack.overheating ? "#EF4444" : "#10B981"}
            scaleX={2.9}
            scaleY={0.78}
          />
        </group>
      ))}
      <group ref={pulseRef} />
    </group>
  );
}

export function ClickTargetRing({
  target,
}: {
  target: { x: number; z: number } | null;
}) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const s = 0.85 + Math.sin(clock.getElapsedTime() * 8) * 0.18;
    ref.current.scale.set(s, s, 1);
  });

  if (!target) return null;
  return (
    <mesh
      ref={ref}
      position={[target.x, 0.04, target.z]}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <ringGeometry args={[0.32, 0.48, 24]} />
      <meshBasicMaterial color="#6D5BFF" side={THREE.DoubleSide} />
    </mesh>
  );
}

export interface MiniGameObjects3DProps {
  zone: RoomZone;
  activeGame: MiniGameState | null;
  randomGroups: Record<string, number> | null;
  groupCount: number;
  soccerBall: SoccerBallState;
  soccerBallRef?: MutableRefObject<SoccerBallState>;
  sparks: SparkProjectile[];
  fireworksAt: number;
  clickTarget: { x: number; z: number } | null;
}

export const MiniGameObjects3D = memo(function MiniGameObjects3D({
  zone,
  activeGame,
  randomGroups,
  groupCount,
  soccerBall,
  soccerBallRef,
  sparks,
  fireworksAt,
  clickTarget,
}: MiniGameObjects3DProps) {
  return (
    <group>
      <WorldJumpPadsAndBoosts zone={zone} />
      <SparkProjectiles3D sparks={sparks} />
      <ClickTargetRing target={clickTarget} />
      {(zone === "city" || zone === "playground" || zone === "soccer_field") && (
        <SoccerBall3D ball={soccerBall} ballRef={soccerBallRef} />
      )}
      <ClassFireworks3D triggeredAt={fireworksAt} />

      {/* Vùng sáng chia đội A / B / C / D khi Thầy bấm Random nhóm */}
      {randomGroups && !activeGame && (
        <group>
          {QUIZ_ZONES.slice(0, Math.max(2, Math.min(4, groupCount))).map(
            (z, idx) => (
              <group key={z.letter} position={[z.centerX, 0.04, z.centerZ]}>
                <mesh rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[2.1, 2.45, 32]} />
                  <meshBasicMaterial
                    color={TEAM_ZONE_COLORS[idx]}
                    side={THREE.DoubleSide}
                    transparent
                    opacity={0.85}
                  />
                </mesh>
                <SpritePillLabel
                  position={[0, 0.52, 0]}
                  text={`Đội ${z.letter}`}
                  bgHex={TEAM_ZONE_COLORS[idx]}
                  borderHex="#FFFFFF"
                  scaleX={1.8}
                  scaleY={0.56}
                />
              </group>
            )
          )}
        </group>
      )}

      {/* 7 Chế độ Mini-Game 3D (gồm 2 game đồng đội HOT: Turf War & Capture the Code) */}
      {activeGame?.kind === "quiz_arena" && <QuizArenaObjects game={activeGame} />}
      {activeGame?.kind === "boss_raid" && <BossRaidObjects game={activeGame} />}
      {activeGame?.kind === "lava_floor" && <LavaFloorObjects game={activeGame} />}
      {activeGame?.kind === "gem_rush" && <GemRushObjects game={activeGame} />}
      {activeGame?.kind === "turf_war" && <TurfWarObjects game={activeGame} />}
      {activeGame?.kind === "capture_flag" && <CaptureFlagObjects game={activeGame} />}
      {activeGame?.kind === "glass_bridge" && <GlassBridgeObjects game={activeGame} />}
      {activeGame?.kind === "server_rescue" && <ServerRescueObjects game={activeGame} />}

      {/* Đèn Đỏ - Đèn Xanh: Đèn tín hiệu lớn trên bục giảng */}
      {activeGame?.kind === "code_freeze" && (
        <group position={[0, 4.6, -9.2]}>
          <mesh>
            <sphereGeometry args={[0.68, 20, 16]} />
            <meshStandardMaterial
              color={activeGame.status === "red" ? "#EF4444" : "#10B981"}
              emissive={activeGame.status === "red" ? "#EF4444" : "#10B981"}
              emissiveIntensity={1.6}
            />
          </mesh>
          <mesh position={[0, -4.55, 3.2]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[20, 0.35]} />
            <meshBasicMaterial color="#10B981" />
          </mesh>
        </group>
      )}
    </group>
  );
});
