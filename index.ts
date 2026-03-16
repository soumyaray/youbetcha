#!/usr/bin/env bun
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { Command } from "commander";
import { google } from "googleapis";
import { createAuthCommand } from "./src/application/cli/commands/auth.ts";
import { createPlaylistCommand } from "./src/application/cli/commands/playlist.ts";
import { createUploadCommand } from "./src/application/cli/commands/upload.ts";
import { BatchUploadService } from "./src/application/services/batch-upload.ts";
import { FileTokenStorage } from "./src/infrastructure/auth/file-token-storage.ts";
import { OAuthClient } from "./src/infrastructure/auth/oauth-client.ts";
import { FileDiscovery } from "./src/infrastructure/filesystem/file-discovery.ts";
import { CaptionGateway } from "./src/infrastructure/youtube/caption-gateway.ts";
import { CaptionMapper } from "./src/infrastructure/youtube/caption-mapper.ts";
import { PlaylistGateway } from "./src/infrastructure/youtube/playlist-gateway.ts";
import { PlaylistMapper } from "./src/infrastructure/youtube/playlist-mapper.ts";
import { VideoGateway } from "./src/infrastructure/youtube/video-gateway.ts";
import { VideoMapper } from "./src/infrastructure/youtube/video-mapper.ts";

// --- OAuth setup ---
const clientId = process.env.YOUTUBE_CLIENT_ID ?? "";
const clientSecret = process.env.YOUTUBE_CLIENT_SECRET ?? "";
const redirectUri = "http://localhost:3000/callback";
const configDir = join(
  process.env.XDG_CONFIG_HOME ?? join(process.env.HOME ?? ".", ".config"),
  "youbetcha",
);
mkdirSync(configDir, { recursive: true });
const tokenPath = join(configDir, "tokens");
const tokenSecret = process.env.YOUTUBE_TOKEN_SECRET ?? "youtube-batch-default";

const tokenStorage = new FileTokenStorage(tokenPath, tokenSecret);
const oauthClient = new OAuthClient({
  clientId,
  clientSecret,
  redirectUri,
  storage: tokenStorage,
});

// --- Load saved tokens if available ---
await oauthClient.authenticate();

// --- YouTube API client (authenticated) ---
const youtube = google.youtube({ version: "v3", auth: oauthClient.getAuth() });

// --- Infrastructure ---
const fileDiscovery = new FileDiscovery();
const videoGateway = new VideoGateway(youtube);
const captionGateway = new CaptionGateway(youtube);
const playlistGateway = new PlaylistGateway(youtube);
const videoMapper = new VideoMapper(videoGateway);
const captionMapper = new CaptionMapper(captionGateway);
const playlistMapper = new PlaylistMapper(playlistGateway);

// --- Application ---
const batchService = new BatchUploadService({
  findVideos: (pattern) => fileDiscovery.findVideos(pattern),
  findSubtitles: (video) => fileDiscovery.findSubtitles(video),
  uploadVideo: (video, overrides, onProgress) =>
    videoMapper.upload(video, overrides, onProgress),
  uploadCaption: (videoId, subtitle) => captionMapper.upload(videoId, subtitle),
  listPlaylists: (search) => playlistMapper.listOwn(search),
  addVideoToPlaylist: (playlistId, videoId) =>
    playlistMapper.addVideo(playlistId, videoId),
});

// --- CLI ---
const program = new Command();
program
  .name("youbetcha")
  .description("Batch upload videos and subtitles to YouTube")
  .version("0.1.0");

program.addCommand(createAuthCommand(oauthClient));
program.addCommand(createUploadCommand(batchService, fileDiscovery));
program.addCommand(createPlaylistCommand(playlistMapper));

program.parse();
