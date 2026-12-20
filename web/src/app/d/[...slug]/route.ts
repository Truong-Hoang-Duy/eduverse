import { NextResponse, type NextRequest } from "next/server";

import { resolveShortSpecRequest } from "@/lib/checkpoint-data";

function buildContentDisposition(
  disposition: "inline" | "attachment",
  rawFileName: string
): string {
  const asciiFallback =
    rawFileName
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .replace(/[^a-zA-Z0-9._ -]+/g, "_")
      .trim() || "de-bai";

  const encodedUtf8 = encodeURIComponent(rawFileName)
    .replace(/['()]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)
    .replace(/\*/g, "%2A");

  return `${disposition}; filename="${asciiFallback}"; filename*=UTF-8''${encodedUtf8}`;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string[] }> }
) {
  const { slug } = await params;
  const searchParams = request.nextUrl.searchParams;
  const forceDownload =
    searchParams.get("download") === "1" || searchParams.get("dl") === "1";
  const viewWeb = searchParams.get("view") === "web";

  const resolved = await resolveShortSpecRequest(slug, {
    forceDownload,
    viewWeb,
  });

  if (resolved.kind === "not_found") {
    return new NextResponse(
      "Không tìm thấy đề bài hoặc đường dẫn không hợp lệ.",
      {
        status: 404,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "X-Robots-Tag": "noindex, nofollow",
        },
      }
    );
  }

  if (resolved.kind === "encrypted") {
    return new NextResponse(
      `Tệp "${resolved.fileName}" đang bị phần mềm bảo mật mã hóa nên không đọc được nội dung.`,
      {
        status: 422,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "X-Robots-Tag": "noindex, nofollow",
        },
      }
    );
  }

  if (resolved.kind === "redirect") {
    const target = resolved.targetPathOrUrl.startsWith("http")
      ? resolved.targetPathOrUrl
      : new URL(resolved.targetPathOrUrl, request.url).toString();
    return NextResponse.redirect(target, { status: 307 });
  }

  const cacheControl = resolved.isPublicCheckpoint
    ? "public, max-age=60, s-maxage=120, stale-while-revalidate=300"
    : "private, max-age=60";

  return new NextResponse(Buffer.from(resolved.bytes), {
    status: 200,
    headers: {
      "Content-Type": resolved.contentType,
      "Content-Disposition": buildContentDisposition(
        resolved.disposition,
        resolved.fileName
      ),
      "Cache-Control": cacheControl,
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
