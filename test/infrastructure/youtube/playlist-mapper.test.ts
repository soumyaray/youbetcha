import { describe, expect, it, mock } from "bun:test";
import type { PlaylistListParams } from "../../../src/infrastructure/youtube/playlist-gateway.ts";
import { PlaylistMapper } from "../../../src/infrastructure/youtube/playlist-mapper.ts";

describe("PlaylistMapper", () => {
  it("lists own playlists as Playlist entities", async () => {
    const listFn = mock((_params: PlaylistListParams) =>
      Promise.resolve([
        { id: "PL1", snippet: { title: "Lectures" } },
        { id: "PL2", snippet: { title: "Tutorials" } },
      ]),
    );
    const fakeGateway = {
      list: listFn,
      insertPlaylist: mock(),
      insertItem: mock(),
    };
    const mapper = new PlaylistMapper(fakeGateway as never);

    const playlists = await mapper.listOwn();

    expect(listFn).toHaveBeenCalledTimes(1);
    expect(playlists).toHaveLength(2);
    expect(playlists[0]?.playlistId).toBe("PL1");
    expect(playlists[0]?.title).toBe("Lectures");
    expect(playlists[1]?.playlistId).toBe("PL2");
    expect(playlists[1]?.title).toBe("Tutorials");
  });

  it("filters playlists by search term (case-insensitive)", async () => {
    const listFn = mock(() =>
      Promise.resolve([
        { id: "PL1", snippet: { title: "Lectures" } },
        { id: "PL2", snippet: { title: "Cooking Videos" } },
      ]),
    );
    const fakeGateway = {
      list: listFn,
      insertPlaylist: mock(),
      insertItem: mock(),
    };
    const mapper = new PlaylistMapper(fakeGateway as never);

    const playlists = await mapper.listOwn("cooking");

    expect(playlists).toHaveLength(1);
    expect(playlists[0]?.title).toBe("Cooking Videos");
  });

  it("creates a playlist and returns a Playlist entity", async () => {
    const insertFn = mock(() =>
      Promise.resolve({
        id: "PLnew",
        snippet: { title: "New Playlist" },
      }),
    );
    const fakeGateway = {
      list: mock(),
      insertPlaylist: insertFn,
      insertItem: mock(),
    };
    const mapper = new PlaylistMapper(fakeGateway as never);

    const playlist = await mapper.create("New Playlist");

    expect(insertFn).toHaveBeenCalledTimes(1);
    expect(playlist.playlistId).toBe("PLnew");
    expect(playlist.title).toBe("New Playlist");
  });

  it("adds a video to a playlist", async () => {
    const insertItemFn = mock(() => Promise.resolve({}));
    const fakeGateway = {
      list: mock(),
      insertPlaylist: mock(),
      insertItem: insertItemFn,
    };
    const mapper = new PlaylistMapper(fakeGateway as never);

    await mapper.addVideo("PL1", "vid123");

    expect(insertItemFn).toHaveBeenCalledTimes(1);
  });

  it("returns empty array when no playlists exist", async () => {
    const listFn = mock(() => Promise.resolve([]));
    const fakeGateway = {
      list: listFn,
      insertPlaylist: mock(),
      insertItem: mock(),
    };
    const mapper = new PlaylistMapper(fakeGateway as never);

    const playlists = await mapper.listOwn();
    expect(playlists).toEqual([]);
  });
});
