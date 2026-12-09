"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { type MutableRefObject, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

import {
  GRABBABLE_PROP_META,
  getPropSupportHeightAt,
  type GrabbablePropEntity,
  type GrabbablePropKind,
} from "@/lib/classroom3d/city-grabbables";
import { CITY_POOL_WATER_BOUNDS, ZONE_BOUNDS } from "@/lib/classroom3d/layout";

import { SpritePillLabel } from "./sprite-label-3d";

/** Mô hình 3D chi tiết cho cả 14 loại đồ vật cầm nắm / kéo thả / ném được trong Thành phố! */
export function GrabbablePropMesh3D({
  kind,
  scale = 1,
}: {
  kind: GrabbablePropKind;
  scale?: number;
}) {
  return (
    <group scale={scale}>
      {kind === "basketball" && (
        <group position={[0, 0.24, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.24, 18, 18]} />
            <meshStandardMaterial color="#EA580C" roughness={0.55} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.241, 0.012, 6, 24]} />
            <meshBasicMaterial color="#1E293B" />
          </mesh>
          <mesh>
            <torusGeometry args={[0.241, 0.012, 6, 24]} />
            <meshBasicMaterial color="#1E293B" />
          </mesh>
        </group>
      )}

      {kind === "beach_ball" && (
        <group position={[0, 0.3, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.3, 18, 18]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.32} />
          </mesh>
          <mesh rotation={[0, 0, 0]}>
            <torusGeometry args={[0.298, 0.045, 8, 22]} />
            <meshStandardMaterial color="#38BDF8" roughness={0.3} />
          </mesh>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.298, 0.045, 8, 22]} />
            <meshStandardMaterial color="#FB7185" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.29, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 0.03, 12]} />
            <meshStandardMaterial color="#FACC15" />
          </mesh>
        </group>
      )}

      {kind === "rubber_duck" && (
        <group position={[0, 0.18, 0]}>
          <mesh castShadow scale={[1, 0.82, 1.18]}>
            <sphereGeometry args={[0.22, 16, 16]} />
            <meshStandardMaterial color="#FACC15" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.2, 0.12]} castShadow>
            <sphereGeometry args={[0.14, 14, 14]} />
            <meshStandardMaterial color="#FDE047" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.18, 0.26]} scale={[0.9, 0.45, 1.1]}>
            <sphereGeometry args={[0.065, 10, 10]} />
            <meshStandardMaterial color="#F97316" roughness={0.4} />
          </mesh>
          {[-0.055, 0.055].map((ex) => (
            <mesh key={ex} position={[ex, 0.23, 0.23]}>
              <sphereGeometry args={[0.02, 8, 8]} />
              <meshBasicMaterial color="#0F172A" />
            </mesh>
          ))}
        </group>
      )}

      {kind === "frisbee" && (
        <group position={[0, 0.07, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.25, 0.27, 0.055, 22]} />
            <meshStandardMaterial
              color="#EC4899"
              emissive="#EC4899"
              emissiveIntensity={0.25}
              roughness={0.28}
            />
          </mesh>
          <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.12, 0.19, 20]} />
            <meshBasicMaterial color="#22D3EE" side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}

      {kind === "laptop" && (
        <group position={[0, 0.03, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.46, 0.03, 0.32]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.45} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.022, 0.02]}>
            <boxGeometry args={[0.38, 0.01, 0.18]} />
            <meshStandardMaterial color="#1E293B" />
          </mesh>
          <group position={[0, 0.02, -0.15]} rotation={[-0.28, 0, 0]}>
            <mesh position={[0, 0.15, 0]} castShadow>
              <boxGeometry args={[0.46, 0.3, 0.024]} />
              <meshStandardMaterial color="#94A3B8" metalness={0.4} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.15, 0.015]}>
              <planeGeometry args={[0.41, 0.25]} />
              <meshStandardMaterial
                color="#0F172A"
                emissive="#22D3EE"
                emissiveIntensity={0.45}
              />
            </mesh>
          </group>
        </group>
      )}

      {kind === "robot_mini" && (
        <group position={[0, 0.2, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.28, 0.28, 0.24]} />
            <meshStandardMaterial color="#E2E8F0" metalness={0.25} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.24, 0]} castShadow>
            <boxGeometry args={[0.24, 0.18, 0.2]} />
            <meshStandardMaterial color="#38BDF8" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.24, 0.105]}>
            <planeGeometry args={[0.18, 0.08]} />
            <meshBasicMaterial color="#0F172A" />
          </mesh>
          {[-0.045, 0.045].map((rx) => (
            <mesh key={rx} position={[rx, 0.24, 0.11]}>
              <sphereGeometry args={[0.02, 8, 8]} />
              <meshBasicMaterial color="#22D3EE" />
            </mesh>
          ))}
          <mesh position={[0, 0.38, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.1, 6]} />
            <meshStandardMaterial color="#64748B" />
          </mesh>
          <mesh position={[0, 0.44, 0]}>
            <sphereGeometry args={[0.03, 8, 8]} />
            <meshBasicMaterial color="#FACC15" />
          </mesh>
        </group>
      )}

      {kind === "book_algo" && (
        <group position={[0, 0.06, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.3, 0.09, 0.38]} />
            <meshStandardMaterial color="#2563EB" roughness={0.48} />
          </mesh>
          <mesh position={[0.02, 0, 0]}>
            <boxGeometry args={[0.27, 0.068, 0.36]} />
            <meshStandardMaterial color="#FEFCE8" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.048, 0]}>
            <boxGeometry args={[0.16, 0.01, 0.1]} />
            <meshBasicMaterial color="#FACC15" />
          </mesh>
        </group>
      )}

      {kind === "trophy" && (
        <group position={[0, 0.04, 0]}>
          <mesh position={[0, 0.04, 0]} castShadow>
            <boxGeometry args={[0.22, 0.08, 0.22]} />
            <meshStandardMaterial color="#1E293B" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <cylinderGeometry args={[0.04, 0.06, 0.16, 10]} />
            <meshStandardMaterial color="#F59E0B" metalness={0.65} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.32, 0]} castShadow>
            <cylinderGeometry args={[0.15, 0.08, 0.22, 14]} />
            <meshStandardMaterial color="#FBBF24" metalness={0.7} roughness={0.22} />
          </mesh>
          {[-0.14, 0.14].map((hx) => (
            <mesh key={hx} position={[hx, 0.33, 0]}>
              <torusGeometry args={[0.055, 0.016, 6, 12]} />
              <meshStandardMaterial color="#F59E0B" metalness={0.65} roughness={0.25} />
            </mesh>
          ))}
        </group>
      )}

      {kind === "guitar" && (
        <group position={[0, 0.12, 0]} rotation={[0, 0, 0.35]}>
          <mesh position={[-0.12, 0, 0]} castShadow>
            <cylinderGeometry args={[0.18, 0.18, 0.09, 16]} />
            <meshStandardMaterial color="#D97706" roughness={0.45} />
          </mesh>
          <mesh position={[0.06, 0, 0]} castShadow>
            <cylinderGeometry args={[0.13, 0.13, 0.088, 14]} />
            <meshStandardMaterial color="#D97706" roughness={0.45} />
          </mesh>
          <mesh position={[0.01, 0.048, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.01, 12]} />
            <meshBasicMaterial color="#451A03" />
          </mesh>
          <mesh position={[0.32, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <boxGeometry args={[0.04, 0.42, 0.05]} />
            <meshStandardMaterial color="#78350F" roughness={0.55} />
          </mesh>
        </group>
      )}

      {kind === "boba_cup" && (
        <group position={[0, 0.13, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.095, 0.07, 0.24, 12]} />
            <meshStandardMaterial color="#FED7AA" roughness={0.32} />
          </mesh>
          <mesh position={[0, -0.07, 0]}>
            <cylinderGeometry args={[0.075, 0.068, 0.08, 12]} />
            <meshStandardMaterial color="#451A03" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.125, 0]}>
            <cylinderGeometry args={[0.1, 0.1, 0.02, 12]} />
            <meshStandardMaterial color="#FFFBEB" />
          </mesh>
          <mesh position={[0.02, 0.19, 0]} rotation={[0, 0, -0.15]}>
            <cylinderGeometry args={[0.016, 0.016, 0.16, 8]} />
            <meshStandardMaterial color="#EC4899" />
          </mesh>
        </group>
      )}

      {kind === "coffee_cup" && (
        <group position={[0, 0.11, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.088, 0.068, 0.21, 12]} />
            <meshStandardMaterial color="#FAF7F0" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.01, 0]}>
            <cylinderGeometry args={[0.084, 0.076, 0.09, 12]} />
            <meshStandardMaterial color="#B45309" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.112, 0]}>
            <cylinderGeometry args={[0.094, 0.09, 0.025, 12]} />
            <meshStandardMaterial color="#1E293B" />
          </mesh>
        </group>
      )}

      {kind === "coconut_drink" && (
        <group position={[0, 0.16, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.16, 14, 14]} />
            <meshStandardMaterial color="#22C55E" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.13, 0]}>
            <cylinderGeometry args={[0.09, 0.11, 0.04, 12]} />
            <meshStandardMaterial color="#FEFCE8" />
          </mesh>
          <mesh position={[0.04, 0.22, 0]} rotation={[0, 0, -0.25]}>
            <cylinderGeometry args={[0.013, 0.013, 0.18, 8]} />
            <meshStandardMaterial color="#FB7185" />
          </mesh>
        </group>
      )}

      {kind === "ice_cream" && (
        <group position={[0, 0.12, 0]}>
          <mesh position={[0, 0, 0]} rotation={[Math.PI, 0, 0]} castShadow>
            <coneGeometry args={[0.085, 0.22, 12]} />
            <meshStandardMaterial color="#D97706" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.14, 0]} castShadow>
            <sphereGeometry args={[0.095, 12, 12]} />
            <meshStandardMaterial color="#FB7185" roughness={0.38} />
          </mesh>
          <mesh position={[0, 0.22, 0]}>
            <sphereGeometry args={[0.07, 10, 10]} />
            <meshStandardMaterial color="#FEF3C7" roughness={0.38} />
          </mesh>
        </group>
      )}

      {kind === "traffic_cone" && (
        <group position={[0, 0.02, 0]}>
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[0.38, 0.04, 0.38]} />
            <meshStandardMaterial color="#EA580C" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.26, 0]} castShadow>
            <coneGeometry args={[0.15, 0.48, 14]} />
            <meshStandardMaterial color="#F97316" roughness={0.48} />
          </mesh>
          <mesh position={[0, 0.26, 0]}>
            <cylinderGeometry args={[0.075, 0.105, 0.11, 14]} />
            <meshStandardMaterial color="#F8FAFC" />
          </mesh>
        </group>
      )}

      {kind === "banh_mi" && (
        <group position={[0, 0.1, 0]} rotation={[0, 0.3, 0.25]}>
          <mesh castShadow rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.075, 0.22, 6, 12]} />
            <meshStandardMaterial color="#D97706" roughness={0.62} />
          </mesh>
          {/* Túi giấy gói bánh mì & rau ngò xanh bên trong */}
          <mesh position={[-0.06, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.08, 0.076, 0.16, 12]} />
            <meshStandardMaterial color="#FEF3C7" roughness={0.8} />
          </mesh>
          <mesh position={[0.05, 0.055, 0]}>
            <boxGeometry args={[0.16, 0.03, 0.05]} />
            <meshStandardMaterial color="#22C55E" />
          </mesh>
        </group>
      )}

      {kind === "pho_bowl" && (
        <group position={[0, 0.09, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.2, 0.12, 0.16, 16]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.065, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.18, 16]} />
            <meshStandardMaterial color="#FDE68A" roughness={0.3} />
          </mesh>
          <mesh position={[-0.04, 0.08, 0.02]}>
            <sphereGeometry args={[0.04, 8, 8]} />
            <meshStandardMaterial color="#991B1B" />
          </mesh>
          <mesh position={[0.05, 0.08, -0.02]}>
            <sphereGeometry args={[0.035, 8, 8]} />
            <meshStandardMaterial color="#16A34A" />
          </mesh>
          {/* Đôi đũa tre gác trên tô phở */}
          <mesh position={[0, 0.11, 0.06]} rotation={[0, 0.2, Math.PI / 2]}>
            <cylinderGeometry args={[0.008, 0.008, 0.34, 6]} />
            <meshStandardMaterial color="#92400E" />
          </mesh>
        </group>
      )}

      {kind === "skewer_bbq" && (
        <group position={[0, 0.16, 0]} rotation={[0, 0, -0.18]}>
          <mesh>
            <cylinderGeometry args={[0.01, 0.01, 0.36, 6]} />
            <meshStandardMaterial color="#D6B384" />
          </mesh>
          {[-0.04, 0.04, 0.11].map((sy, si) => (
            <mesh key={si} position={[0, sy, 0]} castShadow>
              <sphereGeometry args={[0.05, 10, 10]} />
              <meshStandardMaterial
                color={si === 1 ? "#F59E0B" : "#B45309"}
                roughness={0.55}
              />
            </mesh>
          ))}
        </group>
      )}

      {kind === "grilled_corn" && (
        <group position={[0, 0.15, 0]} rotation={[0, 0, -0.15]}>
          <mesh position={[0, -0.12, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.16, 6]} />
            <meshStandardMaterial color="#D6B384" />
          </mesh>
          <mesh position={[0, 0.03, 0]} castShadow>
            <capsuleGeometry args={[0.062, 0.18, 6, 12]} />
            <meshStandardMaterial color="#FACC15" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.04, 0.058]}>
            <boxGeometry args={[0.04, 0.14, 0.015]} />
            <meshStandardMaterial color="#22C55E" />
          </mesh>
        </group>
      )}

      {kind === "sugarcane_cup" && (
        <group position={[0, 0.12, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.09, 0.068, 0.22, 14]} />
            <meshStandardMaterial
              color="#BEF264"
              transparent
              opacity={0.88}
              roughness={0.22}
            />
          </mesh>
          <mesh position={[0, 0.11, 0]}>
            <cylinderGeometry args={[0.095, 0.095, 0.02, 14]} />
            <meshStandardMaterial color="#F8FAFC" />
          </mesh>
          <mesh position={[0.02, 0.18, 0]} rotation={[0, 0, -0.22]}>
            <cylinderGeometry args={[0.012, 0.012, 0.16, 8]} />
            <meshStandardMaterial color="#22C55E" />
          </mesh>
        </group>
      )}

      {kind === "burger_box" && (
        <group position={[0, 0.08, 0]}>
          <mesh position={[0, 0, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.11, 0.045, 14]} />
            <meshStandardMaterial color="#D97706" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.04, 0]}>
            <cylinderGeometry args={[0.125, 0.125, 0.035, 14]} />
            <meshStandardMaterial color="#78350F" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.062, 0]}>
            <boxGeometry args={[0.19, 0.014, 0.19]} />
            <meshStandardMaterial color="#FACC15" />
          </mesh>
          <mesh position={[0, 0.075, 0]} castShadow>
            <sphereGeometry
              args={[0.12, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]}
            />
            <meshStandardMaterial color="#F59E0B" roughness={0.55} />
          </mesh>
        </group>
      )}
    </group>
  );
}

