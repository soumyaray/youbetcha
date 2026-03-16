import { describe, expect, it } from "bun:test";
import { VideoFile } from "../../../src/domain/video/entities/video-file.ts";
import { VideoMapper } from "../../../src/infrastructure/youtube/video-mapper.ts";

describe("VideoMapper", () => {
  const mapper = new VideoMapper();

  it("maps a VideoFile to YouTube API upload params", () => {
    const video = new VideoFile("/videos/CSDS2026-01.mp4");
    const params = mapper.toUploadParams(video);

    expect(params.resource.snippet.title).toBe("CSDS2026-01");
    expect(params.resource.snippet.description).toBe("");
    expect(params.resource.status.privacyStatus).toBe("private");
    expect(params.media.body).toBe("/videos/CSDS2026-01.mp4");
  });

  it("applies metadata overrides", () => {
    const video = new VideoFile("/videos/lecture-03.mp4");
    const params = mapper.toUploadParams(video, {
      title: "Lecture 3: Intro to DDD",
      description: "Domain-Driven Design basics",
      privacyStatus: "unlisted",
      tags: ["ddd", "architecture"],
    });

    expect(params.resource.snippet.title).toBe("Lecture 3: Intro to DDD");
    expect(params.resource.snippet.description).toBe(
      "Domain-Driven Design basics",
    );
    expect(params.resource.status.privacyStatus).toBe("unlisted");
    expect(params.resource.snippet.tags).toEqual(["ddd", "architecture"]);
  });

  it("maps a YouTube API response to a domain upload result", () => {
    const apiResponse = {
      id: "dQw4w9WgXcQ",
      snippet: { title: "CSDS2026-01" },
      status: { uploadStatus: "uploaded", privacyStatus: "private" },
    };

    const result = mapper.fromUploadResponse(apiResponse);

    expect(result.videoId).toBe("dQw4w9WgXcQ");
    expect(result.title).toBe("CSDS2026-01");
    expect(result.status).toBe("uploaded");
  });
});
