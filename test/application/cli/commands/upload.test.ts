import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Command } from "commander";
import { createUploadCommand } from "../../../../src/application/cli/commands/upload.ts";
import { FileDiscovery } from "../../../../src/infrastructure/filesystem/file-discovery.ts";

describe("upload command", () => {
  it("parses glob pattern and options from argv", async () => {
    const executeFn = mock(() => Promise.resolve([]));
    const fakeBatchService = { execute: executeFn };
    const cmd = createUploadCommand(fakeBatchService as never);

    const program = new Command();
    program.addCommand(cmd);
    await program.parseAsync(["node", "test", "upload", "lectures/*.mp4"]);

    expect(executeFn).toHaveBeenCalledTimes(1);
    const [patterns, overrides] = executeFn.mock.calls[0] as unknown as [
      string[],
      Record<string, unknown>,
    ];
    expect(patterns).toEqual(["lectures/*.mp4"]);
    expect(typeof overrides.onVideoProgress).toBe("function");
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

  describe("--dry-run", () => {
    const testDir = join(tmpdir(), `upload-dryrun-test-${Date.now()}`);

    beforeEach(() => {
      mkdirSync(testDir, { recursive: true });
      writeFileSync(join(testDir, "demo-01.mp4"), "x".repeat(500));
      writeFileSync(join(testDir, "demo-02.mp4"), "x".repeat(500));
      writeFileSync(join(testDir, "demo-01.en.srt"), "1\n00:00:01\nHello");
    });

    afterEach(() => {
      rmSync(testDir, { recursive: true, force: true });
    });

    it("does not call the real service when --dry-run is set", async () => {
      const executeFn = mock(() => Promise.resolve([]));
      const fakeBatchService = { execute: executeFn };
      const fileDiscovery = new FileDiscovery();
      const cmd = createUploadCommand(fakeBatchService as never, fileDiscovery);

      const program = new Command();
      program.addCommand(cmd);
      await program.parseAsync([
        "node",
        "test",
        "upload",
        join(testDir, "*.mp4"),
        "--dry-run",
      ]);

      expect(executeFn).not.toHaveBeenCalled();
    });

    it("discovers real files and produces mock upload results", async () => {
      const executeFn = mock(() => Promise.resolve([]));
      const fakeBatchService = { execute: executeFn };
      const fileDiscovery = new FileDiscovery();
      const cmd = createUploadCommand(fakeBatchService as never, fileDiscovery);

      const output: string[] = [];
      const origLog = console.log;
      console.log = (...args: unknown[]) => output.push(args.join(" "));

      const program = new Command();
      program.addCommand(cmd);
      await program.parseAsync([
        "node",
        "test",
        "upload",
        join(testDir, "*.mp4"),
        "--dry-run",
      ]);

      console.log = origLog;

      expect(output).toContain("Done: 2 video(s) uploaded.");
    });
  });
});