export interface CityGrabbablesLayer3DProps {
  propsList: GrabbablePropEntity[];
  grabbablesRef: MutableRefObject<GrabbablePropEntity[]>;
  draggingPropIdRef: MutableRefObject<string | null>;
  onGrabProp: (propId: string) => void;
  onFinishMouseDragProp: (propId: string, x: number, y: number, z: number) => void;
}

/**
 * Lớp hiển thị & Tương tác Chuột Kéo-Thả 3D cho tất cả đồ vật trong Thành phố:
 * - Click gọn vào đồ vật: Cầm lên tay nhân vật!
 * - Nhấn giữ chuột trái & kéo: Nhấc đồ vật bay theo con trỏ chuột (có vòng tâm ngắm xanh trên mặt bàn/mặt đất) rồi thả rơi vật lý!
 */
export function CityGrabbablesLayer3D({
  propsList,
  grabbablesRef,
  draggingPropIdRef,
  onGrabProp,
  onFinishMouseDragProp,
}: CityGrabbablesLayer3DProps) {
  const { camera, gl } = useThree();
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const groupRefs = useRef<Record<string, THREE.Group | null>>({});
  const dropRingRef = useRef<THREE.Mesh>(null);
  const pointerDownInfoRef = useRef<{
    propId: string;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);

  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const dragPlane = useMemo(
    () => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
    []
  );
  const intersectPt = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const onWindowMove = (e: PointerEvent) => {
      const info = pointerDownInfoRef.current;
      if (!info) return;
      const dist = Math.hypot(e.clientX - info.startX, e.clientY - info.startY);
      if (!info.moved && dist >= 7) {
        info.moved = true;
        draggingPropIdRef.current = info.propId;
        setActiveDragId(info.propId);
        document.body.style.cursor = "grabbing";
      }
      if (!info.moved) return;

      const rect = gl.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(ndc, camera);
      if (raycaster.ray.intersectPlane(dragPlane, intersectPt)) {
        const cb = ZONE_BOUNDS.city;
        const clampedX = Math.max(cb.minX + 1, Math.min(cb.maxX - 1, intersectPt.x));
        const clampedZ = Math.max(cb.minZ + 1, Math.min(cb.maxZ - 1, intersectPt.z));
        const list = grabbablesRef.current;
        const item = list.find((p) => p.id === info.propId);
        if (item) {
          const support = getPropSupportHeightAt(
            clampedX,
            clampedZ,
            item.kind,
            CITY_POOL_WATER_BOUNDS
          );
          item.x = clampedX;
          item.z = clampedZ;
          item.y = support.surfaceY + 0.55;
          item.vx = 0;
          item.vy = 0;
          item.vz = 0;
        }
      }
    };

    const onWindowUp = () => {
      const info = pointerDownInfoRef.current;
      if (!info) return;
      pointerDownInfoRef.current = null;
      document.body.style.cursor = "";
      if (info.moved) {
        const item = grabbablesRef.current.find((p) => p.id === info.propId);
        draggingPropIdRef.current = null;
        setActiveDragId(null);
        if (item) {
          onFinishMouseDragProp(item.id, item.x, item.y, item.z);
        }
      } else {
        draggingPropIdRef.current = null;
        setActiveDragId(null);
        onGrabProp(info.propId);
      }
    };

    window.addEventListener("pointermove", onWindowMove);
    window.addEventListener("pointerup", onWindowUp);
    return () => {
      window.removeEventListener("pointermove", onWindowMove);
      window.removeEventListener("pointerup", onWindowUp);
      document.body.style.cursor = "";
    };
  }, [
    camera,
    dragPlane,
    draggingPropIdRef,
    gl.domElement,
    grabbablesRef,
    intersectPt,
    onFinishMouseDragProp,
    onGrabProp,
    raycaster,
  ]);

  // Đồng bộ 60 FPS trực tiếp từ grabbablesRef để đồ vật bay/nảy/kéo chuột siêu mượt 0 trễ!
  useFrame(() => {
    for (const p of grabbablesRef.current) {
      if (p.heldByUserId) continue;
      const grp = groupRefs.current[p.id];
      if (grp) {
        grp.position.set(p.x, p.y, p.z);
        grp.rotation.y = p.yaw;
      }
    }
    if (activeDragId && dropRingRef.current) {
      const dragged = grabbablesRef.current.find((p) => p.id === activeDragId);
      if (dragged) {
        const sup = getPropSupportHeightAt(
          dragged.x,
          dragged.z,
          dragged.kind,
          CITY_POOL_WATER_BOUNDS
        );
        dropRingRef.current.position.set(
          dragged.x,
          Math.max(0.06, sup.surfaceY + 0.03),
          dragged.z
        );
      }
    }
  });

  return (
    <group>
      {propsList.map((prop) => {
        if (prop.heldByUserId) return null;
        const meta = GRABBABLE_PROP_META[prop.kind];
        const isHovered = hoveredId === prop.id || activeDragId === prop.id;

        return (
          <group
            key={prop.id}
            ref={(el) => {
              groupRefs.current[prop.id] = el;
            }}
            position={[prop.x, prop.y, prop.z]}
            rotation={[0, prop.yaw, 0]}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHoveredId(prop.id);
              if (!pointerDownInfoRef.current) {
                document.body.style.cursor = "grab";
              }
            }}
            onPointerOut={() => {
              setHoveredId((cur) => (cur === prop.id ? null : cur));
              if (!pointerDownInfoRef.current) {
                document.body.style.cursor = "";
              }
            }}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.stopPropagation();
              draggingPropIdRef.current = prop.id;
              pointerDownInfoRef.current = {
                propId: prop.id,
                startX: e.clientX,
                startY: e.clientY,
                moved: false,
              };
            }}
            onClick={(e) => {
              e.stopPropagation();
            }}
          >
            <GrabbablePropMesh3D kind={prop.kind} />

            {/* Vòng sáng highlight dưới đáy đồ vật khi rê chuột tới */}
            {isHovered && (
              <>
                <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[0.3, 0.42, 24]} />
                  <meshBasicMaterial
                    color={meta.accentHex}
                    side={THREE.DoubleSide}
                    polygonOffset
                    polygonOffsetFactor={-3}
                    polygonOffsetUnits={-3}
                  />
                </mesh>
                <SpritePillLabel
                  position={[0, 0.98, 0]}
                  text={`✋ ${meta.emoji} ${meta.label}`}
                  subtext={
                    activeDragId === prop.id
                      ? "Thả chuột để đặt xuống"
                      : "Click: Cầm lên tay · Kéo chuột: Di chuyển"
                  }
                  borderHex={meta.accentHex}
                  scaleX={2.6}
                  scaleY={0.54}
                />
              </>
            )}
          </group>
        );
      })}

      {/* Vòng tâm đặt đồ vật khi đang kéo chuột */}
      {activeDragId && (
        <mesh ref={dropRingRef} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.32, 0.5, 28]} />
          <meshBasicMaterial
            color="#22D3EE"
            side={THREE.DoubleSide}
            polygonOffset
            polygonOffsetFactor={-4}
            polygonOffsetUnits={-4}
          />
        </mesh>
      )}
    </group>
  );
}
