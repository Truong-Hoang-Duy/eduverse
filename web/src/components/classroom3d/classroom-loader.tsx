"use client";

import dynamic from "next/dynamic";

import type { ClassroomRoomData } from "@/lib/classroom3d/types";

import { Room3DLoadingScreen } from "./room-3d-loading-screen";

/**
 * Dynamic Import (`ssr: false`) cô lập 100% thư viện Three.js + React Three Fiber
 * vào duy nhất route phòng 3D → 0 KB cộng thêm cho toàn bộ các trang khác của CodeLuma.
 */
const ClassroomExperienceDynamic = dynamic(
  () =>
    import("./classroom-experience").then((mod) => mod.ClassroomExperience),
  {
    ssr: false,
    loading: () => (
      <Room3DLoadingScreen stageLabel="Đang tải đồ họa Thành phố 3D & 6 Khu phố liên hoàn..." />
    ),
  }
);

export function Classroom3DLoader({ roomData }: { roomData: ClassroomRoomData }) {
  return <ClassroomExperienceDynamic roomData={roomData} />;
}
