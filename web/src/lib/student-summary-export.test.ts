import { describe, expect, it } from "vitest";

import type {
  StudentSummary,
  StudentSummaryMeta,
} from "@/lib/actions/reviews";
import { docxToText } from "@/lib/docx-text";
import {
  buildStudentSummaryDocxBytes,
  buildStudentSummaryPdfHtml,
  buildSummaryReportFilename,
  formatClassCourseDisplay,
  formatSummaryAttendanceLine,
  formatTeacherDisplay,
} from "@/lib/student-summary-export";
import { listZipEntries, readZipEntry } from "@/lib/zip";

const SAMPLE_SUMMARY: StudentSummary = {
  qua_trinh_hoc:
    "Trong 7 buổi đã học, em đi học đầy đủ, vào lớp đúng giờ và giữ thái độ tập trung nghiêm túc. Qua từng buổi, em tiến bộ rõ ở cách lắng nghe hướng dẫn và hoàn thành trọn vẹn yêu cầu trên lớp.",
  diem_manh:
    "Em có tinh thần học tập chủ động, mỗi khi chưa chắc chắn đều mạnh dạn đặt câu hỏi với thầy để hiểu rõ bản chất. Khi làm bài kiểm tra, em bình tĩnh rà soát lại các bước và trình bày gọn gàng.",
  diem_yeu:
    "Thói quen ghi chép ý chính sau buổi học của em chưa thật đều, đôi lúc về nhà em chưa dành thời gian ôn lại bài tập thực hành.",
  dinh_huong:
    "Chặng học tới, thầy hướng dẫn em duy trì thói quen tóm tắt 3 ý quan trọng cuối mỗi buổi và hoàn thành đầy đủ bài tự luyện trước buổi mới.",
  kho_khan:
    "Hiện em không gặp trở ngại lớn trên lớp; gia đình chỉ cần nhắc nhẹ em dành 20–30 phút giữa tuần để xem lại bài và hoàn thành bài tập đúng hạn.",
};

const SAMPLE_META: StudentSummaryMeta = {
  studentName: "Đồng Nghĩa Phú",
  classCode: "CSA06",
  courseCode: "CSA",
  courseName: "Computer Science Advanced",
  teacherName: "Nguyễn Hoàng Minh",
  totalSessions: 14,
  reviewedSessionsCount: 7,
  attendedSessionsCount: 7,
  makeupSessionsCount: 0,
  absentUnexcusedCount: 0,
  parentFriendly: true,
  generatedAtIso: "2026-12-17T05:30:00.000Z",
};

