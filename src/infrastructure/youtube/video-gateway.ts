import { createReadStream } from "node:fs";
import type { youtube_v3 } from "googleapis";
import type { VideoFile } from "../../domain/video/entities/video-file.ts";
import type {
  UploadResult,
  VideoMapper,
  VideoMetadataOverrides,
} from "./video-mapper.ts";

export class VideoGateway {
  constructor(
    private readonly youtube: youtube_v3.Youtube,
    private readonly mapper: VideoMapper,
  ) {}

  async uploadVideo(
    video: VideoFile,
    overrides?: VideoMetadataOverrides,
  ): Promise<UploadResult> {
    const params = this.mapper.toUploadParams(video, overrides);
    const response = await this.youtube.videos.insert({
      part: params.part,
      requestBody: params.resource,
      media: {
        body: createReadStream(params.media.body),
      },
    });
    return this.mapper.fromUploadResponse(
      response.data as Record<string, unknown>,
    );
  }
}
