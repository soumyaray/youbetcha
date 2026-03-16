import { describe, expect, it, mock } from "bun:test";
import { PlaylistGateway } from "../../../src/infrastructure/youtube/playlist-gateway.ts";

describe("PlaylistGateway", () => {
  it("calls youtube.playlists.list with raw params", async () => {
    const listFn = mock(() =>
      Promise.resolve({
        data: {
          items: [{ id: "PLabc123", snippet: { title: "My Playlist" } }],
        },
      }),
    );

    const gateway = new PlaylistGateway({
      playlists: { list: listFn, insert: mock() },
      playlistItems: { insert: mock() },
    } as never);

    const result = await gateway.list({
      part: ["snippet"],
      mine: true,
    });

    expect(listFn).toHaveBeenCalledTimes(1);
    expect(result).toEqual([
      { id: "PLabc123", snippet: { title: "My Playlist" } },
    ]);
  });

  it("returns empty array when no items", async () => {
    const listFn = mock(() => Promise.resolve({ data: { items: [] } }));

    const gateway = new PlaylistGateway({
      playlists: { list: listFn, insert: mock() },
      playlistItems: { insert: mock() },
    } as never);

    const result = await gateway.list({ part: ["snippet"], mine: true });
    expect(result).toEqual([]);
  });

  it("creates a playlist via playlists.insert", async () => {
    const insertFn = mock(() =>
      Promise.resolve({
        data: { id: "PLnew", snippet: { title: "New Playlist" } },
      }),
    );

    const gateway = new PlaylistGateway({
      playlists: { list: mock(), insert: insertFn },
      playlistItems: { insert: mock() },
    } as never);

    const result = await gateway.insertPlaylist({
      part: ["snippet", "status"],
      requestBody: { snippet: { title: "New Playlist" } },
    });

    expect(insertFn).toHaveBeenCalledTimes(1);
    expect(result.id).toBe("PLnew");
  });

  it("adds a video to a playlist via playlistItems.insert", async () => {
    const insertItemFn = mock(() =>
      Promise.resolve({
        data: {
          id: "item1",
          snippet: { playlistId: "PL1", resourceId: { videoId: "vid1" } },
        },
      }),
    );

    const gateway = new PlaylistGateway({
      playlists: { list: mock(), insert: mock() },
      playlistItems: { insert: insertItemFn },
    } as never);

    await gateway.insertItem({
      part: ["snippet"],
      requestBody: {
        snippet: {
          playlistId: "PL1",
          resourceId: { kind: "youtube#video", videoId: "vid1" },
        },
      },
    });

    expect(insertItemFn).toHaveBeenCalledTimes(1);
  });
});
