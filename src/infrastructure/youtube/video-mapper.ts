import { statSync } from "node:fs";
import type { UploadResult } from "../../application/responses/upload-result.ts";
import type { VideoFile } from "../../domain/video/entities/video-file.ts";
import type { VideoGateway } from "./video-gateway.ts";

export interface VideoMetadataOverrides {
  title?: string;
  description?: string;
  privacyStatus?: string;
  tags?: string[];
}

export class VideoMapper {
  constructor(private readonly gateway: VideoGateway) {}

  async upload(
    video: VideoFile,
    overrides?: VideoMetadataOverrides,
    onProgress?: (percent: number) => void,
  ): Promise<UploadResult> {
    let onUploadProgress: ((event: { bytesRead: number }) => void) | undefined;

    if (onProgress) {
      const totalBytes = statSync(video.path).size;
      onUploadProgress = (event: { bytesRead: number }) => {
        const percent = Math.round((event.bytesRead / totalBytes) * 100);
        onProgress(percent);
      };
    }

    const response = await this.gateway.insert({
      part: ["snippet", "status"],
      requestBody: {
        snippet: {
          title: overrides?.title ?? video.stem,
          description: overrides?.description ?? "",
          ...(overrides?.tags ? { tags: overrides.tags } : {}),
        },
        status: {
          privacyStatus: overrides?.privacyStatus ?? "private",
        },
      },
      mediaPath: video.path,
      ...(onUploadProgress ? { onUploadProgress } : {}),
    });

    const snippet = response.snippet as Record<string, unknown>;
    const status = response.status as Record<string, unknown>;
    return {
      videoId: response.id as string,
      title: snippet.title as string,
      status: status.uploadStatus as string,
    };
  }
}
