export interface TeacherRoom3DAccessConfig {
  disabledClassIds: string[];
  disabledForAllClasses: boolean;
}

const KEY_DISABLED_CLASS_IDS = "disabledRoom3DClassIds";
const KEY_DISABLED_ALL = "disabledAllRoom3D";

export const ROOM3D_LOBBY_ACCESS_CHANNEL_PREFIX = "classroom3d_access";

/**
 * Kênh Realtime tách riêng cho học viên đang đứng ngoài trang lớp (`/projects`, `/gallery`,
 * màn hình chờ `/room-3d`) để nhận tín hiệu mở/tắt Phòng 3D tức thì mà không đụng kênh
 * multiplayer `classroom3d:${classId}` trên singleton browser Supabase client.
 */
export function buildRoom3DLobbyAccessTopic(classId: string): string {
  return `${ROOM3D_LOBBY_ACCESS_CHANNEL_PREFIX}:${classId}`;
}

/** Giải mã an toàn gói Broadcast `room_access` (`{ enabled: boolean }`). */
export function extractRoom3DAccessPayload(payload: unknown): boolean | null {
  if (
    payload &&
    typeof payload === "object" &&
    !Array.isArray(payload) &&
    typeof (payload as { enabled?: unknown }).enabled === "boolean"
  ) {
    return (payload as { enabled: boolean }).enabled;
  }
  return null;
}

/** Đọc cấu hình bật/tắt Phòng 3D từ `user_avatars.config` (JSONB) của giáo viên phụ trách lớp. */
export function parseTeacherRoom3DAccess(
  rawConfig: unknown
): TeacherRoom3DAccessConfig {
  if (!rawConfig || typeof rawConfig !== "object" || Array.isArray(rawConfig)) {
    return { disabledClassIds: [], disabledForAllClasses: false };
  }
  const obj = rawConfig as Record<string, unknown>;
  const rawList = obj[KEY_DISABLED_CLASS_IDS];
  const disabledClassIds = Array.isArray(rawList)
    ? Array.from(
        new Set(
          rawList.filter(
            (item): item is string =>
              typeof item === "string" && item.trim().length > 0
          )
        )
      )
    : [];
  const disabledForAllClasses = obj[KEY_DISABLED_ALL] === true;

  return { disabledClassIds, disabledForAllClasses };
}

/** Kiểm tra một lớp học cụ thể có đang mở Phòng 3D cho học sinh hay không (mặc định: `true`). */
export function isRoom3DEnabledForClass(
  rawTeacherConfig: unknown,
  classId: string
): boolean {
  const access = parseTeacherRoom3DAccess(rawTeacherConfig);
  if (access.disabledForAllClasses) return false;
  return !access.disabledClassIds.includes(classId);
}

/**
 * Tính cấu hình bật/tắt mới khi giáo viên bật hoặc tắt Phòng 3D cho 1 lớp cụ thể.
 * Nếu trước đó giáo viên đang "Tắt toàn bộ lớp" rồi bật riêng 1 lớp lên,
 * hàm sẽ tự giữ nguyên trạng thái tắt của các lớp còn lại và chỉ mở đúng lớp vừa chọn!
 */
export function computeNextClassRoom3DAccess(
  current: TeacherRoom3DAccessConfig,
  classId: string,
  enabled: boolean,
  allTeacherClassIds: string[] = []
): TeacherRoom3DAccessConfig {
  if (!enabled) {
    const nextIds = current.disabledClassIds.includes(classId)
      ? current.disabledClassIds
      : [...current.disabledClassIds, classId];
    return {
      disabledClassIds: nextIds,
      disabledForAllClasses: current.disabledForAllClasses,
    };
  }

  if (current.disabledForAllClasses) {
    const others = allTeacherClassIds.filter((id) => id !== classId);
    return {
      disabledClassIds: others,
      disabledForAllClasses: false,
    };
  }

  return {
    disabledClassIds: current.disabledClassIds.filter((id) => id !== classId),
    disabledForAllClasses: false,
  };
}

/**
 * Gộp an toàn cấu hình Avatar 3D và cấu hình Bật/Tắt Phòng 3D trong cùng cột JSONB `user_avatars.config`
 * để khi đổi quần áo Avatar không làm mất trạng thái tắt Phòng 3D và ngược lại.
 */
export function mergeAvatarAndRoom3DAccess(
  existingConfig: unknown,
  avatarPatch?: Record<string, unknown> | null,
  accessPatch?: TeacherRoom3DAccessConfig | null
): Record<string, unknown> {
  const base =
    existingConfig &&
    typeof existingConfig === "object" &&
    !Array.isArray(existingConfig)
      ? { ...(existingConfig as Record<string, unknown>) }
      : {};

  const preservedAccess = accessPatch ?? parseTeacherRoom3DAccess(base);
  const next: Record<string, unknown> = {
    ...base,
    ...(avatarPatch ?? {}),
    [KEY_DISABLED_CLASS_IDS]: preservedAccess.disabledClassIds,
    [KEY_DISABLED_ALL]: preservedAccess.disabledForAllClasses,
  };

  return next;
}
