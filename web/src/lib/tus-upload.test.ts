import { describe, expect, it } from "vitest";

import {
  encodeTusMetadata,
  formatEta,
  formatTransferRate,
  resolveUploadUrl,
  resumableUploadEndpoint,
  tusUpload,
  TusUploadAbortedError,
  TusUploadError,
  type TusUploadOptions,
} from "./tus-upload";

const ENDPOINT = "https://proj.supabase.co/storage/v1/upload/resumable";

type ChunkSender = NonNullable<TusUploadOptions["sendChunk"]>;

/** In-memory TUS server: records created uploads and received bytes. */
function fakeServer(opts: { createStatus?: number; createBody?: string; failChunks?: number[] } = {}) {
  const state = {
    created: null as Record<string, string> | null,
    received: 0,
    chunkOffsets: [] as number[],
    heads: 0,
    attempts: 0,
  };
  const failChunks = new Set(opts.failChunks ?? []);

  const fetchImpl = (async (_url: RequestInfo | URL, init?: RequestInit) => {
    const headers = (init?.headers ?? {}) as Record<string, string>;
    if (init?.method === "POST") {
      state.created = headers;
      const status = opts.createStatus ?? 201;
      return new Response(opts.createBody ?? null, {
        status,
        headers: status === 201 ? { Location: "/storage/v1/upload/resumable/abc123" } : {},
      });
    }
    if (init?.method === "HEAD") {
      state.heads += 1;
      return new Response(null, { status: 200, headers: { "Upload-Offset": String(state.received) } });
    }
    throw new Error(`unexpected ${init?.method}`);
  }) as typeof fetch;

  const sendChunk: ChunkSender = async ({ headers, body, onChunkProgress }) => {
    state.attempts += 1;
    if (failChunks.has(state.attempts)) throw new TypeError("Network error");
    const offset = Number(headers["Upload-Offset"]);
    state.chunkOffsets.push(offset);
    onChunkProgress(body.size / 2);
    state.received = offset + body.size;
    onChunkProgress(body.size);
    return { status: 204, offset: state.received, body: "" };
  };

  return { state, fetchImpl, sendChunk };
}

function baseOptions(file: Blob, extra: Partial<TusUploadOptions>): TusUploadOptions {
  return {
    endpoint: ENDPOINT,
    accessToken: "jwt",
    apiKey: "anon",
    bucket: "assignment-specs",
    objectName: "course/1-att-data.csv",
    file,
    contentType: "text/csv",
    chunkSize: 10,
    ...extra,
  };
}

describe("tus-upload helpers", () => {
  it("should encode metadata as base64 values, including Vietnamese text", () => {
    const encoded = encodeTusMetadata({ bucketName: "assignment-specs", objectName: "đề.csv" });
    const [first, second] = encoded.split(",");
    expect(first).toBe(`bucketName ${btoa("assignment-specs")}`);
    const value = second.split(" ")[1];
    const bytes = Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
    expect(new TextDecoder().decode(bytes)).toBe("đề.csv");
  });

  it("should build the resumable endpoint and resolve relative upload URLs", () => {
    expect(resumableUploadEndpoint("https://proj.supabase.co/")).toBe(ENDPOINT);
    expect(resolveUploadUrl(ENDPOINT, "/storage/v1/upload/resumable/x")).toBe(
      "https://proj.supabase.co/storage/v1/upload/resumable/x"
    );
    expect(resolveUploadUrl(ENDPOINT, "https://other.host/u/1")).toBe("https://other.host/u/1");
  });

  it("should format rates and remaining time in Vietnamese", () => {
    expect(formatTransferRate(85 * 1024)).toBe("85 KB/s");
    expect(formatTransferRate(1.5 * 1024 * 1024)).toBe("1.5 MB/s");
    expect(formatEta(30)).toBe("~30 giây");
    expect(formatEta(18 * 60)).toBe("~18 phút");
    expect(formatEta(65 * 60)).toBe("~1 giờ 5 phút");
    expect(formatEta(Number.POSITIVE_INFINITY)).toBe("");
  });
});

