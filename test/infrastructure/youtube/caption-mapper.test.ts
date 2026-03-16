import { describe, expect, it, mock } from "bun:test";
import { SubtitleFile } from "../../../src/domain/caption/entities/subtitle-file.ts";
import { CaptionMapper } from "../../../src/infrastructure/youtube/caption-mapper.ts";

// biome-ignore lint/suspicious/noExplicitAny: test helper for mock call arg extraction
function firstCallArg(fn: { mock: { calls: unknown[][] } }): any {
  return (fn.mock.calls[0] as unknown[])[0];
}

describe("CaptionMapper", () => {
  it("uploads a caption for a video", async () => {
    const insertFn = mock(() =>
      Promise.resolve({
        id: "cap456",
        snippet: { videoId: "vid123", language: "en", name: "en" },
      }),
    );
    const fakeGateway = { insert: insertFn };
    const mapper = new CaptionMapper(fakeGateway as never);

    const result = await mapper.upload(
      "vid123",
      new SubtitleFile("/videos/lecture-01.en.srt"),
    );

    const params = firstCallArg(insertFn);
    expect(params.requestBody.snippet.videoId).toBe("vid123");
    expect(params.requestBody.snippet.language).toBe("en");
    expect(params.mediaPath).toBe("/videos/lecture-01.en.srt");

    expect(result.captionId).toBe("cap456");
    expect(result.videoId).toBe("vid123");
    expect(result.language).toBe("en");
  });
});
