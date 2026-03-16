import { statSync } from "node:fs";
import { Command } from "commander";
import { Playlist } from "../../../domain/playlist/entities/playlist.ts";
import type { FileDiscovery } from "../../../infrastructure/filesystem/file-discovery.ts";
import { ProgressDisplay } from "../../../presentation/progress-display.ts";
import {
  type BatchUploadOptions,
  BatchUploadService,
} from "../../services/batch-upload.ts";

function createDryRunService(fileDiscovery: FileDiscovery): BatchUploadService {
  return new BatchUploadService({
    findVideos: (patterns) => fileDiscovery.findVideos(patterns),
    findSubtitles: (video) => fileDiscovery.findSubtitles(video),
    uploadVideo: async (video, _overrides, onProgress) => {
      const steps = 10;
      for (let i = 1; i <= steps; i++) {
        const delay = 100 + Math.random() * 300;
        await new Promise((r) => setTimeout(r, delay));
        onProgress?.(Math.round((i / steps) * 100));
      }
      return {
        videoId: `dry-run-${video.stem}`,
        title: video.stem,
        status: "dry-run",
      };
    },
    listPlaylists: async (search) => [
      new Playlist(`PLdry-run-${Date.now()}`, search ?? "My Playlist"),
    ],
    addVideoToPlaylist: async () => {},
    uploadCaption: async (videoId, subtitle) => {
      const delay = 150 + Math.random() * 350;
      await new Promise((r) => setTimeout(r, delay));
      return {
        captionId: `dry-run-cap-${subtitle.languageCode}`,
        videoId,
        language: subtitle.languageCode,
      };
    },
  });
}

export function createUploadCommand(
  service: BatchUploadService,
  fileDiscovery?: FileDiscovery,
): Command {
  return new Command("upload")
    .description(
      "Batch upload videos and auto-discover subtitles.\n" +
        "Subtitles are matched by convention: <video-stem>.<lang>.<ext>\n" +
        "  e.g., lecture-01.en.srt, lecture-01.ja.vtt\n" +
        "  Supported formats: .srt, .vtt, .sbv, .sub\n" +
        "  Language codes: BCP-47 (en, ja, pt-BR, etc.)",
    )
    .argument(
      "<patterns...>",
      'Glob pattern or file paths (e.g., "lectures/*.mp4" or lectures/*.mp4)',
    )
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
    .option("--dry-run", "Simulate uploads without calling the YouTube API")
    .action(async (patterns: string[], opts: Record<string, unknown>) => {
      const overrides: BatchUploadOptions = {};
      if (opts.title) overrides.title = opts.title as string;
      if (opts.description) overrides.description = opts.description as string;
      if (opts.privacy) overrides.privacyStatus = opts.privacy as string;
      if (opts.tags) overrides.tags = opts.tags as string[];
      if (opts.playlist) overrides.playlist = opts.playlist as string;

      const display = new ProgressDisplay(process.stderr);
      overrides.onBatchStart = (stems) => display.start(stems);
      overrides.onVideoProgress = (stem, pct) =>
        display.updateProgress(stem, pct);
      overrides.onVideoComplete = (stem, langs) =>
        display.complete(stem, langs);

      const activeService =
        opts.dryRun && fileDiscovery
          ? createDryRunService(fileDiscovery)
          : service;

      const results = await activeService.execute(patterns, overrides);

      if (results.length === 0) {
        console.log("No videos found matching the pattern.");
      } else {
        console.log(`Done: ${results.length} video(s) uploaded.`);
      }
    });
}
