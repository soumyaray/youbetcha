import { Command } from "commander";
import type {
  BatchUploadOptions,
  BatchUploadService,
} from "../../services/batch-upload.ts";

export function createUploadCommand(service: BatchUploadService): Command {
  return new Command("upload")
    .description("Batch upload videos and auto-discover subtitles")
    .argument("<glob>", "Glob pattern for video files (e.g., lectures/*.mp4)")
    .option("-t, --title <title>", "Override video title")
    .option("-d, --description <desc>", "Video description")
    .option(
      "-p, --privacy <status>",
      "Privacy status: private, unlisted, or public",
    )
    .option("--tags <tags...>", "Tags for the video")
    .option(
      "--playlist <name-or-id>",
      "Add uploaded videos to a playlist (name or ID)",
    )
    .action(async (glob: string, opts: Record<string, unknown>) => {
      const overrides: BatchUploadOptions = {};
      if (opts.title) overrides.title = opts.title as string;
      if (opts.description) overrides.description = opts.description as string;
      if (opts.privacy) overrides.privacyStatus = opts.privacy as string;
      if (opts.tags) overrides.tags = opts.tags as string[];
      if (opts.playlist) overrides.playlist = opts.playlist as string;

      const results = await service.execute(glob, overrides);

      for (const result of results) {
        console.log(`Uploaded: ${result.title} (${result.videoId})`);
        for (const caption of result.captions) {
          console.log(`  Caption: ${caption.language} (${caption.captionId})`);
        }
      }

      if (results.length === 0) {
        console.log("No videos found matching the pattern.");
      }
    });
}
