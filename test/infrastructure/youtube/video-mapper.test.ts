import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { VideoFile } from "../../../src/domain/video/entities/video-file.ts";
import { VideoMapper } from "../../../src/infrastructure/youtube/video-mapper.ts";

// biome-ignore lint/suspicious/noExplicitAny: test helper for mock call arg extraction
function firstCallArg(fn: { mock: { calls: unknown[][] } }): any {
  return (fn.mock.calls[0] as unknown[])[0];
}

describe("VideoMapper", () => {
  const testDir = join(tmpdir(), `youtube-batch-mapper-test-${Date.now()}`);
  const videoPath = join(testDir, "progress-test.mp4");
  const videoContent = "x".repeat(1000); // 1000 bytes

  beforeEach(() => {
    mkdirSync(testDir, { recursive: true });
    writeFileSync(videoPath, videoContent);
  });

  afterEach(() => {
    rmSync(testDir, { recursive: true, force: true });
  });

  it("uploads a video with default metadata derived from filename", async () => {
    const insertFn = mock(() =>
      Promise.resolve({
        id: "dQw4w9WgXcQ",
        snippet: { title: "CSDS2026-01" },
        status: { uploadStatus: "uploaded", privacyStatus: "private" },
      }),
    );
    const fakeGateway = { insert: insertFn };
    const mapper = new VideoMapper(fakeGateway as never);

    const result = await mapper.upload(
      new VideoFile("/videos/CSDS2026-01.mp4"),
    );

    const params = firstCallArg(insertFn);
    expect(params.requestBody.snippet.title).toBe("CSDS2026-01");
    expect(params.requestBody.snippet.description).toBe("");
    expect(params.requestBody.status.privacyStatus).toBe("private");
    expect(params.mediaPath).toBe("/videos/CSDS2026-01.mp4");

    expect(result.videoId).toBe("dQw4w9WgXcQ");
    expect(result.title).toBe("CSDS2026-01");
    expect(result.status).toBe("uploaded");
  });

  it("applies metadata overrides", async () => {
    const insertFn = mock(() =>
      Promise.resolve({
        id: "xyz789",
        snippet: { title: "Lecture 3: Intro to DDD" },
        status: { uploadStatus: "uploaded", privacyStatus: "unlisted" },
      }),
    );
    const fakeGateway = { insert: insertFn };
    const mapper = new VideoMapper(fakeGateway as never);

    await mapper.upload(new VideoFile("/videos/lecture-03.mp4"), {
      title: "Lecture 3: Intro to DDD",
      description: "Domain-Driven Design basics",
      privacyStatus: "unlisted",
      tags: ["ddd", "architecture"],
    });

    const params = firstCallArg(insertFn);
    expect(params.requestBody.snippet.title).toBe("Lecture 3: Intro to DDD");
    expect(params.requestBody.snippet.description).toBe(
      "Domain-Driven Design basics",
    );
    expect(params.requestBody.status.privacyStatus).toBe("unlisted");
    expect(params.requestBody.snippet.tags).toEqual(["ddd", "architecture"]);
  });

  it("passes progress callback that computes percentage from file size", async () => {
    const progressEvents: number[] = [];
    let capturedOnUploadProgress:
      | ((event: { bytesRead: number }) => void)
      | undefined;

    const insertFn = mock((params: Record<string, unknown>) => {
      capturedOnUploadProgress =
        params.onUploadProgress as typeof capturedOnUploadProgress;
      return Promise.resolve({
        id: "vid1",
        snippet: { title: "progress-test" },
        status: { uploadStatus: "uploaded" },
      });
    });

    const fakeGateway = { insert: insertFn };
    const mapper = new VideoMapper(fakeGateway as never);

    await mapper.upload(
      new VideoFile(videoPath),
      undefined,
      (percent: number) => progressEvents.push(percent),
    );

    expect(capturedOnUploadProgress).toBeDefined();

    // Simulate progress events from the API (file is 1000 bytes)
    capturedOnUploadProgress?.({ bytesRead: 250 });
    capturedOnUploadProgress?.({ bytesRead: 500 });
    capturedOnUploadProgress?.({ bytesRead: 1000 });

    expect(progressEvents).toEqual([25, 50, 100]);
  });

  it("does not pass onUploadProgress when no progress callback given", async () => {
    const insertFn = mock(() =>
      Promise.resolve({
        id: "vid1",
        snippet: { title: "test" },
        status: { uploadStatus: "uploaded" },
      }),
    );

    const fakeGateway = { insert: insertFn };
    const mapper = new VideoMapper(fakeGateway as never);

    await mapper.upload(new VideoFile("/videos/test.mp4"));

    const params = firstCallArg(insertFn);
    expect(params.onUploadProgress).toBeUndefined();
  });
});
