import type { youtube_v3 } from "googleapis";

export interface PlaylistListParams {
  part: string[];
  mine: boolean;
}

export interface PlaylistInsertParams {
  part: string[];
  requestBody: Record<string, unknown>;
}

export interface PlaylistItemInsertParams {
  part: string[];
  requestBody: Record<string, unknown>;
}

export class PlaylistGateway {
  constructor(private readonly youtube: youtube_v3.Youtube) {}

  async list(params: PlaylistListParams): Promise<Record<string, unknown>[]> {
    const allItems: Record<string, unknown>[] = [];
    let pageToken: string | undefined;

    do {
      const response = await this.youtube.playlists.list({
        part: params.part,
        mine: params.mine,
        maxResults: 50,
        ...(pageToken ? { pageToken } : {}),
      });

      const items = (response.data.items ?? []) as Record<string, unknown>[];
      allItems.push(...items);
      pageToken = response.data.nextPageToken ?? undefined;
    } while (pageToken);

    return allItems;
  }

  async insertPlaylist(
    params: PlaylistInsertParams,
  ): Promise<Record<string, unknown>> {
    const response = await this.youtube.playlists.insert({
      part: params.part,
      requestBody: params.requestBody,
    });
    return response.data as Record<string, unknown>;
  }

  async insertItem(params: PlaylistItemInsertParams): Promise<void> {
    await this.youtube.playlistItems.insert({
      part: params.part,
      requestBody: params.requestBody,
    });
  }
}
