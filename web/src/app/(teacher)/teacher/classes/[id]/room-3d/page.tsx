import { Classroom3DLoader } from "@/components/classroom3d/classroom-loader";
import { loadClassroom3DData } from "@/lib/classroom3d/load-room-data";

export const metadata = {
  title: "Phòng học 3D — CodeLuma",
};

export default async function TeacherClassroom3DPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const roomData = await loadClassroom3DData(id, "teacher");
  return <Classroom3DLoader roomData={roomData} />;
}
