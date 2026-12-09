"use client";

import { useFrame } from "@react-three/fiber";
import { memo, useRef } from "react";
import * as THREE from "three";

import {
  CITY_FOOD_STALLS,
  CITY_STREET_SIGNPOSTS,
  ROAMING_STREET_VENDORS,
  computeRoamingVendorTransformAtTime,
  type CityFoodStallDef,
  type RoamingStreetVendorDef,
} from "@/lib/classroom3d/city-street-food";

import { SpritePillLabel } from "./sprite-label-3d";

/** Cổng Chào Kiến Trúc Cho 4 Tuyến Phố Mới (chữ to, màu riêng biệt cực dễ nhận diện từ xa!). */
function ThemedStreetArchway3D({
  position,
  rotationY = 0,
  title,
  subtitle,
  primaryHex,
  roofHex,
}: {
  position: [number, number, number];
  rotationY?: number;
  title: string;
  subtitle: string;
  primaryHex: string;
  roofHex: string;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* 2 Cột cổng lớn hai bên lề đường (khẩu độ rộng 10.4m không cản xe chạy!) */}
      {[-5.2, 5.2].map((cx, ci) => (
        <group key={ci} position={[cx, 0, 0]}>
          <mesh position={[0, 0.25, 0]}>
            <boxGeometry args={[0.9, 0.5, 0.9]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.6} />
          </mesh>
          <mesh position={[0, 2.5, 0]}>
            <cylinderGeometry args={[0.28, 0.34, 4.6, 10]} />
            <meshStandardMaterial color={primaryHex} roughness={0.45} />
          </mesh>
          {/* Đèn lồng treo hai bên trụ cổng */}
          <mesh position={[cx > 0 ? -0.65 : 0.65, 3.85, 0]}>
            <sphereGeometry args={[0.28, 10, 10]} />
            <meshStandardMaterial
              color="#FEF08A"
              emissive="#F59E0B"
              emissiveIntensity={1.2}
            />
          </mesh>
        </group>
      ))}
      {/* Đà ngang & Mái cổng truyền thống */}
      <mesh position={[0, 4.55, 0]}>
        <boxGeometry args={[11.6, 0.42, 0.55]} />
        <meshStandardMaterial color={primaryHex} roughness={0.45} />
      </mesh>
      <mesh position={[0, 5.08, 0]}>
        <boxGeometry args={[12.6, 0.36, 1.15]} />
        <meshStandardMaterial color={roofHex} roughness={0.5} />
      </mesh>
      <SpritePillLabel
        position={[0, 6.05, 0]}
        text={title}
        subtext={subtitle}
        bgHex="#0F172A"
        borderHex={primaryHex}
        textHex="#FEF08A"
        scaleX={4.3}
        scaleY={0.92}
      />
    </group>
  );
}

/** Cây Hoa Anh Đào Tán Hồng Phấn cho Phố Đèn Lồng Cánh Đông. */
function SakuraBlossomTree3D({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 1.15, 0]}>
        <cylinderGeometry args={[0.18, 0.28, 2.3, 8]} />
        <meshStandardMaterial color="#5C4033" roughness={0.85} />
      </mesh>
      <mesh position={[0, 2.75, 0]}>
        <dodecahedronGeometry args={[1.55, 1]} />
        <meshStandardMaterial color="#F9A8D4" roughness={0.68} />
      </mesh>
      <mesh position={[0.85, 2.35, 0.35]}>
        <dodecahedronGeometry args={[0.95, 1]} />
        <meshStandardMaterial color="#F472B6" roughness={0.68} />
      </mesh>
      <mesh position={[-0.75, 2.4, -0.3]}>
        <dodecahedronGeometry args={[0.92, 1]} />
        <meshStandardMaterial color="#FBCFE8" roughness={0.68} />
      </mesh>
    </group>
  );
}

