/**
 * Phân tích nhanh tình trạng hồ sơ Sản phẩm cuối khóa (SPCK) để hiển thị badge
 * trực quan trên thẻ nhận xét của giáo viên (song song với `ai-service/app/project_audit.py`).
 */

export interface SpckProjectSnapshot {
  id: string;
  name: string;
  description: string | null;
  features: string[] | null;
  repo_url?: string | null;
  demo_url?: string | null;
  extra_notes?: string | null;
  image_urls?: string[] | null;
}

export type SpckUrlKind =
  | "slide"
  | "web_slide"
  | "github_repo"
  | "git_repo"
  | "github_incomplete"
  | "google_drive"
  | "localhost"
  | "live_demo"
  | "invalid";

export interface SpckAuditBadge {
  label: string;
  tone: "ok" | "warn" | "muted";
  title?: string;
}

export interface SpckAuditSummary {
  hasProject: boolean;
  cleanName: string;
  hasFeatures: boolean;
  featureCount: number;
  imageCount: number;
  slideStatus: "present" | "misplaced" | "wrong_link" | "missing";
  slidePlatform: string | null;
  repoStatus:
    | "valid"
    | "wrong_drive"
    | "wrong_slide"
    | "wrong_demo"
    | "wrong_localhost"
    | "wrong_incomplete"
    | "wrong_other"
    | "missing";
  demoStatus:
    | "valid"
    | "wrong_drive"
    | "wrong_slide"
    | "wrong_repo"
    | "wrong_localhost"
    | "wrong_other"
    | "missing";
  duplicateRepoDemo: boolean;
  badges: SpckAuditBadge[];
}

