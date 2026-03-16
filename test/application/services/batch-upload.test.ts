import { describe, expect, it, mock } from "bun:test";
import { BatchUploadService } from "../../../src/application/services/batch-upload.ts";
import { SubtitleFile } from "../../../src/domain/caption/entities/subtitle-file.ts";
import { Playlist } from "../../../src/domain/playlist/entities/playlist.ts";
import { VideoFile } from "../../../src/domain/video/entities/video-file.ts";

describe("BatchUploadService", () => {
  it("uploads videos found by glob and attaches discovered subtitles", async () => {
    const video1 = new VideoFile("/v/lecture-01.mp4");
    const video2 = new VideoFile("/v/lecture-02.mp4");
    const sub1en = new SubtitleFile("/v/lecture-01.en.srt");
    const sub1ja = new SubtitleFile("/v/lecture-01.ja.vtt");

    const findVideos = mock(() => Promise.resolve([video1, video2]));
    const findSubtitles = mock((video: VideoFile) => {
      if (video.stem === "lecture-01") return Promise.resolve([sub1en, sub1ja]);
      return Promise.resolve([]);
    });
    const uploadVideo = mock((_video: VideoFile) =>
      Promise.resolve({
        videoId: `id-${_video.stem}`,
        title: _video.stem,
        status: "uploaded",
      }),
    );
    const uploadCaption = mock(() =>
      Promise.resolve({
        captionId: "cap1",
        videoId: "vid1",
        language: "en",
      }),
    );

    const service = new BatchUploadService({
      findVideos,
      findSubtitles,
      uploadVideo,
      uploadCaption,
    });

    const results = await service.execute("/v/lecture-*.mp4");

    expect(findVideos).toHaveBeenCalledWith("/v/lecture-*.mp4");
    expect(uploadVideo).toHaveBeenCalledTimes(2);
    expect(uploadCaption).toHaveBeenCalledTimes(2);
    expect(results).toHaveLength(2);
    expect(results[0]?.videoId).toBe("id-lecture-01");
    expect(results[0]?.captions).toHaveLength(2);
    expect(results[1]?.videoId).toBe("id-lecture-02");
    expect(results[1]?.captions).toHaveLength(0);
  });

  it("returns empty results when no videos match the glob", async () => {
    const service = new BatchUploadService({
      findVideos: mock(() => Promise.resolve([])),
      findSubtitles: mock(() => Promise.resolve([])),
      uploadVideo: mock(() => Promise.resolve({} as never)),
      uploadCaption: mock(() => Promise.resolve({} as never)),
    });

    const results = await service.execute("/v/nonexistent-*.mp4");
    expect(results).toEqual([]);
  });

  it("resolves playlist by name and adds videos after upload", async () => {
    const video = new VideoFile("/v/lecture-01.mp4");

    const findVideos = mock(() => Promise.resolve([video]));
    const findSubtitles = mock(() => Promise.resolve([]));
    const uploadVideo = mock(() =>
      Promise.resolve({
        videoId: "vid1",
        title: "lecture-01",
        status: "uploaded",
      }),
    );
    const uploadCaption = mock(() => Promise.resolve({} as never));
    const listPlaylists = mock(() =>
      Promise.resolve([new Playlist("PLabc123", "My Lectures")]),
    );
    const addVideoToPlaylist = mock(() => Promise.resolve());

    const service = new BatchUploadService({
      findVideos,
      findSubtitles,
      uploadVideo,
      uploadCaption,
      listPlaylists,
      addVideoToPlaylist,
    });

    await service.execute("/v/*.mp4", { playlist: "My Lectures" });

    expect(addVideoToPlaylist).toHaveBeenCalledTimes(1);
    expect(addVideoToPlaylist).toHaveBeenCalledWith("PLabc123", "vid1");
  });

  it("uses playlist ID directly when it starts with PL", async () => {
    const video = new VideoFile("/v/lecture-01.mp4");

    const findVideos = mock(() => Promise.resolve([video]));
    const findSubtitles = mock(() => Promise.resolve([]));
    const uploadVideo = mock(() =>
      Promise.resolve({
        videoId: "vid1",
        title: "lecture-01",
        status: "uploaded",
      }),
    );
    const uploadCaption = mock(() => Promise.resolve({} as never));
    const listPlaylists = mock(() => Promise.resolve([]));
    const addVideoToPlaylist = mock(() => Promise.resolve());

    const service = new BatchUploadService({
      findVideos,
      findSubtitles,
      uploadVideo,
      uploadCaption,
      listPlaylists,
      addVideoToPlaylist,
    });

    await service.execute("/v/*.mp4", { playlist: "PLabc123" });

    expect(listPlaylists).not.toHaveBeenCalled();
    expect(addVideoToPlaylist).toHaveBeenCalledWith("PLabc123", "vid1");
  });

  it("throws when playlist name matches multiple playlists", async () => {
    const video = new VideoFile("/v/lecture-01.mp4");

    const listPlaylists = mock(() =>
      Promise.resolve([
        new Playlist("PL111", "My Lectures"),
        new Playlist("PL222", "My Lectures 2"),
      ]),
    );

    const service = new BatchUploadService({
      findVideos: mock(() => Promise.resolve([video])),
      findSubtitles: mock(() => Promise.resolve([])),
      uploadVideo: mock(() => Promise.resolve({} as never)),
      uploadCaption: mock(() => Promise.resolve({} as never)),
      listPlaylists,
      addVideoToPlaylist: mock(),
    });

    expect(service.execute("/v/*.mp4", { playlist: "My" })).rejects.toThrow(
      /ambiguous/i,
    );
  });

  it("throws when playlist name matches no playlists", async () => {
    const video = new VideoFile("/v/lecture-01.mp4");

    const listPlaylists = mock(() => Promise.resolve([]));

    const service = new BatchUploadService({
      findVideos: mock(() => Promise.resolve([video])),
      findSubtitles: mock(() => Promise.resolve([])),
      uploadVideo: mock(() => Promise.resolve({} as never)),
      uploadCaption: mock(() => Promise.resolve({} as never)),
      listPlaylists,
      addVideoToPlaylist: mock(),
    });

    expect(
      service.execute("/v/*.mp4", { playlist: "Nonexistent" }),
    ).rejects.toThrow(/no playlist/i);
  });

  it("calls onVideoComplete with caption languages after upload finishes", async () => {
    const video = new VideoFile("/v/lecture-01.mp4");
    const sub1 = new SubtitleFile("/v/lecture-01.en.srt");
    const sub2 = new SubtitleFile("/v/lecture-01.ja.vtt");

    const completeEvents: Array<{
      stem: string;
      languages: string[];
    }> = [];

    const service = new BatchUploadService({
      findVideos: mock(() => Promise.resolve([video])),
      findSubtitles: mock(() => Promise.resolve([sub1, sub2])),
      uploadVideo: mock(() =>
        Promise.resolve({
          videoId: "vid1",
          title: "lecture-01",
          status: "uploaded",
        }),
      ),
      uploadCaption: mock((_videoId: string, subtitle: SubtitleFile) =>
        Promise.resolve({
          captionId: `cap-${subtitle.languageCode}`,
          videoId: "vid1",
          language: subtitle.languageCode,
        }),
      ),
    });

    await service.execute("/v/*.mp4", {
      onVideoComplete: (stem: string, languages: string[]) => {
        completeEvents.push({ stem, languages });
      },
    });

    expect(completeEvents).toEqual([
      { stem: "lecture-01", languages: ["en", "ja"] },
    ]);
  });

  it("calls onVideoComplete with empty languages when no subtitles", async () => {
    const video = new VideoFile("/v/lecture-01.mp4");
    const completeEvents: Array<{
      stem: string;
      languages: string[];
    }> = [];

    const service = new BatchUploadService({
      findVideos: mock(() => Promise.resolve([video])),
      findSubtitles: mock(() => Promise.resolve([])),
      uploadVideo: mock(() =>
        Promise.resolve({
          videoId: "vid1",
          title: "lecture-01",
          status: "uploaded",
        }),
      ),
      uploadCaption: mock(() => Promise.resolve({} as never)),
    });

    await service.execute("/v/*.mp4", {
      onVideoComplete: (stem: string, languages: string[]) => {
        completeEvents.push({ stem, languages });
      },
    });

    expect(completeEvents).toEqual([{ stem: "lecture-01", languages: [] }]);
  });

  it("calls onBatchStart with all video stems before uploading", async () => {
    const video1 = new VideoFile("/v/lecture-01.mp4");
    const video2 = new VideoFile("/v/lecture-02.mp4");
    let batchStems: string[] = [];
    let uploadStarted = false;

    const service = new BatchUploadService({
      findVideos: mock(() => Promise.resolve([video1, video2])),
      findSubtitles: mock(() => Promise.resolve([])),
      uploadVideo: mock((_video: VideoFile) => {
        uploadStarted = true;
        return Promise.resolve({
          videoId: `id-${_video.stem}`,
          title: _video.stem,
          status: "uploaded",
        });
      }),
      uploadCaption: mock(() => Promise.resolve({} as never)),
    });

    await service.execute("/v/*.mp4", {
      onBatchStart: (stems: string[]) => {
        expect(uploadStarted).toBe(false);
        batchStems = stems;
      },
    });

    expect(batchStems).toEqual(["lecture-01", "lecture-02"]);
  });

  it("passes per-video progress callback to uploadVideo", async () => {
    const video1 = new VideoFile("/v/lecture-01.mp4");
    const video2 = new VideoFile("/v/lecture-02.mp4");

    const progressUpdates: Array<{ stem: string; percent: number }> = [];

    const uploadVideo = mock(
      (
        _video: VideoFile,
        _overrides?: unknown,
        onProgress?: (percent: number) => void,
      ) => {
        // Simulate progress
        if (onProgress) {
          onProgress(50);
          onProgress(100);
        }
        return Promise.resolve({
          videoId: `id-${_video.stem}`,
          title: _video.stem,
          status: "uploaded",
        });
      },
    );

    const service = new BatchUploadService({
      findVideos: mock(() => Promise.resolve([video1, video2])),
      findSubtitles: mock(() => Promise.resolve([])),
      uploadVideo,
      uploadCaption: mock(() => Promise.resolve({} as never)),
    });

    await service.execute("/v/*.mp4", {
      onVideoProgress: (stem: string, percent: number) => {
        progressUpdates.push({ stem, percent });
      },
    });

    expect(progressUpdates).toEqual([
      { stem: "lecture-01", percent: 50 },
      { stem: "lecture-01", percent: 100 },
      { stem: "lecture-02", percent: 50 },
      { stem: "lecture-02", percent: 100 },
    ]);
  });
});
