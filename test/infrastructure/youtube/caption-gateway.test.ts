import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { ReadStream } from "node:fs";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SubtitleFile } from "../../../src/domain/caption/entities/subtitle-file.ts";
import { CaptionGateway } from "../../../src/infrastructure/youtube/caption-gateway.ts";
import { CaptionMapper } from "../../../src/infrastructure/youtube/caption-mapper.ts";

// biome-ignore lint/suspicious/noExplicitAny: test helper for mock call arg extraction
function firstCallArg(fn: { mock: { calls: unknown[][] } }): any {
  return (fn.mock.calls[0] as unknown[])[0];
}

describe("CaptionGateway", () => {
  const testDir = join(tmpdir(), `youtube-batch-cap-test-${Date.now()}`);
  const subPath = join(testDir, "lecture-01.en.srt");

  beforeEach(() => {
    mkdirSync(testDir, { recursive: true });
    writeFileSync(subPath, "1\n00:00:00,000 --> 00:00:01,000\nHello\n");
  });

  afterEach(() => {
    rmSync(testDir, { recursive: true, force: true });
  });

  it("calls youtube.captions.insert with mapped params and a file stream", async () => {
    const insertFn = mock(() =>
      Promise.resolve({
        data: {
          id: "cap789",
          snippet: { videoId: "vid123", language: "en", name: "en" },
        },
      }),
    );

    const fakeYoutube = { captions: { insert: insertFn } };
    const mapper = new CaptionMapper();
    const gateway = new CaptionGateway(fakeYoutube as never, mapper);
    const subtitle = new SubtitleFile(subPath);

    const result = await gateway.uploadCaption("vid123", subtitle);

    expect(insertFn).toHaveBeenCalledTimes(1);
    const args = firstCallArg(insertFn);
    expect(args.requestBody.snippet.videoId).toBe("vid123");
    expect(args.requestBody.snippet.language).toBe("en");
    expect(args.media.body).toBeInstanceOf(ReadStream);

    expect(result.captionId).toBe("cap789");
    expect(result.videoId).toBe("vid123");
    expect(result.language).toBe("en");
  });
});
