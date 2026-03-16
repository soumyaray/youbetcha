import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { ReadStream } from "node:fs";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CaptionGateway } from "../../../src/infrastructure/youtube/caption-gateway.ts";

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

  it("calls youtube.captions.insert with raw params and a file stream", async () => {
    const insertFn = mock(() =>
      Promise.resolve({
        data: { id: "cap789", snippet: { videoId: "vid123", language: "en" } },
      }),
    );

    const gateway = new CaptionGateway({
      captions: { insert: insertFn },
    } as never);

    const result = await gateway.insert({
      part: ["snippet"],
      requestBody: { snippet: { videoId: "vid123", language: "en" } },
      mediaPath: subPath,
    });

    expect(insertFn).toHaveBeenCalledTimes(1);
    const args = firstCallArg(insertFn);
    expect(args.requestBody.snippet.videoId).toBe("vid123");
    expect(args.media.body).toBeInstanceOf(ReadStream);
    expect(result.id).toBe("cap789");
  });
});
