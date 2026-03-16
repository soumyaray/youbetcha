import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { ReadStream } from "node:fs";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { VideoGateway } from "../../../src/infrastructure/youtube/video-gateway.ts";

// biome-ignore lint/suspicious/noExplicitAny: test helper for mock call arg extraction
function callArg(fn: { mock: { calls: unknown[][] } }, index = 0): any {
  return (fn.mock.calls[0] as unknown[])[index];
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
    const params = callArg(insertFn, 0);
    expect(params.requestBody.snippet.title).toBe("lecture-01");
    expect(params.media.body).toBeInstanceOf(ReadStream);
    expect(params.onUploadProgress).toBeUndefined();
    expect(result.id).toBe("abc123");
  });

  it("passes onUploadProgress in options (second arg) to the youtube API", async () => {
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

    const params = callArg(insertFn, 0);
    expect(params.onUploadProgress).toBeUndefined();

    const options = callArg(insertFn, 1);
    expect(options.onUploadProgress).toBe(progressFn);
  });

  it("passes empty options when no progress callback provided", async () => {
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

    const options = callArg(insertFn, 1);
    expect(options).toEqual({});
  });
});
