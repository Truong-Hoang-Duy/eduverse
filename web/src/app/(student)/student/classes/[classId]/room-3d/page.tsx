import { Classroom3DLoader } from "@/components/classroom3d/classroom-loader";
import { loadClassroom3DData } from "@/lib/classroom3d/load-room-data";

export const metadata = {
  title: "Phòng lớp 3D — CodeLuma",
};

export default async function StudentClassroom3DPage({
  params,
}: {
  params: Promise<{ classId: string }>;
}) {
  const { classId } = await params;
  const roomData = await loadClassroom3DData(classId, "student");
  return <Classroom3DLoader roomData={roomData} />;
}
