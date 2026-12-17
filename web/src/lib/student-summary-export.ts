import type {
  StudentSummary,
  StudentSummaryMeta,
} from "@/lib/actions/reviews";

export interface SummarySectionSpec {
  key: keyof StudentSummary;
  index: string;
  label: string;
  subtitle: string;
  accentHex: string;
  tintHex: string;
  badgeTextHex: string;
}

export const SUMMARY_REPORT_SECTIONS: SummarySectionSpec[] = [
  {
    key: "qua_trinh_hoc",
    index: "01",
    label: "Trong quá trình học",
    subtitle: "Chuyên cần, nề nếp và mức độ tiếp thu trên lớp",
    accentHex: "4F46E5",
    tintHex: "F8FAFC",
    badgeTextHex: "3730A3",
  },
  {
    key: "diem_manh",
    index: "02",
    label: "Điểm mạnh ghi nhận",
    subtitle: "Thói quen học tập tích cực và điểm nổi bật của em",
    accentHex: "059669",
    tintHex: "F2FBF6",
    badgeTextHex: "065F46",
  },
  {
    key: "diem_yeu",
    index: "03",
    label: "Điểm cần cải thiện",
    subtitle: "Những điểm em cần lưu ý rèn luyện để học vững hơn",
    accentHex: "D97706",
    tintHex: "FFFBEB",
    badgeTextHex: "92400E",
  },
  {
    key: "dinh_huong",
    index: "04",
    label: "Định hướng sắp tới",
    subtitle: "Mục tiêu và hướng rèn luyện trong thời gian tới",
    accentHex: "0284C7",
    tintHex: "F0F9FF",
    badgeTextHex: "075985",
  },
  {
    key: "kho_khan",
    index: "05",
    label: "Khó khăn & phối hợp hỗ trợ",
    subtitle: "Điểm gia đình và giáo viên có thể đồng hành cùng em",
    accentHex: "7C3AED",
    tintHex: "FAF5FF",
    badgeTextHex: "5B21B6",
  },
];

