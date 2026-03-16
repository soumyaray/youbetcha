import { describe, expect, it, mock } from "bun:test";
import { Command } from "commander";
import { createUploadCommand } from "../../../../src/application/cli/commands/upload.ts";

describe("upload command", () => {
  it("parses glob pattern and options from argv", async () => {
    const executeFn = mock(() => Promise.resolve([]));
    const fakeBatchService = { execute: executeFn };
    const cmd = createUploadCommand(fakeBatchService as never);

    const program = new Command();
    program.addCommand(cmd);
    await program.parseAsync(["node", "test", "upload", "lectures/*.mp4"]);

    expect(executeFn).toHaveBeenCalledTimes(1);
    const [pattern, overrides] = executeFn.mock.calls[0] as unknown as [
      string,
      unknown,
    ];
    expect(pattern).toBe("lectures/*.mp4");
    expect(overrides).toEqual({});
  });

  it("passes metadata overrides from flags", async () => {
    const executeFn = mock(() => Promise.resolve([]));
    const fakeBatchService = { execute: executeFn };
    const cmd = createUploadCommand(fakeBatchService as never);

    const program = new Command();
    program.addCommand(cmd);
    await program.parseAsync([
      "node",
      "test",
      "upload",
      "*.mp4",
      "--title",
      "My Video",
      "--privacy",
      "unlisted",
      "--description",
      "A description",
    ]);

    const [, overrides] = executeFn.mock.calls[0] as unknown as [
      string,
      Record<string, unknown>,
    ];
    expect(overrides.title).toBe("My Video");
    expect(overrides.privacyStatus).toBe("unlisted");
    expect(overrides.description).toBe("A description");
  });

  it("passes --playlist flag as playlist option", async () => {
    const executeFn = mock(() => Promise.resolve([]));
    const fakeBatchService = { execute: executeFn };
    const cmd = createUploadCommand(fakeBatchService as never);

    const program = new Command();
    program.addCommand(cmd);
    await program.parseAsync([
      "node",
      "test",
      "upload",
      "*.mp4",
      "--playlist",
      "My Lectures",
    ]);

    const [, overrides] = executeFn.mock.calls[0] as unknown as [
      string,
      Record<string, unknown>,
    ];
    expect(overrides.playlist).toBe("My Lectures");
  });
});
