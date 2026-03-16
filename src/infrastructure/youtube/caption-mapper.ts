import type { CaptionResult } from "../../application/responses/caption-result.ts";
import type { SubtitleFile } from "../../domain/caption/entities/subtitle-file.ts";
import type { CaptionGateway } from "./caption-gateway.ts";

export class CaptionMapper {
  constructor(private readonly gateway: CaptionGateway) {}

  async upload(
    videoId: string,
    subtitle: SubtitleFile,
  ): Promise<CaptionResult> {
    const response = await this.gateway.insert({
      part: ["snippet"],
      requestBody: {
        snippet: {
          videoId,
          language: subtitle.languageCode,
          name: subtitle.languageCode,
        },
      },
      mediaPath: subtitle.path,
    });

    const snippet = response.snippet as Record<string, string> | undefined;
    return {
      captionId: response.id as string,
      videoId: snippet?.videoId ?? "",
      language: snippet?.language ?? "",
    };
  }
}
