import { describe, expect, it } from "bun:test";
import { VideoFile } from "../../../../src/domain/video/entities/video-file.ts";

describe("VideoFile", () => {
  it("extracts the stem (filename without extension) from the path", () => {
    const video = new VideoFile("/path/to/lecture-01.mp4");
    expect(video.stem).toBe("lecture-01");
  });

  it("treats two VideoFiles with the same path as equal", () => {
    const a = new VideoFile("/path/to/lecture-01.mp4");
    const b = new VideoFile("/path/to/lecture-01.mp4");
    expect(a.equals(b)).toBe(true);
  });

  it("treats two VideoFiles with different paths as not equal", () => {
    const a = new VideoFile("/path/to/lecture-01.mp4");
    const b = new VideoFile("/path/to/lecture-02.mp4");
    expect(a.equals(b)).toBe(false);
  });
});
