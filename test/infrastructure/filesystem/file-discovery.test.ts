import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SubtitleFile } from "../../../src/domain/caption/entities/subtitle-file.ts";
import { VideoFile } from "../../../src/domain/video/entities/video-file.ts";
import { FileDiscovery } from "../../../src/infrastructure/filesystem/file-discovery.ts";

describe("FileDiscovery", () => {
  const testDir = join(tmpdir(), `youtube-batch-test-${Date.now()}`);

  beforeEach(() => {
    mkdirSync(testDir, { recursive: true });
  });

  afterEach(() => {
    rmSync(testDir, { recursive: true, force: true });
  });

  it("finds video files matching a glob pattern", async () => {
    writeFileSync(join(testDir, "CSDS2026-01.mp4"), "");
    writeFileSync(join(testDir, "CSDS2026-02.mp4"), "");
    writeFileSync(join(testDir, "unrelated.txt"), "");

    const discovery = new FileDiscovery();
    const videos = await discovery.findVideos(join(testDir, "CSDS2026-*.mp4"));

    expect(videos).toHaveLength(2);
    expect(videos[0]).toBeInstanceOf(VideoFile);
    expect(videos.map((v) => v.stem).sort()).toEqual([
      "CSDS2026-01",
      "CSDS2026-02",
    ]);
  });

  it("finds subtitle files matching a video by stem convention", async () => {
    writeFileSync(join(testDir, "lecture-01.mp4"), "");
    writeFileSync(join(testDir, "lecture-01.en.srt"), "");
    writeFileSync(join(testDir, "lecture-01.ja.vtt"), "");
    writeFileSync(join(testDir, "lecture-02.en.srt"), "");

    const discovery = new FileDiscovery();
    const video = new VideoFile(join(testDir, "lecture-01.mp4"));
    const subs = await discovery.findSubtitles(video);

    expect(subs).toHaveLength(2);
    expect(subs[0]).toBeInstanceOf(SubtitleFile);
    expect(subs.map((s) => s.languageCode).sort()).toEqual(["en", "ja"]);
  });

  it("finds videos from multiple patterns (shell-expanded paths)", async () => {
    writeFileSync(join(testDir, "lecture-01.mp4"), "");
    writeFileSync(join(testDir, "lecture-02.mp4"), "");

    const discovery = new FileDiscovery();
    const videos = await discovery.findVideos([
      join(testDir, "lecture-01.mp4"),
      join(testDir, "lecture-02.mp4"),
    ]);

    expect(videos).toHaveLength(2);
    expect(videos.map((v) => v.stem).sort()).toEqual([
      "lecture-01",
      "lecture-02",
    ]);
  });

  it("deduplicates when glob and literal paths overlap", async () => {
    writeFileSync(join(testDir, "lecture-01.mp4"), "");

    const discovery = new FileDiscovery();
    const videos = await discovery.findVideos([
      join(testDir, "lecture-*.mp4"),
      join(testDir, "lecture-01.mp4"),
    ]);

    expect(videos).toHaveLength(1);
  });

  it("returns empty array when no subtitles exist for a video", async () => {
    writeFileSync(join(testDir, "lecture-01.mp4"), "");

    const discovery = new FileDiscovery();
    const video = new VideoFile(join(testDir, "lecture-01.mp4"));
    const subs = await discovery.findSubtitles(video);

    expect(subs).toEqual([]);
  });
});
