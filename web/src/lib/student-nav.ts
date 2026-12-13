import type { NavLink } from "@/components/nav-links";

const STUDENT_CLASS_PATH_RE = /^\/student\/classes\/([^/]+)(?:\/|$)/;

/** Tách `classId` từ đường dẫn `/student/classes/[classId]/...`, trả null nếu không ở trong lớp. */
export function extractStudentClassIdFromPath(pathname: string): string | null {
  const match = pathname.match(STUDENT_CLASS_PATH_RE);
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

/**
 * Xác định lớp hiện hành an toàn cho học viên:
 * 1. Nếu URL đang ở trong 1 lớp hợp lệ (thuộc `enrolledClassIds`) → dùng lớp đó.
 * 2. Nếu không, kiểm tra lớp vừa mở gần nhất trong `sessionStorage`, CHỈ chấp nhận
 *    nếu ID đó VẪN thuộc `enrolledClassIds` (chống kẹt ID lớp cũ khi GV chuyển lớp).
 * 3. Lùi về lớp mới nhất trong `enrolledClassIds` (phần tử đầu, đã sắp `joined_at DESC`).
 */
export function resolveStudentActiveClassId(params: {
  pathClassId: string | null;
  rememberedClassId: string | null;
  enrolledClassIds: readonly string[];
}): string | null {
  const valid = new Set(params.enrolledClassIds);
  if (params.pathClassId && valid.has(params.pathClassId)) {
    return params.pathClassId;
  }
  if (params.rememberedClassId && valid.has(params.rememberedClassId)) {
    return params.rememberedClassId;
  }
  return params.enrolledClassIds[0] ?? null;
}

/**
 * Tìm tab đang hoạt động khớp dài nhất với `pathname` (hỗ trợ `matchPrefixes`
 * để 1 tab gọn trên Header đại diện cho một nhóm trang con).
 */
export function resolveActiveNavHref(
  links: readonly NavLink[],
  pathname: string
): string | undefined {
  let bestHref: string | undefined;
  let bestLen = -1;

  for (const link of links) {
    const candidates =
      link.matchPrefixes && link.matchPrefixes.length > 0
        ? link.matchPrefixes
        : [link.href];

    for (const prefix of candidates) {
      const matched = link.exact
        ? pathname === prefix
        : pathname === prefix || pathname.startsWith(`${prefix}/`);
      if (matched && prefix.length > bestLen) {
        bestLen = prefix.length;
        bestHref = link.href;
      }
    }
  }

  return bestHref;
}

/**
 * Thanh Header siêu gọn CHỈ 3 TAB cho học viên:
 * 1. Sản phẩm: đi thẳng vào lớp đang học (mới nhất); nếu có ≥2 lớp đổi ngay bằng dropdown trong Hero
 * 2. Hướng dẫn: trang dùng CHUNG cho mọi lớp (Video nhập SPCK cố định không scroll + GitHub/Drive/Deploy)
 * 3. Sổ tay Code: kho code mẫu dùng CHUNG cho mọi lớp
 */
export function buildStudentNavLinks(activeClassId: string | null): NavLink[] {
  const productLink: NavLink = activeClassId
    ? {
        href: `/student/classes/${activeClassId}/projects`,
        label: "Sản phẩm",
        icon: "rocket",
        matchPrefixes: [
          `/student/classes/${activeClassId}/projects`,
          `/student/classes/${activeClassId}/gallery`,
          `/student/classes/${activeClassId}/room-3d`,
        ],
      }
    : {
        href: "/student",
        label: "Sản phẩm",
        icon: "rocket",
        exact: true,
      };

  return [
    productLink,
    {
      href: "/student/guide",
      label: "Hướng dẫn",
      icon: "guide",
      matchPrefixes: ["/student/guide", "/student/tutorial"],
    },
    {
      href: "/student/snippets",
      label: "Sổ tay Code",
      icon: "snippets",
    },
  ];
}
