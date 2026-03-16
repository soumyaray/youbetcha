import { createReadStream } from "node:fs";
import type { youtube_v3 } from "googleapis";

export interface VideoInsertParams {
  part: string[];
  requestBody: Record<string, unknown>;
  mediaPath: string;
  onUploadProgress?: (event: { bytesRead: number }) => void;
}

export class VideoGateway {
  constructor(private readonly youtube: youtube_v3.Youtube) {}

  async insert(params: VideoInsertParams): Promise<Record<string, unknown>> {
    const response = await this.youtube.videos.insert(
      {
        part: params.part,
        requestBody: params.requestBody,
        media: {
          body: createReadStream(params.mediaPath),
        },
      },
      params.onUploadProgress
        ? { onUploadProgress: params.onUploadProgress }
        : {},
    );
    return response.data as Record<string, unknown>;
  }
}
