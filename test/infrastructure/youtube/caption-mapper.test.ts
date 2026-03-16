import { describe, expect, it } from "bun:test";
import { SubtitleFile } from "../../../src/domain/caption/entities/subtitle-file.ts";
import { CaptionMapper } from "../../../src/infrastructure/youtube/caption-mapper.ts";

describe("CaptionMapper", () => {
  const mapper = new CaptionMapper();

  it("maps a SubtitleFile to YouTube captions.insert params", () => {
    const sub = new SubtitleFile("/videos/lecture-01.en.srt");
    const params = mapper.toInsertParams("vid123", sub);

    expect(params.resource.snippet.videoId).toBe("vid123");
    expect(params.resource.snippet.language).toBe("en");
    expect(params.resource.snippet.name).toBe("en");
    expect(params.media.body).toBe("/videos/lecture-01.en.srt");
  });

  it("maps a YouTube API response to a domain caption result", () => {
    const apiResponse = {
      id: "cap456",
      snippet: { videoId: "vid123", language: "en", name: "en" },
    };

    const result = mapper.fromInsertResponse(apiResponse);

    expect(result.captionId).toBe("cap456");
    expect(result.videoId).toBe("vid123");
    expect(result.language).toBe("en");
  });
});
