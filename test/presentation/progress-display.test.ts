import { describe, expect, it } from "bun:test";
import { ProgressDisplay } from "../../src/presentation/progress-display.ts";

function createMockStream(): {
  writes: string[];
  stream: NodeJS.WritableStream;
} {
  const writes: string[] = [];
  const stream = {
    write(data: string) {
      writes.push(data);
      return true;
    },
  } as NodeJS.WritableStream;
  return { writes, stream };
}

describe("ProgressDisplay", () => {
  it("prints initial 0% lines for all videos on start", () => {
    const { writes, stream } = createMockStream();
    const display = new ProgressDisplay(stream);

    display.start(["lecture-01", "lecture-02", "lecture-03"]);

    const output = writes.join("");
    expect(output).toContain("lecture-01: 0%");
    expect(output).toContain("lecture-02: 0%");
    expect(output).toContain("lecture-03: 0%");
  });

  it("updates a specific video line on progress", () => {
    const { writes, stream } = createMockStream();
    const display = new ProgressDisplay(stream);

    display.start(["video-01", "video-02"]);
    writes.length = 0;

    display.updateProgress("video-01", 42);

    const output = writes.join("");
    // Should contain ANSI cursor movement and the updated line
    expect(output).toContain("video-01: 42%");
  });

  it("shows caption languages on complete", () => {
    const { writes, stream } = createMockStream();
    const display = new ProgressDisplay(stream);

    display.start(["video-01", "video-02"]);
    writes.length = 0;

    display.complete("video-01", ["en", "ja"]);

    const output = writes.join("");
    expect(output).toContain("video-01: 100% (EN, JA subs)");
  });

  it("shows no suffix on complete when no captions", () => {
    const { writes, stream } = createMockStream();
    const display = new ProgressDisplay(stream);

    display.start(["video-01"]);
    writes.length = 0;

    display.complete("video-01", []);

    const output = writes.join("");
    expect(output).toContain("video-01: 100%");
    expect(output).not.toContain("subs");
  });
});
