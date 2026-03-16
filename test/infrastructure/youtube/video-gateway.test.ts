import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { ReadStream } from "node:fs";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { VideoGateway } from "../../../src/infrastructure/youtube/video-gateway.ts";

// biome-ignore lint/suspicious/noExplicitAny: test helper for mock call arg extraction
function firstCallArg(fn: { mock: { calls: unknown[][] } }): any {
  return (fn.mock.calls[0] as unknown[])[0];
}

describe("VideoGateway", () => {
  const testDir = join(tmpdir(), `youtube-batch-gw-test-${Date.now()}`);
  const videoPath = join(testDir, "lecture-01.mp4");

  beforeEach(() => {
    mkdirSync(testDir, { recursive: true });
    writeFileSync(videoPath, "fake-video-data");
  });

  afterEach(() => {
    rmSync(testDir, { recursive: true, force: true });
  });

  it("calls youtube.videos.insert with raw params and a file stream", async () => {
    const insertFn = mock(() =>
      Promise.resolve({
        data: { id: "abc123", snippet: { title: "lecture-01" } },
      }),
    );

    const gateway = new VideoGateway({ videos: { insert: insertFn } } as never);

    const result = await gateway.insert({
      part: ["snippet", "status"],
      requestBody: { snippet: { title: "lecture-01" } },
      mediaPath: videoPath,
    });

    expect(insertFn).toHaveBeenCalledTimes(1);
    const args = firstCallArg(insertFn);
    expect(args.requestBody.snippet.title).toBe("lecture-01");
    expect(args.media.body).toBeInstanceOf(ReadStream);
    expect(result.id).toBe("abc123");
  });

  it("passes onUploadProgress callback to the youtube API", async () => {
    const insertFn = mock(() =>
      Promise.resolve({
        data: { id: "abc123", snippet: { title: "lecture-01" } },
      }),
    );

    const gateway = new VideoGateway({ videos: { insert: insertFn } } as never);
    const progressFn = mock(() => {});

    await gateway.insert({
      part: ["snippet", "status"],
      requestBody: { snippet: { title: "lecture-01" } },
      mediaPath: videoPath,
      onUploadProgress: progressFn,
    });

    const args = firstCallArg(insertFn);
    expect(args.onUploadProgress).toBe(progressFn);
  });

  it("omits onUploadProgress when not provided", async () => {
    const insertFn = mock(() =>
      Promise.resolve({
        data: { id: "abc123", snippet: { title: "lecture-01" } },
      }),
    );

    const gateway = new VideoGateway({ videos: { insert: insertFn } } as never);

    await gateway.insert({
      part: ["snippet", "status"],
      requestBody: { snippet: { title: "lecture-01" } },
      mediaPath: videoPath,
    });

    const args = firstCallArg(insertFn);
    expect(args.onUploadProgress).toBeUndefined();
  });
});
