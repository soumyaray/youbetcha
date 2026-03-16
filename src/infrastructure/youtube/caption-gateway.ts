import { createReadStream } from "node:fs";
import type { youtube_v3 } from "googleapis";
import type { SubtitleFile } from "../../domain/caption/entities/subtitle-file.ts";
import type { CaptionMapper, CaptionResult } from "./caption-mapper.ts";

export class CaptionGateway {
  constructor(
    private readonly youtube: youtube_v3.Youtube,
    private readonly mapper: CaptionMapper,
  ) {}

  async uploadCaption(
    videoId: string,
    subtitle: SubtitleFile,
  ): Promise<CaptionResult> {
    const params = this.mapper.toInsertParams(videoId, subtitle);
    const response = await this.youtube.captions.insert({
      part: params.part,
      requestBody: params.resource,
      media: {
        body: createReadStream(params.media.body),
      },
    });
    return this.mapper.fromInsertResponse(
      response.data as Record<string, unknown>,
    );
  }
}
