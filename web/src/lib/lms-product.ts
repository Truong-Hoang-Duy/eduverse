/**
 * Pure helpers for the "Điền sản phẩm" button of the LMS bridge extension:
 * match the class/student open on MindX LMS and shape a CodeLuma project into
 * the fields of the LMS "Sản phẩm học viên" form.
 */

import {
  isSameLmsClassCode,
  stripVietnameseDiacritics,
} from "@/lib/lms-class-import";

/** Limits enforced by the LMS product form itself. */
export const LMS_PRODUCT_TITLE_MAX = 100;
export const LMS_PRODUCT_LINKS_MAX = 5;
export const LMS_PRODUCT_VIDEOS_MAX = 5;
export const LMS_PRODUCT_IMAGES_MAX = 10;

export interface LmsProductSource {
  name: string;
  image_urls: string[];
  repo_url: string | null;
  demo_url: string | null;
  extra_notes: string | null;
}

export interface LmsProductLink {
  name: string;
  url: string;
}

export interface LmsProductPayload {
  title: string;
  imageUrls: string[];
  youtubeUrls: string[];
  links: LmsProductLink[];
  hasSlideLink: boolean;
}

/**
 * Classes whose code matches the LMS one. An exact match wins over short-code
 * matches; an empty code matches nothing (`isSameLmsClassCode` treats it as a
 * wildcard, which would pick an arbitrary class here).
 */
export function findLmsClassMatches<T extends { class_code: string }>(
  classes: T[],
  lmsClassCode: string
): T[] {
  const target = lmsClassCode.trim().toUpperCase();
  if (!target) return [];
  const candidates = classes.filter(
    (c) => c.class_code.trim() && isSameLmsClassCode(c.class_code, target)
  );
  const exact = candidates.filter(
    (c) => c.class_code.trim().toUpperCase() === target
  );
  return exact.length > 0 ? exact : candidates;
}

function normalizeName(name: string): string {
  return name.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
}

/**
 * Students with the same full name. Accent-insensitive matching is only a
 * fallback. The caller must refuse more than one hit: filling another child's
 * product into this record is worse than not filling.
 */
export function findStudentsByLmsName<T extends { full_name: string }>(
  students: T[],
  lmsName: string
): T[] {
  const target = normalizeName(lmsName);
  if (!target) return [];
  const exact = students.filter((s) => normalizeName(s.full_name) === target);
  if (exact.length > 0) return exact;
  const asciiTarget = normalizeName(stripVietnameseDiacritics(target));
  return students.filter(
    (s) =>
      normalizeName(stripVietnameseDiacritics(s.full_name)) === asciiTarget
  );
}

/** http(s) links inside free text, without trailing punctuation. */
export function extractUrls(text: string | null | undefined): string[] {
  const hits = String(text ?? "").match(/https?:\/\/[^\s<>"'`]+/gi) ?? [];
  return hits
    .map((raw) => raw.replace(/[.,;:!?)\]}]+$/, ""))
    .filter((raw) => URL.canParse(raw));
}

function isHost(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

type LinkKind = "youtube" | "slide" | "other";

function describeLink(
  url: string,
  fallbackName: string
): { kind: LinkKind; name: string } {
  const { hostname, pathname } = new URL(url);
  const host = hostname.toLowerCase();
  if (isHost(host, "youtube.com") || isHost(host, "youtu.be")) {
    return { kind: "youtube", name: "Video YouTube" };
  }
  if (isHost(host, "canva.com") || isHost(host, "canva.link")) {
    return { kind: "slide", name: "Slide thuyết trình (Canva)" };
  }
  if (host === "docs.google.com" && pathname.startsWith("/presentation/")) {
    return { kind: "slide", name: "Slide thuyết trình (Google Slides)" };
  }
  if (host === "drive.google.com") {
    return { kind: "other", name: "Thư mục sản phẩm (Google Drive)" };
  }
  if (isHost(host, "github.com")) {
    return { kind: "other", name: "Mã nguồn (GitHub)" };
  }
  return { kind: "other", name: fallbackName };
}

export function buildLmsProductPayload(
  project: LmsProductSource
): LmsProductPayload {
  // Slides usually live in `extra_notes`, so read it first: the LMS caps links.
  const sources = [
    ...extractUrls(project.extra_notes).map((url) => ({
      url,
      fallback: "Tài liệu / slide",
    })),
    ...extractUrls(project.demo_url).map((url) => ({
      url,
      fallback: "Bản chạy thử",
    })),
    ...extractUrls(project.repo_url).map((url) => ({
      url,
      fallback: "Mã nguồn",
    })),
  ];

  const seen = new Set<string>();
  const youtubeUrls: string[] = [];
  const links: LmsProductLink[] = [];
  let hasSlideLink = false;
  for (const { url, fallback } of sources) {
    if (seen.has(url)) continue;
    seen.add(url);
    const { kind, name } = describeLink(url, fallback);
    if (kind === "youtube") {
      youtubeUrls.push(url);
      continue;
    }
    if (kind === "slide") hasSlideLink = true;
    links.push({ name, url });
  }

  return {
    title: project.name.trim().slice(0, LMS_PRODUCT_TITLE_MAX),
    imageUrls: project.image_urls
      .map((u) => u.trim())
      .filter((u) => /^https:\/\//i.test(u))
      .slice(0, LMS_PRODUCT_IMAGES_MAX),
    youtubeUrls: youtubeUrls.slice(0, LMS_PRODUCT_VIDEOS_MAX),
    links: links.slice(0, LMS_PRODUCT_LINKS_MAX),
    hasSlideLink,
  };
}
