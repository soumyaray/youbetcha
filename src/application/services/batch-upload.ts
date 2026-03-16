import type { SubtitleFile } from "../../domain/caption/entities/subtitle-file.ts";
import type { VideoFile } from "../../domain/video/entities/video-file.ts";
import type { VideoMetadataOverrides } from "../../infrastructure/youtube/video-mapper.ts";
import type { CaptionResult } from "../responses/caption-result.ts";
import type { UploadResult } from "../responses/upload-result.ts";

export interface BatchUploadDeps {
  findVideos(pattern: string): Promise<VideoFile[]>;
  findSubtitles(video: VideoFile): Promise<SubtitleFile[]>;
  uploadVideo(
    video: VideoFile,
    overrides?: VideoMetadataOverrides,
  ): Promise<UploadResult>;
  uploadCaption(
    videoId: string,
    subtitle: SubtitleFile,
  ): Promise<CaptionResult>;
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
    pattern: string,
    overrides?: VideoMetadataOverrides,
  ): Promise<BatchUploadResult[]> {
    const videos = await this.deps.findVideos(pattern);

    return Promise.all(
      videos.map(async (video) => {
        const [upload, subtitles] = await Promise.all([
          this.deps.uploadVideo(video, overrides),
          this.deps.findSubtitles(video),
        ]);

        const captions = await Promise.all(
          subtitles.map((subtitle) =>
            this.deps.uploadCaption(upload.videoId, subtitle),
          ),
        );

        return {
          videoId: upload.videoId,
          title: upload.title,
          status: upload.status,
          captions,
        };
      }),
    );
  }
}
