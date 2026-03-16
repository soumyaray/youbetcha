import { describe, expect, it } from "bun:test";
import { SubtitleFile } from "../../../../src/domain/caption/entities/subtitle-file.ts";

describe("SubtitleFile", () => {
  it("extracts the language code from the filename", () => {
    const sub = new SubtitleFile("/path/to/lecture-01.en.srt");
    expect(sub.languageCode).toBe("en");
  });

  it("extracts the video stem it belongs to", () => {
    const sub = new SubtitleFile("/path/to/lecture-01.en.srt");
    expect(sub.videoStem).toBe("lecture-01");
  });

  it("handles compound language codes like pt-BR", () => {
    const sub = new SubtitleFile("/videos/talk.pt-BR.vtt");
    expect(sub.languageCode).toBe("pt-BR");
    expect(sub.videoStem).toBe("talk");
  });

  it("exposes the subtitle format extension", () => {
    expect(new SubtitleFile("/a/b.en.srt").format).toBe("srt");
    expect(new SubtitleFile("/a/b.ja.vtt").format).toBe("vtt");
    expect(new SubtitleFile("/a/b.fr.sbv").format).toBe("sbv");
    expect(new SubtitleFile("/a/b.de.sub").format).toBe("sub");
  });

  it("treats two SubtitleFiles with the same path as equal", () => {
    const a = new SubtitleFile("/path/to/lecture-01.en.srt");
    const b = new SubtitleFile("/path/to/lecture-01.en.srt");
    expect(a.equals(b)).toBe(true);
  });

  it("treats SubtitleFiles with different paths as not equal", () => {
    const a = new SubtitleFile("/path/to/lecture-01.en.srt");
    const b = new SubtitleFile("/path/to/lecture-01.ja.srt");
    expect(a.equals(b)).toBe(false);
  });
});