describe("tusUpload", () => {
  it("should create the upload then send the file in fixed-size chunks with progress", async () => {
    const server = fakeServer();
    const progress: number[] = [];
    const file = new Blob(["x".repeat(25)]);

    await tusUpload(
      baseOptions(file, {
        fetchImpl: server.fetchImpl,
        sendChunk: server.sendChunk,
        onProgress: (sent) => progress.push(sent),
      })
    );

    expect(server.state.created?.["Upload-Length"]).toBe("25");
    expect(server.state.created?.Authorization).toBe("Bearer jwt");
    expect(server.state.created?.["x-upsert"]).toBe("false");
    expect(server.state.chunkOffsets).toEqual([0, 10, 20]);
    expect(server.state.received).toBe(25);
    expect(progress[0]).toBe(0);
    expect(progress.at(-1)).toBe(25);
    // Intra-chunk progress is reported, and never goes backwards.
    expect(progress).toContain(5);
    expect([...progress].sort((a, b) => a - b)).toEqual(progress);
  });

  it("should fetch a fresh access token for every request when given a function", async () => {
    const server = fakeServer();
    const tokens: string[] = [];
    let n = 0;
    const seen: string[] = [];
    const sendChunk: ChunkSender = async (args) => {
      seen.push(args.headers.Authorization);
      return server.sendChunk(args);
    };
    await tusUpload(
      baseOptions(new Blob(["x".repeat(25)]), {
        fetchImpl: server.fetchImpl,
        sendChunk,
        accessToken: async () => {
          n += 1;
          tokens.push(`t${n}`);
          return `t${n}`;
        },
      })
    );
    expect(server.state.created?.Authorization).toBe("Bearer t1");
    expect(seen).toEqual(["Bearer t2", "Bearer t3", "Bearer t4"]);
  });

  it("should fail fast with the server status when the file is over the project limit", async () => {
    const server = fakeServer({
      createStatus: 413,
      createBody: JSON.stringify({ message: "The object exceeded the maximum allowed size" }),
    });
    const err = await tusUpload(
      baseOptions(new Blob(["x".repeat(25)]), { fetchImpl: server.fetchImpl, sendChunk: server.sendChunk })
    ).catch((e: unknown) => e);

    expect(err).toBeInstanceOf(TusUploadError);
    expect((err as TusUploadError).status).toBe(413);
    expect((err as TusUploadError).message).toContain("maximum allowed size");
    expect(server.state.attempts).toBe(0);
  });

  it("should resume from the server offset after a dropped chunk", async () => {
    const server = fakeServer({ failChunks: [2] });
    await tusUpload(
      baseOptions(new Blob(["x".repeat(25)]), { fetchImpl: server.fetchImpl, sendChunk: server.sendChunk })
    );
    expect(server.state.heads).toBe(1);
    expect(server.state.chunkOffsets).toEqual([0, 10, 20]);
    expect(server.state.received).toBe(25);
  });

  it("should give up after repeated network failures", async () => {
    const server = fakeServer({ failChunks: [1, 2, 3, 4] });
    const err = await tusUpload(
      baseOptions(new Blob(["x".repeat(25)]), { fetchImpl: server.fetchImpl, sendChunk: server.sendChunk })
    ).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(TusUploadError);
    expect((err as Error).message).toContain("Network error");
  });

  it("should stop without sending chunks once aborted", async () => {
    const server = fakeServer();
    const controller = new AbortController();
    controller.abort();
    const err = await tusUpload(
      baseOptions(new Blob(["x".repeat(25)]), {
        fetchImpl: server.fetchImpl,
        sendChunk: server.sendChunk,
        signal: controller.signal,
      })
    ).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(TusUploadAbortedError);
    expect(server.state.created).toBeNull();
  });
});