describe("student-summary-export", () => {
  it("builds clean ASCII filenames for Vietnamese student names and class codes", () => {
    expect(buildSummaryReportFilename(SAMPLE_META, "docx")).toBe(
      "Bao-cao-hoc-tap-Dong-Nghia-Phu-CSA06.docx"
    );
    expect(
      buildSummaryReportFilename(
        { studentName: "Đặng Quốc Đạt", classCode: "JSB 02" },
        "pdf"
      )
    ).toBe("Bao-cao-hoc-tap-Dang-Quoc-Dat-JSB-02.pdf");
  });

  it("formats teacher, class-course, and attendance summary lines accurately", () => {
    expect(formatTeacherDisplay("Nguyễn Hoàng Minh")).toBe(
      "Thầy Nguyễn Hoàng Minh"
    );
    expect(formatTeacherDisplay("thầy Tuấn")).toBe("Thầy Tuấn");
    expect(formatTeacherDisplay("")).toBe("Giáo viên phụ trách");

    expect(formatClassCourseDisplay(SAMPLE_META)).toBe(
      "Lớp CSA06 — Computer Science Advanced"
    );

    expect(formatSummaryAttendanceLine(SAMPLE_META)).toBe(
      "Tham gia đầy đủ 7/7 buổi đã học (lộ trình 14 buổi)"
    );

    expect(
      formatSummaryAttendanceLine({
        totalSessions: 14,
        reviewedSessionsCount: 7,
        attendedSessionsCount: 5,
        makeupSessionsCount: 1,
        absentUnexcusedCount: 1,
      })
    ).toBe(
      "Có mặt 5/7 buổi · Đã học bù 1 buổi · Vắng chưa bù 1 buổi (lộ trình 14 buổi)"
    );
  });

  it("generates a valid OpenXML .docx archive whose content round-trips through docxToText", () => {
    const bytes = buildStudentSummaryDocxBytes(SAMPLE_SUMMARY, SAMPLE_META);

    // PK\x03\x04 local file header magic bytes
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
    expect(bytes[2]).toBe(0x03);
    expect(bytes[3]).toBe(0x04);

    const entryNames = listZipEntries(bytes).map((e) => e.name);
    expect(entryNames).toEqual([
      "[Content_Types].xml",
      "_rels/.rels",
      "word/_rels/document.xml.rels",
      "docProps/core.xml",
      "word/styles.xml",
      "word/document.xml",
    ]);

    const extractedText = docxToText(bytes);
    expect(extractedText).not.toBeNull();
    expect(extractedText).toContain("BÁO CÁO TỔNG HỢP TÌNH HÌNH HỌC TẬP");
    expect(extractedText).toContain("Đồng Nghĩa Phú");
    expect(extractedText).toContain("Lớp CSA06 — Computer Science Advanced");
    expect(extractedText).toContain("Thầy Nguyễn Hoàng Minh");
    expect(extractedText).not.toContain("THỐNG KÊ CHUYÊN CẦN");
    expect(extractedText).not.toContain("TRỌNG TÂM BÁO CÁO");
    expect(extractedText?.toLowerCase()).not.toContain("codeluma");
    expect(extractedText).toContain("01 · TRONG QUÁ TRÌNH HỌC");
    expect(extractedText).toContain("02 · ĐIỂM MẠNH GHI NHẬN");
    expect(extractedText).toContain("03 · ĐIỂM CẦN CẢI THIỆN");
    expect(extractedText).toContain("04 · ĐỊNH HƯỚNG SẮP TỚI");
    expect(extractedText).toContain(
      "Mục tiêu và hướng rèn luyện trong thời gian tới"
    );
    expect(extractedText).not.toContain("chặng tiếp theo");
    expect(extractedText).toContain("05 · KHÓ KHĂN & PHỐI HỢP HỖ TRỢ");
    expect(extractedText).toContain(SAMPLE_SUMMARY.qua_trinh_hoc);
    expect(extractedText).toContain(SAMPLE_SUMMARY.kho_khan);

    const coreXmlBytes = readZipEntry(bytes, "docProps/core.xml");
    expect(coreXmlBytes).not.toBeNull();
    const coreXml = new TextDecoder().decode(coreXmlBytes!);
    expect(coreXml.toLowerCase()).not.toContain("codeluma");
  });

  it("escapes XML special characters safely in .docx without corrupting document.xml", () => {
    const specialSummary: StudentSummary = {
      ...SAMPLE_SUMMARY,
      diem_manh: 'Em hiểu so sánh a < b & c > d trong "bài tập" của \'lớp\'.',
    };
    const bytes = buildStudentSummaryDocxBytes(specialSummary, {
      ...SAMPLE_META,
      studentName: 'An & Bình <Test>',
    });

    const rawXmlBytes = readZipEntry(bytes, "word/document.xml");
    expect(rawXmlBytes).not.toBeNull();
    const rawXml = new TextDecoder().decode(rawXmlBytes!);
    expect(rawXml).not.toContain("<Test>");
    expect(rawXml).toContain("An &amp; Bình &lt;Test&gt;");

    const extractedText = docxToText(bytes);
    expect(extractedText).toContain("An & Bình <Test>");
    expect(extractedText).toContain(
      'Em hiểu so sánh a < b & c > d trong "bài tập" của \'lớp\'.'
    );
  });

  it("builds print-ready A4 PDF HTML with escaped user fields and brand header", () => {
    const html = buildStudentSummaryPdfHtml(
      {
        ...SAMPLE_SUMMARY,
        qua_trinh_hoc: "Em tiến bộ tốt <script>alert(1)</script> & chăm chỉ.",
      },
      SAMPLE_META
    );

    expect(html).toContain("@page");
    expect(html).toContain("size: A4 portrait;");
    expect(html).toContain("BÁO CÁO TỔNG HỢP TÌNH HÌNH HỌC TẬP");
    expect(html).toContain("Đồng Nghĩa Phú");
    expect(html).toContain("Thầy Nguyễn Hoàng Minh");
    expect(html).toContain("Bao-cao-hoc-tap-Dong-Nghia-Phu-CSA06");
    expect(html).not.toContain("Thống kê chuyên cần");
    expect(html).not.toContain("Trọng tâm báo cáo");
    expect(html.toLowerCase()).not.toContain("codeluma");
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain(
      "Em tiến bộ tốt &lt;script&gt;alert(1)&lt;/script&gt; &amp; chăm chỉ."
    );
  });
});
