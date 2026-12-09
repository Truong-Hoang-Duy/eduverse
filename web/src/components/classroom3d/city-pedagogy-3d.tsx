"use client";

import { useFrame } from "@react-three/fiber";
import { memo, useMemo, useRef } from "react";
import * as THREE from "three";

import type {
  CityBugHuntState,
  CityBugMonster,
  CodedDroneShow,
} from "@/lib/classroom3d/pedagogy-upgrades";

import { SpritePillLabel } from "./sprite-label-3d";

/** Một chiếc Drone 4 cánh quạt được điều khiển trực tiếp từ code Python của học viên! */
function SingleCodedDrone3D({ show }: { show: CodedDroneShow }) {
  const droneRef = useRef<THREE.Group>(null);
  const rotorRefs = useRef<(THREE.Mesh | null)[]>([]);
  const burstRef = useRef<THREE.Mesh>(null);

  const worldPoints = useMemo(() => {
    return show.waypoints.map(
      (wp) =>
        new THREE.Vector3(
          show.originX + wp.x,
          wp.y,
          show.originZ + wp.z
        )
    );
  }, [show.originX, show.originZ, show.waypoints]);

  const trailLineObject = useMemo(() => {
    if (worldPoints.length < 2) return null;
    const curve = new THREE.CatmullRomCurve3(worldPoints, false);
    const sampled = curve.getPoints(Math.min(140, worldPoints.length * 10));
    const geom = new THREE.BufferGeometry().setFromPoints(sampled);
    const mat = new THREE.LineBasicMaterial({
      color: show.trailColor,
      transparent: true,
      opacity: 0.9,
    });
    return new THREE.Line(geom, mat);
  }, [show.trailColor, worldPoints]);

  useFrame(({ clock }) => {
    if (!droneRef.current || worldPoints.length === 0) return;
    const elapsedSec = (Date.now() - show.startedAt) / 1000;
    const totalDuration = Math.max(6, worldPoints.length * 0.85);
    const progress = Math.min(1, (elapsedSec % totalDuration) / totalDuration);

    const exactIdx = progress * (worldPoints.length - 1);
    const i0 = Math.floor(exactIdx);
    const i1 = Math.min(worldPoints.length - 1, i0 + 1);
    const frac = exactIdx - i0;

    const p0 = worldPoints[i0];
    const p1 = worldPoints[i1];
    const cx = p0.x + (p1.x - p0.x) * frac;
    const cy =
      p0.y +
      (p1.y - p0.y) * frac +
      Math.sin(clock.getElapsedTime() * 4.2) * 0.08;
    const cz = p0.z + (p1.z - p0.z) * frac;

    droneRef.current.position.set(cx, cy, cz);
    if (Math.hypot(p1.x - p0.x, p1.z - p0.z) > 0.05) {
      droneRef.current.rotation.y = Math.atan2(p1.x - p0.x, p1.z - p0.z);
    }

    rotorRefs.current.forEach((r) => {
      if (r) r.rotation.y += 0.55;
    });

    if (burstRef.current) {
      const wp = show.waypoints[i1];
      if (wp?.firework) {
        const pulse = 0.7 + Math.abs(Math.sin(clock.getElapsedTime() * 8)) * 1.4;
        burstRef.current.visible = true;
        burstRef.current.scale.setScalar(pulse);
      } else {
        burstRef.current.visible = false;
      }
    }
  });

  const rotorOffsets: [number, number, number][] = [
    [-0.44, 0.08, -0.44],
    [0.44, 0.08, -0.44],
    [-0.44, 0.08, 0.44],
    [0.44, 0.08, 0.44],
  ];

  return (
    <group>
      {/* Vệt sáng quỹ đạo thuật toán Python trên bầu trời */}
      {trailLineObject && <primitive object={trailLineObject} />}

      <group ref={droneRef} position={[show.originX, 3.6, show.originZ]}>
        {/* Thân Drone Quadcopter Neon */}
        <mesh>
          <boxGeometry args={[0.52, 0.16, 0.62]} />
          <meshStandardMaterial
            color="#0F172A"
            metalness={0.65}
            roughness={0.22}
          />
        </mesh>
        <mesh position={[0, 0.02, 0.33]}>
          <sphereGeometry args={[0.1, 10, 10]} />
          <meshStandardMaterial
            color={show.trailColor}
            emissive={show.trailColor}
            emissiveIntensity={1.8}
          />
        </mesh>

        {/* 4 Tay đòn & Cánh quạt quay 60 FPS */}
        {rotorOffsets.map(([rx, ry, rz], idx) => (
          <group key={idx} position={[rx, ry, rz]}>
            <mesh>
              <cylinderGeometry args={[0.05, 0.05, 0.1, 8]} />
              <meshStandardMaterial color="#334155" />
            </mesh>
            <mesh
              ref={(el) => {
                rotorRefs.current[idx] = el;
              }}
              position={[0, 0.07, 0]}
            >
              <boxGeometry args={[0.42, 0.02, 0.07]} />
              <meshStandardMaterial
                color={show.trailColor}
                emissive={show.trailColor}
                emissiveIntensity={1.2}
              />
            </mesh>
          </group>
        ))}

        {/* Cầu pháo sáng khi lệnh `drone.firework()` kích hoạt */}
        <mesh ref={burstRef} visible={false}>
          <icosahedronGeometry args={[0.68, 1]} />
          <meshBasicMaterial
            color={show.trailColor}
            wireframe
            transparent
            opacity={0.85}
          />
        </mesh>

        <SpritePillLabel
          position={[0, 0.92, 0]}
          text={show.bannerText ? `🚁 ${show.bannerText}` : "🚁 Drone Python"}
          subtext={show.ownerName}
          borderHex={show.trailColor}
          scaleX={2.5}
          scaleY={0.72}
        />
      </group>
    </group>
  );
}

