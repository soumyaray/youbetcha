import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { ReadStream } from "node:fs";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { VideoFile } from "../../../src/domain/video/entities/video-file.ts";
import { VideoGateway } from "../../../src/infrastructure/youtube/video-gateway.ts";
import { VideoMapper } from "../../../src/infrastructure/youtube/video-mapper.ts";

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

  it("calls youtube.videos.insert with mapped params and a file stream", async () => {
    const insertFn = mock(() =>
      Promise.resolve({
        data: {
          id: "abc123",
          snippet: { title: "lecture-01" },
          status: { uploadStatus: "uploaded", privacyStatus: "private" },
        },
      }),
    );

    const fakeYoutube = { videos: { insert: insertFn } };
    const mapper = new VideoMapper();
    const gateway = new VideoGateway(fakeYoutube as never, mapper);
    const video = new VideoFile(videoPath);

    const result = await gateway.uploadVideo(video);

    expect(insertFn).toHaveBeenCalledTimes(1);
    const args = firstCallArg(insertFn);
    expect(args.requestBody.snippet.title).toBe("lecture-01");
    expect(args.requestBody.status.privacyStatus).toBe("private");
    expect(args.media.body).toBeInstanceOf(ReadStream);

    expect(result.videoId).toBe("abc123");
    expect(result.title).toBe("lecture-01");
    expect(result.status).toBe("uploaded");
  });

  it("passes metadata overrides through to the mapper", async () => {
    const insertFn = mock(() =>
      Promise.resolve({
        data: {
          id: "xyz789",
          snippet: { title: "Custom Title" },
          status: { uploadStatus: "uploaded", privacyStatus: "unlisted" },
        },
      }),
    );

    const fakeYoutube = { videos: { insert: insertFn } };
    const mapper = new VideoMapper();
    const gateway = new VideoGateway(fakeYoutube as never, mapper);
    const video = new VideoFile(videoPath);

    const result = await gateway.uploadVideo(video, {
      title: "Custom Title",
      privacyStatus: "unlisted",
    });

    const args = firstCallArg(insertFn);
    expect(args.requestBody.snippet.title).toBe("Custom Title");
    expect(args.requestBody.status.privacyStatus).toBe("unlisted");
    expect(result.videoId).toBe("xyz789");
  });
});
