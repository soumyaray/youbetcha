import { describe, expect, it } from "bun:test";
import { Playlist } from "../../../../src/domain/playlist/entities/playlist.ts";

describe("Playlist", () => {
  it("stores the playlist ID and title", () => {
    const playlist = new Playlist("PLabc123", "My Playlist");
    expect(playlist.playlistId).toBe("PLabc123");
    expect(playlist.title).toBe("My Playlist");
  });

  it("treats two Playlists with the same playlistId as equal", () => {
    const a = new Playlist("PLabc123", "My Playlist");
    const b = new Playlist("PLabc123", "My Playlist");
    expect(a.equals(b)).toBe(true);
  });

  it("treats two Playlists with different playlistIds as not equal", () => {
    const a = new Playlist("PLabc123", "My Playlist");
    const b = new Playlist("PLxyz789", "Other Playlist");
    expect(a.equals(b)).toBe(false);
  });

  it("uses playlistId for equality, not title", () => {
    const a = new Playlist("PLabc123", "Title A");
    const b = new Playlist("PLabc123", "Title B");
    expect(a.equals(b)).toBe(true);
  });
});