function stripVietnameseDiacritics(input: string): string {
  return input
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function slugifySegment(input: string): string {
  return stripVietnameseDiacritics(input)
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function buildSummaryReportFilename(
  meta: Pick<StudentSummaryMeta, "studentName" | "classCode">,
  ext: "docx" | "pdf"
): string {
  const parts = [
    "Bao-cao-hoc-tap",
    slugifySegment(meta.studentName) || "Hoc-vien",
    slugifySegment(meta.classCode),
  ].filter(Boolean);
  return `${parts.join("-")}.${ext}`;
}

export function formatTeacherDisplay(teacherName: string): string {
  const trimmed = teacherName.trim();
  if (!trimmed) return "Giáo viên phụ trách";
  if (/^thầy\b/i.test(trimmed)) {
    return `Thầy ${trimmed.replace(/^thầy\s*/i, "")}`.trim();
  }
  return `Thầy ${trimmed}`;
}

export function formatClassCourseDisplay(
  meta: Pick<StudentSummaryMeta, "classCode" | "courseCode" | "courseName">
): string {
  const classPart = meta.classCode.trim() ? `Lớp ${meta.classCode.trim()}` : "";
  const courseName = meta.courseName.trim();
  const courseCode = meta.courseCode.trim();
  let coursePart = courseName;
  if (
    courseCode &&
    courseName &&
    !courseName.toLowerCase().includes(courseCode.toLowerCase()) &&
    !meta.classCode.toLowerCase().startsWith(courseCode.toLowerCase())
  ) {
    coursePart = `${courseCode} · ${courseName}`;
  } else if (!coursePart && courseCode) {
    coursePart = `Khóa ${courseCode}`;
  }
  if (classPart && coursePart) return `${classPart} — ${coursePart}`;
  return classPart || coursePart || "Lớp học";
}

export function formatSummaryAttendanceLine(
  meta: Pick<
    StudentSummaryMeta,
    | "totalSessions"
    | "reviewedSessionsCount"
    | "attendedSessionsCount"
    | "makeupSessionsCount"
    | "absentUnexcusedCount"
  >
): string {
  const reviewed = Math.max(0, meta.reviewedSessionsCount);
  const attended = Math.max(0, meta.attendedSessionsCount);
  const makeup = Math.max(0, meta.makeupSessionsCount);
  const unexcused = Math.max(0, meta.absentUnexcusedCount);
  const total = Math.max(reviewed, meta.totalSessions);

  if (reviewed === 0) {
    return total > 0 ? `Lộ trình ${total} buổi` : "Đang cập nhật";
  }

  const courseSuffix =
    total > reviewed ? ` (lộ trình ${total} buổi)` : "";

  if (makeup === 0 && unexcused === 0 && attended === reviewed) {
    return `Tham gia đầy đủ ${attended}/${reviewed} buổi đã học${courseSuffix}`;
  }

  const segments: string[] = [`Có mặt ${attended}/${reviewed} buổi`];
  if (makeup > 0) segments.push(`Đã học bù ${makeup} buổi`);
  if (unexcused > 0) segments.push(`Vắng chưa bù ${unexcused} buổi`);
  return `${segments.join(" · ")}${courseSuffix}`;
}

function getVietnamDateParts(isoString: string): {
  day: string;
  month: string;
  year: string;
} {
  const parsed = new Date(isoString);
  const validDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  try {
    const formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Ho_Chi_Minh",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
    const parts = formatter.formatToParts(validDate);
    const day = parts.find((p) => p.type === "day")?.value ?? "01";
    const month = parts.find((p) => p.type === "month")?.value ?? "01";
    const year = parts.find((p) => p.type === "year")?.value ?? "2026";
    return { day, month, year };
  } catch {
    const day = String(validDate.getDate()).padStart(2, "0");
    const month = String(validDate.getMonth() + 1).padStart(2, "0");
    const year = String(validDate.getFullYear());
    return { day, month, year };
  }
}

export function formatReportDateShort(isoString: string): string {
  const { day, month, year } = getVietnamDateParts(isoString);
  return `${day}/${month}/${year}`;
}

export function formatReportDateLong(isoString: string): string {
  const { day, month, year } = getVietnamDateParts(isoString);
  return `Ngày ${day} tháng ${month} năm ${year}`;
}

function escapeXml(raw: string): string {
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function splitParagraphLines(raw: string): string[] {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.length > 0 ? lines : ["(Chưa có ghi nhận ở mục này)"];
}

// ---------------------------------------------------------------------------
// Pure TypeScript PKZIP builder (STORED method + CRC32 + UTF-8 flag)
// ---------------------------------------------------------------------------

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function computeCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export interface StoredZipFile {
  name: string;
  data: Uint8Array;
}

export function createStoredZip(files: StoredZipFile[]): Uint8Array {
  const encoder = new TextEncoder();
  const dosTime = (12 << 11) | (0 << 5) | 0; // 12:00:00
  const dosDate = ((2026 - 1980) << 9) | (1 << 5) | 1; // 2026-01-01

  const prepared = files.map((file) => {
    const nameBytes = encoder.encode(file.name);
    const crc = computeCrc32(file.data);
    return { nameBytes, data: file.data, crc };
  });

  let localTotalSize = 0;
  let centralTotalSize = 0;
  for (const item of prepared) {
    localTotalSize += 30 + item.nameBytes.byteLength + item.data.byteLength;
    centralTotalSize += 46 + item.nameBytes.byteLength;
  }

  const totalSize = localTotalSize + centralTotalSize + 22;
  const out = new Uint8Array(totalSize);
  const view = new DataView(out.buffer);

  const localOffsets: number[] = [];
  let offset = 0;

  for (const item of prepared) {
    localOffsets.push(offset);
    view.setUint32(offset, 0x04034b50, true); // Local file header signature
    view.setUint16(offset + 4, 20, true); // Version needed (2.0)
    view.setUint16(offset + 6, 0x0800, true); // UTF-8 filename bit
    view.setUint16(offset + 8, 0, true); // Compression method: STORED
    view.setUint16(offset + 10, dosTime, true);
    view.setUint16(offset + 12, dosDate, true);
    view.setUint32(offset + 14, item.crc, true);
    view.setUint32(offset + 18, item.data.byteLength, true);
    view.setUint32(offset + 22, item.data.byteLength, true);
    view.setUint16(offset + 26, item.nameBytes.byteLength, true);
    view.setUint16(offset + 28, 0, true);
    out.set(item.nameBytes, offset + 30);
    out.set(item.data, offset + 30 + item.nameBytes.byteLength);
    offset += 30 + item.nameBytes.byteLength + item.data.byteLength;
  }

  const centralDirOffset = offset;
  for (let i = 0; i < prepared.length; i++) {
    const item = prepared[i];
    view.setUint32(offset, 0x02014b50, true); // Central directory signature
    view.setUint16(offset + 4, 20, true); // Version made by
    view.setUint16(offset + 6, 20, true); // Version needed
    view.setUint16(offset + 8, 0x0800, true); // UTF-8 filename bit
    view.setUint16(offset + 10, 0, true); // Compression method: STORED
    view.setUint16(offset + 12, dosTime, true);
    view.setUint16(offset + 14, dosDate, true);
    view.setUint32(offset + 16, item.crc, true);
    view.setUint32(offset + 20, item.data.byteLength, true);
    view.setUint32(offset + 24, item.data.byteLength, true);
    view.setUint16(offset + 28, item.nameBytes.byteLength, true);
    view.setUint16(offset + 30, 0, true); // Extra field length
    view.setUint16(offset + 32, 0, true); // Comment length
    view.setUint16(offset + 34, 0, true); // Disk number start
    view.setUint16(offset + 36, 0, true); // Internal attrs
    view.setUint32(offset + 38, 0, true); // External attrs
    view.setUint32(offset + 42, localOffsets[i], true);
    out.set(item.nameBytes, offset + 46);
    offset += 46 + item.nameBytes.byteLength;
  }

  view.setUint32(offset, 0x06054b50, true); // EOCD signature
  view.setUint16(offset + 4, 0, true); // Number of this disk
  view.setUint16(offset + 6, 0, true); // Disk where central dir starts
  view.setUint16(offset + 8, prepared.length, true);
  view.setUint16(offset + 10, prepared.length, true);
  view.setUint32(offset + 12, centralTotalSize, true);
  view.setUint32(offset + 16, centralDirOffset, true);
  view.setUint16(offset + 20, 0, true); // Comment length

  return out;
}

// ---------------------------------------------------------------------------
// Native OpenXML (.docx) Report Builder
// ---------------------------------------------------------------------------

function buildDocxMetadataRowXml(
  leftLabel: string,
  leftValue: string,
  rightLabel: string,
  rightValue: string,
  highlightLeft = false
): string {
  const cellBorders = [
    '<w:tcBorders>',
    '<w:top w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>',
    '<w:left w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>',
    '<w:bottom w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>',
    '<w:right w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>',
    "</w:tcBorders>",
  ].join("");

  const cellMargins =
    '<w:tcMar><w:top w:w="110" w:type="dxa"/><w:left w:w="160" w:type="dxa"/><w:bottom w:w="110" w:type="dxa"/><w:right w:w="160" w:type="dxa"/></w:tcMar>';

  const renderCell = (
    label: string,
    value: string,
    isHighlighted: boolean
  ) => `
    <w:tc>
      <w:tcPr>
        <w:tcW w:w="4819" w:type="dxa"/>
        ${cellBorders}
        <w:shd w:val="clear" w:color="auto" w:fill="${isHighlighted ? "EEF2FF" : "F8FAFC"}"/>
        ${cellMargins}
      </w:tcPr>
      <w:p>
        <w:pPr><w:spacing w:before="0" w:after="30" w:line="240" w:lineRule="auto"/></w:pPr>
        <w:r>
          <w:rPr>
            <w:b/>
            <w:color w:val="64748B"/>
            <w:sz w:val="16"/>
            <w:szCs w:val="16"/>
          </w:rPr>
          <w:t>${escapeXml(label.toUpperCase())}</w:t>
        </w:r>
      </w:p>
      <w:p>
        <w:pPr><w:spacing w:before="0" w:after="0" w:line="276" w:lineRule="auto"/></w:pPr>
        <w:r>
          <w:rPr>
            <w:b/>
            <w:color w:val="${isHighlighted ? "1E1B4B" : "0F172A"}"/>
            <w:sz w:val="${isHighlighted ? "23" : "20"}"/>
            <w:szCs w:val="${isHighlighted ? "23" : "20"}"/>
          </w:rPr>
          <w:t>${escapeXml(value)}</w:t>
        </w:r>
      </w:p>
    </w:tc>`;

  return `<w:tr><w:trPr><w:cantSplit/></w:trPr>${renderCell(leftLabel, leftValue, highlightLeft)}${renderCell(rightLabel, rightValue, false)}</w:tr>`;
}

function buildDocxSectionCardXml(
  spec: SummarySectionSpec,
  content: string
): string {
  const lines = splitParagraphLines(content);
  const paragraphsXml = lines
    .map(
      (line, idx) => `
      <w:p>
        <w:pPr>
          <w:spacing w:before="0" w:after="${idx === lines.length - 1 ? "0" : "90"}" w:line="320" w:lineRule="auto"/>
          <w:jc w:val="both"/>
        </w:pPr>
        <w:r>
          <w:rPr>
            <w:color w:val="1E293B"/>
            <w:sz w:val="21"/>
            <w:szCs w:val="21"/>
          </w:rPr>
          <w:t xml:space="preserve">${escapeXml(line)}</w:t>
        </w:r>
      </w:p>`
    )
    .join("");

  return `
    <w:tbl>
      <w:tblPr>
        <w:tblW w:w="9638" w:type="dxa"/>
        <w:tblLayout w:type="fixed"/>
      </w:tblPr>
      <w:tblGrid>
        <w:gridCol w:w="9638"/>
      </w:tblGrid>
      <w:tr>
        <w:trPr><w:cantSplit/></w:trPr>
        <w:tc>
          <w:tcPr>
            <w:tcW w:w="9638" w:type="dxa"/>
            <w:tcBorders>
              <w:top w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>
              <w:left w:val="single" w:sz="24" w:space="0" w:color="${spec.accentHex}"/>
              <w:bottom w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>
              <w:right w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>
            </w:tcBorders>
            <w:shd w:val="clear" w:color="auto" w:fill="${spec.tintHex}"/>
            <w:tcMar>
              <w:top w:w="160" w:type="dxa"/>
              <w:left w:w="220" w:type="dxa"/>
              <w:bottom w:w="160" w:type="dxa"/>
              <w:right w:w="200" w:type="dxa"/>
            </w:tcMar>
          </w:tcPr>
          <w:p>
            <w:pPr>
              <w:keepNext/>
              <w:spacing w:before="0" w:after="40" w:line="260" w:lineRule="auto"/>
            </w:pPr>
            <w:r>
              <w:rPr>
                <w:b/>
                <w:color w:val="${spec.badgeTextHex}"/>
                <w:sz w:val="22"/>
                <w:szCs w:val="22"/>
              </w:rPr>
              <w:t>${escapeXml(`${spec.index} · ${spec.label.toUpperCase()}`)}</w:t>
            </w:r>
          </w:p>
          <w:p>
            <w:pPr>
              <w:keepNext/>
              <w:spacing w:before="0" w:after="110" w:line="240" w:lineRule="auto"/>
            </w:pPr>
            <w:r>
              <w:rPr>
                <w:i/>
                <w:color w:val="64748B"/>
                <w:sz w:val="18"/>
                <w:szCs w:val="18"/>
              </w:rPr>
              <w:t>${escapeXml(spec.subtitle)}</w:t>
            </w:r>
          </w:p>
          ${paragraphsXml}
        </w:tc>
      </w:tr>
    </w:tbl>
    <w:p><w:pPr><w:spacing w:before="0" w:after="130" w:line="120" w:lineRule="auto"/></w:pPr></w:p>`;
}

export function buildStudentSummaryDocxBytes(
  summary: StudentSummary,
  meta: StudentSummaryMeta
): Uint8Array {
  const teacherDisplay = formatTeacherDisplay(meta.teacherName);
  const classCourseDisplay = formatClassCourseDisplay(meta);
  const dateShort = formatReportDateShort(meta.generatedAtIso);
  const dateLong = formatReportDateLong(meta.generatedAtIso);
  const isoTimestamp = new Date(
    Number.isNaN(new Date(meta.generatedAtIso).getTime())
      ? Date.now()
      : meta.generatedAtIso
  ).toISOString();

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
</Relationships>`;

  const documentRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const corePropsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:title>${escapeXml(`BÁO CÁO TỔNG HỢP TÌNH HÌNH HỌC TẬP — ${meta.studentName}`)}</dc:title>
  <dc:subject>${escapeXml(classCourseDisplay)}</dc:subject>
  <dc:creator>${escapeXml(teacherDisplay)}</dc:creator>
  <dcterms:created xsi:type="dcterms:W3CDTF">${escapeXml(isoTimestamp)}</dcterms:created>
  <dcterms:modified xsi:type="dcterms:W3CDTF">${escapeXml(isoTimestamp)}</dcterms:modified>
</cp:coreProperties>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Segoe UI" w:hAnsi="Segoe UI" w:eastAsia="Segoe UI" w:cs="Arial"/>
        <w:color w:val="1E293B"/>
        <w:sz w:val="21"/>
        <w:szCs w:val="21"/>
        <w:lang w:val="vi-VN" w:eastAsia="vi-VN" w:bidi="ar-SA"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr>
        <w:spacing w:after="80" w:line="300" w:lineRule="auto"/>
      </w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:qFormat/>
  </w:style>
</w:styles>`;

  const sectionsXml = SUMMARY_REPORT_SECTIONS.map((spec) =>
    buildDocxSectionCardXml(spec, summary[spec.key])
  ).join("");

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:tbl>
      <w:tblPr>
        <w:tblW w:w="9638" w:type="dxa"/>
        <w:tblLayout w:type="fixed"/>
      </w:tblPr>
      <w:tblGrid>
        <w:gridCol w:w="9638"/>
      </w:tblGrid>
      <w:tr>
        <w:trPr><w:cantSplit/></w:trPr>
        <w:tc>
          <w:tcPr>
            <w:tcW w:w="9638" w:type="dxa"/>
            <w:tcBorders>
              <w:top w:val="none"/>
              <w:left w:val="none"/>
              <w:bottom w:val="single" w:sz="18" w:space="0" w:color="818CF8"/>
              <w:right w:val="none"/>
            </w:tcBorders>
            <w:shd w:val="clear" w:color="auto" w:fill="1E1B4B"/>
            <w:tcMar>
              <w:top w:w="220" w:type="dxa"/>
              <w:left w:w="260" w:type="dxa"/>
              <w:bottom w:w="220" w:type="dxa"/>
              <w:right w:w="260" w:type="dxa"/>
            </w:tcMar>
          </w:tcPr>
          <w:p>
            <w:pPr><w:spacing w:before="0" w:after="0" w:line="320" w:lineRule="auto"/></w:pPr>
            <w:r>
              <w:rPr>
                <w:b/>
                <w:color w:val="FFFFFF"/>
                <w:sz w:val="32"/>
                <w:szCs w:val="32"/>
              </w:rPr>
              <w:t>${escapeXml("BÁO CÁO TỔNG HỢP TÌNH HÌNH HỌC TẬP")}</w:t>
            </w:r>
          </w:p>
        </w:tc>
      </w:tr>
    </w:tbl>

    <w:p><w:pPr><w:spacing w:before="0" w:after="130" w:line="120" w:lineRule="auto"/></w:pPr></w:p>

    <w:tbl>
      <w:tblPr>
        <w:tblW w:w="9638" w:type="dxa"/>
        <w:tblLayout w:type="fixed"/>
      </w:tblPr>
      <w:tblGrid>
        <w:gridCol w:w="4819"/>
        <w:gridCol w:w="4819"/>
      </w:tblGrid>
      ${buildDocxMetadataRowXml("Họ và tên học viên", meta.studentName, "Lớp & Khóa học", classCourseDisplay, true)}
      ${buildDocxMetadataRowXml("Giáo viên phụ trách", teacherDisplay, "Ngày lập báo cáo", dateShort)}
    </w:tbl>

    <w:p><w:pPr><w:spacing w:before="0" w:after="170" w:line="120" w:lineRule="auto"/></w:pPr></w:p>

    ${sectionsXml}

    <w:tbl>
      <w:tblPr>
        <w:tblW w:w="9638" w:type="dxa"/>
        <w:tblBorders>
          <w:top w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>
          <w:left w:val="none"/>
          <w:bottom w:val="none"/>
          <w:right w:val="none"/>
          <w:insideH w:val="none"/>
          <w:insideV w:val="none"/>
        </w:tblBorders>
        <w:tblLayout w:type="fixed"/>
      </w:tblPr>
      <w:tblGrid>
        <w:gridCol w:w="5600"/>
        <w:gridCol w:w="4038"/>
      </w:tblGrid>
      <w:tr>
        <w:trPr><w:cantSplit/></w:trPr>
        <w:tc>
          <w:tcPr>
            <w:tcW w:w="5600" w:type="dxa"/>
            <w:tcMar>
              <w:top w:w="160" w:type="dxa"/>
              <w:left w:w="40" w:type="dxa"/>
              <w:bottom w:w="60" w:type="dxa"/>
              <w:right w:w="180" w:type="dxa"/>
            </w:tcMar>
          </w:tcPr>
          <w:p>
            <w:pPr><w:spacing w:before="0" w:after="50" w:line="260" w:lineRule="auto"/></w:pPr>
            <w:r>
              <w:rPr>
                <w:b/>
                <w:color w:val="334155"/>
                <w:sz w:val="19"/>
                <w:szCs w:val="19"/>
              </w:rPr>
              <w:t>${escapeXml("Lời cảm ơn gửi Quý Phụ huynh")}</w:t>
            </w:r>
          </w:p>
          <w:p>
            <w:pPr>
              <w:spacing w:before="0" w:after="0" w:line="280" w:lineRule="auto"/>
              <w:jc w:val="both"/>
            </w:pPr>
            <w:r>
              <w:rPr>
                <w:i/>
                <w:color w:val="64748B"/>
                <w:sz w:val="18"/>
                <w:szCs w:val="18"/>
              </w:rPr>
              <w:t>${escapeXml("Trân trọng cảm ơn Quý Phụ huynh đã luôn quan tâm và đồng hành cùng em trong suốt quá trình học tập. Khi cần trao đổi thêm về lịch học hoặc phương pháp hỗ trợ em tại nhà, Quý Phụ huynh vui lòng liên hệ trực tiếp với giáo viên phụ trách lớp.")}</w:t>
            </w:r>
          </w:p>
        </w:tc>
        <w:tc>
          <w:tcPr>
            <w:tcW w:w="4038" w:type="dxa"/>
            <w:tcMar>
              <w:top w:w="160" w:type="dxa"/>
              <w:left w:w="120" w:type="dxa"/>
              <w:bottom w:w="60" w:type="dxa"/>
              <w:right w:w="40" w:type="dxa"/>
            </w:tcMar>
          </w:tcPr>
          <w:p>
            <w:pPr>
              <w:spacing w:before="0" w:after="30" w:line="240" w:lineRule="auto"/>
              <w:jc w:val="center"/>
            </w:pPr>
            <w:r>
              <w:rPr>
                <w:i/>
                <w:color w:val="64748B"/>
                <w:sz w:val="18"/>
                <w:szCs w:val="18"/>
              </w:rPr>
              <w:t>${escapeXml(dateLong)}</w:t>
            </w:r>
          </w:p>
          <w:p>
            <w:pPr>
              <w:spacing w:before="0" w:after="240" w:line="240" w:lineRule="auto"/>
              <w:jc w:val="center"/>
            </w:pPr>
            <w:r>
              <w:rPr>
                <w:b/>
                <w:color w:val="1E1B4B"/>
                <w:sz w:val="18"/>
                <w:szCs w:val="18"/>
              </w:rPr>
              <w:t>${escapeXml("GIÁO VIÊN PHỤ TRÁCH")}</w:t>
            </w:r>
          </w:p>
          <w:p>
            <w:pPr>
              <w:spacing w:before="0" w:after="0" w:line="260" w:lineRule="auto"/>
              <w:jc w:val="center"/>
            </w:pPr>
            <w:r>
              <w:rPr>
                <w:b/>
                <w:color w:val="0F172A"/>
                <w:sz w:val="21"/>
                <w:szCs w:val="21"/>
              </w:rPr>
              <w:t>${escapeXml(teacherDisplay)}</w:t>
            </w:r>
          </w:p>
        </w:tc>
      </w:tr>
    </w:tbl>

    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1020" w:right="1134" w:bottom="1020" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  const encoder = new TextEncoder();
  return createStoredZip([
    { name: "[Content_Types].xml", data: encoder.encode(contentTypesXml) },
    { name: "_rels/.rels", data: encoder.encode(rootRelsXml) },
    {
      name: "word/_rels/document.xml.rels",
      data: encoder.encode(documentRelsXml),
    },
    { name: "docProps/core.xml", data: encoder.encode(corePropsXml) },
    { name: "word/styles.xml", data: encoder.encode(stylesXml) },
    { name: "word/document.xml", data: encoder.encode(documentXml) },
  ]);
}

// ---------------------------------------------------------------------------
// Print-ready A4 Vector PDF HTML Builder
// ---------------------------------------------------------------------------

export function buildStudentSummaryPdfHtml(
  summary: StudentSummary,
  meta: StudentSummaryMeta
): string {
  const teacherDisplay = formatTeacherDisplay(meta.teacherName);
  const classCourseDisplay = formatClassCourseDisplay(meta);
  const dateShort = formatReportDateShort(meta.generatedAtIso);
  const dateLong = formatReportDateLong(meta.generatedAtIso);
  const titleSlug = buildSummaryReportFilename(meta, "pdf").replace(
    /\.pdf$/i,
    ""
  );

  const cardsHtml = SUMMARY_REPORT_SECTIONS.map((spec) => {
    const paragraphsHtml = splitParagraphLines(summary[spec.key])
      .map((line) => `<p class="card-body">${escapeHtml(line)}</p>`)
      .join("");
    return `
      <section class="section-card" style="--accent: #${spec.accentHex}; --tint: #${spec.tintHex}; --badge: #${spec.badgeTextHex};">
        <div class="card-head">
          <span class="card-index">${escapeHtml(spec.index)}</span>
          <div class="card-titles">
            <h2>${escapeHtml(spec.label)}</h2>
            <p class="card-subtitle">${escapeHtml(spec.subtitle)}</p>
          </div>
        </div>
        <div class="card-content">
          ${paragraphsHtml}
        </div>
      </section>`;
  }).join("\n");

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(titleSlug)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap" rel="stylesheet" />
  <style>
    @page {
      size: A4 portrait;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      background: #FFFFFF;
      color: #0F172A;
      font-family: 'Be Vietnam Pro', 'Segoe UI', -apple-system, BlinkMacSystemFont, Arial, sans-serif;
      font-size: 10.5pt;
      line-height: 1.58;
    }
    .sheet {
      width: 210mm;
      margin: 0 auto;
      padding: 13mm 16mm 14mm;
    }
    .hero {
      background: linear-gradient(135deg, #1E1B4B 0%, #312E81 62%, #4338CA 100%);
      color: #FFFFFF;
      border-radius: 12px;
      padding: 18px 22px;
      border-bottom: 4px solid #818CF8;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 18px;
    }
    .hero-main {
      flex: 1;
    }
    .hero-eyebrow {
      font-size: 8pt;
      font-weight: 700;
      letter-spacing: 0.09em;
      text-transform: uppercase;
      color: #C7D2FE;
      margin-bottom: 4px;
    }
    .hero-title {
      font-size: 16.5pt;
      font-weight: 700;
      letter-spacing: -0.015em;
      line-height: 1.25;
      color: #FFFFFF;
    }
    .hero-subtitle {
      margin-top: 4px;
      font-size: 9.2pt;
      color: #E0E7FF;
    }
    .hero-logo {
      flex-shrink: 0;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 4px;
    }
    .hero-badge {
      font-size: 7.5pt;
      font-weight: 600;
      color: #E0E7FF;
      background: rgba(255, 255, 255, 0.13);
      border: 1px solid rgba(255, 255, 255, 0.22);
      padding: 2px 9px;
      border-radius: 999px;
    }
    .meta-grid {
      margin-top: 12px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .meta-item {
      border: 1px solid #E2E8F0;
      background: #F8FAFC;
      border-radius: 8px;
      padding: 8px 12px;
    }
    .meta-item.highlight {
      background: #EEF2FF;
      border-color: #C7D2FE;
    }
    .meta-label {
      font-size: 7.5pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #64748B;
    }
    .meta-value {
      margin-top: 2px;
      font-size: 10pt;
      font-weight: 600;
      color: #0F172A;
    }
    .meta-item.highlight .meta-value {
      font-size: 11.2pt;
      font-weight: 700;
      color: #1E1B4B;
    }
    .sections {
      margin-top: 13px;
      display: flex;
      flex-direction: column;
      gap: 9px;
    }
    .section-card {
      background: var(--tint);
      border: 1px solid #E2E8F0;
      border-left: 4px solid var(--accent);
      border-radius: 9px;
      padding: 10px 14px 11px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .card-head {
      display: flex;
      align-items: center;
      gap: 9px;
      margin-bottom: 6px;
    }
    .card-index {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 24px;
      height: 22px;
      padding: 0 6px;
      border-radius: 6px;
      background: #FFFFFF;
      border: 1px solid #CBD5E1;
      color: var(--badge);
      font-size: 8.5pt;
      font-weight: 700;
    }
    .card-titles h2 {
      font-size: 10.5pt;
      font-weight: 700;
      color: var(--badge);
      text-transform: uppercase;
      letter-spacing: 0.02em;
      line-height: 1.2;
    }
    .card-subtitle {
      font-size: 8.2pt;
      color: #64748B;
      margin-top: 1px;
    }
    .card-content {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .card-body {
      font-size: 10pt;
      color: #1E293B;
      text-align: justify;
      line-height: 1.56;
    }
    .footer-sign {
      margin-top: 15px;
      padding-top: 12px;
      border-top: 1.5px solid #CBD5E1;
      display: grid;
      grid-template-columns: 1.35fr 1fr;
      gap: 18px;
      align-items: start;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .thanks-title {
      font-size: 9.2pt;
      font-weight: 700;
      color: #334155;
      margin-bottom: 3px;
    }
    .thanks-body {
      font-size: 8.6pt;
      color: #64748B;
      font-style: italic;
      line-height: 1.5;
      text-align: justify;
    }
    .sign-box {
      text-align: center;
    }
    .sign-date {
      font-size: 8.5pt;
      font-style: italic;
      color: #64748B;
    }
    .sign-role {
      margin-top: 2px;
      font-size: 8.8pt;
      font-weight: 700;
      letter-spacing: 0.04em;
      color: #1E1B4B;
    }
    .sign-name {
      margin-top: 28px;
      font-size: 10.2pt;
      font-weight: 700;
      color: #0F172A;
    }
    .sign-org {
      margin-top: 1px;
      font-size: 8pt;
      color: #64748B;
    }
  </style>
</head>
<body>
  <main class="sheet">
    <header class="hero">
      <div class="hero-main">
        <h1 class="hero-title">BÁO CÁO TỔNG HỢP TÌNH HÌNH HỌC TẬP</h1>
      </div>
    </header>

    <section class="meta-grid" aria-label="Thông tin học viên">
      <div class="meta-item highlight">
        <p class="meta-label">Họ và tên học viên</p>
        <p class="meta-value">${escapeHtml(meta.studentName)}</p>
      </div>
      <div class="meta-item">
        <p class="meta-label">Lớp &amp; Khóa học</p>
        <p class="meta-value">${escapeHtml(classCourseDisplay)}</p>
      </div>
      <div class="meta-item">
        <p class="meta-label">Giáo viên phụ trách</p>
        <p class="meta-value">${escapeHtml(teacherDisplay)}</p>
      </div>
      <div class="meta-item">
        <p class="meta-label">Ngày lập báo cáo</p>
        <p class="meta-value">${escapeHtml(dateShort)}</p>
      </div>
    </section>

    <div class="sections">
      ${cardsHtml}
    </div>

    <footer class="footer-sign">
      <div>
        <p class="thanks-title">Lời cảm ơn gửi Quý Phụ huynh</p>
        <p class="thanks-body">
          Trân trọng cảm ơn Quý Phụ huynh đã luôn quan tâm và đồng hành cùng em trong suốt quá trình học tập.
          Khi cần trao đổi thêm về lịch học hoặc phương pháp hỗ trợ em tại nhà, Quý Phụ huynh vui lòng liên hệ trực tiếp với giáo viên phụ trách lớp.
        </p>
      </div>
      <div class="sign-box">
        <p class="sign-date">${escapeHtml(dateLong)}</p>
        <p class="sign-role">GIÁO VIÊN PHỤ TRÁCH</p>
        <p class="sign-name">${escapeHtml(teacherDisplay)}</p>
      </div>
    </footer>
  </main>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// Browser Download & Print Triggers (client-only helpers)
// ---------------------------------------------------------------------------

export function downloadStudentSummaryDocx(
  summary: StudentSummary,
  meta: StudentSummaryMeta
): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const bytes = buildStudentSummaryDocxBytes(summary, meta);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = buildSummaryReportFilename(meta, "docx");
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function printStudentSummaryPdf(
  summary: StudentSummary,
  meta: StudentSummaryMeta
): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const html = buildStudentSummaryPdfHtml(summary, meta);
  const pdfTitle = buildSummaryReportFilename(meta, "pdf").replace(
    /\.pdf$/i,
    ""
  );

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.style.opacity = "0";
  iframe.style.pointerEvents = "none";
  document.body.appendChild(iframe);

  const frameDoc = iframe.contentDocument;
  const frameWin = iframe.contentWindow;
  if (!frameDoc || !frameWin) {
    iframe.remove();
    return;
  }

  let printed = false;
  const triggerPrint = () => {
    if (printed) return;
    printed = true;
    const previousTitle = document.title;
    document.title = pdfTitle;
    try {
      frameWin.focus();
      frameWin.print();
    } finally {
      window.setTimeout(() => {
        document.title = previousTitle;
      }, 800);
      window.setTimeout(() => {
        iframe.remove();
      }, 60_000);
    }
  };

  iframe.onload = () => {
    const fontsReady = frameDoc.fonts?.ready;
    if (fontsReady) {
      Promise.race([
        fontsReady,
        new Promise((resolve) => window.setTimeout(resolve, 600)),
      ]).then(() => window.setTimeout(triggerPrint, 80));
    } else {
      window.setTimeout(triggerPrint, 150);
    }
  };

  frameDoc.open();
  frameDoc.write(html);
  frameDoc.close();

  // Fallback nếu trình duyệt không bắn sự kiện onload cho document.write
  window.setTimeout(triggerPrint, 900);
}
