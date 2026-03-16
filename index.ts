import { Command } from "commander";
import { google } from "googleapis";
import { CaptionGateway } from "./src/infrastructure/youtube/caption-gateway.ts";
import { CaptionMapper } from "./src/infrastructure/youtube/caption-mapper.ts";
import { FileDiscovery } from "./src/infrastructure/filesystem/file-discovery.ts";
import { VideoGateway } from "./src/infrastructure/youtube/video-gateway.ts";
import { VideoMapper } from "./src/infrastructure/youtube/video-mapper.ts";
import { BatchUploadService } from "./src/application/services/batch-upload.ts";
import { createUploadCommand } from "./src/application/cli/commands/upload.ts";

// TODO: wire up OAuth 2.0 auth flow
const youtube = google.youtube({ version: "v3" });

const fileDiscovery = new FileDiscovery();
const videoGateway = new VideoGateway(youtube);
const captionGateway = new CaptionGateway(youtube);
const videoMapper = new VideoMapper(videoGateway);
const captionMapper = new CaptionMapper(captionGateway);

const batchService = new BatchUploadService({
  findVideos: (pattern) => fileDiscovery.findVideos(pattern),
  findSubtitles: (video) => fileDiscovery.findSubtitles(video),
  uploadVideo: (video, overrides) => videoMapper.upload(video, overrides),
  uploadCaption: (videoId, subtitle) => captionMapper.upload(videoId, subtitle),
});

const program = new Command();
program
  .name("youtube-batch")
  .description("Batch upload videos and subtitles to YouTube")
  .version("0.1.0");

program.addCommand(createUploadCommand(batchService));

program.parse();
