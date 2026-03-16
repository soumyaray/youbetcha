const MOVE_UP = (n: number) => `\x1b[${n}A`;
const CLEAR_LINE = "\x1b[2K";

interface VideoState {
  percent: number;
  subs: string[];
}

export class ProgressDisplay {
  private lineOrder: string[] = [];
  private state = new Map<string, VideoState>();
  private rendered = false;

  constructor(private readonly out: NodeJS.WritableStream) {}

  start(videoStems: string[]): void {
    this.lineOrder = videoStems;
    for (const stem of videoStems) {
      this.state.set(stem, { percent: 0, subs: [] });
    }
    this.render();
  }

  updateProgress(videoStem: string, percent: number): void {
    const s = this.state.get(videoStem);
    if (!s) return;
    s.percent = percent;
    this.render();
  }

  complete(videoStem: string, captionLanguages: string[]): void {
    const s = this.state.get(videoStem);
    if (!s) return;
    s.percent = 100;
    s.subs = captionLanguages;
    this.render();
  }

  private formatLine(stem: string): string {
    const s = this.state.get(stem);
    if (!s) return `  ${stem}: 0%`;
    let line = `  ${stem}: ${s.percent}%`;
    if (s.subs.length > 0) {
      const subs = s.subs.map((l) => l.toUpperCase()).join(", ");
      line += ` (${subs} subs)`;
    }
    return line;
  }

  private render(): void {
    let output = "";

    if (this.rendered) {
      output += MOVE_UP(this.lineOrder.length);
    }

    for (const stem of this.lineOrder) {
      output += `${CLEAR_LINE}${this.formatLine(stem)}\n`;
    }

    this.out.write(output);
    this.rendered = true;
  }
}
