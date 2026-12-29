import { describe, expect, it } from "vitest";

import {
  buildLmsProductPayload,
  extractUrls,
  findLmsClassMatches,
  findStudentsByLmsName,
} from "./lms-product";

const project = {
  name: "Dự đoán doanh số",
  image_urls: ["https://i.ibb.co/a/1.png"],
  repo_url: null,
  demo_url: null,
  extra_notes: null,
};

describe("findLmsClassMatches", () => {
  const classes = [{ class_code: "CSA06" }, { class_code: "CSA07" }];

  it("should match the short CodeLuma code inside the full LMS code", () => {
    expect(findLmsClassMatches(classes, "BH-CSA06")).toEqual([
      { class_code: "CSA06" },
    ]);
  });

  it("should match nothing when the LMS class code is unknown", () => {
    expect(findLmsClassMatches(classes, " ")).toEqual([]);
  });

  it("should prefer the exact code over a short-code match", () => {
    const both = [{ class_code: "CSA06" }, { class_code: "BH-CSA06" }];
    expect(findLmsClassMatches(both, "bh-csa06")).toEqual([
      { class_code: "BH-CSA06" },
    ]);
  });
});

describe("findStudentsByLmsName", () => {
  it("should ignore case, spacing and Unicode form", () => {
    const students = [{ full_name: "Trần  Văn Đức".normalize("NFD") }];
    expect(findStudentsByLmsName(students, "trần văn đức")).toHaveLength(1);
  });

  it("should prefer the accented match over accent-insensitive ones", () => {
    const students = [{ full_name: "Lê Tú" }, { full_name: "Lê Tu" }];
    expect(findStudentsByLmsName(students, "Lê Tú")).toEqual([
      { full_name: "Lê Tú" },
    ]);
  });

  it("should return every namesake so the caller can refuse to guess", () => {
    const students = [{ full_name: "Lê Tú" }, { full_name: "Lê Tú" }];
    expect(findStudentsByLmsName(students, "Lê Tú")).toHaveLength(2);
  });

  it("should not match on a partial name", () => {
    expect(
      findStudentsByLmsName([{ full_name: "Trung Khánh" }], "Nguyễn Trung Khánh")
    ).toEqual([]);
  });
});

describe("extractUrls", () => {
  it("should read links out of free text and drop trailing punctuation", () => {
    expect(
      extractUrls("Slide: https://canva.link/abc, xem thêm (https://x.vn/a).")
    ).toEqual(["https://canva.link/abc", "https://x.vn/a"]);
  });

  it("should ignore non-http schemes", () => {
    expect(extractUrls("javascript:alert(1) data:text/html,x")).toEqual([]);
  });
});

describe("buildLmsProductPayload", () => {
  it("should name slide links and put YouTube links in the video field", () => {
    const payload = buildLmsProductPayload({
      ...project,
      extra_notes: "https://www.canva.com/design/D/edit",
      demo_url: "https://youtu.be/abc",
      repo_url: "https://github.com/a/b",
    });
    expect(payload.youtubeUrls).toEqual(["https://youtu.be/abc"]);
    expect(payload.links).toEqual([
      {
        name: "Slide thuyết trình (Canva)",
        url: "https://www.canva.com/design/D/edit",
      },
      { name: "Mã nguồn (GitHub)", url: "https://github.com/a/b" },
    ]);
    expect(payload.hasSlideLink).toBe(true);
  });

  it("should add a link once when demo and repo share it", () => {
    const url = "https://drive.google.com/drive/folders/x";
    const payload = buildLmsProductPayload({
      ...project,
      demo_url: url,
      repo_url: url,
    });
    expect(payload.links).toHaveLength(1);
    expect(payload.hasSlideLink).toBe(false);
  });

  it("should not treat a lookalike host as Canva", () => {
    const payload = buildLmsProductPayload({
      ...project,
      extra_notes: "https://notcanva.com/x",
    });
    expect(payload.links[0].name).toBe("Tài liệu / slide");
  });

  it("should respect the LMS limits", () => {
    const payload = buildLmsProductPayload({
      ...project,
      name: "a".repeat(120),
      extra_notes: Array.from({ length: 8 }, (_, i) => `https://x.vn/${i}`).join(
        "\n"
      ),
    });
    expect(payload.title).toHaveLength(100);
    expect(payload.links).toHaveLength(5);
  });
});
