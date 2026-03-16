import type { VideoFile } from "../../domain/video/entities/video-file.ts";

export interface VideoMetadataOverrides {
  title?: string;
  description?: string;
  privacyStatus?: string;
  tags?: string[];
}

export interface UploadResult {
  videoId: string;
  title: string;
  status: string;
}

export class VideoMapper {
  toUploadParams(video: VideoFile, overrides?: VideoMetadataOverrides) {
    return {
      part: ["snippet", "status"],
      resource: {
        snippet: {
          title: overrides?.title ?? video.stem,
          description: overrides?.description ?? "",
          ...(overrides?.tags ? { tags: overrides.tags } : {}),
        },
        status: {
          privacyStatus: overrides?.privacyStatus ?? "private",
        },
      },
      media: {
        body: video.path,
      },
    };
  }

  fromUploadResponse(response: Record<string, unknown>): UploadResult {
    const snippet = response.snippet as Record<string, unknown>;
    const status = response.status as Record<string, unknown>;
    return {
      videoId: response.id as string,
      title: snippet.title as string,
      status: status.uploadStatus as string,
    };
  }
}
