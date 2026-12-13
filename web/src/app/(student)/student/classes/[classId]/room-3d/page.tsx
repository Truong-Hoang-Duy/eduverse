import { Classroom3DLoader } from "@/components/classroom3d/classroom-loader";
import { loadClassroom3DData } from "@/lib/classroom3d/load-room-data";

import { StudentRoom3DPausedNotice } from "./paused-notice";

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

  if (roomData.room3DEnabledForStudents === false) {
    const teacherId = roomData.roster.find((m) => m.role === "teacher")?.userId;
    return (
      <StudentRoom3DPausedNotice
        classId={classId}
        classCode={roomData.classCode}
        teacherId={teacherId}
        backHref={roomData.backHref}
      />
    );
  }

  return <Classroom3DLoader roomData={roomData} />;
}
