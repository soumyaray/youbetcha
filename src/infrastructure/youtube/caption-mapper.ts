import type { SubtitleFile } from "../../domain/caption/entities/subtitle-file.ts";

export interface CaptionResult {
  captionId: string;
  videoId: string;
  language: string;
}

export class CaptionMapper {
  toInsertParams(videoId: string, subtitle: SubtitleFile) {
    return {
      part: ["snippet"],
      resource: {
        snippet: {
          videoId,
          language: subtitle.languageCode,
          name: subtitle.languageCode,
        },
      },
      media: {
        body: subtitle.path,
      },
    };
  }

  fromInsertResponse(response: Record<string, unknown>): CaptionResult {
    const snippet = response.snippet as Record<string, string> | undefined;
    return {
      captionId: response.id as string,
      videoId: snippet?.videoId ?? "",
      language: snippet?.language ?? "",
    };
  }
}
