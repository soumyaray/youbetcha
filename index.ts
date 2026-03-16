#!/usr/bin/env bun
import { Command } from "commander";
import { google } from "googleapis";
import { createAuthCommand } from "./src/application/cli/commands/auth.ts";
import { createPlaylistCommand } from "./src/application/cli/commands/playlist.ts";
import { createUploadCommand } from "./src/application/cli/commands/upload.ts";
import { BatchUploadService } from "./src/application/services/batch-upload.ts";
import { KeychainConfig } from "./src/infrastructure/auth/keychain-config.ts";
import { KeychainTokenStorage } from "./src/infrastructure/auth/keychain-token-storage.ts";
import { OAuthClient } from "./src/infrastructure/auth/oauth-client.ts";
import { FileDiscovery } from "./src/infrastructure/filesystem/file-discovery.ts";
import { CaptionGateway } from "./src/infrastructure/youtube/caption-gateway.ts";
import { CaptionMapper } from "./src/infrastructure/youtube/caption-mapper.ts";
import { PlaylistGateway } from "./src/infrastructure/youtube/playlist-gateway.ts";
import { PlaylistMapper } from "./src/infrastructure/youtube/playlist-mapper.ts";
import { VideoGateway } from "./src/infrastructure/youtube/video-gateway.ts";
import { VideoMapper } from "./src/infrastructure/youtube/video-mapper.ts";

const SERVICE_NAME = "com.youbetcha.cli";
const redirectUri = "http://localhost:3000/callback";

// --- Keychain-based config + token storage ---
const keychainConfig = new KeychainConfig(SERVICE_NAME);
const tokenStorage = new KeychainTokenStorage(SERVICE_NAME);

// --- Resolve client credentials: keychain first, env vars as fallback ---
const savedConfig = await keychainConfig.load();
const clientId = savedConfig?.clientId ?? process.env.YOUTUBE_CLIENT_ID ?? "";
const clientSecret =
  savedConfig?.clientSecret ?? process.env.YOUTUBE_CLIENT_SECRET ?? "";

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
const auth = oauthClient.getAuth();
const videoGateway = new VideoGateway(async () => {
  const { token } = await auth.getAccessToken();
  if (!token) throw new Error("No access token available. Run: youbetcha auth login");
  return token;
});
const captionGateway = new CaptionGateway(youtube);
const playlistGateway = new PlaylistGateway(youtube);
const videoMapper = new VideoMapper(videoGateway);
const captionMapper = new CaptionMapper(captionGateway);
const playlistMapper = new PlaylistMapper(playlistGateway);

// --- Application ---
const batchService = new BatchUploadService({
  findVideos: (patterns) => fileDiscovery.findVideos(patterns),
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

program.addCommand(createAuthCommand(oauthClient, keychainConfig));
program.addCommand(createUploadCommand(batchService, fileDiscovery));
program.addCommand(createPlaylistCommand(playlistMapper));

program.parse();
