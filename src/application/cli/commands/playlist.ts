import { Command } from "commander";
import type { PlaylistMapper } from "../../../infrastructure/youtube/playlist-mapper.ts";

export function createPlaylistCommand(playlistMapper: PlaylistMapper): Command {
  const playlist = new Command("playlist").description(
    "Manage YouTube playlists",
  );

  playlist
    .command("list")
    .description("List your YouTube playlists")
    .argument("[search]", "Optional search term to filter playlists")
    .action(async (search?: string) => {
      const playlists = await playlistMapper.listOwn(search);

      for (const pl of playlists) {
        console.log(`${pl.title} (${pl.playlistId})`);
      }

      if (playlists.length === 0) {
        console.log("No playlists found.");
      }
    });

  playlist
    .command("create")
    .description("Create a new YouTube playlist")
    .argument("<title>", "Title for the new playlist")
    .action(async (title: string) => {
      const created = await playlistMapper.create(title);
      console.log(`Created: ${created.title} (${created.playlistId})`);
    });

  return playlist;
}
