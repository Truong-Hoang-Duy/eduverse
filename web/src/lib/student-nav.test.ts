import { describe, expect, it } from "vitest";

import {
  buildStudentNavLinks,
  extractStudentClassIdFromPath,
  resolveActiveNavHref,
  resolveStudentActiveClassId,
} from "./student-nav";

describe("extractStudentClassIdFromPath", () => {
  it("should extract classId from nested student class routes", () => {
    expect(
      extractStudentClassIdFromPath("/student/classes/abc-123/projects")
    ).toBe("abc-123");
    expect(
      extractStudentClassIdFromPath("/student/classes/cls_9/gallery")
    ).toBe("cls_9");
  });

  it("should return null outside class routes", () => {
    expect(extractStudentClassIdFromPath("/student")).toBeNull();
    expect(extractStudentClassIdFromPath("/student/guide")).toBeNull();
    expect(extractStudentClassIdFromPath("/student/snippets")).toBeNull();
  });
});

describe("resolveStudentActiveClassId", () => {
  it("should drop stale rememberedClassId after teacher transfers student to a new class", () => {
    expect(
      resolveStudentActiveClassId({
        pathClassId: null,
        rememberedClassId: "old-class",
        enrolledClassIds: ["new-class"],
      })
    ).toBe("new-class");
  });

  it("should keep rememberedClassId when student is enrolled in multiple classes", () => {
    expect(
      resolveStudentActiveClassId({
        pathClassId: null,
        rememberedClassId: "cls-old",
        enrolledClassIds: ["cls-new", "cls-old"],
      })
    ).toBe("cls-old");
  });

  it("should prioritize valid pathClassId over rememberedClassId", () => {
    expect(
      resolveStudentActiveClassId({
        pathClassId: "cls-new",
        rememberedClassId: "cls-old",
        enrolledClassIds: ["cls-new", "cls-old"],
      })
    ).toBe("cls-new");
  });

  it("should return null when student has no classes", () => {
    expect(
      resolveStudentActiveClassId({
        pathClassId: null,
        rememberedClassId: "ghost",
        enrolledClassIds: [],
      })
    ).toBeNull();
  });
});

describe("buildStudentNavLinks & resolveActiveNavHref", () => {
  it("should render exactly 3 clean tabs with class-independent Guide and Snippets", () => {
    const links = buildStudentNavLinks("cls-1");
    expect(links.map((l) => l.label)).toEqual([
      "Sản phẩm",
      "Hướng dẫn",
      "Sổ tay Code",
    ]);
    expect(links[1].href).toBe("/student/guide");
    expect(links[2].href).toBe("/student/snippets");

    // Cả projects, gallery và room-3d đều làm sáng tab Sản phẩm của lớp đang học
    expect(
      resolveActiveNavHref(links, "/student/classes/cls-1/projects")
    ).toBe("/student/classes/cls-1/projects");
    expect(resolveActiveNavHref(links, "/student/classes/cls-1/gallery")).toBe(
      "/student/classes/cls-1/projects"
    );
    expect(resolveActiveNavHref(links, "/student/classes/cls-1/room-3d")).toBe(
      "/student/classes/cls-1/projects"
    );

    // Hướng dẫn dùng chung mọi lớp
    expect(resolveActiveNavHref(links, "/student/guide")).toBe("/student/guide");
    expect(resolveActiveNavHref(links, "/student/snippets")).toBe(
      "/student/snippets"
    );
  });

  it("should point Sản phẩm to /student when student has no enrolled class yet", () => {
    const links = buildStudentNavLinks(null);
    expect(links.map((l) => l.href)).toEqual([
      "/student",
      "/student/guide",
      "/student/snippets",
    ]);
  });
});