const URL_RE = /https?:\/\/[^\s<>"')]+/gi;

const GITHUB_RESERVED = new Set([
  "features",
  "pricing",
  "login",
  "signup",
  "join",
  "explore",
  "marketplace",
  "settings",
  "notifications",
  "pulls",
  "issues",
  "new",
  "organizations",
  "orgs",
  "topics",
  "collections",
  "sponsors",
  "about",
  "contact",
  "security",
  "enterprise",
]);

const SLIDE_HOSTS = [
  "canva.link",
  "slides.google.com",
  "slides.com",
  "pitch.com",
  "prezi.com",
  "gamma.app",
  "beautiful.ai",
  "slidesgo.com",
  "powerpoint.office.com",
  "sway.office.com",
  "tome.app",
  "genially.com",
  "view.genial.ly",
  "visme.co",
  "ahaslides.com",
  "mentimeter.com",
  "speakerdeck.com",
  "slideshare.net",
  "decktopus.com",
  "ludus.one",
  "marp.app",
  "sli.dev",
];

const WEB_SLIDE_HINT_RE =
  /(?:^|[/\-_.\s])(?:slides?|presentations?|decks?|pitch|slidev|reveal|marp|baocao|bao[-_]?cao|thuyet[-_]?trinh|demo[-_]?day)(?:$|[/\-_.\s\d])/i;

const FEATURE_HEADER_RE =
  /^(?:#{1,6}\s*)?(?:\*\*)?\s*(?:các\s+)?(?:chức\s+năng|tính\s+năng)(?:\s+chính)?(?:\s+của\s+(?:dự\s+án|sản\s+phẩm))?\s*:?\s*(?:\*\*)?$/i;

function hostMatches(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

function normalizeUrl(raw: string | null | undefined): string {
  return (raw ?? "").trim().replace(/\/+$/, "").toLowerCase();
}

export function extractUrls(text: string | null | undefined): string[] {
  if (!text) return [];
  const matches = text.match(URL_RE) ?? [];
  return matches.map((u) => u.replace(/[.,;:]+$/, ""));
}

export function classifySpckUrl(rawUrl: string | null | undefined): {
  kind: SpckUrlKind;
  platform: string | null;
} {
  const url = (rawUrl ?? "").trim();
  if (!url) return { kind: "invalid", platform: null };
  if (url.toLowerCase().startsWith("file://")) {
    return { kind: "localhost", platform: "tệp cục bộ" };
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { kind: "invalid", platform: null };
  }

  const scheme = parsed.protocol.toLowerCase();
  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname.trim();
  const segments = path.split("/").filter(Boolean);

  if ((scheme !== "http:" && scheme !== "https:") || !host) {
    return { kind: "invalid", platform: null };
  }

  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".local")
  ) {
    return { kind: "localhost", platform: "localhost" };
  }

  if (!host.includes(".")) {
    return { kind: "invalid", platform: null };
  }

  // 1. Slide thuyết trình
  if (hostMatches(host, "canva.site")) {
    if (WEB_SLIDE_HINT_RE.test(`${host}${path}`)) {
      return { kind: "web_slide", platform: "Web Slide" };
    }
    return { kind: "live_demo", platform: "Canva Website" };
  }
  if (hostMatches(host, "canva.com") || hostMatches(host, "canva.link")) {
    return { kind: "slide", platform: "Canva" };
  }
  if (
    host === "docs.google.com" &&
    path.toLowerCase().startsWith("/presentation")
  ) {
    return { kind: "slide", platform: "Google Slides" };
  }
  if (
    hostMatches(host, "figma.com") &&
    (path.toLowerCase().startsWith("/slides") ||
      path.toLowerCase().startsWith("/deck"))
  ) {
    return { kind: "slide", platform: "Figma Slides" };
  }
  if (SLIDE_HOSTS.some((d) => hostMatches(host, d))) {
    return {
      kind: "slide",
      platform: host.includes("google") ? "Google Slides" : "Slide",
    };
  }
  if (host === "1drv.ms" && path.toLowerCase().startsWith("/p/")) {
    return { kind: "slide", platform: "PowerPoint" };
  }
  if (
    (hostMatches(host, "sharepoint.com") ||
      hostMatches(host, "onedrive.live.com")) &&
    /\.pptx?|presentation|:p:/i.test(url)
  ) {
    return { kind: "slide", platform: "PowerPoint" };
  }

  // 2. GitHub / Git
  if (hostMatches(host, "github.com")) {
    if (
      segments.length >= 2 &&
      !GITHUB_RESERVED.has(segments[0].toLowerCase())
    ) {
      return { kind: "github_repo", platform: "GitHub" };
    }
    return { kind: "github_incomplete", platform: "GitHub" };
  }
  if (hostMatches(host, "gitlab.com") || hostMatches(host, "bitbucket.org")) {
    if (segments.length >= 2) {
      return {
        kind: "git_repo",
        platform: host.includes("gitlab") ? "GitLab" : "Bitbucket",
      };
    }
    return { kind: "github_incomplete", platform: "Git" };
  }

  // 3. Google Drive / Docs
  if (hostMatches(host, "drive.google.com")) {
    return { kind: "google_drive", platform: "Google Drive" };
  }
  if (host === "docs.google.com") {
    return { kind: "google_drive", platform: "Google Docs/Sheets" };
  }

  // 4. Web Slide tự thiết kế & Live demo
  if (hostMatches(host, "scratch.mit.edu")) {
    return { kind: "live_demo", platform: "Scratch" };
  }
  if (hostMatches(host, "itch.io")) {
    return { kind: "live_demo", platform: "itch.io" };
  }
  if (WEB_SLIDE_HINT_RE.test(`${host}${path}`)) {
    return { kind: "web_slide", platform: "Web Slide" };
  }
  if (hostMatches(host, "streamlit.app")) {
    return { kind: "live_demo", platform: "Streamlit" };
  }
  if (hostMatches(host, "vercel.app")) {
    return { kind: "live_demo", platform: "Vercel" };
  }
  if (hostMatches(host, "netlify.app")) {
    return { kind: "live_demo", platform: "Netlify" };
  }
  if (hostMatches(host, "github.io")) {
    return { kind: "live_demo", platform: "GitHub Pages" };
  }

  return { kind: "live_demo", platform: null };
}

export function countCleanFeatures(features: string[] | null | undefined): number {
  if (!features || features.length === 0) return 0;
  let count = 0;
  for (const raw of features) {
    for (const sub of raw.split(/\r?\n/)) {
      const line = sub.trim();
      if (!line || FEATURE_HEADER_RE.test(line)) continue;
      count++;
    }
  }
  return count;
}

export function auditSpckProject(
  project: SpckProjectSnapshot | null | undefined,
  sessionNumber?: number
): SpckAuditSummary {
  const cleanName = (project?.name ?? "").trim();
  const hasProject = Boolean(cleanName);
  const featureCount = countCleanFeatures(project?.features);
  const hasFeatures = featureCount > 0;
  const imageCount = (project?.image_urls ?? []).filter((u) =>
    Boolean(u?.trim())
  ).length;

  const repoRaw = (project?.repo_url ?? "").trim();
  const demoRaw = (project?.demo_url ?? "").trim();
  const notesRaw = (project?.extra_notes ?? "").trim();

  const repoCheck = repoRaw ? classifySpckUrl(repoRaw) : null;
  const demoCheck = demoRaw ? classifySpckUrl(demoRaw) : null;
  const notesUrls = extractUrls(notesRaw);
  const notesChecks = notesUrls.map((u) => ({
    url: u,
    ...classifySpckUrl(u),
  }));

  const duplicateRepoDemo = Boolean(
    repoRaw && demoRaw && normalizeUrl(repoRaw) === normalizeUrl(demoRaw)
  );

  // Slide (chấp nhận cả slide truyền thống lẫn website thuyết trình tự dựng)
  let slideStatus: SpckAuditSummary["slideStatus"] = "missing";
  let slidePlatform: string | null = null;
  let acceptedSlideUrl = "";

  const notesWebSlide = notesChecks.find((c) => c.kind === "web_slide");
  const notesTradSlide = notesChecks.find((c) => c.kind === "slide");
  const notesHostedDeck = notesChecks.find(
    (c) =>
      c.kind === "live_demo" &&
      c.platform !== "Scratch" &&
      c.platform !== "itch.io" &&
      c.platform !== "Streamlit" &&
      (!demoRaw || normalizeUrl(c.url) !== normalizeUrl(demoRaw))
  );

  if (notesWebSlide) {
    slideStatus = "present";
    slidePlatform = "Web Slide";
    acceptedSlideUrl = notesWebSlide.url;
  } else if (notesTradSlide) {
    slideStatus = "present";
    slidePlatform = notesTradSlide.platform ?? "Canva";
    acceptedSlideUrl = notesTradSlide.url;
  } else if (notesHostedDeck) {
    slideStatus = "present";
    slidePlatform =
      notesHostedDeck.platform === "Canva Website" ? "Canva" : "Web Slide";
    acceptedSlideUrl = notesHostedDeck.url;
  } else if (demoCheck?.kind === "web_slide") {
    slideStatus = "present";
    slidePlatform = "Web Slide";
    acceptedSlideUrl = demoRaw;
  } else if (demoCheck?.kind === "slide") {
    slideStatus = "misplaced";
    slidePlatform = demoCheck.platform ?? "Canva";
    acceptedSlideUrl = demoRaw;
  } else if (repoCheck?.kind === "slide" || repoCheck?.kind === "web_slide") {
    slideStatus = "misplaced";
    slidePlatform =
      repoCheck.kind === "web_slide"
        ? "Web Slide"
        : (repoCheck.platform ?? "Canva");
    acceptedSlideUrl = repoRaw;
  } else if (notesUrls.length > 0) {
    slideStatus = "wrong_link";
  }

  // GitHub
  let repoStatus: SpckAuditSummary["repoStatus"] = "missing";
  if (repoCheck) {
    if (repoCheck.kind === "github_repo" || repoCheck.kind === "git_repo") {
      repoStatus = "valid";
    } else if (repoCheck.kind === "google_drive") {
      repoStatus = "wrong_drive";
    } else if (repoCheck.kind === "slide" || repoCheck.kind === "web_slide") {
      repoStatus = "wrong_slide";
    } else if (repoCheck.kind === "localhost") {
      repoStatus = "wrong_localhost";
    } else if (repoCheck.kind === "github_incomplete") {
      repoStatus = "wrong_incomplete";
    } else if (repoCheck.kind === "live_demo") {
      repoStatus = "wrong_demo";
    } else {
      repoStatus = "wrong_other";
    }
  }

  // Demo
  let demoStatus: SpckAuditSummary["demoStatus"] = "missing";
  if (demoCheck) {
    if (demoCheck.kind === "live_demo" || demoCheck.kind === "web_slide") {
      demoStatus = "valid";
    } else if (demoCheck.kind === "google_drive") {
      demoStatus = "wrong_drive";
    } else if (demoCheck.kind === "slide") {
      demoStatus = "wrong_slide";
    } else if (
      demoCheck.kind === "github_repo" ||
      demoCheck.kind === "git_repo" ||
      demoCheck.kind === "github_incomplete"
    ) {
      demoStatus = "wrong_repo";
    } else if (demoCheck.kind === "localhost") {
      demoStatus = "wrong_localhost";
    } else {
      demoStatus = "wrong_other";
    }
  }

  const badges: SpckAuditBadge[] = [];
  if (!hasProject) {
    badges.push({
      label: "⚠️ Chưa nhập SPCK",
      tone: "warn",
      title: "Học viên chưa khai báo thông tin sản phẩm cuối khóa trên hệ thống",
    });
  } else {
    if (!hasFeatures) {
      badges.push({
        label: "⚠️ Thiếu chức năng",
        tone: "warn",
        title: "Học viên đã nhập tên/mô tả nhưng để trống ô Các chức năng",
      });
    }

    if (slideStatus === "present") {
      const isWebSlide = slidePlatform === "Web Slide";
      badges.push({
        label: isWebSlide ? "🌐 Web Slide" : `🎞️ Slide ${slidePlatform ?? "Canva"}`,
        tone: "ok",
        title: isWebSlide
          ? "Học viên tự thiết kế trang web trình chiếu trực tuyến"
          : "Đã đính kèm đường dẫn slide thuyết trình",
      });
    } else if (slideStatus === "misplaced") {
      badges.push({
        label: "⚠️ Slide dán nhầm ô",
        tone: "warn",
        title: "Có link slide thuyết trình nhưng đang dán vào ô GitHub hoặc Demo",
      });
    } else if (slideStatus === "wrong_link") {
      badges.push({
        label: "⚠️ Link slide sai",
        tone: "warn",
        title: "Ô Link Canva không phải đường dẫn slide thuyết trình",
      });
    } else if (sessionNumber === undefined || sessionNumber >= 11) {
      badges.push({
        label: "⚠️ Thiếu slide",
        tone: "warn",
        title: "Chưa thấy đường dẫn slide thuyết trình (Canva / Google Slides)",
      });
    }

    if (repoStatus === "valid") {
      badges.push({ label: "💻 GitHub", tone: "ok" });
    }

    if (
      demoStatus === "valid" &&
      (!acceptedSlideUrl ||
        normalizeUrl(demoRaw) !== normalizeUrl(acceptedSlideUrl))
    ) {
      badges.push({
        label: `🌐 Demo${demoCheck?.platform ? ` (${demoCheck.platform})` : ""}`,
        tone: "ok",
      });
    }

    if (repoStatus === "wrong_drive" || demoStatus === "wrong_drive") {
      badges.push({
        label: "📁 Drive",
        tone: "muted",
        title: "Học viên đính kèm đường dẫn Google Drive",
      });
    }

    if (imageCount > 0) {
      badges.push({
        label: `🖼️ ${imageCount} ảnh`,
        tone: "muted",
      });
    }
  }

  return {
    hasProject,
    cleanName,
    hasFeatures,
    featureCount,
    imageCount,
    slideStatus,
    slidePlatform,
    repoStatus,
    demoStatus,
    duplicateRepoDemo,
    badges,
  };
}