/** Bộ Bàn Inox Thấp + 4 Ghế Đẩu Nhựa Xanh-Đỏ Đậm Chất Vỉa Hè Việt Nam! */
function VietnameseSidewalkTableSet3D({
  position,
}: {
  position: [number, number, number];
}) {
  return (
    <group position={position}>
      {/* Bàn inox tròn vỉa hè */}
      <mesh position={[0, 0.56, 0]}>
        <cylinderGeometry args={[0.68, 0.68, 0.05, 16]} />
        <meshStandardMaterial color="#E2E8F0" metalness={0.55} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[0.06, 0.22, 0.54, 8]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.5} />
      </mesh>
      {/* 4 Ghế đẩu nhựa Đỏ & Xanh dương thân thuộc */}
      {[
        [-0.85, 0, "#EF4444"],
        [0.85, 0, "#2563EB"],
        [0, -0.85, "#2563EB"],
        [0, 0.85, "#EF4444"],
      ].map(([sx, sz, col], idx) => (
        <mesh
          key={idx}
          position={[Number(sx), 0.21, Number(sz)]}
        >
          <boxGeometry args={[0.34, 0.42, 0.34]} />
          <meshStandardMaterial color={String(col)} roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

/** Mô hình 3D riêng cho từng kiểu Quầy Đồ Ăn / Đôi Quang Gánh Tre / Xe Đẩy Hàng Rong / Xe Van Food-Truck! */
function FoodStallMesh3D({
  stall,
  onSelectStall,
}: {
  stall: CityFoodStallDef;
  onSelectStall: (stall: CityFoodStallDef) => void;
}) {
  return (
    <group
      position={[stall.x, 0, stall.z]}
      rotation={[0, stall.yaw, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelectStall(stall);
      }}
    >
      {stall.style === "bamboo_pole" && (
        /* ĐÔI QUANG GÁNH HÀNG RONG TRE VIỆT NAM + BẾP THAN QUẠT BẮP/CHÈ */
        <group>
          {/* Đòn gánh tre uốn nhẹ nối 2 thúng mây */}
          <mesh position={[0, 0.92, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.04, 0.04, 2.7, 8]} />
            <meshStandardMaterial color="#D4A359" roughness={0.7} />
          </mesh>
          {[-1.1, 1.1].map((bx, bi) => (
            <group key={bi} position={[bx, 0, 0]}>
              <mesh position={[0, 0.28, 0]}>
                <cylinderGeometry args={[0.58, 0.42, 0.48, 14]} />
                <meshStandardMaterial color="#C89F65" roughness={0.82} />
              </mesh>
              <mesh position={[0, 0.53, 0]}>
                <sphereGeometry args={[0.42, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
                <meshStandardMaterial
                  color={bi === 0 ? "#FACC15" : "#EF4444"}
                  emissive={bi === 1 ? "#F97316" : "#000000"}
                  emissiveIntensity={bi === 1 ? 0.8 : 0}
                />
              </mesh>
            </group>
          ))}
          {/* Ô dù che nắng bảy sắc */}
          <mesh position={[0, 1.45, -0.35]}>
            <cylinderGeometry args={[0.04, 0.05, 2.9, 8]} />
            <meshStandardMaterial color="#78350F" />
          </mesh>
          <mesh position={[0, 2.85, -0.35]}>
            <coneGeometry args={[1.85, 0.68, 12]} />
            <meshStandardMaterial color={stall.accentHex} roughness={0.55} />
          </mesh>
        </group>
      )}

      {stall.style === "push_cart" && (
        /* XE ĐẨY HÀNG RONG BÁNH MÌ / BÁNH TRÁNG / NƯỚC MÍA / CÁ VIÊN CÓ BÁNH XE & TỦ KÍNH */
        <group>
          <mesh position={[0, 0.62, 0]}>
            <boxGeometry args={[2.3, 0.86, 1.15]} />
            <meshStandardMaterial color="#FEF3C7" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.62, 0.59]}>
            <planeGeometry args={[2.1, 0.66]} />
            <meshBasicMaterial color={stall.accentHex} />
          </mesh>
          {/* Tủ kính trưng bày đồ ăn phía trên xe đẩy */}
          <mesh position={[0, 1.38, 0]}>
            <boxGeometry args={[2.1, 0.68, 1.0]} />
            <meshStandardMaterial
              color="#E0F2FE"
              transparent
              opacity={0.42}
              roughness={0.15}
            />
          </mesh>
          {/* 2 Bánh xe lớn hai bên xe đẩy hàng rong */}
          {[-0.85, 0.85].map((wx, wi) => (
            <mesh
              key={wi}
              position={[wx, 0.34, 0.6]}
              rotation={[0, Math.PI / 2, 0]}
            >
              <torusGeometry args={[0.3, 0.05, 8, 18]} />
              <meshStandardMaterial color="#1E293B" />
            </mesh>
          ))}
          {/* Mái bạt sọc trắng - màu nổi bật */}
          <mesh position={[0, 2.25, 0]}>
            <boxGeometry args={[2.55, 0.16, 1.45]} />
            <meshStandardMaterial color={stall.accentHex} roughness={0.5} />
          </mesh>
          {[-1.05, 1.05].map((px) => (
            <mesh key={px} position={[px, 1.62, -0.45]}>
              <cylinderGeometry args={[0.03, 0.03, 1.25, 6]} />
              <meshStandardMaterial color="#94A3B8" metalness={0.6} />
            </mesh>
          ))}
        </group>
      )}

      {(stall.style === "viet_stall" || stall.style === "lantern_shop") && (
        /* CỬA TIỆM ẨM THỰC KIẾN TRÚC CÓ TƯỜNG HẬU, VÁCH BÊN, TỦ KÍNH & MÁI NGÓI ĐÈN LỒNG */
        <group>
          {/* Tường hậu & 2 vách tường bên tạo không gian cửa tiệm thật */}
          <mesh position={[0, 1.35, -0.78]}>
            <boxGeometry args={[3.56, 2.7, 0.18]} />
            <meshStandardMaterial color="#F5EFE6" roughness={0.65} />
          </mesh>
          {[-1.7, 1.7].map((sx) => (
            <mesh key={sx} position={[sx, 1.35, -0.1]}>
              <boxGeometry args={[0.16, 2.7, 1.52]} />
              <meshStandardMaterial color="#E6D5BF" roughness={0.65} />
            </mesh>
          ))}
          {/* Bảng thực đơn đèn hộp phát sáng gắn trên tường trong tiệm */}
          <mesh position={[0.45, 1.95, -0.66]}>
            <boxGeometry args={[1.9, 0.68, 0.08]} />
            <meshStandardMaterial
              color="#FFFBEB"
              emissive="#FDE68A"
              emissiveIntensity={0.45}
            />
          </mesh>
          {/* Quầy gỗ mặt đá & Tủ kính trưng bày món ăn phía trước */}
          <mesh position={[0, 0.54, 0.35]}>
            <boxGeometry args={[3.4, 1.08, 0.95]} />
            <meshStandardMaterial color="#8B5E3C" roughness={0.62} />
          </mesh>
          <mesh position={[0.68, 1.34, 0.38]}>
            <boxGeometry args={[1.65, 0.54, 0.72]} />
            <meshStandardMaterial
              color="#E0F2FE"
              transparent
              opacity={0.42}
              roughness={0.15}
            />
          </mesh>
          {/* Nồi nước dùng inox lớn / Xửng hấp tre trên quầy */}
          <mesh position={[-0.85, 1.32, 0.35]}>
            <cylinderGeometry args={[0.38, 0.36, 0.52, 14]} />
            <meshStandardMaterial
              color={stall.style === "lantern_shop" ? "#D4A359" : "#E2E8F0"}
              metalness={stall.style === "lantern_shop" ? 0.1 : 0.65}
              roughness={0.3}
            />
          </mesh>
          {/* Mái hiên ngói cửa tiệm */}
          <mesh position={[0, 2.88, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[2.8, 0.92, 4]} />
            <meshStandardMaterial color={stall.accentHex} roughness={0.48} />
          </mesh>
          {/* Đôi đèn lồng đỏ vàng trước hiên tiệm */}
          {[-1.3, 1.3].map((lx) => (
            <mesh key={lx} position={[lx, 2.38, 0.86]}>
              <sphereGeometry args={[0.2, 10, 10]} />
              <meshStandardMaterial
                color="#FEF08A"
                emissive="#F97316"
                emissiveIntensity={1.25}
              />
            </mesh>
          ))}
        </group>
      )}

      {stall.style === "food_truck" && (
        /* XE VAN FOOD-TRUCK CỔ ĐIỂN MÀU PASTEL BỜ BẮC */
        <group>
          <mesh position={[0, 1.15, 0]}>
            <boxGeometry args={[4.4, 1.9, 2.1]} />
            <meshStandardMaterial color={stall.accentHex} roughness={0.38} />
          </mesh>
          <mesh position={[0, 1.45, 0]}>
            <boxGeometry args={[4.44, 0.9, 2.14]} />
            <meshStandardMaterial color="#FFFBEB" roughness={0.4} />
          </mesh>
          {/* Ô cửa phục vụ mở mái hiên & quầy gỗ */}
          <mesh position={[0.2, 1.45, 1.09]}>
            <planeGeometry args={[2.3, 0.85]} />
            <meshBasicMaterial color="#1E293B" />
          </mesh>
          <mesh position={[0.2, 1.95, 1.48]} rotation={[0.28, 0, 0]}>
            <boxGeometry args={[2.5, 0.08, 0.95]} />
            <meshStandardMaterial color={stall.accentHex} />
          </mesh>
          {/* 4 Bánh xe Van */}
          {[-1.4, 1.4].map((wx) =>
            [-1.02, 1.02].map((wz) => (
              <mesh
                key={`${wx}-${wz}`}
                position={[wx, 0.36, wz]}
                rotation={[Math.PI / 2, 0, 0]}
              >
                <cylinderGeometry args={[0.36, 0.36, 0.24, 14]} />
                <meshStandardMaterial color="#0F172A" />
              </mesh>
            ))
          )}
        </group>
      )}

      <SpritePillLabel
        position={[0, stall.style === "food_truck" ? 2.9 : 3.45, 0]}
        text={`${stall.emoji} ${stall.name}`}
        borderHex={stall.accentHex}
        scaleX={2.6}
        scaleY={0.52}
      />
    </group>
  );
}

/**
 * 🌆 BỐN TUYẾN PHỐ MỚI ĐA DẠNG KIẾN TRÚC · 8 CỘT TÊN ĐƯỜNG · 13 QUẦY ẨM THỰC & 3 XE HÀNG RONG DI ĐỘNG (60–144 FPS)
 */
export const CityStreetFood3D = memo(function CityStreetFood3D({
  onFloorClick,
  onOpenStallMenu,
  onOpenVendorMenu,
}: {
  onFloorClick: (pt: THREE.Vector3) => void;
  onOpenStallMenu: (stall: CityFoodStallDef) => void;
  onOpenVendorMenu: (vendor: RoamingStreetVendorDef) => void;
}) {
  const vendorRefs = useRef<(THREE.Group | null)[]>([]);
  const wheelRefs = useRef<(THREE.Mesh | null)[]>([]);
  const steamRefs = useRef<(THREE.Group | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    // 1) Cập nhật 3 Xe Hàng Rong Di Động đạp/đẩy mượt mà trên phố
    ROAMING_STREET_VENDORS.forEach((v, idx) => {
      const grp = vendorRefs.current[idx];
      if (!grp) return;
      const pose = computeRoamingVendorTransformAtTime(v, t);
      grp.position.set(pose.x, 0, pose.z);
      grp.rotation.y = pose.yaw;
    });

    wheelRefs.current.forEach((w) => {
      if (w) w.rotation.x = t * 4.5;
    });

    // 2) Làn khói trắng thơm lừng bốc lên từ nồi Phở & bếp nướng Bún Chả
    steamRefs.current.forEach((sg, idx) => {
      if (!sg) return;
      sg.children.forEach((puff, pi) => {
        const prog = (t * 0.75 + pi * 0.35 + idx * 0.2) % 1;
        puff.position.y = prog * 1.45;
        const s = 0.55 + prog * 0.85;
        puff.scale.setScalar(s);
      });
    });
  });

  return (
    <group>
      {/* ===================== 1. CON PHỐ 1: 🍜 PHỐ ẨM THỰC VIỆT NAM (GẠCH ĐẤT NUNG & GIÀN ĐÈN LỒNG ĐỎ NAM-ĐÔNG) ===================== */}
      <group>
        <mesh
          position={[50.0, 0.026, 73.5]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <planeGeometry args={[68.0, 16.5]} />
          <meshStandardMaterial color="#C86D51" roughness={0.78} />
        </mesh>
        {/* Đường viền gạch kem hai bên lối đi bộ Phố Ẩm Thực */}
        {[65.6, 81.4].map((bz, bi) => (
          <mesh
            key={bi}
            position={[50.0, 0.03, bz]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[68.0, 0.85]} />
            <meshBasicMaterial
              color="#FDE68A"
              polygonOffset
              polygonOffsetFactor={-2}
              polygonOffsetUnits={-2}
            />
          </mesh>
        ))}

        <ThemedStreetArchway3D
          position={[18.5, 0, 73.5]}
          rotationY={Math.PI / 2}
          title="🍜 PHỐ ẨM THỰC VIỆT NAM"
          subtitle="Phở Hà Nội · Bánh Mì Sài Gòn · Bún Chả · Nước Mía · Chè Huế"
          primaryHex="#DC2626"
          roofHex="#B45309"
        />

        {/* 5 Dây Đèn Lồng Đỏ - Vàng Giăng Ngang Bầu Trời Phố Ẩm Thực */}
        {[26, 36, 46, 56, 72].map((lx, li) => (
          <group key={li} position={[lx, 4.15, 73.5]}>
            {[-4.5, -1.5, 1.5, 4.5].map((lz, zi) => (
              <mesh key={zi} position={[0, -Math.abs(lz) * 0.05, lz]}>
                <sphereGeometry args={[0.24, 10, 10]} />
                <meshStandardMaterial
                  color={zi % 2 === 0 ? "#EF4444" : "#FACC15"}
                  emissive={zi % 2 === 0 ? "#DC2626" : "#F59E0B"}
                  emissiveIntensity={1.25}
                />
              </mesh>
            ))}
          </group>
        ))}

        {/* Bàn ghế đẩu nhựa vỉa hè cho học viên ngồi ăn uống trò chuyện */}
        {[30.5, 40.2, 50.0, 69.5].map((tx, ti) => (
          <VietnameseSidewalkTableSet3D
            key={ti}
            position={[tx, 0.03, 72.0]}
          />
        ))}

        {/* Khói bếp bốc lên thơm lừng ở Quán Phở (26, 77.5) & Hàng Bún Chả (45, 77.5) */}
        {[
          [26.7, 77.3],
          [45.7, 77.3],
        ].map(([sx, sz], si) => (
          <group
            key={si}
            ref={(el) => {
              steamRefs.current[si] = el;
            }}
            position={[sx, 1.65, sz]}
          >
            {[0, 1, 2].map((pi) => (
              <mesh key={pi} position={[pi * 0.08 - 0.08, pi * 0.4, 0]}>
                <sphereGeometry args={[0.16, 8, 8]} />
                <meshBasicMaterial
                  color="#F8FAFC"
                  transparent
                  opacity={0.38}
                  depthWrite={false}
                />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* ===================== 2. CON PHỐ 2: 🚲 PHỐ HÀNG RONG & QUÀ VẶT (GẠCH BÔNG CỔ ĐIỂN CÁNH TÂY) ===================== */}
      <group>
        {/* Hai dải phố lát gạch bông kem ấm hai bên lối ra Bến Cảng Tây */}
        {[-34.0, 34.0].map((cz, ci) => (
          <mesh
            key={ci}
            position={[-95.0, 0.026, cz]}
            rotation={[-Math.PI / 2, 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onFloorClick(e.point.clone());
            }}
          >
            <planeGeometry args={[15.5, 52.0]} />
            <meshStandardMaterial color="#E6D2B5" roughness={0.78} />
          </mesh>
        ))}

        <ThemedStreetArchway3D
          position={[-95.0, 0, 7.5]}
          rotationY={0}
          title="🚲 PHỐ HÀNG RONG & QUÀ VẶT"
          subtitle="Bắp Nướng Mỡ Hành · Bánh Tráng Trộn · Cá Viên Chiên · Kem Dừa"
          primaryHex="#D97706"
          roofHex="#15803D"
        />

        {[-17.0, 23.5].map((tz, ti) => (
          <VietnameseSidewalkTableSet3D
            key={ti}
            position={[-93.2, 0.03, tz]}
          />
        ))}
      </group>

      {/* ===================== 3. CON PHỐ 3: 🏮 PHỐ ĐÈN LỒNG & HOA ANH ĐÀO (ĐÁ PHIẾN XANH CÁNH ĐÔNG) ===================== */}
      <group>
        {[-34.0, 44.0].map((cz, ci) => (
          <mesh
            key={ci}
            position={[95.0, 0.026, cz]}
            rotation={[-Math.PI / 2, 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onFloorClick(e.point.clone());
            }}
          >
            <planeGeometry args={[15.0, ci === 0 ? 52.0 : 32.0]} />
            <meshStandardMaterial color="#64748B" roughness={0.72} />
          </mesh>
        ))}

        <ThemedStreetArchway3D
          position={[95.0, 0, -7.5]}
          rotationY={0}
          title="🏮 PHỐ ĐÈN LỒNG & HOA ANH ĐÀO"
          subtitle="Tiệm Bánh Bao Nóng · Takoyaki · Matcha & Vườn Đọc Sách"
          primaryHex="#E11D48"
          roofHex="#1E293B"
        />

        {/* Hàng Cây Hoa Anh Đào Hồng Phấn nở rộ dọc hai bên con phố */}
        {[
          [90.2, -46],
          [100.2, -36],
          [90.2, -16],
          [100.2, 34],
          [90.2, 48],
        ].map(([sx, sz], si) => (
          <SakuraBlossomTree3D key={si} position={[sx, 0, sz]} />
        ))}
      </group>

      {/* ===================== 4. CON PHỐ 4: 🥐 PHỐ XE ĐỒ ĂN LƯU ĐỘNG PASTEL BỜ BẮC ===================== */}
      <group>
        {[-48.0, 48.0].map((cx, ci) => (
          <mesh
            key={ci}
            position={[cx, 0.026, -74.0]}
            rotation={[-Math.PI / 2, 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onFloorClick(e.point.clone());
            }}
          >
            <planeGeometry args={[72.0, 14.5]} />
            <meshStandardMaterial color="#D6B892" roughness={0.72} />
          </mesh>
        ))}

        <ThemedStreetArchway3D
          position={[-12.0, 0, -74.0]}
          rotationY={Math.PI / 2}
          title="🥐 PHỐ XE ĐỒ ĂN BỜ BẮC"
          subtitle="Food-Truck Burger · Bánh Crepe Dâu · Trà Đào Ngắm Biển"
          primaryHex="#0284C7"
          roofHex="#F472B6"
        />

        {/* Bàn gỗ Picnic có dù Pastel ngắm Vịnh Biển Bắc */}
        {[
          [-38.0, "#38BDF8"],
          [-58.0, "#FACC15"],
          [32.0, "#FB7185"],
          [52.0, "#34D399"],
        ].map(([px, col], pi) => (
          <group key={pi} position={[Number(px), 0.03, -72.8]}>
            <mesh position={[0, 0.55, 0]}>
              <boxGeometry args={[1.8, 0.1, 1.1]} />
              <meshStandardMaterial color="#B07D52" roughness={0.65} />
            </mesh>
            <mesh position={[0, 1.35, 0]}>
              <cylinderGeometry args={[0.04, 0.04, 2.5, 8]} />
              <meshStandardMaterial color="#F8FAFC" />
            </mesh>
            <mesh position={[0, 2.55, 0]}>
              <coneGeometry args={[1.45, 0.55, 10]} />
              <meshStandardMaterial color={String(col)} roughness={0.5} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ===================== 5. TÁM CỘT BIỂN TÊN ĐƯỜNG & CHỈ HƯỚNG 3D RÕ RÀNG ===================== */}
      {CITY_STREET_SIGNPOSTS.map((sp) => (
        <group key={sp.id} position={[sp.x, 0, sp.z]}>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.24, 0.3, 0.28, 10]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          <mesh position={[0, 1.55, 0]}>
            <cylinderGeometry args={[0.065, 0.08, 2.9, 8]} />
            <meshStandardMaterial color="#1E293B" metalness={0.5} />
          </mesh>
          {/* 2 Bảng mũi tên gỗ/sơn màu gắn trên đỉnh cột */}
          <mesh position={[0.35, 2.65, 0]}>
            <boxGeometry args={[1.25, 0.28, 0.08]} />
            <meshStandardMaterial color={sp.accentHex} />
          </mesh>
          <mesh position={[-0.35, 2.32, 0]} rotation={[0, 0.4, 0]}>
            <boxGeometry args={[1.25, 0.26, 0.08]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
          <SpritePillLabel
            position={[0, 3.48, 0]}
            text={sp.mainTitle}
            subtext={sp.directionsText}
            bgHex="#0F172A"
            borderHex={sp.accentHex}
            scaleX={3.5}
            scaleY={0.78}
          />
        </group>
      ))}

      {/* ===================== 6. MƯỜI BA QUẦY ĐỒ ĂN & GÁNH HÀNG RONG CỐ ĐỊNH ===================== */}
      {CITY_FOOD_STALLS.map((stall) => (
        <FoodStallMesh3D
          key={stall.id}
          stall={stall}
          onSelectStall={onOpenStallMenu}
        />
      ))}

      {/* ===================== 7. BA XE HÀNG RONG DI ĐỘNG ĐẠP / ĐẨY DỌC ĐẠI LỘ THÀNH PHỐ ===================== */}
      {ROAMING_STREET_VENDORS.map((vendor, idx) => (
        <group
          key={vendor.id}
          ref={(el) => {
            vendorRefs.current[idx] = el;
          }}
          position={[vendor.ax, 0, vendor.az]}
          onClick={(e) => {
            e.stopPropagation();
            onOpenVendorMenu(vendor);
          }}
        >
          {vendor.vehicleKind === "bicycle_hawker" ? (
            /* XE ĐẠP HÀNG RONG THỒ SỌT BÁNH MÌ NÓNG GIÒN */
            <group>
              {[-0.65, 0.65].map((wz, wi) => (
                <mesh
                  key={wi}
                  ref={(el) => {
                    wheelRefs.current[idx * 2 + wi] = el;
                  }}
                  position={[0, 0.36, wz]}
                  rotation={[0, Math.PI / 2, 0]}
                >
                  <torusGeometry args={[0.32, 0.04, 8, 18]} />
                  <meshStandardMaterial color="#1E293B" />
                </mesh>
              ))}
              {/* Khung sườn xe đạp & Sọt mây bánh mì lớn phía sau */}
              <mesh position={[0, 0.62, 0]} rotation={[0.45, 0, 0]}>
                <cylinderGeometry args={[0.03, 0.03, 1.35, 6]} />
                <meshStandardMaterial color="#0284C7" />
              </mesh>
              <mesh position={[0, 0.92, -0.55]}>
                <boxGeometry args={[0.92, 0.68, 0.95]} />
                <meshStandardMaterial color="#D97706" roughness={0.75} />
              </mesh>
              {/* Cô hàng rong đội Nón Lá Việt Nam đạp xe */}
              <group position={[0, 0.72, 0.15]}>
                <mesh position={[0, 0.38, 0]}>
                  <capsuleGeometry args={[0.18, 0.36, 6, 10]} />
                  <meshStandardMaterial color="#F59E0B" />
                </mesh>
                <mesh position={[0, 0.82, 0]}>
                  <sphereGeometry args={[0.17, 10, 10]} />
                  <meshStandardMaterial color="#FDE68A" />
                </mesh>
                {/* Chiếc Nón Lá truyền thống */}
                <mesh position={[0, 0.98, 0]}>
                  <coneGeometry args={[0.42, 0.24, 16]} />
                  <meshStandardMaterial color="#FEF3C7" roughness={0.7} />
                </mesh>
              </group>
            </group>
          ) : (
            /* XE ĐẨY KEM DẠO CHUÔNG ĐỒNG / XE CÁ VIÊN CHIÊN CÓ Ô DÙ SỌC */
            <group>
              <mesh position={[0, 0.62, 0.1]}>
                <boxGeometry args={[1.25, 0.8, 1.55]} />
                <meshStandardMaterial
                  color={
                    vendor.vehicleKind === "icecream_cart"
                      ? "#E0F2FE"
                      : "#FEF3C7"
                  }
                  roughness={0.45}
                />
              </mesh>
              {[-0.64, 0.64].map((wx, wi) => (
                <mesh
                  key={wi}
                  ref={(el) => {
                    wheelRefs.current[idx * 2 + wi] = el;
                  }}
                  position={[wx, 0.32, 0.15]}
                  rotation={[0, Math.PI / 2, 0]}
                >
                  <torusGeometry args={[0.28, 0.045, 8, 16]} />
                  <meshStandardMaterial color="#1E293B" />
                </mesh>
              ))}
              <mesh position={[0, 1.5, 0.1]}>
                <cylinderGeometry args={[0.035, 0.035, 2.2, 8]} />
                <meshStandardMaterial color="#94A3B8" />
              </mesh>
              <mesh position={[0, 2.58, 0.1]}>
                <coneGeometry args={[1.45, 0.55, 12]} />
                <meshStandardMaterial color={vendor.accentHex} roughness={0.5} />
              </mesh>
              {/* Chú bán hàng rong đội mũ đẩy xe phía sau */}
              <group position={[0, 0.55, -1.05]}>
                <mesh position={[0, 0.4, 0]}>
                  <capsuleGeometry args={[0.18, 0.42, 6, 10]} />
                  <meshStandardMaterial color={vendor.accentHex} />
                </mesh>
                <mesh position={[0, 0.88, 0]}>
                  <sphereGeometry args={[0.17, 10, 10]} />
                  <meshStandardMaterial color="#FDE68A" />
                </mesh>
                <mesh position={[0, 1.04, 0]}>
                  <coneGeometry args={[0.38, 0.22, 14]} />
                  <meshStandardMaterial color="#FEF3C7" />
                </mesh>
              </group>
            </group>
          )}

          <SpritePillLabel
            position={[0, 3.3, 0]}
            text={`${vendor.emoji} ${vendor.name}`}
            subtext={`[E / Click] ${vendor.cryBanner}`}
            bgHex="#0F172A"
            borderHex={vendor.accentHex}
            textHex="#FEF08A"
            scaleX={3.65}
            scaleY={0.8}
          />
        </group>
      ))}
    </group>
  );
});
