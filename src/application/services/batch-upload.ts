import type { SubtitleFile } from "../../domain/caption/entities/subtitle-file.ts";
import type { Playlist } from "../../domain/playlist/entities/playlist.ts";
import type { VideoFile } from "../../domain/video/entities/video-file.ts";
import type { VideoMetadataOverrides } from "../../infrastructure/youtube/video-mapper.ts";
import type { CaptionResult } from "../responses/caption-result.ts";
import type { UploadResult } from "../responses/upload-result.ts";

export interface BatchUploadDeps {
  findVideos(patterns: string | string[]): Promise<VideoFile[]>;
  findSubtitles(video: VideoFile): Promise<SubtitleFile[]>;
  uploadVideo(
    video: VideoFile,
    overrides?: VideoMetadataOverrides,
    onProgress?: (percent: number) => void,
  ): Promise<UploadResult>;
  uploadCaption(
    videoId: string,
    subtitle: SubtitleFile,
  ): Promise<CaptionResult>;
  listPlaylists?(search?: string): Promise<Playlist[]>;
  addVideoToPlaylist?(playlistId: string, videoId: string): Promise<void>;
}

export interface BatchUploadOptions extends VideoMetadataOverrides {
  playlist?: string;
  onBatchStart?: (videoStems: string[]) => void;
  onVideoProgress?: (videoStem: string, percent: number) => void;
  onVideoComplete?: (videoStem: string, captionLanguages: string[]) => void;
}

export interface BatchUploadResult {
  videoId: string;
  title: string;
  status: string;
  captions: CaptionResult[];
}

export class BatchUploadService {
  constructor(private readonly deps: BatchUploadDeps) {}

  async execute(
    patterns: string | string[],
    options?: BatchUploadOptions,
  ): Promise<BatchUploadResult[]> {
    const {
      playlist,
      onBatchStart,
      onVideoProgress,
      onVideoComplete,
      ...overrides
    } = options ?? {};

    const playlistId = playlist
      ? await this.resolvePlaylist(playlist)
      : undefined;

    const videos = await this.deps.findVideos(patterns);

    onBatchStart?.(videos.map((v) => v.stem));

    return Promise.all(
      videos.map(async (video) => {
        const videoProgress = onVideoProgress
          ? (percent: number) => onVideoProgress(video.stem, percent)
          : undefined;

        const [upload, subtitles] = await Promise.all([
          this.deps.uploadVideo(video, overrides, videoProgress),
          this.deps.findSubtitles(video),
        ]);

        const captions = await Promise.all(
          subtitles.map((subtitle) =>
            this.deps.uploadCaption(upload.videoId, subtitle),
          ),
        );

        const captionLanguages = captions.map((c) => c.language);
        onVideoComplete?.(video.stem, captionLanguages);

        if (playlistId && this.deps.addVideoToPlaylist) {
          await this.deps.addVideoToPlaylist(playlistId, upload.videoId);
        }

        return {
          videoId: upload.videoId,
          title: upload.title,
          status: upload.status,
          captions,
        };
      }),
    );
  }

  private async resolvePlaylist(playlist: string): Promise<string> {
    if (playlist.startsWith("PL")) {
      return playlist;
    }

    if (!this.deps.listPlaylists) {
      throw new Error("Playlist resolution requires listPlaylists dependency");
    }

    const matches = await this.deps.listPlaylists(playlist);

    if (matches.length === 0) {
      throw new Error(`No playlist found matching "${playlist}"`);
    }

    if (matches.length > 1) {
      const names = matches.map((pl) => `${pl.title} (${pl.playlistId})`);
      throw new Error(
        `Ambiguous playlist name "${playlist}". Matches: ${names.join(", ")}`,
      );
    }

    const match = matches[0];
    if (!match) {
      throw new Error(`No playlist found matching "${playlist}"`);
    }
    return match.playlistId;
  }
}