/** 10 Quái Vật Bug 3D nhún nhảy quanh Thành phố khi Giáo viên phát động Săn Bug Bài Học! */
function BugMonsterMesh3D({
  bug,
  index,
  onCatchBug,
}: {
  bug: CityBugMonster;
  index: number;
  onCatchBug?: (bug: CityBugMonster) => void;
}) {
  const bodyRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!bodyRef.current) return;
    const t = clock.getElapsedTime();
    bodyRef.current.position.y =
      0.55 + Math.abs(Math.sin(t * 3.4 + index * 0.9)) * 0.38;
    bodyRef.current.rotation.y = Math.sin(t * 1.8 + index) * 0.65;
  });

  if (bug.caughtByName) return null;

  return (
    <group
      position={[bug.x, 0, bug.z]}
      onClick={(e) => {
        e.stopPropagation();
        onCatchBug?.(bug);
      }}
    >
      {/* Vòng radar cảnh báo Bug dưới đất */}
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.85, 1.08, 24]} />
        <meshBasicMaterial
          color={bug.accentHex}
          transparent
          opacity={0.78}
          side={THREE.DoubleSide}
        />
      </mesh>

      <group ref={bodyRef} position={[0, 0.55, 0]}>
        {/* Thân Chibi Quái Vật Bug */}
        <mesh castShadow>
          <dodecahedronGeometry args={[0.52, 0]} />
          <meshStandardMaterial
            color={bug.accentHex}
            emissive={bug.accentHex}
            emissiveIntensity={0.35}
            roughness={0.32}
          />
        </mesh>
        {/* Đôi mắt to lém lỉnh */}
        {[-0.18, 0.18].map((ex) => (
          <group key={ex} position={[ex, 0.12, 0.44]}>
            <mesh>
              <sphereGeometry args={[0.11, 10, 10]} />
              <meshBasicMaterial color="#FFFFFF" />
            </mesh>
            <mesh position={[0, 0, 0.07]}>
              <sphereGeometry args={[0.055, 8, 8]} />
              <meshBasicMaterial color="#0F172A" />
            </mesh>
          </group>
        ))}
        {/* 2 Râu ăng-ten phát sáng */}
        {[-0.22, 0.22].map((ax) => (
          <mesh
            key={ax}
            position={[ax, 0.54, 0]}
            rotation={[0, 0, ax < 0 ? 0.35 : -0.35]}
          >
            <cylinderGeometry args={[0.025, 0.04, 0.38, 6]} />
            <meshStandardMaterial
              color="#FDE047"
              emissive="#FACC15"
              emissiveIntensity={1.1}
            />
          </mesh>
        ))}
      </group>

      <SpritePillLabel
        position={[0, 1.85, 0]}
        text={bug.name}
        subtext="[E] Bắt & Fix Bug!"
        borderHex={bug.accentHex}
        scaleX={2.6}
        scaleY={0.74}
      />
    </group>
  );
}

export const CityPedagogy3D = memo(function CityPedagogy3D({
  droneShows,
  bugHunt,
  onCatchBug,
}: {
  droneShows: CodedDroneShow[];
  bugHunt: CityBugHuntState | null;
  onCatchBug?: (bug: CityBugMonster) => void;
}) {
  return (
    <group>
      {droneShows.map((show) => (
        <SingleCodedDrone3D
          key={`${show.ownerId}-${show.startedAt}`}
          show={show}
        />
      ))}

      {bugHunt &&
        bugHunt.bugs.map((bug, idx) => (
          <BugMonsterMesh3D
            key={bug.id}
            bug={bug}
            index={idx}
            onCatchBug={onCatchBug}
          />
        ))}
    </group>
  );
});
