import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { VideoGateway } from "../../../src/infrastructure/youtube/video-gateway.ts";

describe("VideoGateway (resumable upload)", () => {
  const testDir = join(tmpdir(), `youtube-batch-gw-test-${Date.now()}`);
  const videoPath = join(testDir, "lecture-01.mp4");
  const videoContent = "x".repeat(1024);

  beforeEach(() => {
    mkdirSync(testDir, { recursive: true });
    writeFileSync(videoPath, videoContent);
  });

  afterEach(() => {
    rmSync(testDir, { recursive: true, force: true });
  });

  it("initiates a resumable session then uploads chunks", async () => {
    const fetchCalls: Array<{ url: string; method: string }> = [];

    const mockFetch = mock(async (url: string, init: RequestInit) => {
      fetchCalls.push({ url, method: init.method ?? "GET" });

      // Session initiation
      if (init.method === "POST") {
        return new Response(null, {
          status: 200,
          headers: { Location: "https://upload.example.com/session123" },
        });
      }

      // Chunk upload — final chunk returns video data
      return new Response(
        JSON.stringify({
          id: "abc123",
          snippet: { title: "lecture-01" },
          status: { uploadStatus: "uploaded" },
        }),
        { status: 200 },
      );
    });

    const gateway = new VideoGateway(
      () => Promise.resolve("fake-token"),
      mockFetch as unknown as typeof fetch,
    );

    const result = await gateway.insert({
      part: ["snippet", "status"],
      requestBody: { snippet: { title: "lecture-01" } },
      mediaPath: videoPath,
    });

    expect(result.id).toBe("abc123");
    expect(fetchCalls[0]?.method).toBe("POST");
    expect(fetchCalls[0]?.url).toContain("uploadType=resumable");
    expect(fetchCalls.length).toBeGreaterThanOrEqual(2);
  });

  it("reports progress based on server-confirmed bytes", async () => {
    const progressEvents: number[] = [];
    let chunkCount = 0;

    const mockFetch = mock(async (url: string, init: RequestInit) => {
      if (init.method === "POST") {
        return new Response(null, {
          status: 200,
          headers: { Location: "https://upload.example.com/session456" },
        });
      }

      chunkCount++;
      // Simulate intermediate chunk (308) then final (200)
      if (chunkCount === 1) {
        return new Response(null, {
          status: 308,
          headers: { Range: "bytes=0-511" },
        });
      }
      return new Response(
        JSON.stringify({
          id: "vid1",
          snippet: { title: "lecture-01" },
          status: { uploadStatus: "uploaded" },
        }),
        { status: 200 },
      );
    });

    const gateway = new VideoGateway(
      () => Promise.resolve("fake-token"),
      mockFetch as unknown as typeof fetch,
    );

    await gateway.insert({
      part: ["snippet", "status"],
      requestBody: { snippet: { title: "lecture-01" } },
      mediaPath: videoPath,
      onUploadProgress: (event) => progressEvents.push(event.bytesRead),
    });

    // First chunk: server confirmed 512 bytes
    expect(progressEvents[0]).toBe(512);
    // Final: full file size
    expect(progressEvents[progressEvents.length - 1]).toBe(videoContent.length);
  });

  it("uploads without progress callback", async () => {
    const mockFetch = mock(async (_url: string, init: RequestInit) => {
      if (init.method === "POST") {
        return new Response(null, {
          status: 200,
          headers: { Location: "https://upload.example.com/session789" },
        });
      }
      return new Response(
        JSON.stringify({
          id: "vid1",
          snippet: { title: "test" },
          status: { uploadStatus: "uploaded" },
        }),
        { status: 200 },
      );
    });

    const gateway = new VideoGateway(
      () => Promise.resolve("fake-token"),
      mockFetch as unknown as typeof fetch,
    );

    const result = await gateway.insert({
      part: ["snippet", "status"],
      requestBody: { snippet: { title: "test" } },
      mediaPath: videoPath,
    });

    expect(result.id).toBe("vid1");
  });
});
