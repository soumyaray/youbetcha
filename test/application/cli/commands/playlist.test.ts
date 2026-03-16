import { describe, expect, it, mock } from "bun:test";
import { Command } from "commander";
import { createPlaylistCommand } from "../../../../src/application/cli/commands/playlist.ts";
import type { Playlist } from "../../../../src/domain/playlist/entities/playlist.ts";

describe("playlist list command", () => {
  it("calls listOwn with no search term when none provided", async () => {
    const listOwnFn = mock(
      (_search?: string): Promise<Playlist[]> => Promise.resolve([]),
    );
    const fakeMapper = { listOwn: listOwnFn, create: mock(), addVideo: mock() };
    const cmd = createPlaylistCommand(fakeMapper as never);

    const program = new Command();
    program.addCommand(cmd);
    await program.parseAsync(["node", "test", "playlist", "list"]);

    expect(listOwnFn).toHaveBeenCalledTimes(1);
    expect(listOwnFn.mock.calls[0]?.[0]).toBeUndefined();
  });

  it("passes search term to listOwn when provided", async () => {
    const listOwnFn = mock(
      (_search?: string): Promise<Playlist[]> => Promise.resolve([]),
    );
    const fakeMapper = { listOwn: listOwnFn, create: mock(), addVideo: mock() };
    const cmd = createPlaylistCommand(fakeMapper as never);

    const program = new Command();
    program.addCommand(cmd);
    await program.parseAsync(["node", "test", "playlist", "list", "lectures"]);

    expect(listOwnFn).toHaveBeenCalledTimes(1);
    expect(listOwnFn.mock.calls[0]?.[0]).toBe("lectures");
  });
});

describe("playlist create command", () => {
  it("calls create with the playlist title", async () => {
    const createFn = mock((_title: string) =>
      Promise.resolve({ playlistId: "PLnew", title: "New Playlist" }),
    );
    const fakeMapper = { listOwn: mock(), create: createFn, addVideo: mock() };
    const cmd = createPlaylistCommand(fakeMapper as never);

    const program = new Command();
    program.addCommand(cmd);
    await program.parseAsync([
      "node",
      "test",
      "playlist",
      "create",
      "New Playlist",
    ]);

    expect(createFn).toHaveBeenCalledTimes(1);
    expect(createFn.mock.calls[0]?.[0]).toBe("New Playlist");
  });
});
