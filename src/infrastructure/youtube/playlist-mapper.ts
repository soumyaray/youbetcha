import { Playlist } from "../../domain/playlist/entities/playlist.ts";
import type { PlaylistGateway } from "./playlist-gateway.ts";

export class PlaylistMapper {
  constructor(private readonly gateway: PlaylistGateway) {}

  async listOwn(search?: string): Promise<Playlist[]> {
    const items = await this.gateway.list({
      part: ["snippet"],
      mine: true,
    });

    let playlists = items.map((item) => {
      const snippet = item.snippet as { title: string };
      return new Playlist(item.id as string, snippet.title);
    });

    if (search) {
      const term = search.toLowerCase();
      playlists = playlists.filter((pl) =>
        pl.title.toLowerCase().includes(term),
      );
    }

    return playlists;
  }

  async create(title: string): Promise<Playlist> {
    const response = await this.gateway.insertPlaylist({
      part: ["snippet", "status"],
      requestBody: {
        snippet: { title },
        status: { privacyStatus: "private" },
      },
    });

    const snippet = response.snippet as { title: string };
    return new Playlist(response.id as string, snippet.title);
  }

  async addVideo(playlistId: string, videoId: string): Promise<void> {
    await this.gateway.insertItem({
      part: ["snippet"],
      requestBody: {
        snippet: {
          playlistId,
          resourceId: { kind: "youtube#video", videoId },
        },
      },
    });
  }
}
